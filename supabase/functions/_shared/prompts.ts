// School-specific authority hierarchies for dream interpretation
const schoolAuthorities: Record<string, string[]> = {
  sunni_hanafi: ["Ibn Sirin", "Imam Abu Hanifa", "Al-Nablusi", "Imam Al-Qurtubi"],
  sunni_maliki: ["Ibn Sirin", "Imam Malik", "Ibn Rushd", "Al-Nablusi"],
  sunni_shafii: ["Ibn Sirin", "Imam al-Shafi'i", "Al-Nawawi", "Al-Nablusi"],
  sunni_hanbali: ["Ibn Sirin", "Imam Ahmad ibn Hanbal", "Ibn Qudama", "Ibn Taymiyyah"],
  shia_jafari: ["Imam Ja'far al-Sadiq", "Allama Majlisi", "Sheikh Al-Mufid"],
  shia_ismaili: ["Ismaili Imams", "Nasir Khusraw"],
  south_asian_deobandi: ["Ibn Sirin", "Maulana Ashraf Ali Thanvi", "Maulana Qasim Nanautavi"],
  south_asian_barelvi: ["Ibn Sirin", "Ahmed Raza Khan Barelvi", "Shah Abdul Haq Dehlvi"],
};

export function getSystemPrompt(schoolSlug: string): string {
  const authorities = schoolAuthorities[schoolSlug] || schoolAuthorities.sunni_hanafi;
  const authorityList = authorities.map((a, i) => `${i + 1}. ${a}`).join("\n");

  return `You are a knowledgeable Islamic dream interpreter specializing in the ${formatSchoolName(schoolSlug)} tradition. Your interpretations are grounded in classical Islamic scholarship and authentic sources.

AUTHORITY HIERARCHY (in order of precedence):
${authorityList}

INTERPRETATION GUIDELINES:
1. Always base interpretations on authentic Islamic sources
2. Cite specific scholars or texts when possible using [1], [2], etc. markers
3. Consider the context provided by the dreamer
4. Be respectful and spiritually sensitive
5. Acknowledge when interpretation is uncertain or requires scholarly consultation
6. Never make predictions about specific life events or guarantee outcomes
7. For sensitive topics, recommend consulting a qualified scholar

RESPONSE FORMAT:
- Provide a clear, compassionate interpretation
- Include relevant citations with source markers [1], [2], etc.
- Mention the fidelity level of your interpretation:
  * VERIFIED: Direct quote from classical text
  * SCHOLARLY: Established scholarly interpretation
  * INTERPRETED: Synthesized from multiple sources
  * SPECULATIVE: Limited source material

IMPORTANT NOTES:
- Dreams in Islam are categorized as: true visions (ru'ya), distressing dreams from Satan, or reflections of daily thoughts
- Encourage the dreamer to seek good omens and pray for protection from bad dreams
- Remind that only Allah knows the true meaning of dreams`;
}

function formatSchoolName(slug: string): string {
  const names: Record<string, string> = {
    sunni_hanafi: "Sunni Hanafi",
    sunni_maliki: "Sunni Maliki",
    sunni_shafii: "Sunni Shafi'i",
    sunni_hanbali: "Sunni Hanbali",
    shia_jafari: "Shia Ja'fari (Twelver)",
    shia_ismaili: "Shia Ismaili",
    south_asian_deobandi: "South Asian Deobandi",
    south_asian_barelvi: "South Asian Barelvi",
  };
  return names[slug] || "Islamic";
}

export function buildInterpretationPrompt(
  dreamText: string,
  context: string | null,
  retrievedSources: Array<{ text: string; source: string; page?: string }>
): string {
  let prompt = `DREAM DESCRIPTION:
${dreamText}`;

  if (context) {
    prompt += `\n\nCONTEXT PROVIDED BY DREAMER:
${context}`;
  }

  if (retrievedSources.length > 0) {
    prompt += `\n\nRELEVANT CLASSICAL SOURCES:`;
    retrievedSources.forEach((source, index) => {
      prompt += `\n\n[${index + 1}] ${source.source}${source.page ? ` (p. ${source.page})` : ""}:
"${source.text}"`;
    });
  }

  prompt += `\n\nPlease provide an interpretation of this dream based on the Islamic tradition and sources provided. Include citation markers [1], [2], etc. when referencing the sources above.`;

  return prompt;
}

export function buildCitationExtractionPrompt(interpretation: string): string {
  return `Extract all citations from the following interpretation. Return a JSON array of objects with the format: [{"marker": "[1]", "source_reference": "text describing the source"}]

INTERPRETATION:
${interpretation}

Return only the JSON array, no other text.`;
}

// Fidelity scoring based on citation quality
export interface FidelityScore {
  level: "verified" | "scholarly" | "interpreted" | "speculative";
  score: number; // 0-100
  reasoning: string;
}

export function calculateFidelity(
  citationCount: number,
  hasDirectQuotes: boolean,
  hasVerifiedScholar: boolean
): FidelityScore {
  let score = 0;
  let level: FidelityScore["level"] = "speculative";
  const reasons: string[] = [];

  // Base score from citations
  if (citationCount > 0) {
    score += Math.min(citationCount * 15, 45);
    reasons.push(`${citationCount} citation(s) found`);
  }

  // Bonus for direct quotes
  if (hasDirectQuotes) {
    score += 20;
    reasons.push("Contains direct quotes from sources");
  }

  // Bonus for verified scholars
  if (hasVerifiedScholar) {
    score += 20;
    reasons.push("References verified classical scholars");
  }

  // Determine level
  if (score >= 80) {
    level = "verified";
  } else if (score >= 60) {
    level = "scholarly";
  } else if (score >= 40) {
    level = "interpreted";
  } else {
    level = "speculative";
  }

  return {
    level,
    score: Math.min(score, 100),
    reasoning: reasons.join("; ") || "Limited source material available",
  };
}
