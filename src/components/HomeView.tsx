"use client";

import { Plus, Trash2 } from "lucide-react";
import type { Topic, TopicProgress } from "@/lib/types";
import { PeekingBackbencher } from "./BackbencherSvg";

export interface ResumeSessionInfo {
  sessionId: string;
  topicTitle: string;
  coveredCount: number;
  totalPoints: number;
  latestExamScore: string | null;
}

interface HomeViewProps {
  builtInTopics: Topic[];
  customTopics: Topic[];
  progressMap: Record<string, TopicProgress>;
  resumeInfo?: ResumeSessionInfo | null;
  onResumeSession?: (sessionId: string) => void;
  onStartTopic: (topic: Topic) => void;
  onStartPrimary: () => void;
  onOpenNotesBuilder: () => void;
  onDeleteCustomTopic: (topicId: string) => void;
}

const NOTEBOOK_STYLES = [
  {
    cover: "#2440B3",
    spine: "#182D82",
    tilt: "-rotate-[2.4deg]",
    subjectTag: "ML LAB · SEM 5",
  },
  {
    cover: "#9B2C2C",
    spine: "#6E1D1D",
    tilt: "rotate-[1.8deg]",
    subjectTag: "DBMS · UNIT 3",
  },
  {
    cover: "#2D5E4C",
    spine: "#1C3F33",
    tilt: "-rotate-[1.6deg]",
    subjectTag: "DSA · CH 04",
  },
];

export function HomeView({
  builtInTopics,
  customTopics,
  progressMap,
  resumeInfo,
  onResumeSession,
  onStartTopic,
  onStartPrimary,
  onOpenNotesBuilder,
  onDeleteCustomTopic,
}: HomeViewProps) {
  function scrollToTopics() {
    const el = document.getElementById("topic-notebooks");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    } else {
      onStartPrimary();
    }
  }

  return (
    <div className="w-full">
      {/* 1. Full-screen chalkboard hero */}
      <section className="chalkboard-surface flex min-h-[calc(100vh-3.5rem)] flex-col justify-between overflow-hidden">
        {/* Decorative classroom corner chalk notes */}
        <div className="pointer-events-none mx-auto flex w-full max-w-5xl items-start justify-between px-5 pt-5 font-chalk text-[15px] text-[#F7F5E9]/45 sm:px-8 sm:text-[18px]">
          <span className="-rotate-3">Period 4 · Do Not Sleep</span>
          <span className="rotate-2 text-right">Surprise Test: 5 Marks</span>
        </div>

        {/* Center chalk headline + yellow sticky note CTA */}
        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-5 pt-6 pb-4 text-center sm:px-8">
          <h1 className="font-chalk text-[52px] leading-[1.06] tracking-[0.01em] text-[#F7F5E9] sm:text-[78px] md:text-[90px]">
            <span className="animate-chalk-1 block">Teach it.</span>
            <span className="animate-chalk-2 block text-[#FFD84D]">See if you know it.</span>
          </h1>

          <p className="animate-chalk-fade mt-5 max-w-lg font-body text-[16px] leading-[1.55] font-semibold text-[#F7F5E9]/90 sm:text-[18px]">
            Explain a topic to the sleepiest student on the last bench. They&apos;ll ask doubts,
            then write a 5-question test using only what you taught.
          </p>

          <div className="animate-chalk-fade mt-9 flex flex-col items-center gap-4 sm:flex-row">
            <button
              type="button"
              onClick={onStartPrimary}
              className="sticky-note tape-strip -rotate-2 cursor-pointer rounded-[6px] px-8 py-4 font-chalk text-[28px] leading-none text-[#1F2421] sm:px-10 sm:text-[32px]"
            >
              Start teaching
            </button>

            <button
              type="button"
              onClick={scrollToTopics}
              className="rounded-lg border-2 border-dashed border-[#F7F5E9]/40 px-4 py-2 font-body text-[14px] font-bold text-[#F7F5E9] transition-colors hover:border-[#FFD84D] hover:text-[#FFD84D]"
            >
              Pick a notebook ↓
            </button>
          </div>

          {resumeInfo && onResumeSession && (
            <button
              type="button"
              onClick={() => onResumeSession(resumeInfo.sessionId)}
              className="animate-chalk-fade mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#FFD84D]/55 bg-[#10352A]/85 px-4 py-1.5 font-body text-[13px] font-bold text-[#FFD84D] transition-colors hover:bg-[#FFD84D] hover:text-[#1F2421]"
            >
              <span>
                Resume {resumeInfo.topicTitle} ·{" "}
                {resumeInfo.latestExamScore
                  ? `Score ${resumeInfo.latestExamScore}`
                  : `${resumeInfo.coveredCount}/${resumeInfo.totalPoints} clicked`}
              </span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>

        {/* Student peeking over wooden desk ledge with eyes following cursor */}
        <div className="relative mt-auto w-full">
          <div className="mx-auto max-w-5xl px-4">
            <PeekingBackbencher />
          </div>
          <div className="wood-ledge h-6 w-full" aria-hidden="true">
            <div className="mx-auto flex h-full max-w-5xl items-center justify-end gap-3 px-6">
              {/* Tiny white & yellow chalk sticks on the tray */}
              <span className="h-2 w-12 rounded-full bg-[#F7F5E9]/90 shadow-sm" />
              <span className="h-2 w-8 rounded-full bg-[#FFD84D] shadow-sm" />
              <span className="hidden h-3 w-16 rounded-sm bg-[#3B2616] border border-[#9E6A37]/60 sm:inline-block" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Three tilted notebooks section */}
      <section
        id="topic-notebooks"
        className="chalkboard-surface border-t-4 border-[#543316] px-4 py-14 sm:px-8 sm:py-20"
      >
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 text-center sm:text-left">
            <h2 className="font-chalk text-[40px] leading-[1.08] text-[#F7F5E9] sm:text-[50px]">
              Pick a notebook
            </h2>
            <p className="mt-2 font-body text-[15px] font-semibold text-[#F7F5E9]/80 sm:text-[16px]">
              Each notebook has 8 key ideas and 5 exam questions. Tap one to flip it open.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-7">
            {builtInTopics.map((topic, index) => {
              const progress = progressMap[topic.id];
              const style = NOTEBOOK_STYLES[index % NOTEBOOK_STYLES.length];
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onStartTopic(topic)}
                  style={{ backgroundColor: style.cover }}
                  className={`topic-notebook ${style.tilt} relative flex min-h-[250px] w-full cursor-pointer overflow-hidden rounded-r-[16px] rounded-l-[6px] border-2 border-[#FFFDF4]/25 pl-7 text-left`}
                >
                  {/* Notebook spiral spine */}
                  <div
                    aria-hidden="true"
                    style={{ backgroundColor: style.spine }}
                    className="spiral-rings absolute top-0 bottom-0 left-0 w-6 border-r border-black/25"
                  />

                  {/* White/cream nameplate label pasted on cover */}
                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-body text-[11px] font-extrabold tracking-[0.06em] text-[#F7F5E9]/80">
                          {style.subjectTag}
                        </span>
                        {progress && (
                          <span className="rotate-2 rounded-md border-2 border-[#E5383B] bg-[#FFFDF4] px-2 py-0.5 font-chalk text-[15px] leading-none text-[#E5383B]">
                            {progress.firstScore}/5 → {progress.latestScore}/5
                          </span>
                        )}
                      </div>

                      <div className="notebook-paper mt-3 rounded-[6px] border border-[#1F2421]/15 p-4">
                        <h3 className="font-chalk text-[28px] leading-[1.08] text-[#2440B3]">
                          {topic.title}
                        </h3>
                        <p className="mt-2 font-body text-[14px] leading-[1.45] font-semibold text-[#1F2421]/80">
                          {topic.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between font-body text-[13px] font-bold text-[#FFD84D]">
                      <span>8 points · 5 Qs</span>
                      <span>{progress ? "Retest →" : "Open notebook →"}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Own notes loose-leaf card + custom notebooks */}
          <div className="mt-12">
            {customTopics.length === 0 ? (
              <button
                type="button"
                onClick={onOpenNotesBuilder}
                className="notebook-paper notebook-paper-margin group flex w-full cursor-pointer flex-col items-start justify-between gap-5 rounded-[10px] border-2 border-[#1F2421]/15 py-6 pr-6 pl-12 text-left transition-transform duration-200 hover:-translate-y-1 sm:flex-row sm:items-center sm:pl-16"
              >
                <div>
                  <h3 className="font-chalk text-[30px] leading-[1.1] text-[#2440B3]">
                    Bring your own notes
                  </h3>
                  <p className="mt-1 font-body text-[15px] font-semibold text-[#525952]">
                    Paste up to 5,000 characters. We&apos;ll draft 8 key points and 5 questions for
                    you to check before teaching.
                  </p>
                </div>

                <span className="sticky-note inline-flex shrink-0 rotate-1 items-center gap-2 rounded-[6px] px-5 py-3 font-chalk text-[22px] leading-none text-[#1F2421]">
                  <Plus className="h-5 w-5" strokeWidth={2.5} />
                  Paste notes
                </span>
              </button>
            ) : (
              <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
                <button
                  type="button"
                  onClick={onOpenNotesBuilder}
                  className="sticky-note tape-strip flex min-h-[180px] -rotate-1 cursor-pointer flex-col items-center justify-center rounded-[8px] p-6 text-center"
                >
                  <Plus className="h-8 w-8 text-[#1F2421]" strokeWidth={2.5} />
                  <h3 className="mt-2 font-chalk text-[28px] leading-[1.1] text-[#1F2421]">
                    Add own notes
                  </h3>
                  <p className="mt-1 font-body text-[13px] font-bold text-[#1F2421]/80">
                    Up to 5,000 characters
                  </p>
                </button>

                {customTopics.map((topic, idx) => {
                  const progress = progressMap[topic.id];
                  const tilt = idx % 2 === 0 ? "rotate-[1.4deg]" : "-rotate-[1.4deg]";
                  return (
                    <div
                      key={topic.id}
                      className={`topic-notebook ${tilt} notebook-paper notebook-paper-margin relative flex min-h-[180px] flex-col justify-between rounded-[10px] border-2 border-[#1F2421]/15 py-5 pr-5 pl-11 sm:pl-14`}
                    >
                      <button
                        type="button"
                        onClick={() => onStartTopic(topic)}
                        className="flex flex-1 cursor-pointer flex-col justify-between text-left"
                      >
                        <div className="pr-8">
                          <span className="font-body text-[11px] font-extrabold tracking-[0.06em] text-[#E5383B]">
                            MY NOTES
                          </span>
                          <h3 className="mt-1 font-chalk text-[25px] leading-[1.1] text-[#2440B3]">
                            {topic.title}
                          </h3>
                          <p className="mt-1.5 font-body text-[13px] font-semibold text-[#525952]">
                            {topic.subtitle}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between font-body text-[13px] font-bold">
                          <span className="text-[#2440B3]">
                            {progress ? "Retest →" : "Start →"}
                          </span>
                          {progress && (
                            <span className="text-[#E5383B]">
                              {progress.firstScore}/5 → {progress.latestScore}/5
                            </span>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCustomTopic(topic.id);
                        }}
                        aria-label={`Delete custom topic ${topic.title}`}
                        className="absolute top-3 right-3 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#525952] transition-colors hover:bg-[#E5383B]/15 hover:text-[#E5383B]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={2} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Subtle Sarvam AI stack footer */}
          <footer className="mt-14 border-t border-dashed border-[#F7F5E9]/20 pt-6 text-center font-body text-[12px] font-semibold text-[#F7F5E9]/65">
            Powered by Sarvam-105B · Saaras v4 · Bulbul v3 · Mayura v1 · Document AI
          </footer>
        </div>
      </section>
    </div>
  );
}
