"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, Loader2, Mic, Square } from "lucide-react";
import { formatOpeningChit, getLanguageConfig } from "@/lib/languages";
import {
  applyMisconceptionOutcome,
  countCoverage,
  shouldTriggerMisconceptionChallenge,
} from "@/lib/scoring";
import { playPaperRustle } from "@/lib/soundEffects";
import { getLocalizedMisconceptionStatement } from "@/lib/topics";
import type {
  LanguageCode,
  MisconceptionSessionState,
  MisconceptionVerdict,
  PointEvaluation,
  SessionRecord,
  Topic,
} from "@/lib/types";
import { type BackbencherMood, ReactingBackbencher } from "./BackbencherSvg";
import { VoicePlayButton } from "./VoicePlayButton";

const MAX_RECORD_SECONDS = 30;
const MAX_EXPLANATION_CHARS = 3000;

interface TeachViewProps {
  topic: Topic;
  session: SessionRecord;
  language: LanguageCode;
  muted: boolean;
  onBack: () => void;
  onUpdateSession: (updated: SessionRecord) => void;
  onRunExam: () => Promise<void>;
  runningExam: boolean;
  examError: string | null;
}

function getSupportedMimeType(): string | undefined {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return undefined;
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

export function TeachView({
  topic,
  session,
  language,
  muted,
  onBack,
  onUpdateSession,
  onRunExam,
  runningExam,
  examError,
}: TeachViewProps) {
  const [explanation, setExplanation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MAX_RECORD_SECONDS);
  const [showHistory, setShowHistory] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const langConfig = getLanguageConfig(language);
  const counts = countCoverage(topic.keyPoints, session.coverage);
  const latestTurn = session.turns.length > 0 ? session.turns[session.turns.length - 1] : null;
  const misconception = !topic.isCustom ? topic.misconception : undefined;
  const activeChallenge = Boolean(
    misconception &&
      session.misconceptionState &&
      (session.misconceptionState.status === "pending" ||
        session.misconceptionState.status === "asked_why"),
  );
  const localizedStatement = misconception
    ? getLocalizedMisconceptionStatement(misconception, language)
    : "";
  const activeDoubt = activeChallenge
    ? session.misconceptionState?.status === "asked_why"
      ? langConfig.misconceptionButWhy
      : localizedStatement
    : latestTurn?.doubt ?? formatOpeningChit(language, topic.title);
  const allCovered = counts.coveredCount === topic.keyPoints.length;
  const prevCoveredCount =
    session.turns.length >= 2 ? session.turns[session.turns.length - 2].coveredCount : 0;
  const turnDelta = latestTurn ? latestTurn.coveredCount - prevCoveredCount : 0;

  // Determine live student reaction mood
  let mood: BackbencherMood = "idle";
  if (isRecording || isTranscribing) {
    mood = "listening";
  } else if (activeChallenge) {
    mood = "confused";
  } else if (allCovered) {
    mood = "excited";
  } else if (latestTurn) {
    const prevCount =
      session.turns.length >= 2 ? session.turns[session.turns.length - 2].coveredCount : 0;
    if (counts.wrongCount > 0) {
      mood = "confused";
    } else if (counts.coveredCount > prevCount && counts.coveredCount >= 5) {
      mood = "excited";
    } else {
      mood = "confused";
    }
  }

  const lastChitKeyRef = useRef<string>("");
  const currentChitKey = `chit-${session.misconceptionState?.status ?? "normal"}-${session.turns.length}`;

  useEffect(() => {
    if (session.turns.length === 0) {
      lastChitKeyRef.current = currentChitKey;
      return;
    }
    if (lastChitKeyRef.current !== currentChitKey) {
      lastChitKeyRef.current = currentChitKey;
      playPaperRustle(muted);
    }
  }, [currentChitKey, session.turns.length, muted]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  function cleanupStream() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
    setIsRecording(false);
    setSecondsLeft(MAX_RECORD_SECONDS);
  }

  async function transcribeAudio(blob: Blob) {
    if (blob.size === 0) {
      setError("The recording was empty. Try speaking closer to the mic or write below.");
      return;
    }

    setIsTranscribing(true);
    setVoiceStatus("Transcribing with Saaras v4…");
    setError(null);

    try {
      const formData = new FormData();
      const ext = blob.type.includes("mp4") ? "mp4" : blob.type.includes("ogg") ? "ogg" : "webm";
      formData.append("file", blob, `explanation.${ext}`);
      formData.append("language_code", language);
      if (topic.keyterms.length > 0) {
        formData.append("keyterms", JSON.stringify(topic.keyterms));
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);
      let response: Response;
      try {
        response = await fetch("/api/stt", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      const data = (await response.json()) as { transcript?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Voice transcription failed. You can write in the notebook below.");
        return;
      }

      const text = (data.transcript ?? "").trim();
      if (!text) {
        setError("Couldn't hear speech in that clip. Try recording again or type below.");
        return;
      }

      setExplanation((prev) => {
        const combined = prev.trim() ? `${prev.trim()} ${text}` : text;
        return combined.slice(0, MAX_EXPLANATION_CHARS);
      });
      setVoiceStatus("Transcript added — edit anything in the notebook before sending.");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Transcription timed out on a slow network. Try a shorter clip or write below.");
      } else {
        setError("Could not upload your recording. Check your connection or write below.");
      }
    } finally {
      setIsTranscribing(false);
    }
  }

  async function startRecording() {
    setError(null);
    setVoiceStatus(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Voice recording isn't supported in this browser. Write in the notebook below.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = getSupportedMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const rawType = recorder.mimeType || mimeType || "audio/webm";
        const cleanMime = rawType.split(";")[0].trim().toLowerCase() || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: cleanMime });
        chunksRef.current = [];
        cleanupStream();
        void transcribeAudio(blob);
      };

      recorder.onerror = () => {
        cleanupStream();
        setError("Recording stopped unexpectedly. Try again or write below.");
      };

      recorder.start();
      setIsRecording(true);
      setSecondsLeft(MAX_RECORD_SECONDS);

      let remaining = MAX_RECORD_SECONDS;
      timerRef.current = setInterval(() => {
        remaining -= 1;
        setSecondsLeft(remaining);
        if (remaining <= 0) {
          setVoiceStatus("Hit 30s limit — transcribing your clip…");
          if (recorderRef.current && recorderRef.current.state !== "inactive") {
            recorderRef.current.stop();
          }
        }
      }, 1000);
    } catch (err) {
      cleanupStream();
      if (
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")
      ) {
        setError(
          "Microphone access was denied. Enable mic permission in browser settings, or write below.",
        );
      } else if (err instanceof DOMException && err.name === "NotFoundError") {
        setError("No microphone found on this device. Write in the notebook below.");
      } else {
        setError("Could not start the microphone. Write in the notebook below.");
      }
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else {
      cleanupStream();
    }
  }

  async function handleSubmitExplanation() {
    if (submitting || isRecording || isTranscribing) return;
    setError(null);
    setVoiceStatus(null);
    setSubmitting(true);

    const nextTurnNumber = session.turns.length + 1;
    const trimmed = explanation.trim();

    // If the "Wait, I think it's the opposite?" misconception challenge is active,
    // route the student's reply to /api/misconception instead of /api/evaluate.
    if (activeChallenge && misconception && session.misconceptionState) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 35000);
        let response: Response;
        try {
          response = await fetch("/api/misconception", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              statement: misconception.statement,
              correctIdea: misconception.correctIdea,
              reply: trimmed,
              language,
              sessionId: session.id,
            }),
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timeout);
        }

        const data = (await response.json()) as {
          verdict?: MisconceptionVerdict;
          quote?: string;
          error?: string;
        };

        if (!response.ok || !data.verdict) {
          setError(data.error ?? "Could not check your reply. Please try again.");
          return;
        }

        const now = new Date().toISOString();
        const { nextCoverage, nextState, askButWhy } = applyMisconceptionOutcome(
          session.coverage,
          session.misconceptionState,
          data.verdict,
          data.quote ?? "",
          trimmed,
          nextTurnNumber,
          now,
        );

        const nextCounts = countCoverage(topic.keyPoints, nextCoverage);
        const reactionText = askButWhy
          ? langConfig.misconceptionButWhy
          : data.verdict === "corrected"
            ? langConfig.misconceptionCaughtReaction
            : data.verdict === "accepted"
              ? langConfig.misconceptionFellReaction
              : langConfig.misconceptionUnclearMoveOn;

        const updatedSession: SessionRecord = {
          ...session,
          language,
          coverage: nextCoverage,
          misconceptionState: nextState,
          turns: [
            ...session.turns,
            {
              turnNumber: nextTurnNumber,
              explanation: trimmed || "(empty reply)",
              doubt: reactionText,
              turnEvaluations: [],
              coveredCount: nextCounts.coveredCount,
              wrongCount: nextCounts.wrongCount,
              missingCount: nextCounts.missingCount,
              createdAt: now,
            },
          ],
          updatedAt: now,
        };

        onUpdateSession(updatedSession);
        setExplanation("");
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          setError("Checking your reply took too long. Please retry in a moment.");
        } else {
          setError("Network error while checking your reply. Please check your connection.");
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 35000);
      let response: Response;
      try {
        response = await fetch("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topicTitle: topic.title,
            keyPoints: topic.keyPoints,
            explanation: trimmed,
            previousCoverage: session.coverage,
            language,
            turnNumber: nextTurnNumber,
            sessionId: session.id,
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      const data = (await response.json()) as {
        turnEvaluations?: PointEvaluation[];
        mergedCoverage?: SessionRecord["coverage"];
        doubt?: string;
        coveredCount?: number;
        wrongCount?: number;
        missingCount?: number;
        error?: string;
      };

      if (!response.ok || !data.mergedCoverage || !data.turnEvaluations) {
        setError(data.error ?? "Could not check your explanation. Please try again.");
        return;
      }

      const now = new Date().toISOString();
      const shouldTriggerChallenge = shouldTriggerMisconceptionChallenge({
        hasMisconception: Boolean(misconception),
        alreadyTriggered: Boolean(session.misconceptionState),
        coveredCount: data.coveredCount ?? 0,
        wrongCount: data.wrongCount ?? 0,
      });
      const nextMisconceptionState: MisconceptionSessionState | undefined =
        shouldTriggerChallenge && misconception
          ? {
              misconceptionId: misconception.id,
              linkedPointId: misconception.linkedPointId,
              status: "pending",
            }
          : session.misconceptionState;
      const turnDoubt =
        shouldTriggerChallenge && misconception
          ? getLocalizedMisconceptionStatement(misconception, language)
          : data.doubt ?? langConfig.emptyInputDoubt;

      const updatedSession: SessionRecord = {
        ...session,
        language,
        coverage: data.mergedCoverage,
        misconceptionState: nextMisconceptionState,
        turns: [
          ...session.turns,
          {
            turnNumber: nextTurnNumber,
            explanation: trimmed || "(empty explanation)",
            doubt: turnDoubt,
            turnEvaluations: data.turnEvaluations,
            coveredCount: data.coveredCount ?? 0,
            wrongCount: data.wrongCount ?? 0,
            missingCount: data.missingCount ?? topic.keyPoints.length,
            createdAt: now,
          },
        ],
        updatedAt: now,
      };

      onUpdateSession(updatedSession);
      setExplanation("");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Checking your explanation took too long. Please retry in a moment.");
      } else {
        setError("Network error while sending your explanation. Please check your connection.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const displayError = error ?? examError;
  const moodLabel =
    mood === "listening"
      ? "Listening closely…"
      : mood === "excited"
        ? "Whoa, I get it!"
        : mood === "confused"
          ? "Still confused…"
          : "Ready to learn";

  return (
    <div className="chalkboard-surface min-h-[calc(100vh-3.5rem)] w-full pb-14">
      <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Top bar: Back + concept tally */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#F7F5E9]/25 px-3 py-1.5 font-body text-[14px] font-bold text-[#F7F5E9] transition-colors hover:border-[#FFD84D] hover:text-[#FFD84D]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
            Notebooks
          </button>

          <div className="flex items-center gap-2 font-body text-[13px] font-bold">
            <span className="rounded-md bg-[#FFD84D] px-2.5 py-1 text-[#1F2421]">
              {counts.coveredCount} / {topic.keyPoints.length} clicked
            </span>
            {counts.wrongCount > 0 && (
              <span className="rounded-md bg-[#E5383B] px-2.5 py-1 text-[#FFFDF4]">
                {counts.wrongCount} wrong
              </span>
            )}
          </div>
        </div>

        {/* Reacting student header band */}
        <div className="mt-5 flex items-center gap-3 sm:gap-5">
          <ReactingBackbencher mood={mood} />
          <div className="min-w-0 flex-1">
            <p className="font-body text-[12px] font-extrabold tracking-[0.06em] text-[#FFD84D] uppercase">
              {moodLabel}
            </p>
            <h1 className="truncate font-chalk text-[34px] leading-[1.08] text-[#F7F5E9] sm:text-[44px]">
              {topic.title}
            </h1>
            <p className="mt-1 font-body text-[13px] font-semibold text-[#F7F5E9]/80">
              Speak or write in {langConfig.name}. Code verifies every quote.
            </p>

            {/* 8-segment chalk progress bar (counts grouped, never spoils order/labels) */}
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <div
                role="progressbar"
                aria-label="Key ideas covered"
                aria-valuemin={0}
                aria-valuemax={topic.keyPoints.length}
                aria-valuenow={counts.coveredCount}
                className="flex flex-1 max-w-[240px] items-center gap-1.5"
              >
                {Array.from({ length: topic.keyPoints.length }, (_, idx) => {
                  const colorClass =
                    idx < counts.coveredCount
                      ? "bg-[#FFD84D]"
                      : idx < counts.coveredCount + counts.wrongCount
                        ? "bg-[#E5383B]"
                        : "bg-[#F7F5E9]/20";
                  return (
                    <span
                      key={idx}
                      className={`h-2 flex-1 rounded-full transition-colors duration-300 ${colorClass}`}
                    />
                  );
                })}
              </div>

              {latestTurn && turnDelta > 0 && (
                <span className="rounded-full bg-[#FFD84D]/20 px-2.5 py-0.5 font-body text-[11px] font-extrabold text-[#FFD84D]">
                  +{turnDelta} idea{turnDelta === 1 ? "" : "s"} clicked!
                </span>
              )}
              {latestTurn && turnDelta < 0 && (
                <span className="rounded-full bg-[#E5383B]/25 px-2.5 py-0.5 font-body text-[11px] font-extrabold text-[#FFD84D]">
                  Credit revoked — clarify mix-up
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 4. Flying crumpled paper chit for the doubt or misconception challenge */}
        <section aria-live="polite" className="mt-6">
          <div
            key={`chit-${session.misconceptionState?.status ?? "normal"}-${session.turns.length}-${activeDoubt.slice(0, 18)}`}
            className={`chit-paper animate-chit-unfold relative rounded-[8px] p-5 sm:p-6 ${
              activeChallenge
                ? "border-2 border-dashed border-[#E5383B]"
                : "border border-[#1F2421]/15"
            }`}
          >
            {/* Tiny tape corner */}
            <span
              aria-hidden="true"
              className={`absolute -top-2.5 right-6 h-5 w-14 rotate-6 rounded-[2px] border border-[#1F2421]/10 ${
                activeChallenge ? "bg-[#E5383B]/85" : "bg-[#FFD84D]/80"
              }`}
            />
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b border-dashed pb-2 ${
                activeChallenge ? "border-[#E5383B]/40" : "border-[#2440B3]/25"
              }`}
            >
              <span className="flex items-center gap-2 font-chalk text-[18px] text-[#E5383B]">
                {activeChallenge && (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 shrink-0 -rotate-6 items-center justify-center rounded-full border-2 border-[#E5383B] bg-[#FFFDF4] font-chalk text-[22px] leading-none text-[#E5383B]"
                  >
                    ?
                  </span>
                )}
                {activeChallenge
                  ? langConfig.misconceptionBadge
                  : `Pssst… back-bench chit (${langConfig.nativeName})`}
              </span>
              <span className="font-body text-[12px] font-bold text-[#525952]">
                {activeChallenge
                  ? session.misconceptionState?.status === "asked_why"
                    ? "Explain why"
                    : "Is this right?"
                  : session.turns.length === 0
                    ? "First doubt"
                    : `Turn ${session.turns.length}`}
              </span>
            </div>

            <p className="mt-3 font-body text-[16px] leading-[1.55] font-bold text-[#1F2421] sm:text-[17px]">
              {activeDoubt}
            </p>

            {activeChallenge && session.misconceptionState?.status === "asked_why" && (
              <p className="mt-2 rounded-md border-l-4 border-[#E5383B] bg-[#E5383B]/[0.06] px-3 py-1.5 font-body text-[13px] font-semibold text-[#525952]">
                “{localizedStatement}”
              </p>
            )}

            <div className="mt-4">
              <VoicePlayButton text={activeDoubt} language={language} muted={muted} />
            </div>
          </div>
        </section>

        {/* Big red record button */}
        <div className="mt-8 flex flex-col items-center">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isTranscribing || submitting || runningExam}
            aria-label={isRecording ? "Stop recording" : "Record voice explanation"}
            className={`flex h-20 w-20 cursor-pointer items-center justify-center rounded-full border-4 border-[#FFFDF4] bg-[#E5383B] text-[#FFFDF4] shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:opacity-55 sm:h-24 sm:w-24 ${
              isRecording ? "animate-record-pulse bg-[#BA2528]" : ""
            }`}
          >
            {isTranscribing ? (
              <Loader2 className="h-9 w-9 animate-spin" strokeWidth={2.2} />
            ) : isRecording ? (
              <Square className="h-8 w-8 fill-current" />
            ) : (
              <Mic className="h-9 w-9" strokeWidth={2.2} />
            )}
          </button>

          <p className="mt-3 text-center font-body text-[14px] font-bold text-[#F7F5E9]">
            {isRecording
              ? `Recording… ${secondsLeft}s left (tap red button to stop)`
              : isTranscribing
                ? "Transcribing your clip…"
                : "Tap the red button to talk (max 30s)"}
          </p>

          {voiceStatus && !isRecording && (
            <p className="mt-1 text-center font-body text-[13px] font-bold text-[#FFD84D]">
              {voiceStatus}
            </p>
          )}
        </div>

        {/* Inline red-pen error callout */}
        {displayError && (
          <div
            role="alert"
            className="mt-5 rounded-[10px] border-2 border-[#E5383B] bg-[#FFFDF4] px-4 py-3 font-body text-[14px] font-bold text-[#E5383B] shadow"
          >
            {displayError}
          </div>
        )}

        {/* 3. Ruled notebook page for transcript / typing */}
        <div className="notebook-paper notebook-paper-margin mt-6 overflow-hidden rounded-[10px] border-2 border-[#1F2421]/15 pt-4 pr-4 pb-3 pl-11 sm:pl-16">
          <label
            htmlFor="explanation-input"
            className="mb-1 block font-chalk text-[20px] text-[#E5383B]"
          >
            Your explanation (edit freely before sending)
          </label>
          <textarea
            id="explanation-input"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value.slice(0, MAX_EXPLANATION_CHARS))}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                void handleSubmitExplanation();
              }
            }}
            rows={5}
            placeholder="Write or speak in English, Kannada, Hindi, Tamil, Telugu, or mixed speech…"
            className="w-full resize-y bg-transparent font-body text-[16px] leading-[30px] font-semibold text-[#2440B3] placeholder:text-[#2440B3]/45 focus:outline-none"
          />
          <div className="mt-1 flex items-center justify-between border-t border-dashed border-[#2440B3]/25 pt-2 font-body text-[12px] font-bold text-[#525952]">
            <span>Keep quotes clear · Ctrl+Enter to send</span>
            <span>
              {explanation.length}/{MAX_EXPLANATION_CHARS}
            </span>
          </div>
        </div>

        {/* Primary actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={handleSubmitExplanation}
            disabled={submitting || isRecording || isTranscribing || runningExam}
            className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-2 border-[#FFFDF4]/25 bg-[#2440B3] px-6 font-body text-[16px] font-extrabold text-[#FFFDF4] shadow-md transition-colors hover:bg-[#1B318D] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting
              ? activeChallenge
                ? "Checking reply…"
                : "Checking quotes…"
              : activeChallenge
                ? "Reply to challenge"
                : "Send explanation"}
          </button>

          <button
            type="button"
            onClick={onRunExam}
            disabled={runningExam || submitting || isRecording || isTranscribing}
            className={`sticky-note inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[8px] px-6 font-chalk text-[23px] leading-none text-[#1F2421] disabled:opacity-60 ${
              allCovered ? "rotate-1 ring-2 ring-[#F7F5E9]" : "-rotate-1"
            }`}
          >
            {runningExam && <Loader2 className="h-4 w-4 animate-spin" />}
            {runningExam ? "Writing test…" : "Take the 5-Q test"}
          </button>
        </div>

        {/* Collapsible previous notebook entries */}
        {session.turns.length > 0 && (
          <section className="mt-10 border-t-2 border-dashed border-[#F7F5E9]/25 pt-5">
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-2 font-chalk text-[22px] text-[#F7F5E9] hover:bg-[#F7F5E9]/10"
            >
              <span>Earlier pages ({session.turns.length})</span>
              {showHistory ? (
                <ChevronUp className="h-5 w-5 text-[#FFD84D]" />
              ) : (
                <ChevronDown className="h-5 w-5 text-[#FFD84D]" />
              )}
            </button>

            {showHistory && (
              <div className="mt-3 space-y-3">
                {[...session.turns].reverse().map((turn) => (
                  <div
                    key={turn.turnNumber}
                    className="notebook-paper rounded-[8px] border border-[#1F2421]/15 p-4 text-[14px]"
                  >
                    <div className="flex items-center justify-between font-body text-[12px] font-extrabold text-[#525952]">
                      <span className="text-[#E5383B]">Page {turn.turnNumber}</span>
                      <span>
                        {turn.coveredCount}/{topic.keyPoints.length} clicked
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap font-body font-semibold text-[#2440B3]">
                      {turn.explanation}
                    </p>
                    <p className="mt-2.5 border-t border-dashed border-[#2440B3]/25 pt-2 font-body font-semibold text-[#1F2421]/80">
                      Chit: {turn.doubt}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
