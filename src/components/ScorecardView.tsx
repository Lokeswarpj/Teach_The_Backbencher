"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Download, Languages, RotateCcw, Share2, X } from "lucide-react";
import { getLanguageConfig } from "@/lib/languages";
import {
  drawScorecardToCanvas,
  renderScorecardPng,
  shareOrDownloadScorecard,
} from "@/lib/scorecardCanvas";
import { playStampThud, playTopperChime } from "@/lib/soundEffects";
import { getLocalizedMisconceptionCorrectIdea } from "@/lib/topics";
import type {
  ExamResult,
  LanguageCode,
  MisconceptionSessionState,
  Topic,
} from "@/lib/types";
import { VoicePlayButton } from "./VoicePlayButton";

interface ScorecardViewProps {
  topic: Topic;
  examResult: ExamResult;
  previousScore: number | null;
  language: LanguageCode;
  muted: boolean;
  misconceptionState?: MisconceptionSessionState;
  onTeachAgain: () => void;
  onStartFresh: () => void;
  onGoHome: () => void;
}

const translationCache = new Map<string, string>();

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => {
  const colors = ["#FFD84D", "#E5383B", "#2440B3", "#F7F5E9", "#4ADE80"];
  return {
    id: i,
    left: `${(i * 3.7 + 2) % 98}%`,
    color: colors[i % colors.length],
    drift: `${((i % 2 === 0 ? 1 : -1) * (18 + (i * 11) % 45))}px`,
    delay: `${(i % 9) * 0.14}s`,
    dur: `${2.3 + (i % 5) * 0.35}s`,
    width: i % 3 === 0 ? 12 : 8,
    height: i % 2 === 0 ? 16 : 9,
  };
});

function RedPenTick({ delayMs }: { delayMs: number }) {
  return (
    <svg
      viewBox="0 0 44 40"
      className="h-9 w-10 shrink-0 overflow-visible sm:h-10 sm:w-11"
      aria-hidden="true"
    >
      <path
        d="M6 21 L17 32 L38 7"
        fill="none"
        stroke="#E5383B"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-pen-draw"
        style={
          {
            "--dash-len": 60,
            animationDelay: `${delayMs}ms`,
          } as React.CSSProperties
        }
      />
    </svg>
  );
}

function RedPenCross({ delayMs }: { delayMs: number }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className="h-9 w-9 shrink-0 overflow-visible sm:h-10 sm:w-10"
      aria-hidden="true"
    >
      <path
        d="M8 8 L32 32"
        fill="none"
        stroke="#E5383B"
        strokeWidth="5"
        strokeLinecap="round"
        className="animate-pen-draw"
        style={
          {
            "--dash-len": 40,
            animationDelay: `${delayMs}ms`,
          } as React.CSSProperties
        }
      />
      <path
        d="M32 8 L8 32"
        fill="none"
        stroke="#E5383B"
        strokeWidth="5"
        strokeLinecap="round"
        className="animate-pen-draw"
        style={
          {
            "--dash-len": 40,
            animationDelay: `${delayMs + 180}ms`,
          } as React.CSSProperties
        }
      />
    </svg>
  );
}

function getStampDetails(score: number, total: number): {
  label: string;
  color: string;
  bg: string;
} {
  if (score === total) {
    return {
      label: "TOPPER",
      color: "#1A7F37",
      bg: "rgba(26, 127, 55, 0.08)",
    };
  }
  if (score >= Math.ceil(total * 0.6)) {
    return {
      label: "PASS",
      color: "#2440B3",
      bg: "rgba(36, 64, 179, 0.08)",
    };
  }
  return {
    label: "SEE ME AFTER CLASS",
    color: "#E5383B",
    bg: "rgba(229, 56, 59, 0.08)",
  };
}

export function ScorecardView({
  topic,
  examResult,
  previousScore,
  language,
  muted,
  misconceptionState,
  onTeachAgain,
  onStartFresh,
  onGoHome,
}: ScorecardViewProps) {
  const [displayedScore, setDisplayedScore] = useState<number>(() =>
    previousScore !== null ? previousScore : examResult.score,
  );
  const [shareOpen, setShareOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState(false);
  const [showOriginalEnglish, setShowOriginalEnglish] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const langConfig = getLanguageConfig(language);
  const keyPointMap = useMemo(
    () => new Map(topic.keyPoints.map((kp) => [kp.id, kp])),
    [topic.keyPoints],
  );

  // Collect strings on the exam sheet that should be localized via Mayura Translate
  const stringsToTranslate = useMemo(() => {
    const items = new Set<string>();
    for (const qRes of examResult.questions) {
      items.add(qRes.prompt);
      for (const id of [...qRes.wrongPointIds, ...qRes.missingPointIds]) {
        const kp = keyPointMap.get(id);
        if (kp) {
          items.add(kp.label);
          items.add(kp.description);
        }
      }
    }
    return Array.from(items).filter((s) => s.trim().length > 0 && s.length <= 1000);
  }, [examResult.questions, keyPointMap]);

  useEffect(() => {
    if (language === "en-IN" || stringsToTranslate.length === 0) {
      return;
    }

    let cancelled = false;
    const initialFromCache: Record<string, string> = {};
    const missing: string[] = [];

    for (const str of stringsToTranslate) {
      const cached = translationCache.get(`${language}::${str}`);
      if (cached) {
        initialFromCache[str] = cached;
      } else {
        missing.push(str);
      }
    }

    if (Object.keys(initialFromCache).length > 0) {
      requestAnimationFrame(() => {
        if (!cancelled) {
          setTranslatedMap((prev) => ({ ...prev, ...initialFromCache }));
        }
      });
    }

    if (missing.length === 0) return;

    const timer = setTimeout(async () => {
      if (cancelled) return;
      setTranslating(true);
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            texts: missing.slice(0, 30),
            source_language_code: "en-IN",
            target_language_code: language,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { translations?: string[] };
        if (!Array.isArray(data.translations)) return;

        const nextEntries: Record<string, string> = {};
        missing.slice(0, 30).forEach((orig, idx) => {
          const translated = data.translations?.[idx];
          if (translated && translated.trim()) {
            translationCache.set(`${language}::${orig}`, translated);
            nextEntries[orig] = translated;
          }
        });
        if (!cancelled && Object.keys(nextEntries).length > 0) {
          setTranslatedMap((prev) => ({ ...prev, ...nextEntries }));
        }
      } catch {
        // Silently keep English strings if translation fails
      } finally {
        if (!cancelled) setTranslating(false);
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [language, stringsToTranslate]);

  const tx = (text: string): string => {
    if (language === "en-IN" || showOriginalEnglish) return text;
    return translationCache.get(`${language}::${text}`) ?? translatedMap[text] ?? text;
  };
  const misconception = !topic.isCustom ? topic.misconception : undefined;
  const misconceptionVerdict = misconceptionState?.finalVerdict;
  const showMisconceptionLine = Boolean(
    misconception &&
      (misconceptionVerdict === "corrected" || misconceptionVerdict === "accepted"),
  );

  const isTopper = examResult.score === examResult.total;
  const stamp = getStampDetails(examResult.score, examResult.total);

  // Stagger timings (in ms): answers -> red pen ticks/crosses -> circle score -> stamp slam
  const perQuestionDelay = 300;
  const scoreCircleDelay = examResult.questions.length * perQuestionDelay + 350;
  const stampSlamDelay = scoreCircleDelay + 480;

  // Score count-up animation after a retest (respects prefers-reduced-motion)
  useEffect(() => {
    const startVal = previousScore !== null ? previousScore : 0;
    const endVal = examResult.score;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const durationMs = 700;
    const startTime = performance.now();
    let frameId = 0;

    if (prefersReducedMotion || startVal === endVal) {
      frameId = requestAnimationFrame(() => setDisplayedScore(endVal));
      return () => cancelAnimationFrame(frameId);
    }

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayedScore(current);
      if (t < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [examResult.score, previousScore]);

  // Play rubber-stamp thud when stamp slams (plus topper chime strictly on 5/5)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (muted || prefersReducedMotion) return;

    const thudTimer = setTimeout(() => {
      playStampThud(false);
    }, stampSlamDelay + 90);

    const chimeTimer = isTopper
      ? setTimeout(() => {
          playTopperChime(false);
        }, stampSlamDelay + 310)
      : null;

    return () => {
      clearTimeout(thudTimer);
      if (chimeTimer) clearTimeout(chimeTimer);
    };
  }, [examResult.takenAt, isTopper, muted, stampSlamDelay]);

  useEffect(() => {
    if (shareOpen && previewCanvasRef.current) {
      drawScorecardToCanvas(previewCanvasRef.current, {
        topicTitle: topic.title,
        score: examResult.score,
        total: examResult.total,
        previousScore,
      });
    }
  }, [shareOpen, topic.title, examResult.score, examResult.total, previousScore]);

  async function handleShareOrDownload() {
    setExporting(true);
    setShareFeedback(null);
    try {
      const blob = await renderScorecardPng({
        topicTitle: topic.title,
        score: examResult.score,
        total: examResult.total,
        previousScore,
      });
      const result = await shareOrDownloadScorecard(blob, topic.title);
      setShareFeedback(result === "shared" ? "Scorecard shared." : "PNG downloaded.");
    } catch {
      setShareFeedback("Could not generate scorecard PNG on this device.");
    } finally {
      setExporting(false);
    }
  }

  const improved = previousScore !== null && examResult.score > previousScore;
  const dateLabel = new Date(examResult.takenAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="chalkboard-surface relative min-h-[calc(100vh-3.5rem)] w-full overflow-x-clip px-3 py-8 sm:px-6 sm:py-12">
      {/* Confetti strictly for 5/5 TOPPER */}
      {isTopper && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden"
        >
          {CONFETTI_PIECES.map((p) => (
            <span
              key={p.id}
              className="animate-confetti absolute top-0 rounded-[2px]"
              style={
                {
                  left: p.left,
                  width: `${p.width}px`,
                  height: `${p.height}px`,
                  backgroundColor: p.color,
                  "--drift": p.drift,
                  "--delay": p.delay,
                  "--dur": p.dur,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="mx-auto max-w-3xl">
        {/* 5 & 6. Indian college Exam Sheet */}
        <article className="notebook-paper notebook-paper-margin relative overflow-hidden rounded-[10px] border-2 border-[#1F2421]/20 pt-6 pr-4 pb-8 pl-11 sm:pt-8 sm:pr-8 sm:pl-16">
          {/* Double red exam header */}
          <header className="flex flex-col gap-4 border-b-2 border-[#E5383B] pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="font-body text-[11px] font-extrabold tracking-[0.12em] text-[#E5383B] uppercase">
                Class Test · Answer Sheet
              </p>
              <h1 className="mt-1 font-chalk text-[32px] leading-[1.08] text-[#1F2421] sm:text-[42px]">
                {topic.title}
              </h1>
              <p className="mt-1 font-body text-[13px] font-bold text-[#525952]">
                Date: {dateLabel} · Written by Backbencher (from your teaching only)
              </p>
              {language !== "en-IN" && (
                <button
                  type="button"
                  onClick={() => setShowOriginalEnglish((prev) => !prev)}
                  className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2440B3]/30 bg-[#2440B3]/[0.06] px-3 py-1 font-body text-[12px] font-bold text-[#2440B3] transition-colors hover:bg-[#2440B3]/15"
                >
                  <Languages className="h-3.5 w-3.5" strokeWidth={2.2} />
                  {translating
                    ? `Translating to ${langConfig.name}…`
                    : showOriginalEnglish
                      ? `Show ${langConfig.nativeName} (Mayura)`
                      : "Show English"}
                </button>
              )}
            </div>

            {/* Top-right red-pen circled score box */}
            <div className="flex shrink-0 items-center gap-4 self-start">
              <div className="relative flex h-[92px] w-[108px] flex-col items-center justify-center">
                <span className="font-body text-[10px] font-extrabold tracking-[0.08em] text-[#E5383B] uppercase">
                  Marks
                </span>
                <div
                  aria-label={`Score ${examResult.score} out of ${examResult.total}`}
                  className="font-chalk text-[44px] leading-none text-[#E5383B] tabular-nums"
                >
                  {displayedScore}/{examResult.total}
                </div>
                {/* Animated hand-drawn red circle */}
                <svg
                  viewBox="0 0 116 96"
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                  aria-hidden="true"
                >
                  <path
                    d="M58 6 C96 4, 113 24, 110 49 C107 78, 84 91, 56 90 C22 89, 5 73, 7 46 C9 20, 31 8, 63 9"
                    fill="none"
                    stroke="#E5383B"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    className="animate-pen-draw"
                    style={
                      {
                        "--dash-len": 320,
                        animationDelay: `${scoreCircleDelay}ms`,
                      } as React.CSSProperties
                    }
                  />
                </svg>
              </div>
            </div>
          </header>

          {/* Rubber stamp + progression strip */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-[#2440B3]/30 pb-5">
            <div className="space-y-1">
              {previousScore !== null && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2440B3]/30 bg-[#2440B3]/5 px-3 py-1 font-body text-[13px] font-extrabold text-[#1F2421]">
                  <span>Previous {previousScore}/{examResult.total}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#525952]" />
                  <span className={improved ? "text-[#1A7F37]" : "text-[#E5383B]"}>
                    Now {examResult.score}/{examResult.total}
                  </span>
                </div>
              )}
              <p className="font-body text-[14px] font-semibold text-[#525952]">
                {isTopper
                  ? "Full marks! Every single concept reached the last bench."
                  : "A question gets a tick only when all its required points are taught."}
              </p>
            </div>

            {/* Slammed rubber stamp */}
            <div
              className="animate-stamp-slam inline-flex -rotate-6 items-center justify-center rounded-[8px] border-[4px] px-4 py-1.5 text-center font-chalk text-[26px] leading-none tracking-[0.06em] uppercase sm:text-[30px]"
              style={{
                borderColor: stamp.color,
                color: stamp.color,
                backgroundColor: stamp.bg,
                animationDelay: `${stampSlamDelay}ms`,
                boxShadow: `inset 0 0 0 2px ${stamp.color}33`,
              }}
            >
              {stamp.label}
            </div>
          </div>

          {/* Misconception challenge recap line */}
          {showMisconceptionLine && misconception && (
            <div
              className={`mt-5 rounded-[8px] border-l-4 px-4 py-3 font-body text-[14px] ${
                misconceptionVerdict === "corrected"
                  ? "border-[#1A7F37] bg-[#1A7F37]/[0.08] text-[#14532D]"
                  : "border-[#E5383B] bg-[#E5383B]/[0.08] text-[#991B1B]"
              }`}
            >
              <p className="flex items-center gap-2 font-extrabold">
                <span
                  aria-hidden="true"
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 font-chalk text-[14px] leading-none ${
                    misconceptionVerdict === "corrected"
                      ? "border-[#1A7F37] text-[#1A7F37]"
                      : "border-[#E5383B] text-[#E5383B]"
                  }`}
                >
                  ?
                </span>
                {misconceptionVerdict === "corrected"
                  ? langConfig.misconceptionCaughtLabel
                  : langConfig.misconceptionFellLabel}
              </p>
              <p className="mt-1 font-semibold text-[#1F2421]">
                {getLocalizedMisconceptionCorrectIdea(misconception, language)}
              </p>
            </div>
          )}

          {/* 5 Exam Answers appearing in handwriting one by one */}
          <div className="mt-6 space-y-6">
            {examResult.questions.map((qRes, index) => {
              const answerDelay = index * perQuestionDelay;
              const markDelay = answerDelay + 220;
              return (
                <section
                  key={qRes.questionId}
                  className="border-b border-dashed border-[#2440B3]/25 pb-5 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-body text-[12px] font-extrabold text-[#525952]">
                        Q{index + 1}.
                      </p>
                      <h2 className="font-body text-[16px] leading-[1.45] font-extrabold text-[#1F2421]">
                        {tx(qRes.prompt)}
                      </h2>
                    </div>

                    {/* Red-pen tick or cross */}
                    <div className="pt-1" aria-label={qRes.isCorrect ? "Correct" : "Incorrect"}>
                      {qRes.isCorrect ? (
                        <RedPenTick delayMs={markDelay} />
                      ) : (
                        <RedPenCross delayMs={markDelay} />
                      )}
                    </div>
                  </div>

                  {/* Backbencher's handwritten answer in ink blue */}
                  {qRes.backbencherAnswer && (
                    <div className="mt-3">
                      <p
                        className="animate-handwriting font-chalk text-[21px] leading-[1.4] text-[#2440B3] sm:text-[23px]"
                        style={{ animationDelay: `${answerDelay}ms` }}
                      >
                        Ans: {qRes.backbencherAnswer}
                      </p>
                      <div className="mt-2.5">
                        <VoicePlayButton
                          text={qRes.backbencherAnswer}
                          language={language}
                          muted={muted}
                          label="Play answer"
                        />
                      </div>
                    </div>
                  )}

                  {/* Red-pen teacher feedback on missed or wrong points */}
                  {(qRes.missingPointIds.length > 0 || qRes.wrongPointIds.length > 0) && (
                    <div className="mt-3 space-y-2 border-l-4 border-[#E5383B] bg-[#E5383B]/[0.06] py-2 pr-3 pl-3 rounded-r-md">
                      {qRes.wrongPointIds.map((id) => {
                        const kp = keyPointMap.get(id);
                        if (!kp) return null;
                        return (
                          <p key={id} className="font-body text-[13px] font-semibold text-[#B42318]">
                            <strong className="font-extrabold">
                              Mixed up — {tx(kp.label)}:
                            </strong>{" "}
                            {tx(kp.description)}
                          </p>
                        );
                      })}
                      {qRes.missingPointIds.map((id) => {
                        const kp = keyPointMap.get(id);
                        if (!kp) return null;
                        return (
                          <p key={id} className="font-body text-[13px] font-semibold text-[#8A2C12]">
                            <strong className="font-extrabold">
                              Missing — {tx(kp.label)}:
                            </strong>{" "}
                            {tx(kp.description)}
                          </p>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </article>

        {/* Actions below exam sheet */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onTeachAgain}
            className="sticky-note inline-flex h-12 -rotate-1 cursor-pointer items-center justify-center rounded-[8px] px-7 font-chalk text-[24px] leading-none text-[#1F2421]"
          >
            Teach again
          </button>

          <button
            type="button"
            onClick={() => {
              setShareFeedback(null);
              setShareOpen(true);
            }}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-2 border-[#FFFDF4]/30 bg-[#2440B3] px-5 font-body text-[15px] font-extrabold text-[#FFFDF4] hover:bg-[#1B318D]"
          >
            <Share2 className="h-4 w-4" strokeWidth={2.2} />
            Share scorecard
          </button>

          <button
            type="button"
            onClick={onStartFresh}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-[#F7F5E9]/35 px-4 font-body text-[14px] font-bold text-[#F7F5E9] hover:border-[#FFD84D] hover:text-[#FFD84D]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2.2} />
            Start fresh
          </button>
        </div>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={onGoHome}
            className="cursor-pointer font-body text-[14px] font-bold text-[#F7F5E9]/80 underline-offset-4 hover:text-[#FFD84D] hover:underline"
          >
            Back to all notebooks
          </button>
        </div>
      </div>

      {/* Shareable PNG modal */}
      {shareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share scorecard"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="notebook-paper w-full max-w-xl rounded-[14px] border-2 border-[#1F2421]/20 p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-chalk text-[28px] leading-none text-[#2440B3]">
                Share your marks
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close share dialog"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#1F2421] hover:bg-[#1F2421]/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 font-body text-[13px] font-semibold text-[#525952]">
              Only the topic, score, and stamp appear in the image — never your notes or transcript.
            </p>

            <div className="mt-4 overflow-hidden rounded-[10px] border-2 border-[#17483A]/30">
              <canvas
                ref={previewCanvasRef}
                className="block h-auto w-full"
                aria-label={`Scorecard preview for ${topic.title}: ${examResult.score} out of ${examResult.total}`}
              />
            </div>

            {shareFeedback && (
              <p className="mt-3 text-center font-body text-[14px] font-extrabold text-[#1A7F37]">
                {shareFeedback}
              </p>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border-2 border-[#1F2421]/20 px-4 font-body text-[14px] font-bold text-[#1F2421] hover:bg-[#1F2421]/5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleShareOrDownload}
                disabled={exporting}
                className="sticky-note inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 font-chalk text-[20px] leading-none text-[#1F2421] disabled:opacity-60"
              >
                <Download className="h-4 w-4" strokeWidth={2.5} />
                {exporting ? "Preparing…" : "Share / Save PNG"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
