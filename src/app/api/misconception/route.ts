import { NextResponse } from "next/server";
import {
  buildMisconceptionUserPrompt,
  MISCONCEPTION_SYSTEM_PROMPT,
} from "@/lib/prompts";
import { callSarvamChatJson, mapRouteError } from "@/lib/sarvam";
import {
  MisconceptionJudgeRequestSchema,
  ModelMisconceptionResponseSchema,
} from "@/lib/schemas";
import {
  enforceMisconceptionVerdict,
  isBareNegationOrEmpty,
} from "@/lib/scoring";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = MisconceptionJudgeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid misconception reply payload.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { statement, correctIdea, reply, sessionId } = parsed.data;

  // Short-circuit empty replies and bare "no" / "wrong" rejections so they are ALWAYS "unclear"
  if (isBareNegationOrEmpty(reply)) {
    return NextResponse.json({
      verdict: "unclear",
      quote: "",
      quoteRejected: false,
    });
  }

  try {
    const modelData = await callSarvamChatJson({
      schemaName: "misconception_verdict",
      zodSchema: ModelMisconceptionResponseSchema,
      temperature: 1.0,
      maxTokens: 3000,
      reasoningEffort: "low",
      timeoutMs: 35000,
      sessionAffinity: sessionId,
      messages: [
        {
          role: "system",
          content: MISCONCEPTION_SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: buildMisconceptionUserPrompt(statement, correctIdea, reply),
        },
      ],
    });

    const verified = enforceMisconceptionVerdict(
      modelData.verdict,
      modelData.quote,
      reply,
    );

    return NextResponse.json(verified);
  } catch (err) {
    const { status, error } = mapRouteError(err);
    return NextResponse.json({ error }, { status });
  }
}
