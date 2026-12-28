/**
 * Live evaluation script: runs all 15 sample explanations against Sarvam-105B
 * using the exact same prompt & quote-checking logic as /api/evaluate.
 *
 * Usage: npm run eval:live
 */
import fs from "fs";
import path from "path";
import { EVAL_SAMPLES } from "../src/lib/__tests__/samples";
import { buildCoverageUserPrompt, COVERAGE_SYSTEM_PROMPT } from "../src/lib/prompts";
import { callSarvamChatJson } from "../src/lib/sarvam";
import { ModelCoverageResponseSchema } from "../src/lib/schemas";
import {
  enforceQuotesOnTurn,
  isTrivialOrEmptyExplanation,
  mergeCoverage,
  scoreExam,
} from "../src/lib/scoring";
import { findTopicById } from "../src/lib/topics";

function loadDotEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadDotEnvLocal();
  if (!process.env.SARVAM_API_KEY) {
    console.error("SARVAM_API_KEY is not set. Add it to .env.local before running npm run eval:live.");
    process.exit(1);
  }

  let exactMatches = 0;
  console.log("Running 15-sample live evaluation against sarvam-105b...\n");

  for (const sample of EVAL_SAMPLES) {
    const topic = findTopicById(sample.topicId)!;
    let coverage = {};

    if (sample.priorExplanation && sample.priorEvaluations) {
      const priorTurn = enforceQuotesOnTurn(
        sample.priorEvaluations,
        sample.priorExplanation,
        topic.keyPoints,
      );
      coverage = mergeCoverage(coverage, priorTurn, 1);
    }

    if (isTrivialOrEmptyExplanation(sample.explanation)) {
      const res = scoreExam(topic.questions, coverage);
      const ok = res.score === sample.expectedScore;
      if (ok) exactMatches += 1;
      console.log(
        `[${ok ? "PASS" : "FAIL"}] #${sample.id} ${sample.label}: got ${res.score}/5, expected ${sample.expectedScore}/5 (short-circuited)`,
      );
      continue;
    }

    const data = await callSarvamChatJson({
      schemaName: "coverage_evaluation",
      zodSchema: ModelCoverageResponseSchema,
      temperature: 1.0,
      maxTokens: 4500,
      reasoningEffort: "low",
      timeoutMs: 40000,
      messages: [
        {
          role: "system",
          content: COVERAGE_SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: buildCoverageUserPrompt(topic.title, topic.keyPoints, sample.explanation),
        },
      ],
    });

    const turn = enforceQuotesOnTurn(data.evaluations, sample.explanation, topic.keyPoints);
    coverage = mergeCoverage(coverage, turn, sample.priorExplanation ? 2 : 1);
    const res = scoreExam(topic.questions, coverage);
    const ok = res.score === sample.expectedScore;
    if (ok) exactMatches += 1;
    console.log(
      `[${ok ? "PASS" : "FAIL"}] #${sample.id} ${sample.label}: got ${res.score}/5, expected ${sample.expectedScore}/5`,
    );

    if (!ok) {
      for (const ev of turn) {
        const raw = data.evaluations.find((r) => r.pointId === ev.pointId);
        if (raw?.status !== "missing" || ev.status !== "missing") {
          console.log(
            `   -> ${ev.pointId} raw=${raw?.status} final=${ev.status} rejected=${Boolean(ev.quoteRejected)} quote=${JSON.stringify(raw?.quote)} reason=${raw?.reason}`,
          );
        }
      }
    }
  }

  console.log(`\nSummary: ${exactMatches} / ${EVAL_SAMPLES.length} matched expected score exactly.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
