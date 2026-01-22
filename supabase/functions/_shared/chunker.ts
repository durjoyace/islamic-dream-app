export interface TextChunk {
  text: string;
  startIndex: number;
  endIndex: number;
}

const DEFAULT_CHUNK_SIZE = 500; // characters
const DEFAULT_CHUNK_OVERLAP = 50; // characters

export function chunkText(
  text: string,
  options: {
    chunkSize?: number;
    chunkOverlap?: number;
    separator?: string;
  } = {}
): TextChunk[] {
  const {
    chunkSize = DEFAULT_CHUNK_SIZE,
    chunkOverlap = DEFAULT_CHUNK_OVERLAP,
    separator = "\n\n",
  } = options;

  const chunks: TextChunk[] = [];

  // First, try to split by paragraphs
  const paragraphs = text.split(separator).filter((p) => p.trim());

  if (paragraphs.length > 1) {
    // Combine paragraphs into chunks
    let currentChunk = "";
    let currentStart = 0;
    let currentPos = 0;

    for (const paragraph of paragraphs) {
      if (currentChunk.length + paragraph.length + separator.length > chunkSize) {
        if (currentChunk) {
          chunks.push({
            text: currentChunk.trim(),
            startIndex: currentStart,
            endIndex: currentPos,
          });
        }
        currentChunk = paragraph;
        currentStart = currentPos;
      } else {
        currentChunk += (currentChunk ? separator : "") + paragraph;
      }
      currentPos += paragraph.length + separator.length;
    }

    // Add the last chunk
    if (currentChunk) {
      chunks.push({
        text: currentChunk.trim(),
        startIndex: currentStart,
        endIndex: currentPos,
      });
    }
  } else {
    // Simple sliding window for text without paragraphs
    let start = 0;
    while (start < text.length) {
      const end = Math.min(start + chunkSize, text.length);

      // Try to find a sentence boundary
      let actualEnd = end;
      if (end < text.length) {
        const lastPeriod = text.lastIndexOf(".", end);
        const lastQuestion = text.lastIndexOf("?", end);
        const lastExclaim = text.lastIndexOf("!", end);
        const lastSentenceEnd = Math.max(lastPeriod, lastQuestion, lastExclaim);

        if (lastSentenceEnd > start + chunkSize / 2) {
          actualEnd = lastSentenceEnd + 1;
        }
      }

      chunks.push({
        text: text.slice(start, actualEnd).trim(),
        startIndex: start,
        endIndex: actualEnd,
      });

      start = actualEnd - chunkOverlap;
      if (start < 0) start = 0;
      if (start >= text.length) break;
    }
  }

  return chunks;
}

// Create a summary of the text for the chunk preview in metadata
export function createTextPreview(text: string, maxLength: number = 200): string {
  if (text.length <= maxLength) {
    return text;
  }

  // Try to cut at a sentence boundary
  const truncated = text.slice(0, maxLength);
  const lastPeriod = truncated.lastIndexOf(".");

  if (lastPeriod > maxLength / 2) {
    return truncated.slice(0, lastPeriod + 1);
  }

  return truncated + "...";
}

// Combine chunks with overlap for RAG context
export function combineChunksForContext(
  chunks: string[],
  maxTokens: number = 3000
): string {
  // Rough estimate: 1 token ≈ 4 characters
  const maxChars = maxTokens * 4;
  let combined = "";

  for (const chunk of chunks) {
    if (combined.length + chunk.length + 4 > maxChars) {
      break;
    }
    combined += (combined ? "\n\n" : "") + chunk;
  }

  return combined;
}
