import type { z } from "zod";

export const SARVAM_BASE_URL = "https://api.sarvam.ai";
export const SARVAM_CHAT_ENDPOINT = `${SARVAM_BASE_URL}/v2/chat/completions`;
export const SARVAM_STT_ENDPOINT = `${SARVAM_BASE_URL}/speech-to-text`;
export const SARVAM_TTS_ENDPOINT = `${SARVAM_BASE_URL}/text-to-speech`;
export const SARVAM_TRANSLATE_ENDPOINT = `${SARVAM_BASE_URL}/translate`;
export const SARVAM_DOC_AI_BASE = `${SARVAM_BASE_URL}/doc-ai/v1`;

export class SarvamApiError extends Error {
  status: number;
  userMessage: string;

  constructor(status: number, userMessage: string, debugMessage?: string) {
    super(debugMessage ?? userMessage);
    this.name = "SarvamApiError";
    this.status = status;
    this.userMessage = userMessage;
  }
}

export function getSarvamApiKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    throw new SarvamApiError(
      503,
      "SARVAM_API_KEY is not configured. Add it to .env.local and restart the dev server.",
    );
  }
  return key;
}

/**
 * Strips accidental markdown fences around JSON returned by LLMs.
 */
export function stripJsonFences(raw: string): string {
  let trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    trimmed = trimmed.replace(/^```(?:json)?\s*/i, "");
    trimmed = trimmed.replace(/\s*```$/, "");
  }
  return trimmed.trim();
}

/**
 * Extracts a JSON object string defensively (handles code fences or stray wrapper prose).
 */
export function extractJsonObject(raw: string): string {
  const unfenced = stripJsonFences(raw);
  if (unfenced.startsWith("{") && unfenced.endsWith("}")) {
    return unfenced;
  }
  const firstBrace = unfenced.indexOf("{");
  const lastBrace = unfenced.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return unfenced.slice(firstBrace, lastBrace + 1);
  }
  return unfenced;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function parseRetryAfterMs(
  headerValue: string | null | undefined,
  attempt: number,
  isMsHeader = false,
): number {
  if (headerValue) {
    const trimmed = headerValue.trim();
    const numeric = Number(trimmed);
    if (Number.isFinite(numeric) && numeric >= 0) {
      const ms = isMsHeader ? numeric : numeric * 1000;
      return Math.min(6000, Math.max(250, Math.round(ms)));
    }
    const parsedDate = Date.parse(trimmed);
    if (Number.isFinite(parsedDate)) {
      const delta = parsedDate - Date.now();
      return Math.min(6000, Math.max(250, delta));
    }
  }
  return Math.min(4000, 400 * Math.pow(2, attempt));
}

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retries transient Sarvam 429 (rate limit) and 5xx responses with bounded exponential
 * backoff honoring Retry-After / Retry-After-Ms. Never retries 400/401/403/422 or timeouts.
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  options: { timeoutMs?: number; maxRetries?: number } = {},
): Promise<Response> {
  const { timeoutMs = 40000, maxRetries = 2 } = options;
  let lastResponse: Response | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });

      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt === maxRetries) {
        return response;
      }

      lastResponse = response;
      const retryAfterMsHeader = response.headers.get("retry-after-ms");
      const retryAfterHeader = response.headers.get("retry-after");
      const waitMs = retryAfterMsHeader
        ? parseRetryAfterMs(retryAfterMsHeader, attempt, true)
        : parseRetryAfterMs(retryAfterHeader, attempt, false);

      await response.text().catch(() => "");
      await delayMs(waitMs);
    } finally {
      clearTimeout(timer);
    }
  }

  return lastResponse!;
}

export interface CallSarvamChatJsonOptions<T> {
  messages: ChatMessage[];
  schemaName: string;
  jsonSchema?: Record<string, unknown>;
  zodSchema: z.ZodType<T>;
  temperature?: number;
  maxTokens?: number;
  reasoningEffort?: "low" | "medium" | "high" | null;
  timeoutMs?: number;
  sessionAffinity?: string;
}

interface SarvamChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

async function runSingleChatAttempt<T>(
  apiKey: string,
  options: CallSarvamChatJsonOptions<T>,
): Promise<T> {
  const {
    messages,
    schemaName,
    jsonSchema,
    zodSchema,
    temperature = 1.0,
    maxTokens = 4500,
    reasoningEffort = "low",
    timeoutMs = 40000,
    sessionAffinity,
  } = options;

  const body: Record<string, unknown> = {
    model: "sarvam-105b",
    messages,
    reasoning_effort: reasoningEffort,
    temperature,
    max_tokens: maxTokens,
  };

  // Passing response_format on sarvam-105b disables reasoning (reasoning_tokens: 0),
  // which degrades quote fidelity. Only attach response_format when reasoning is off.
  if (reasoningEffort === null && jsonSchema) {
    body.response_format = {
      type: "json_schema",
      json_schema: {
        name: schemaName,
        strict: true,
        schema: jsonSchema,
      },
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "api-subscription-key": apiKey,
  };
  const affinity = sessionAffinity?.trim();
  if (affinity) {
    headers["x-session-affinity"] = affinity.slice(0, 128);
  }

  let response: Response;
  try {
    response = await fetchWithRetry(
      SARVAM_CHAT_ENDPOINT,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      },
      { timeoutMs, maxRetries: 2 },
    );
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new SarvamApiError(
        504,
        "The request to Sarvam took too long. Please check your network and try again.",
      );
    }
    throw new SarvamApiError(
      502,
      "Could not reach Sarvam right now. Please check your connection and retry.",
      err instanceof Error ? err.message : String(err),
    );
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    if (response.status === 401 || response.status === 403) {
      throw new SarvamApiError(
        response.status,
        "Sarvam rejected the API key. Double-check SARVAM_API_KEY in .env.local.",
        bodyText,
      );
    }
    if (response.status === 429) {
      throw new SarvamApiError(
        429,
        "Sarvam rate limit reached. Wait a few seconds and try again.",
        bodyText,
      );
    }
    throw new SarvamApiError(
      response.status >= 500 ? 502 : response.status,
      `Sarvam returned an error (${response.status}). Please try again.`,
      bodyText,
    );
  }

  let data: SarvamChatResponse;
  try {
    data = (await response.json()) as SarvamChatResponse;
  } catch {
    throw new SarvamApiError(502, "Received an unreadable response from Sarvam.");
  }

  const content = data.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new SarvamApiError(
      422,
      "Sarvam returned an empty answer. Try shortening your input or retrying.",
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonObject(content));
  } catch {
    throw new SarvamApiError(
      422,
      "Sarvam returned invalid JSON. Please try again.",
      content.slice(0, 300),
    );
  }

  const validated = zodSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new SarvamApiError(
      422,
      "Sarvam returned data that did not match the required format.",
      validated.error.message,
    );
  }

  return validated.data;
}

export async function callSarvamChatJson<T>(
  options: CallSarvamChatJsonOptions<T>,
): Promise<T> {
  const apiKey = getSarvamApiKey();
  try {
    return await runSingleChatAttempt(apiKey, options);
  } catch (err) {
    // Retry once ONLY on JSON parse / schema mismatch (422) — never on auth, rate limit, or timeout.
    if (err instanceof SarvamApiError && err.status === 422) {
      return await runSingleChatAttempt(apiKey, options);
    }
    throw err;
  }
}

export function mapRouteError(err: unknown): { status: number; error: string } {
  if (err instanceof SarvamApiError) {
    return { status: err.status, error: err.userMessage };
  }
  if (err instanceof Error && err.name === "AbortError") {
    return {
      status: 504,
      error: "The request timed out. Please try again.",
    };
  }
  return {
    status: 500,
    error: "Something went wrong on the server. Please try again.",
  };
}
