import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import { createEmbedding } from "../_shared/openai-client.ts";
import { upsertVectors, getNamespaceForSchool } from "../_shared/pinecone-client.ts";
import { chunkText, createTextPreview } from "../_shared/chunker.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface EmbedRequest {
  interpretation_id: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { interpretation_id } = (await req.json()) as EmbedRequest;

    if (!interpretation_id) {
      return new Response(
        JSON.stringify({ error: "interpretation_id is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch interpretation with related data
    const { data: interpretation, error: fetchError } = await supabase
      .from("interpretations")
      .select(
        `
        *,
        symbol:dream_symbols(name_en, name_ar, slug),
        source:sources(title_en, author_en),
        school:schools_of_thought(slug)
      `
      )
      .eq("id", interpretation_id)
      .single();

    if (fetchError || !interpretation) {
      throw new Error(`Failed to fetch interpretation: ${fetchError?.message}`);
    }

    // Build the text to embed
    const textParts = [
      `Symbol: ${interpretation.symbol.name_en}`,
      interpretation.symbol.name_ar ? `(${interpretation.symbol.name_ar})` : "",
      `\n\nInterpretation: ${interpretation.interpretation_en}`,
      interpretation.interpretation_ar
        ? `\n\n${interpretation.interpretation_ar}`
        : "",
      `\n\nSource: ${interpretation.source.title_en} by ${interpretation.source.author_en}`,
    ];

    const fullText = textParts.filter(Boolean).join("");

    // Chunk the text
    const chunks = chunkText(fullText, { chunkSize: 500, chunkOverlap: 50 });

    // Get namespace based on school
    const namespace = getNamespaceForSchool(interpretation.school.slug);

    // Create embeddings and prepare vectors
    const vectors = await Promise.all(
      chunks.map(async (chunk, index) => {
        const embedding = await createEmbedding(chunk.text);
        const vectorId = `${interpretation_id}_${index}`;

        return {
          id: vectorId,
          values: embedding,
          metadata: {
            interpretation_id,
            symbol_id: interpretation.symbol_id,
            symbol_slug: interpretation.symbol.slug,
            source_id: interpretation.source_id,
            school_slug: interpretation.school.slug,
            page_reference: interpretation.page_reference || "",
            text_preview: createTextPreview(chunk.text),
            chunk_index: index,
          },
        };
      })
    );

    // Upsert vectors to Pinecone
    await upsertVectors(vectors, namespace);

    // Update interpretation to mark embedding as stored
    const { error: updateError } = await supabase
      .from("interpretations")
      .update({
        embedding_stored: true,
        pinecone_id: `${interpretation_id}_0`, // Primary chunk ID
      })
      .eq("id", interpretation_id);

    if (updateError) {
      console.error("Failed to update interpretation:", updateError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        chunks_stored: vectors.length,
        namespace,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Embed and store error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
