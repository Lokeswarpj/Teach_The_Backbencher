import { describe, expect, it } from "vitest";
import { extractTextFromDocAiResults } from "../docAi";
import { parseRetryAfterMs } from "../sarvam";
import { TranslateRequestSchema } from "../schemas";

describe("extractTextFromDocAiResults", () => {
  it("sorts pages by page_num and blocks by reading_order", () => {
    const payload = {
      documents: [
        {
          filename: "notes.pdf",
          page_count: 2,
          pages: [
            {
              page_num: 2,
              blocks: [{ text: "Page two notes.", reading_order: 1 }],
            },
            {
              page_num: 1,
              blocks: [
                { text: "Second line.", reading_order: 2 },
                { text: "First heading.", reading_order: 1 },
              ],
            },
          ],
        },
      ],
    };

    const result = extractTextFromDocAiResults(payload, 5000);
    expect(result.pageCount).toBe(2);
    expect(result.truncated).toBe(false);
    expect(result.text).toBe("First heading.\nSecond line.\n\nPage two notes.");
  });

  it("truncates long documents cleanly at maxChars and sets truncated=true", () => {
    const payload = {
      documents: [
        {
          page_count: 1,
          pages: [
            {
              page_num: 1,
              blocks: [{ text: "A".repeat(6000), reading_order: 1 }],
            },
          ],
        },
      ],
    };

    const result = extractTextFromDocAiResults(payload, 5000);
    expect(result.text.length).toBe(5000);
    expect(result.truncated).toBe(true);
  });

  it("handles empty or malformed payloads gracefully", () => {
    expect(extractTextFromDocAiResults(null)).toEqual({
      text: "",
      pageCount: 0,
      truncated: false,
    });
    expect(extractTextFromDocAiResults({})).toEqual({
      text: "",
      pageCount: 0,
      truncated: false,
    });
  });
});

describe("TranslateRequestSchema", () => {
  it("accepts valid translation batches", () => {
    const parsed = TranslateRequestSchema.safeParse({
      texts: ["What is overfitting?", "Low bias, high variance"],
      source_language_code: "en-IN",
      target_language_code: "kn-IN",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects empty text arrays or unsupported target languages", () => {
    expect(
      TranslateRequestSchema.safeParse({
        texts: [],
        target_language_code: "hi-IN",
      }).success,
    ).toBe(false);

    expect(
      TranslateRequestSchema.safeParse({
        texts: ["Hello"],
        target_language_code: "fr-FR",
      }).success,
    ).toBe(false);
  });
});

describe("parseRetryAfterMs", () => {
  it("parses numeric seconds and millisecond headers clamped safely", () => {
    expect(parseRetryAfterMs("2", 0, false)).toBe(2000);
    expect(parseRetryAfterMs("99", 0, false)).toBe(6000);
    expect(parseRetryAfterMs("0", 0, false)).toBe(250);
    expect(parseRetryAfterMs("750", 0, true)).toBe(750);
  });

  it("falls back to bounded exponential backoff when header is missing", () => {
    expect(parseRetryAfterMs(null, 0)).toBe(400);
    expect(parseRetryAfterMs(null, 1)).toBe(800);
    expect(parseRetryAfterMs(null, 2)).toBe(1600);
    expect(parseRetryAfterMs(null, 5)).toBe(4000);
  });
});
