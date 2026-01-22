const PINECONE_API_KEY = Deno.env.get("PINECONE_API_KEY")!;
const PINECONE_ENVIRONMENT = Deno.env.get("PINECONE_ENVIRONMENT")!;
const PINECONE_INDEX_NAME = Deno.env.get("PINECONE_INDEX_NAME") || "islamic-dream-interpretations";

const PINECONE_BASE_URL = `https://${PINECONE_INDEX_NAME}-${PINECONE_ENVIRONMENT}.svc.pinecone.io`;

export interface PineconeVector {
  id: string;
  values: number[];
  metadata?: Record<string, unknown>;
}

export interface PineconeQueryResult {
  matches: Array<{
    id: string;
    score: number;
    metadata?: Record<string, unknown>;
  }>;
}

export async function upsertVectors(
  vectors: PineconeVector[],
  namespace: string
): Promise<void> {
  const response = await fetch(`${PINECONE_BASE_URL}/vectors/upsert`, {
    method: "POST",
    headers: {
      "Api-Key": PINECONE_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      vectors,
      namespace,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Pinecone upsert failed: ${error}`);
  }
}

export async function queryVectors(
  vector: number[],
  namespace: string,
  topK: number = 5,
  filter?: Record<string, unknown>
): Promise<PineconeQueryResult> {
  const body: Record<string, unknown> = {
    vector,
    topK,
    namespace,
    includeMetadata: true,
  };

  if (filter) {
    body.filter = filter;
  }

  const response = await fetch(`${PINECONE_BASE_URL}/query`, {
    method: "POST",
    headers: {
      "Api-Key": PINECONE_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Pinecone query failed: ${error}`);
  }

  return response.json();
}

export async function deleteVectors(
  ids: string[],
  namespace: string
): Promise<void> {
  const response = await fetch(`${PINECONE_BASE_URL}/vectors/delete`, {
    method: "POST",
    headers: {
      "Api-Key": PINECONE_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ids,
      namespace,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Pinecone delete failed: ${error}`);
  }
}

// Map school slugs to Pinecone namespaces
export function getNamespaceForSchool(schoolSlug: string): string {
  if (schoolSlug.startsWith("sunni")) return "sunni";
  if (schoolSlug.startsWith("shia")) return "shia";
  if (schoolSlug.startsWith("south_asian")) return "south-asian";
  return "shared";
}
