import { z } from "zod";

// ============================================
// ENUMS
// ============================================

export const SchoolOfThought = {
  SUNNI_HANAFI: "sunni_hanafi",
  SUNNI_MALIKI: "sunni_maliki",
  SUNNI_SHAFII: "sunni_shafii",
  SUNNI_HANBALI: "sunni_hanbali",
  SHIA_JAFARI: "shia_jafari",
  SHIA_ISMAILI: "shia_ismaili",
  SOUTH_ASIAN_DEOBANDI: "south_asian_deobandi",
  SOUTH_ASIAN_BARELVI: "south_asian_barelvi",
} as const;

export type SchoolOfThought =
  (typeof SchoolOfThought)[keyof typeof SchoolOfThought];

export const FidelityLevel = {
  VERIFIED: "verified", // Direct quote from classical text
  SCHOLARLY: "scholarly", // Established scholarly interpretation
  INTERPRETED: "interpreted", // AI-synthesized from multiple sources
  SPECULATIVE: "speculative", // Limited source material
} as const;

export type FidelityLevel = (typeof FidelityLevel)[keyof typeof FidelityLevel];

export const ReviewStatus = {
  PENDING: "pending",
  IN_REVIEW: "in_review",
  APPROVED: "approved",
  REVISED: "revised",
  REJECTED: "rejected",
} as const;

export type ReviewStatus = (typeof ReviewStatus)[keyof typeof ReviewStatus];

export const UserRole = {
  USER: "user",
  SCHOLAR: "scholar",
  ADMIN: "admin",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const Language = {
  EN: "en",
  AR: "ar",
  UR: "ur",
} as const;

export type Language = (typeof Language)[keyof typeof Language];

// ============================================
// ZOD SCHEMAS
// ============================================

export const schoolOfThoughtSchema = z.enum([
  "sunni_hanafi",
  "sunni_maliki",
  "sunni_shafii",
  "sunni_hanbali",
  "shia_jafari",
  "shia_ismaili",
  "south_asian_deobandi",
  "south_asian_barelvi",
]);

export const fidelityLevelSchema = z.enum([
  "verified",
  "scholarly",
  "interpreted",
  "speculative",
]);

export const reviewStatusSchema = z.enum([
  "pending",
  "in_review",
  "approved",
  "revised",
  "rejected",
]);

export const userRoleSchema = z.enum(["user", "scholar", "admin"]);

export const languageSchema = z.enum(["en", "ar", "ur"]);

// ============================================
// CORE TYPES
// ============================================

export interface User {
  id: string;
  email: string;
  display_name: string | null;
  preferred_school: SchoolOfThought | null;
  preferred_language: Language;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Source {
  id: string;
  title_en: string;
  title_ar: string | null;
  title_ur: string | null;
  author_en: string;
  author_ar: string | null;
  author_ur: string | null;
  school: SchoolOfThought | null;
  publication_year: number | null;
  description: string | null;
  is_primary_source: boolean;
  created_at: string;
}

export interface DreamSymbol {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string | null;
  name_ur: string | null;
  description_en: string | null;
  description_ar: string | null;
  description_ur: string | null;
  category: string | null;
  created_at: string;
  updated_at: string;
}

export interface Interpretation {
  id: string;
  symbol_id: string;
  source_id: string;
  school: SchoolOfThought;
  interpretation_en: string;
  interpretation_ar: string | null;
  interpretation_ur: string | null;
  page_reference: string | null;
  fidelity: FidelityLevel;
  scholar_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface DreamSubmission {
  id: string;
  user_id: string;
  dream_text: string;
  context: string | null;
  preferred_school: SchoolOfThought;
  ai_interpretation: string | null;
  fidelity_score: number | null;
  citations: Citation[] | null;
  review_status: ReviewStatus;
  review_requested: boolean;
  created_at: string;
  updated_at: string;
}

export interface Citation {
  source_id: string;
  source_title: string;
  author: string;
  page?: string;
  quote?: string;
}

export interface ScholarReview {
  id: string;
  dream_id: string;
  scholar_id: string;
  status: ReviewStatus;
  scholar_notes: string | null;
  revised_interpretation: string | null;
  reviewed_at: string | null;
  created_at: string;
}

// ============================================
// API REQUEST/RESPONSE TYPES
// ============================================

export const dreamSubmissionSchema = z.object({
  dream_text: z.string().min(10).max(5000),
  context: z.string().max(1000).optional(),
  preferred_school: schoolOfThoughtSchema,
  review_requested: z.boolean().default(false),
});

export type DreamSubmissionInput = z.infer<typeof dreamSubmissionSchema>;

export const symbolSearchSchema = z.object({
  query: z.string().min(1).max(100),
  language: languageSchema.optional(),
  school: schoolOfThoughtSchema.optional(),
  limit: z.number().min(1).max(50).default(20),
  offset: z.number().min(0).default(0),
});

export type SymbolSearchInput = z.infer<typeof symbolSearchSchema>;

export interface InterpretationResponse {
  interpretation: string;
  fidelity: FidelityLevel;
  fidelity_score: number;
  citations: Citation[];
  school: SchoolOfThought;
  needs_review: boolean;
}

export interface SymbolWithInterpretations extends DreamSymbol {
  interpretations: (Interpretation & { source: Source })[];
}

// ============================================
// RAG TYPES
// ============================================

export interface EmbeddingChunk {
  id: string;
  text: string;
  source_id: string;
  school: SchoolOfThought;
  symbol_id?: string;
  page_reference?: string;
  embedding?: number[];
}

export interface RAGContext {
  chunks: EmbeddingChunk[];
  total_tokens: number;
  school: SchoolOfThought;
}

export interface PineconeMetadata {
  source_id: string;
  school: SchoolOfThought;
  symbol_id?: string;
  page_reference?: string;
  text_preview: string;
}
