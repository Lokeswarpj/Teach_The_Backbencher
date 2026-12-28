import { NextResponse } from "next/server";
import { getSarvamApiKey, mapRouteError, SARVAM_TTS_ENDPOINT } from "@/lib/sarvam";
import { TtsRequestSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = TtsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Text must be between 1 and 2,500 characters." },
      { status: 400 },
    );
  }

  const { text, language_code } = parsed.data;

  try {
    const apiKey = getSarvamApiKey();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    let response: Response;
    try {
      response = await fetch(SARVAM_TTS_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": apiKey,
        },
        body: JSON.stringify({
          text,
          language_code,
          model: "bulbul:v3",
          speaker: "shubh",
          pace: 1.0,
          speech_sample_rate: 22050,
          output_audio_codec: "wav",
        }),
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
          { error: "Voice rate limit reached. Wait a moment and tap play again." },
          { status: 429 },
        );
      }
      return NextResponse.json(
        { error: `Voice generation failed (${response.status}).` },
        { status: response.status >= 500 ? 502 : response.status },
      );
    }

    const data = (await response.json()) as { audios?: string[] };
    const base64Audio = data.audios?.[0];
    if (!base64Audio || typeof base64Audio !== "string") {
      return NextResponse.json(
        { error: "Sarvam returned no audio data." },
        { status: 502 },
      );
    }

    const audioBuffer = Buffer.from(base64Audio, "base64");
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const { status, error } = mapRouteError(err);
    return NextResponse.json({ error }, { status });
  }
}
