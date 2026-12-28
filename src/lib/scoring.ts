import type {
  CoverageMap,
  ExamResult,
  KeyPoint,
  MisconceptionSessionState,
  MisconceptionVerdict,
  PointEvaluation,
  PointStatus,
  Question,
  QuestionResult,
} from "./types";

const MIN_QUOTE_NON_WS_CHARS = 4;
const MIN_EXPLANATION_NON_WS_CHARS = 8;

/**
 * Normalizes text for deterministic verbatim quote verification:
 * - Unicode NFC normalization (consistent combining marks for Indic scripts)
 * - Lowercases Latin characters (and case-folds safely)
 * - Collapses any whitespace sequence into a single ASCII space
 * - Trims leading/trailing whitespace
 */
export function normalizeForQuoteMatch(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Strips wrapping quotation marks and trivial leading/trailing punctuation
 * so minor model quote formatting differences don't reject genuine quotes.
 */
function stripWrappingPunctuation(quote: string): string {
  let cleaned = quote.trim();
  const wrappers: Array<[string, string]> = [
    ['"', '"'],
    ["'", "'"],
    ["“", "”"],
    ["‘", "’"],
    ["`", "`"],
  ];

  let changed = true;
  while (changed && cleaned.length >= 2) {
    changed = false;
    for (const [open, close] of wrappers) {
      if (cleaned.startsWith(open) && cleaned.endsWith(close)) {
        cleaned = cleaned.slice(open.length, cleaned.length - close.length).trim();
        changed = true;
      }
    }
  }

  return cleaned.replace(/^[.,!?;:…]+|[.,!?;:…]+$/g, "").trim();
}

/**
 * Code-level anti-hallucination guard:
 * Returns true ONLY if the cleaned, normalized quote is a literal contiguous
 * substring of the normalized student explanation and is at least 4 non-space chars.
 */
export function verifyQuoteInExplanation(quote: string, explanation: string): boolean {
  if (!quote || !explanation) return false;
  const cleanedQuote = stripWrappingPunctuation(quote);
  const nonWsCount = cleanedQuote.replace(/\s+/g, "").length;
  if (nonWsCount < MIN_QUOTE_NON_WS_CHARS) {
    return false;
  }

  const normalizedQuote = normalizeForQuoteMatch(cleanedQuote);
  const normalizedExplanation = normalizeForQuoteMatch(explanation);

  if (!normalizedQuote || !normalizedExplanation) return false;
  return normalizedExplanation.includes(normalizedQuote);
}

/**
 * Returns true for empty, whitespace-only, or ultra-short inputs that cannot
 * meaningfully teach any key point. Short-circuits LLM calls to save credits
 * and guarantee a score of 0.
 */
export function isTrivialOrEmptyExplanation(explanation: string): boolean {
  if (typeof explanation !== "string") return true;
  const compact = explanation.replace(/[\s.,!?;:'"`~_\-()[\]{}]+/g, "");
  return compact.length < MIN_EXPLANATION_NON_WS_CHARS;
}

/**
 * Detects obvious keyboard-mashing gibberish (repeated single chars, pure digits/symbols,
 * or Latin-only strings containing long vowel-less consonant clusters) without ever
 * flagging Indic scripts (Kannada, Hindi, Tamil, Telugu) or normal English/code-mixed prose.
 */
export function isLikelyGibberish(explanation: string): boolean {
  if (typeof explanation !== "string") return true;
  const trimmed = explanation.trim();
  if (!trimmed) return true;

  // Never falsely flag Indic scripts
  if (/[\u0900-\u0DFF]/.test(trimmed)) {
    return false;
  }

  const compact = trimmed.replace(/\s+/g, "");
  // Pure digits / punctuation / symbols with no letters at all
  if (!/[a-zA-Z]/.test(compact)) {
    return true;
  }

  // Repeated single character (e.g., "aaaaaaaaaa", "xxxxxxxx")
  const uniqueChars = new Set(compact.toLowerCase());
  if (compact.length >= 6 && uniqueChars.size <= 2) {
    return true;
  }

  // Check Latin tokens for obvious consonant mashing (e.g., "asdfghjkl", "fghjkl dfghjkl")
  const tokens = trimmed.split(/\s+/).filter((t) => /[a-zA-Z]/.test(t));
  if (tokens.length === 0) return true;

  const isMashToken = (token: string): boolean => {
    const letters = token.toLowerCase().replace(/[^a-z]/g, "");
    if (letters.length < 5) return false;
    const vowels = (letters.match(/[aeiouy]/g) ?? []).length;
    if (vowels === 0) return true;
    // 5+ consecutive consonants inside a short mash word
    if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(letters)) return true;
    return false;
  };

  const mashCount = tokens.filter(isMashToken).length;
  if (mashCount === tokens.length && tokens.every((t) => t.replace(/[^a-zA-Z]/g, "").length >= 5)) {
    return true;
  }

  // Single ultra-long word with low vowel ratio
  if (tokens.length === 1) {
    const letters = tokens[0].toLowerCase().replace(/[^a-z]/g, "");
    if (letters.length >= 10) {
      const vowels = (letters.match(/[aeiouy]/g) ?? []).length;
      if (vowels / letters.length < 0.2) {
        return true;
      }
    }
  }

  return false;
}

export interface RawEvaluationInput {
  pointId: string;
  status: PointStatus;
  quote?: string;
  reason?: string;
}

/**
 * Validates every key point's model evaluation against the literal student text:
 * - Guarantees all topic keyPoints appear in the output (defaults omitted ones to "missing").
 * - Downgrades any "covered" mark whose quote is missing or not verbatim in explanation.
 * - Downgrades any "wrong" mark whose quote is missing or not verbatim in explanation
 *   (so hallucinated quotes can't revoke valid prior credit).
 */
export function enforceQuotesOnTurn(
  rawEvaluations: RawEvaluationInput[],
  explanation: string,
  keyPoints: KeyPoint[],
): PointEvaluation[] {
  const byId = new Map<string, RawEvaluationInput>();
  for (const item of rawEvaluations) {
    if (!byId.has(item.pointId)) {
      byId.set(item.pointId, item);
    }
  }

  return keyPoints.map((kp): PointEvaluation => {
    const raw = byId.get(kp.id);
    if (!raw) {
      return {
        pointId: kp.id,
        status: "missing",
        quote: "",
        reason: "Not evaluated in this explanation.",
      };
    }

    const rawQuote = (raw.quote ?? "").trim();
    const rawReason = (raw.reason ?? "").trim();

    if (raw.status === "missing") {
      return {
        pointId: kp.id,
        status: "missing",
        quote: "",
        reason: rawReason || "Not explained yet.",
      };
    }

    const quoteValid = verifyQuoteInExplanation(rawQuote, explanation);
    if (!quoteValid) {
      return {
        pointId: kp.id,
        status: "missing",
        quote: "",
        reason:
          raw.status === "covered"
            ? "Rejected: cited quote did not appear verbatim in your explanation."
            : "Ignored: could not verify the cited quote in your explanation.",
        quoteRejected: true,
      };
    }

    return {
      pointId: kp.id,
      status: raw.status,
      quote: stripWrappingPunctuation(rawQuote),
      reason:
        rawReason ||
        (raw.status === "covered"
          ? "Clearly explained in your own words."
          : "Contains a misconception on this point."),
    };
  });
}

/**
 * Merges a single turn's verified evaluations into the cumulative coverage map:
 * - Current "covered" -> "covered" (updates quote, reason, turnNumber)
 * - Current "wrong"   -> "wrong" (removes credit even if previously "covered")
 * - Current "missing" -> preserves previous "covered" or "wrong", else "missing"
 */
export function mergeCoverage(
  previousCoverage: CoverageMap,
  turnEvaluations: PointEvaluation[],
  turnNumber: number,
): CoverageMap {
  const merged: CoverageMap = { ...previousCoverage };

  for (const ev of turnEvaluations) {
    const prev = previousCoverage[ev.pointId];
    if (ev.status === "covered") {
      merged[ev.pointId] = {
        status: "covered",
        quote: ev.quote,
        reason: ev.reason,
        turnNumber,
      };
    } else if (ev.status === "wrong") {
      merged[ev.pointId] = {
        status: "wrong",
        quote: ev.quote,
        reason: ev.reason,
        turnNumber,
      };
    } else if (!prev) {
      merged[ev.pointId] = {
        status: "missing",
        quote: "",
        reason: ev.reason || "Not explained yet.",
        turnNumber,
      };
    }
    // If ev.status === "missing" and prev exists, keep prev intact (carry over).
  }

  return merged;
}

export function countCoverage(
  keyPoints: KeyPoint[],
  coverage: CoverageMap,
): { coveredCount: number; wrongCount: number; missingCount: number } {
  let coveredCount = 0;
  let wrongCount = 0;
  let missingCount = 0;

  for (const kp of keyPoints) {
    const status = coverage[kp.id]?.status ?? "missing";
    if (status === "covered") coveredCount += 1;
    else if (status === "wrong") wrongCount += 1;
    else missingCount += 1;
  }

  return { coveredCount, wrongCount, missingCount };
}

/**
 * Deterministic exam scorer. The LLM never sees the questions during grading
 * and never calculates the score.
 * A question is correct iff ALL of its requiredPointIds are marked "covered".
 */
export function scoreExam(
  questions: Question[],
  coverage: CoverageMap,
  takenAt: string = new Date().toISOString(),
): ExamResult {
  const results: QuestionResult[] = questions.map((q) => {
    const coveredPointIds: string[] = [];
    const missingPointIds: string[] = [];
    const wrongPointIds: string[] = [];

    for (const pointId of q.requiredPointIds) {
      const status = coverage[pointId]?.status ?? "missing";
      if (status === "covered") {
        coveredPointIds.push(pointId);
      } else if (status === "wrong") {
        wrongPointIds.push(pointId);
      } else {
        missingPointIds.push(pointId);
      }
    }

    const isCorrect =
      q.requiredPointIds.length > 0 && coveredPointIds.length === q.requiredPointIds.length;

    return {
      questionId: q.id,
      prompt: q.prompt,
      requiredPointIds: [...q.requiredPointIds],
      coveredPointIds,
      missingPointIds,
      wrongPointIds,
      isCorrect,
    };
  });

  const score = results.filter((r) => r.isCorrect).length;

  return {
    score,
    total: questions.length,
    questions: results,
    takenAt,
  };
}

const BARE_NEGATION_SET = new Set([
  "no",
  "nope",
  "nah",
  "never",
  "wrong",
  "false",
  "incorrect",
  "not right",
  "thats wrong",
  "that's wrong",
  "that is wrong",
  "no its not",
  "no it's not",
  "it is wrong",
  "its wrong",
  "it's wrong",
  "not true",
  "nahi",
  "nahin",
  "galat",
  "galat hai",
  "illa",
  "illaa",
  "tappu",
  "thappu",
  "ledu",
  "kaadu",
]);

/**
 * Returns true if a misconception reply is empty, whitespace-only, or just a bare
 * negation/rejection (like "no", "wrong", "nahi") with no explanation of why.
 * Used to short-circuit and guarantee bare rejections are judged "unclear".
 */
export function isBareNegationOrEmpty(reply: string): boolean {
  if (typeof reply !== "string") return true;
  const normalized = reply
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.,!?;:~`"“”‘’()[\]{}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized || normalized.replace(/\s+/g, "").length < 2) {
    return true;
  }

  if (BARE_NEGATION_SET.has(normalized)) {
    return true;
  }

  // Catch bare repeated negations like "no no", "no wrong", "nope false"
  const tokens = normalized.split(" ");
  if (
    tokens.length <= 2 &&
    tokens.every((tok) =>
      [
        "no",
        "nope",
        "nah",
        "wrong",
        "false",
        "incorrect",
        "nahi",
        "galat",
        "illa",
        "illaa",
        "tappu",
        "thappu",
        "ledu",
        "kaadu",
        "not",
        "really",
        "it",
        "is",
        "thats",
        "that's",
        "bro",
        "yaar",
      ].includes(tok),
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Code-level guard for the "Wait, I think it's the opposite?" verdict:
 * - Bare negations or empty replies can NEVER be "corrected".
 * - "corrected" REQUIRES a verbatim quote from `reply` (>= 4 non-space chars).
 * - "accepted" rejects fabricated quotes that are not substrings of `reply`.
 */
export function enforceMisconceptionVerdict(
  rawVerdict: MisconceptionVerdict,
  rawQuote: string,
  reply: string,
): { verdict: MisconceptionVerdict; quote: string; quoteRejected: boolean } {
  const cleanedRawQuote = (rawQuote ?? "").trim();

  if (!reply || !reply.trim()) {
    return { verdict: "unclear", quote: "", quoteRejected: false };
  }

  if (rawVerdict === "corrected") {
    if (isBareNegationOrEmpty(reply)) {
      return { verdict: "unclear", quote: "", quoteRejected: false };
    }
    if (!verifyQuoteInExplanation(cleanedRawQuote, reply)) {
      return { verdict: "unclear", quote: "", quoteRejected: true };
    }
    return {
      verdict: "corrected",
      quote: stripWrappingPunctuation(cleanedRawQuote),
      quoteRejected: false,
    };
  }

  if (rawVerdict === "accepted") {
    const normalizedQuote = normalizeForQuoteMatch(stripWrappingPunctuation(cleanedRawQuote));
    const normalizedReply = normalizeForQuoteMatch(reply);
    const shortValid =
      normalizedQuote.length >= 2 && normalizedReply.includes(normalizedQuote);

    if (cleanedRawQuote.length > 0 && !verifyQuoteInExplanation(cleanedRawQuote, reply) && !shortValid) {
      return { verdict: "unclear", quote: "", quoteRejected: true };
    }
    return {
      verdict: "accepted",
      quote: stripWrappingPunctuation(cleanedRawQuote) || reply.trim().slice(0, 120),
      quoteRejected: false,
    };
  }

  return { verdict: "unclear", quote: "", quoteRejected: false };
}

/**
 * Deterministic state + coverage update after judging a misconception reply:
 * - corrected: marks linkedPointId as "covered", resolves challenge.
 * - accepted:  marks linkedPointId as "wrong" (removes credit if previously covered!), resolves.
 * - unclear:   leaves coverage UNCHANGED. Asks "But why?" once (pending -> asked_why),
 *              then resolves on the second unclear reply.
 */
export function applyMisconceptionOutcome(
  coverage: CoverageMap,
  state: MisconceptionSessionState,
  verdict: MisconceptionVerdict,
  quote: string,
  reply: string,
  turnNumber: number,
  now: string = new Date().toISOString(),
): {
  nextCoverage: CoverageMap;
  nextState: MisconceptionSessionState;
  askButWhy: boolean;
} {
  const nextCoverage: CoverageMap = { ...coverage };

  if (verdict === "corrected") {
    nextCoverage[state.linkedPointId] = {
      status: "covered",
      quote,
      reason: "Caught and explained the Backbencher's misconception.",
      turnNumber,
    };
    return {
      nextCoverage,
      nextState: {
        ...state,
        status: "resolved",
        finalVerdict: "corrected",
        quote,
        reply,
        resolvedAt: now,
      },
      askButWhy: false,
    };
  }

  if (verdict === "accepted") {
    nextCoverage[state.linkedPointId] = {
      status: "wrong",
      quote,
      reason: "Agreed with the Backbencher's misconception.",
      turnNumber,
    };
    return {
      nextCoverage,
      nextState: {
        ...state,
        status: "resolved",
        finalVerdict: "accepted",
        quote,
        reply,
        resolvedAt: now,
      },
      askButWhy: false,
    };
  }

  // Unclear: leave linkedPointId completely unchanged
  if (state.status === "pending") {
    return {
      nextCoverage,
      nextState: {
        ...state,
        status: "asked_why",
        reply,
      },
      askButWhy: true,
    };
  }

  return {
    nextCoverage,
    nextState: {
      ...state,
      status: "resolved",
      finalVerdict: "unclear",
      reply,
      resolvedAt: now,
    },
    askButWhy: false,
  };
}

/**
 * Fires the "Wait, I think it's the opposite?" misconception challenge once per session,
 * strictly after the student has given at least one real explanation (coveredCount + wrongCount > 0).
 * Random letters, empty inputs, and off-topic replies (0 covered, 0 wrong) keep showing the normal doubt.
 */
export function shouldTriggerMisconceptionChallenge(params: {
  hasMisconception: boolean;
  alreadyTriggered: boolean;
  coveredCount: number;
  wrongCount: number;
}): boolean {
  if (!params.hasMisconception || params.alreadyTriggered) {
    return false;
  }
  return params.coveredCount + params.wrongCount > 0;
}
