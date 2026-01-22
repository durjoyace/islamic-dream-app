import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import { createEmbedding, createChatCompletion } from "../_shared/openai-client.ts";
import { queryVectors, getNamespaceForSchool } from "../_shared/pinecone-client.ts";
import {
  getSystemPrompt,
  buildInterpretationPrompt,
  calculateFidelity,
} from "../_shared/prompts.ts";
import { combineChunksForContext } from "../_shared/chunker.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface InterpretationRequest {
  dream_id?: string;
  dream_text: string;
  context?: string;
  school: string; // School slug
}

interface Citation {
  source_id: string;
  source_title: string;
  author: string;
  page?: string;
  quote?: string;
}

interface InterpretationResponse {
  interpretation: string;
  fidelity: string;
  fidelity_score: number;
  citations: Citation[];
  school: string;
  needs_review: boolean;
  tokens_used: number;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const { dream_id, dream_text, context, school } =
      (await req.json()) as InterpretationRequest;

    if (!dream_text || !school) {
      return new Response(
        JSON.stringify({ error: "dream_text and school are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Step 1: Create embedding for the dream text
    const queryEmbedding = await createEmbedding(dream_text);

    // Step 2: Query Pinecone for relevant interpretations
    const namespace = getNamespaceForSchool(school);
    const queryResults = await queryVectors(queryEmbedding, namespace, 10);

    // Also query the shared namespace for common symbols
    const sharedResults = await queryVectors(queryEmbedding, "shared", 5);

    // Combine and deduplicate results
    const allMatches = [
      ...queryResults.matches,
      ...sharedResults.matches,
    ].sort((a, b) => b.score - a.score);

    // Step 3: Fetch source details from Supabase
    const interpretationIds = [
      ...new Set(
        allMatches
          .map((m) => m.metadata?.interpretation_id as string)
          .filter(Boolean)
      ),
    ].slice(0, 8);

    const { data: interpretations } = await supabase
      .from("interpretations")
      .select(
        `
        id,
        interpretation_en,
        page_reference,
        source:sources(id, title_en, author_en),
        symbol:dream_symbols(name_en)
      `
      )
      .in("id", interpretationIds);

    // Build retrieved sources for the prompt
    const retrievedSources =
      interpretations?.map((interp) => ({
        text: interp.interpretation_en,
        source: `${interp.source.title_en} by ${interp.source.author_en}`,
        page: interp.page_reference || undefined,
        sourceId: interp.source.id,
        sourceTile: interp.source.title_en,
        author: interp.source.author_en,
      })) || [];

    // Step 4: Generate interpretation using GPT-4
    const systemPrompt = getSystemPrompt(school);
    const userPrompt = buildInterpretationPrompt(
      dream_text,
      context || null,
      retrievedSources
    );

    const chatResponse = await createChatCompletion(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      {
        model: "gpt-4",
        temperature: 0.7,
        maxTokens: 1500,
      }
    );

    const interpretation = chatResponse.choices[0].message.content;
    const tokensUsed = chatResponse.usage.total_tokens;

    // Step 5: Extract citations from the interpretation
    const citationRegex = /\[(\d+)\]/g;
    const citationMarkers = [...interpretation.matchAll(citationRegex)].map(
      (m) => parseInt(m[1])
    );

    const citations: Citation[] = citationMarkers
      .filter((marker) => marker <= retrievedSources.length)
      .map((marker) => {
        const source = retrievedSources[marker - 1];
        return {
          source_id: source.sourceId,
          source_title: source.sourceTile,
          author: source.author,
          page: source.page,
        };
      });

    // Step 6: Calculate fidelity score
    const hasDirectQuotes = interpretation.includes('"') || interpretation.includes('"');
    const classicalScholars = ["Ibn Sirin", "Al-Nablusi", "Imam", "Sheikh"];
    const hasVerifiedScholar = classicalScholars.some((s) =>
      interpretation.includes(s)
    );

    const fidelityResult = calculateFidelity(
      citations.length,
      hasDirectQuotes,
      hasVerifiedScholar
    );

    // Determine if scholar review is needed
    const needsReview =
      fidelityResult.score < 60 ||
      fidelityResult.level === "speculative" ||
      dream_text.length > 500;

    const response: InterpretationResponse = {
      interpretation,
      fidelity: fidelityResult.level,
      fidelity_score: fidelityResult.score,
      citations,
      school,
      needs_review: needsReview,
      tokens_used: tokensUsed,
    };

    // Step 7: Update dream submission if dream_id provided
    if (dream_id) {
      const processingTime = Date.now() - startTime;

      await supabase
        .from("dream_submissions")
        .update({
          ai_interpretation: interpretation,
          fidelity_score: fidelityResult.score,
          fidelity_level: fidelityResult.level,
          citations,
          detected_symbols: interpretationIds,
          tokens_used: tokensUsed,
          processing_time_ms: processingTime,
          review_status: needsReview ? "pending" : "approved",
        })
        .eq("id", dream_id);
    }

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Query interpretation error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
