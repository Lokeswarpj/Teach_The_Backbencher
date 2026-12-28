import { NextResponse } from "next/server";
import {
  fetchWithRetry,
  getSarvamApiKey,
  mapRouteError,
  SARVAM_TRANSLATE_ENDPOINT,
} from "@/lib/sarvam";
import { TranslateRequestSchema } from "@/lib/schemas";

const TRANSLATE_CONCURRENCY = 4;

async function translateSingleText(
  apiKey: string,
  text: string,
  sourceLanguage: string,
  targetLanguage: string,
): Promise<string> {
  try {
    const response = await fetchWithRetry(
      SARVAM_TRANSLATE_ENDPOINT,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": apiKey,
        },
        body: JSON.stringify({
          input: text,
          source_language_code: sourceLanguage,
          target_language_code: targetLanguage,
          model: "mayura:v1",
          mode: "modern-colloquial",
        }),
      },
      { timeoutMs: 15000, maxRetries: 2 },
    );

    if (!response.ok) {
      return text;
    }

    const data = (await response.json()) as { translated_text?: string };
    return typeof data.translated_text === "string" && data.translated_text.trim()
      ? data.translated_text.trim()
      : text;
  } catch {
    return text;
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await worker(items[current]);
    }
  });

  await Promise.all(runners);
  return results;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = TranslateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid translation request.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { texts, source_language_code, target_language_code } = parsed.data;

  // No-op if source and target match
  if (source_language_code !== "auto" && source_language_code === target_language_code) {
    return NextResponse.json({ translations: texts });
  }

  try {
    const apiKey = getSarvamApiKey();
    const uniqueTexts = Array.from(new Set(texts));
    const results = await mapWithConcurrency(
      uniqueTexts,
      TRANSLATE_CONCURRENCY,
      (text) => translateSingleText(apiKey, text, source_language_code, target_language_code),
    );
    const cache = new Map<string, string>();
    uniqueTexts.forEach((orig, idx) => cache.set(orig, results[idx]));

    return NextResponse.json({
      translations: texts.map((orig) => cache.get(orig) ?? orig),
    });
  } catch (err) {
    const { status, error } = mapRouteError(err);
    return NextResponse.json({ error }, { status });
  }
}
