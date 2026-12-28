export interface DocAiBlock {
  text?: string;
  reading_order?: number;
}

export interface DocAiPage {
  page_num?: number;
  blocks?: DocAiBlock[];
}

export interface DocAiDocument {
  filename?: string;
  page_count?: number;
  pages?: DocAiPage[];
}

export interface DocAiResultsPayload {
  documents?: DocAiDocument[];
}

export interface ExtractedNotesResult {
  text: string;
  pageCount: number;
  truncated: boolean;
}

/**
 * Pure parser for Sarvam Document AI (`/doc-ai/v1/job/{id}/results`) responses.
 * Sorts pages by page_num and blocks by reading_order, collapses excessive blank lines,
 * and caps the returned study notes cleanly at `maxChars` (default 5,000).
 */
export function extractTextFromDocAiResults(
  payload: unknown,
  maxChars: number = 5000,
): ExtractedNotesResult {
  if (!payload || typeof payload !== "object") {
    return { text: "", pageCount: 0, truncated: false };
  }

  const documents = Array.isArray((payload as DocAiResultsPayload).documents)
    ? (payload as DocAiResultsPayload).documents!
    : [];

  let totalPages = 0;
  const pageTexts: string[] = [];

  for (const doc of documents) {
    if (!doc || typeof doc !== "object") continue;
    const pages = Array.isArray(doc.pages) ? [...doc.pages] : [];
    pages.sort((a, b) => (a.page_num ?? 0) - (b.page_num ?? 0));
    totalPages += doc.page_count ?? pages.length;

    for (const page of pages) {
      const blocks = Array.isArray(page.blocks) ? [...page.blocks] : [];
      blocks.sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0));
      const lines = blocks
        .map((block) => (typeof block.text === "string" ? block.text.trim() : ""))
        .filter((line) => line.length > 0);

      if (lines.length > 0) {
        pageTexts.push(lines.join("\n"));
      }
    }
  }

  const combined = pageTexts
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (combined.length > maxChars) {
    return {
      text: combined.slice(0, maxChars).trimEnd(),
      pageCount: totalPages,
      truncated: true,
    };
  }

  return {
    text: combined,
    pageCount: totalPages,
    truncated: false,
  };
}
