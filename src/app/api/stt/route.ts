import { NextResponse } from "next/server";
import { getSarvamApiKey, mapRouteError, SARVAM_STT_ENDPOINT } from "@/lib/sarvam";
import { LanguageCodeSchema } from "@/lib/schemas";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB safety cap for 30s clips

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart audio upload." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof Blob) || file.size === 0) {
    return NextResponse.json(
      { error: "No audio recording was received. Try recording again." },
      { status: 400 },
    );
  }

  if (file.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "Recording is too large. Keep clips under 30 seconds." },
      { status: 413 },
    );
  }

  const rawLang = formData.get("language_code");
  const parsedLang =
    typeof rawLang === "string" && rawLang.trim()
      ? LanguageCodeSchema.safeParse(rawLang.trim())
      : null;

  const rawKeyterms = formData.get("keyterms");
  let sanitizedKeyterms: string[] = [];
  if (typeof rawKeyterms === "string" && rawKeyterms.trim()) {
    try {
      const parsedTerms = JSON.parse(rawKeyterms);
      if (Array.isArray(parsedTerms)) {
        sanitizedKeyterms = parsedTerms
          .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
          .map((item) => item.trim().slice(0, 64))
          .slice(0, 50);
      }
    } catch {
      // Ignore malformed optional keyterms
    }
  }

  try {
    const apiKey = getSarvamApiKey();
    const upstreamForm = new FormData();

    const filename =
      file instanceof File && file.name
        ? file.name
        : file.type.includes("mp4")
          ? "recording.mp4"
          : file.type.includes("ogg")
            ? "recording.ogg"
            : file.type.includes("wav")
              ? "recording.wav"
              : "recording.webm";

    upstreamForm.append("file", file, filename);
    upstreamForm.append("model", "saaras:v4");
    upstreamForm.append("mode", "codemix");

    if (parsedLang?.success) {
      upstreamForm.append("language_code", parsedLang.data);
    }
    if (sanitizedKeyterms.length > 0) {
      upstreamForm.append("keyterms", JSON.stringify(sanitizedKeyterms));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    let response: Response;
    try {
      response = await fetch(SARVAM_STT_ENDPOINT, {
        method: "POST",
        headers: {
          "api-subscription-key": apiKey,
        },
        body: upstreamForm,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        return NextResponse.json(
          { error: "Sarvam rejected the API key. Double-check SARVAM_API_KEY in .env.local." },
          { status: response.status },
        );
      }
      if (response.status === 429) {
        return NextResponse.json(
          { error: "Speech transcription rate limit reached. Wait a few seconds and retry." },
          { status: 429 },
        );
      }
      return NextResponse.json(
        { error: `Speech transcription failed (${response.status}). Try typing instead.` },
        { status: response.status >= 500 ? 502 : response.status },
      );
    }

    const data = (await response.json()) as {
      transcript?: string;
      language_code?: string;
      request_id?: string;
    };

    return NextResponse.json({
      transcript: typeof data.transcript === "string" ? data.transcript : "",
      language_code: data.language_code ?? parsedLang?.data ?? "en-IN",
    });
  } catch (err) {
    const { status, error } = mapRouteError(err);
    return NextResponse.json({ error }, { status });
  }
}
