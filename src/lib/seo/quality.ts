export interface QualityMetrics {
  wordCount: number;
  readingTimeMins: number;
  h2Count: number;
  h3Count: number;
  internalLinkCount: number;
  faqCount: number;
  seoScore: number;
  readabilityScore: number;
  originalityScore: number;
  issues: string[];
  passedChecks: string[];
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export function countWords(text: string): number {
  const cleaned = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#*_`>\-[\]()]/g, " ")
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function extractMarkdownHeadings(markdown: string): {
  h2: string[];
  h3: string[];
} {
  const h2: string[] = [];
  const h3: string[] = [];
  for (const rawLine of markdown.split("\n")) {
    const line = rawLine.trim();
    if (line.startsWith("## ")) h2.push(line.slice(3).trim());
    else if (line.startsWith("### ")) h3.push(line.slice(4).trim());
  }
  return { h2, h3 };
}

export function extractInternalLinksFromMarkdown(markdown: string): string[] {
  const matches = markdown.match(/\]\((\/[^)\s]+)\)/g) || [];
  return Array.from(
    new Set(
      matches.map((m) => m.slice(2, -1))
    )
  );
}

/**
 * Computes a Flesch-inspired readability score (0-100) for English prose.
 */
export function computeReadabilityScore(text: string): number {
  const plain = text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`>-]/g, " ")
    .trim();
  const sentences = plain
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
  const words = plain.split(/\s+/).filter(Boolean);
  if (words.length < 20 || sentences.length === 0) return 55;

  const avgSentenceLen = words.length / sentences.length;
  const avgWordLen =
    words.reduce((acc, w) => acc + w.replace(/[^a-zA-Z]/g, "").length, 0) /
    words.length;

  // Ideal: 12-20 words per sentence, 4.2-5.2 chars per word
  let score = 88;
  if (avgSentenceLen > 24) score -= Math.min(25, (avgSentenceLen - 24) * 2);
  if (avgSentenceLen < 8) score -= 10;
  if (avgWordLen > 5.8) score -= Math.min(20, (avgWordLen - 5.8) * 10);

  return Math.max(25, Math.min(98, Math.round(score)));
}

/**
 * Computes Jaccard similarity (0-1) on 3-word shingles against existing articles
 * to prevent duplicate/repetitive content.
 */
export function computeOriginalityScore(
  candidateContent: string,
  existingContents: string[]
): number {
  const toShingles = (txt: string): Set<string> => {
    const tokens = txt
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const shingles = new Set<string>();
    for (let i = 0; i <= tokens.length - 4; i++) {
      shingles.add(`${tokens[i]} ${tokens[i + 1]} ${tokens[i + 2]} ${tokens[i + 3]}`);
    }
    return shingles;
  };

  const cand = toShingles(candidateContent);
  if (cand.size === 0) return 0;

  let maxSimilarity = 0;
  for (const other of existingContents) {
    const otherSet = toShingles(other);
    if (otherSet.size === 0) continue;
    let intersection = 0;
    for (const s of cand) {
      if (otherSet.has(s)) intersection++;
    }
    const union = cand.size + otherSet.size - intersection;
    const sim = union > 0 ? intersection / union : 0;
    if (sim > maxSimilarity) maxSimilarity = sim;
  }

  return Math.max(0, Math.min(100, Math.round((1 - maxSimilarity) * 100)));
}

export function evaluateArticleQuality(input: {
  title: string;
  seoTitle?: string | null;
  metaDescription?: string | null;
  excerpt: string;
  content: string;
  focusKeyword?: string | null;
  featuredImageAlt?: string | null;
  faqs?: FaqEntry[];
  existingContents?: string[];
}): QualityMetrics {
  const wordCount = countWords(input.content);
  const readingTimeMins = Math.max(2, Math.ceil(wordCount / 200));
  const { h2, h3 } = extractMarkdownHeadings(input.content);
  const internalLinks = extractInternalLinksFromMarkdown(input.content);
  const faqCount = input.faqs?.length ?? 0;
  const readabilityScore = computeReadabilityScore(input.content);
  const originalityScore = computeOriginalityScore(
    input.content,
    input.existingContents || []
  );

  const issues: string[] = [];
  const passedChecks: string[] = [];
  let seoScore = 0;

  const effectiveTitle = (input.seoTitle || input.title).trim();
  if (effectiveTitle.length >= 30 && effectiveTitle.length <= 65) {
    seoScore += 15;
    passedChecks.push("SEO title length is optimal (30–65 chars).");
  } else {
    seoScore += 6;
    issues.push(`SEO title is ${effectiveTitle.length} chars (target 30–65).`);
  }

  const effectiveDesc = (input.metaDescription || input.excerpt).trim();
  if (effectiveDesc.length >= 110 && effectiveDesc.length <= 165) {
    seoScore += 15;
    passedChecks.push("Meta description length is optimal (110–165 chars).");
  } else {
    seoScore += 6;
    issues.push(`Meta description is ${effectiveDesc.length} chars (target 110–165).`);
  }

  if (wordCount >= 600) {
    seoScore += 20;
    passedChecks.push(`Strong depth (${wordCount} words).`);
  } else if (wordCount >= 300) {
    seoScore += 12;
    issues.push(`Content is ${wordCount} words (target 600+ for pillar/guide depth).`);
  } else {
    issues.push(`Thin content (${wordCount} words). Expand with practical examples.`);
  }

  if (h2.length >= 3) {
    seoScore += 15;
    passedChecks.push(`Clear heading structure (${h2.length} H2, ${h3.length} H3).`);
  } else {
    seoScore += 5;
    issues.push("Add at least 3 H2 sections for scannability and featured snippets.");
  }

  const kw = input.focusKeyword?.trim().toLowerCase();
  if (kw) {
    const inTitle = effectiveTitle.toLowerCase().includes(kw);
    const inBody = input.content.toLowerCase().includes(kw);
    if (inTitle && inBody) {
      seoScore += 15;
      passedChecks.push(`Focus keyword "${input.focusKeyword}" appears in title and body.`);
    } else if (inBody) {
      seoScore += 8;
      issues.push(`Include focus keyword "${input.focusKeyword}" naturally in the title.`);
    } else {
      issues.push(`Focus keyword "${input.focusKeyword}" is missing from title and body.`);
    }
  } else {
    issues.push("Assign a focus keyword to track intent and prevent cannibalization.");
  }

  if (internalLinks.length >= 2) {
    seoScore += 10;
    passedChecks.push(`${internalLinks.length} contextual internal links included.`);
  } else {
    seoScore += internalLinks.length * 4;
    issues.push("Include at least 2 contextual internal links to locality or hub pages.");
  }

  if (faqCount >= 2 || input.featuredImageAlt?.trim()) {
    seoScore += 10;
    passedChecks.push("Includes structured FAQ / image alt attributes.");
  } else {
    issues.push("Add FAQs or featured image alt text for rich snippet eligibility.");
  }

  return {
    wordCount,
    readingTimeMins,
    h2Count: h2.length,
    h3Count: h3.length,
    internalLinkCount: internalLinks.length,
    faqCount,
    seoScore: Math.min(100, seoScore),
    readabilityScore,
    originalityScore,
    issues,
    passedChecks,
  };
}
