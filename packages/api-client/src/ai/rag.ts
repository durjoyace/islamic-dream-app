import { supabase, isDemoMode } from "../supabase";
import type {
  SchoolOfThought,
  InterpretationResponse,
  Citation,
} from "@islamic-dream/types";

export interface RAGQueryInput {
  dreamText: string;
  context?: string;
  school: SchoolOfThought;
}

export interface RAGQueryResult {
  interpretation: string;
  fidelity: string;
  fidelityScore: number;
  citations: Citation[];
  needsReview: boolean;
}

export async function queryInterpretation(
  input: RAGQueryInput
): Promise<InterpretationResponse> {
  if (isDemoMode || !supabase) {
    throw new Error("Interpretation service not available in demo mode");
  }

  const { data, error } = await supabase.functions.invoke<InterpretationResponse>(
    "query-interpretation",
    {
      body: {
        dream_text: input.dreamText,
        context: input.context,
        school: input.school,
      },
    }
  );

  if (error) throw error;
  if (!data) throw new Error("No interpretation returned");

  return data;
}

export async function embedAndStore(interpretationId: string): Promise<void> {
  if (isDemoMode || !supabase) {
    throw new Error("Embedding service not available in demo mode");
  }

  const { error } = await supabase.functions.invoke("embed-and-store", {
    body: {
      interpretation_id: interpretationId,
    },
  });

  if (error) throw error;
}

// Utility to calculate fidelity based on citation quality
export function calculateFidelityScore(
  citations: Citation[],
  isVerified: boolean
): number {
  if (citations.length === 0) return 20; // Speculative

  let score = 0;

  // Base score from citation count
  score += Math.min(citations.length * 15, 45);

  // Bonus for direct quotes
  const quotedCitations = citations.filter((c) => c.quote);
  score += quotedCitations.length * 10;

  // Bonus for page references
  const referencedCitations = citations.filter((c) => c.page);
  score += referencedCitations.length * 5;

  // Bonus for scholar verification
  if (isVerified) score += 20;

  return Math.min(score, 100);
}

export function getFidelityLevel(
  score: number
): "verified" | "scholarly" | "interpreted" | "speculative" {
  if (score >= 80) return "verified";
  if (score >= 60) return "scholarly";
  if (score >= 40) return "interpreted";
  return "speculative";
}
