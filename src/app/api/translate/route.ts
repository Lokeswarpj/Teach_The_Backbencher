import { NextResponse } from "next/server";
import {
  getSarvamApiKey,
  mapRouteError,
  SARVAM_TRANSLATE_ENDPOINT,
} from "@/lib/sarvam";
import { TranslateRequestSchema } from "@/lib/schemas";

async function translateSingleText(
  apiKey: string,
  text: string,
  sourceLanguage: string,
  targetLanguage: string,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(SARVAM_TRANSLATE_ENDPOINT, {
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
      signal: controller.signal,
    });

    if (!response.ok) {
      return text;
    }

    const data = (await response.json()) as { translated_text?: string };
    return typeof data.translated_text === "string" && data.translated_text.trim()
      ? data.translated_text.trim()
      : text;
  } catch {
    return text;
  } finally {
    clearTimeout(timer);
  }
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
    const results = await Promise.all(
      uniqueTexts.map((text) =>
        translateSingleText(apiKey, text, source_language_code, target_language_code),
      ),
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
