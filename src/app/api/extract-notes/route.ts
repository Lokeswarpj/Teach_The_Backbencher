import { NextResponse } from "next/server";
import { extractTextFromDocAiResults } from "@/lib/docAi";
import { getSarvamApiKey, mapRouteError, SARVAM_DOC_AI_BASE } from "@/lib/sarvam";
import { LanguageCodeSchema } from "@/lib/schemas";

const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB
const POLL_INTERVAL_MS = 1200;
const MAX_POLL_ATTEMPTS = 28; // ~34s

const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".webp"];
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
];

function isSupportedFile(file: Blob): boolean {
  const mime = (file.type || "").toLowerCase();
  if (ALLOWED_MIME_TYPES.includes(mime)) return true;
  if (file instanceof File && file.name) {
    const lower = file.name.toLowerCase();
    return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart file upload." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof Blob) || file.size === 0) {
    return NextResponse.json(
      { error: "No file received. Choose a PDF or image of your notes." },
      { status: 400 },
    );
  }

  if (file.size > MAX_DOC_BYTES) {
    return NextResponse.json(
      { error: "File is too large. Keep uploads under 10 MB." },
      { status: 413 },
    );
  }

  if (!isSupportedFile(file)) {
    return NextResponse.json(
      { error: "Upload a PDF, PNG, JPG, or WebP file of your notes." },
      { status: 400 },
    );
  }

  const rawLang = formData.get("language");
  const parsedLang =
    typeof rawLang === "string" && rawLang.trim()
      ? LanguageCodeSchema.safeParse(rawLang.trim())
      : null;
  const language = parsedLang?.success ? parsedLang.data : "en-IN";

  try {
    const apiKey = getSarvamApiKey();
    const filename = file instanceof File && file.name ? file.name : "notes.pdf";

    // Step 1: Submit parse job to Sarvam Document AI
    const upstreamForm = new FormData();
    upstreamForm.append("file", file, filename);
    upstreamForm.append("language", language);
    upstreamForm.append("output_format", "md");

    const startRes = await fetch(`${SARVAM_DOC_AI_BASE}/job/parse`, {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: upstreamForm,
    });

    if (!startRes.ok) {
      if (startRes.status === 401 || startRes.status === 403) {
        return NextResponse.json(
          { error: "Sarvam rejected the API key. Check SARVAM_API_KEY." },
          { status: startRes.status },
        );
      }
      if (startRes.status === 429) {
        return NextResponse.json(
          { error: "Document AI rate limit reached. Wait a moment and retry." },
          { status: 429 },
        );
      }
      return NextResponse.json(
        { error: `Document AI could not start reading this file (${startRes.status}).` },
        { status: startRes.status >= 500 ? 502 : startRes.status },
      );
    }

    const startData = (await startRes.json()) as { job_id?: string };
    const jobId = startData.job_id;
    if (!jobId) {
      return NextResponse.json(
        { error: "Document AI did not return a job ID." },
        { status: 502 },
      );
    }

    // Step 2: Poll job status until completed / partially_completed / failed
    let finalStatus = "pending";
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
      const statusRes = await fetch(`${SARVAM_DOC_AI_BASE}/job/${jobId}/status`, {
        headers: { "api-subscription-key": apiKey },
      });
      if (!statusRes.ok) {
        return NextResponse.json(
          { error: `Could not check Document AI job status (${statusRes.status}).` },
          { status: 502 },
        );
      }
      const statusData = (await statusRes.json()) as {
        status?: string;
        job_state?: string;
      };
      const state = statusData.status ?? statusData.job_state ?? "pending";
      finalStatus = state;

      if (state === "completed" || state === "partially_completed") {
        break;
      }
      if (state === "failed" || state === "rejected") {
        return NextResponse.json(
          { error: "Document AI couldn't read this file. Try a clearer photo or PDF." },
          { status: 422 },
        );
      }
      await sleep(POLL_INTERVAL_MS);
    }

    if (finalStatus !== "completed" && finalStatus !== "partially_completed") {
      return NextResponse.json(
        { error: "Document AI is taking too long. Try a single clear page or paste text." },
        { status: 504 },
      );
    }

    // Step 3: Fetch structured results and extract clean reading-order text
    const resultsRes = await fetch(`${SARVAM_DOC_AI_BASE}/job/${jobId}/results`, {
      headers: { "api-subscription-key": apiKey },
    });
    if (!resultsRes.ok) {
      return NextResponse.json(
        { error: `Could not fetch Document AI results (${resultsRes.status}).` },
        { status: 502 },
      );
    }

    const resultsJson = await resultsRes.json();
    const extracted = extractTextFromDocAiResults(resultsJson, 5000);

    if (!extracted.text) {
      return NextResponse.json(
        { error: "No readable text was found in this file. Try a sharper scan or paste notes." },
        { status: 422 },
      );
    }

    return NextResponse.json({
      ...extracted,
      filename,
    });
  } catch (err) {
    const { status, error } = mapRouteError(err);
    return NextResponse.json({ error }, { status });
  }
}
