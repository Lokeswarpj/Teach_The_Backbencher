"use client";

import { useEffect, useMemo, useState } from "react";
import {
  computeRevisionList,
  computeTopicProgress,
  createEmptyState,
  createSession,
  deleteSessionById,
  loadAppState,
  saveAppState,
  upsertSession,
} from "@/lib/storage";
import { countCoverage } from "@/lib/scoring";
import { BUILT_IN_TOPICS, findTopicById } from "@/lib/topics";
import type {
  ExamResult,
  LanguageCode,
  SessionRecord,
  StoredAppState,
  ThemePreference,
  Topic,
} from "@/lib/types";
import { Header } from "./Header";
import { HomeView } from "./HomeView";
import { NotesTopicBuilder } from "./NotesTopicBuilder";
import { ScorecardView } from "./ScorecardView";
import { Sidebar } from "./Sidebar";
import { TeachView } from "./TeachView";

type ActiveView = "home" | "notes" | "teach" | "scorecard";

export function AppShell() {
  const [state, setState] = useState<StoredAppState>(createEmptyState);
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<ActiveView>("home");
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [runningExam, setRunningExam] = useState(false);
  const [examError, setExamError] = useState<string | null>(null);

  // Hydrate cleanly from localStorage after mount (prevents SSR mismatch)
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setState(loadAppState());
      setHydrated(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
  }, [state, hydrated]);

  // Apply explicit theme attribute
  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", state.preferences.theme);
    }
  }, [state.preferences.theme]);

  const progressMap = useMemo(() => computeTopicProgress(state.sessions), [state.sessions]);
  const revisionList = useMemo(
    () => computeRevisionList(state.sessions, state.customTopics),
    [state.sessions, state.customTopics],
  );

  const activeSession = useMemo(
    () => state.sessions.find((s) => s.id === activeSessionId) ?? null,
    [state.sessions, activeSessionId],
  );

  const activeTopic = useMemo(() => {
    if (!activeSession) return null;
    return findTopicById(activeSession.topicId, state.customTopics) ?? null;
  }, [activeSession, state.customTopics]);

  const latestExam: ExamResult | null = useMemo(() => {
    if (!activeSession || activeSession.examHistory.length === 0) return null;
    return activeSession.examHistory[activeSession.examHistory.length - 1];
  }, [activeSession]);

  const previousScore: number | null = useMemo(() => {
    if (!activeSession || activeSession.examHistory.length < 2) return null;
    return activeSession.examHistory[activeSession.examHistory.length - 2].score;
  }, [activeSession]);

  const resumeSession = state.sessions.find(
    (s) =>
      (s.turns.length > 0 || s.examHistory.length > 0) &&
      Boolean(findTopicById(s.topicId, state.customTopics)),
  );
  const resumeTopic = resumeSession
    ? findTopicById(resumeSession.topicId, state.customTopics)
    : undefined;
  const resumeLastExam =
    resumeSession && resumeSession.examHistory.length > 0
      ? resumeSession.examHistory[resumeSession.examHistory.length - 1]
      : null;
  const resumeInfo =
    resumeSession && resumeTopic
      ? {
          sessionId: resumeSession.id,
          topicTitle: resumeTopic.title,
          coveredCount: countCoverage(resumeTopic.keyPoints, resumeSession.coverage).coveredCount,
          totalPoints: resumeTopic.keyPoints.length,
          latestExamScore: resumeLastExam
            ? `${resumeLastExam.score}/${resumeLastExam.total}`
            : null,
        }
      : null;

  function startTopic(topic: Topic) {
    setExamError(null);
    // Reuse latest session for that topic if it exists and has no finished full score?
    // Starting a clean session keeps history crisp and lets History track every attempt.
    const newSession = createSession(topic, state.preferences.language);
    setState((prev) => ({
      ...prev,
      sessions: upsertSession(prev.sessions, newSession),
    }));
    setActiveSessionId(newSession.id);
    setView("teach");
    setSidebarOpen(false);
  }

  function startTopicById(topicId: string) {
    const topic = findTopicById(topicId, state.customTopics);
    if (!topic) return;

    // If there is an existing session for this topic, reopen it so the student can close gaps directly.
    const existing = state.sessions.find((s) => s.topicId === topicId);
    if (existing) {
      setExamError(null);
      setActiveSessionId(existing.id);
      setView("teach");
      setSidebarOpen(false);
      return;
    }

    startTopic(topic);
  }

  function handleSelectSession(sessionId: string) {
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session) return;
    const topic = findTopicById(session.topicId, state.customTopics);
    if (!topic) return;

    setExamError(null);
    setActiveSessionId(session.id);
    setView(session.examHistory.length > 0 ? "scorecard" : "teach");
    setSidebarOpen(false);
  }

  function handleDeleteSession(sessionId: string) {
    setState((prev) => ({
      ...prev,
      sessions: deleteSessionById(prev.sessions, sessionId),
    }));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setView("home");
    }
  }

  function handleDeleteCustomTopic(topicId: string) {
    setState((prev) => ({
      ...prev,
      customTopics: prev.customTopics.filter((t) => t.id !== topicId),
      sessions: prev.sessions.filter((s) => s.topicId !== topicId),
    }));
    if (activeSession?.topicId === topicId) {
      setActiveSessionId(null);
      setView("home");
    }
  }

  function handleUpdateSession(updated: SessionRecord) {
    setState((prev) => ({
      ...prev,
      sessions: upsertSession(prev.sessions, updated),
    }));
  }

  function handleApproveCustomTopic(topic: Topic) {
    const newSession = createSession(topic, state.preferences.language);
    setState((prev) => ({
      ...prev,
      customTopics: [topic, ...prev.customTopics],
      sessions: upsertSession(prev.sessions, newSession),
    }));
    setActiveSessionId(newSession.id);
    setView("teach");
  }

  async function handleRunExam() {
    if (!activeSession || !activeTopic || runningExam) return;
    setExamError(null);
    setRunningExam(true);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      let response: Response;
      try {
        response = await fetch("/api/exam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: activeTopic,
            coverage: activeSession.coverage,
            language: state.preferences.language,
            sessionId: activeSession.id,
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      const data = (await response.json()) as { examResult?: ExamResult; error?: string };
      if (!response.ok || !data.examResult) {
        setExamError(data.error ?? "Could not run the test right now. Please try again.");
        return;
      }

      const now = new Date().toISOString();
      const updatedSession: SessionRecord = {
        ...activeSession,
        language: state.preferences.language,
        examHistory: [...activeSession.examHistory, data.examResult],
        updatedAt: now,
      };
      handleUpdateSession(updatedSession);
      setView("scorecard");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setExamError("Exam generation timed out. Check your connection and retry.");
      } else {
        setExamError("Network error while running the exam. Please retry.");
      }
    } finally {
      setRunningExam(false);
    }
  }

  function handleChangeLanguage(language: LanguageCode) {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, language },
    }));
  }

  function handleToggleMute() {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, muted: !prev.preferences.muted },
    }));
  }

  function handleCycleTheme() {
    const order: ThemePreference[] = ["system", "light", "dark"];
    setState((prev) => {
      const next = order[(order.indexOf(prev.preferences.theme) + 1) % order.length];
      return {
        ...prev,
        preferences: { ...prev.preferences, theme: next },
      };
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#17483A] text-[#F7F5E9]">
      <Header
        language={state.preferences.language}
        muted={state.preferences.muted}
        theme={state.preferences.theme}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
        onGoHome={() => {
          setExamError(null);
          setView("home");
          setSidebarOpen(false);
        }}
        onChangeLanguage={handleChangeLanguage}
        onToggleMute={handleToggleMute}
        onCycleTheme={handleCycleTheme}
      />

      <Sidebar
        open={sidebarOpen}
        sessions={state.sessions}
        activeSessionId={activeSessionId}
        progressMap={progressMap}
        revisionList={revisionList}
        onClose={() => setSidebarOpen(false)}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onStartTopic={startTopicById}
        onNewNotesTopic={() => {
          setExamError(null);
          setView("notes");
        }}
      />

      <main
        className={`flex-1 transition-[margin] duration-200 ${
          sidebarOpen ? "lg:ml-[300px]" : ""
        }`}
      >
        {view === "home" && (
          <HomeView
            builtInTopics={BUILT_IN_TOPICS}
            customTopics={state.customTopics}
            progressMap={progressMap}
            resumeInfo={resumeInfo}
            onResumeSession={handleSelectSession}
            onStartTopic={startTopic}
            onStartPrimary={() => startTopic(BUILT_IN_TOPICS[0])}
            onOpenNotesBuilder={() => {
              setExamError(null);
              setView("notes");
            }}
            onDeleteCustomTopic={handleDeleteCustomTopic}
          />
        )}

        {view === "notes" && (
          <NotesTopicBuilder
            language={state.preferences.language}
            onBack={() => setView("home")}
            onApproveTopic={handleApproveCustomTopic}
          />
        )}

        {view === "teach" && activeSession && activeTopic && (
          <TeachView
            topic={activeTopic}
            session={activeSession}
            language={state.preferences.language}
            muted={state.preferences.muted}
            onBack={() => setView("home")}
            onUpdateSession={handleUpdateSession}
            onRunExam={handleRunExam}
            runningExam={runningExam}
            examError={examError}
          />
        )}

        {view === "scorecard" && activeSession && activeTopic && latestExam && (
          <ScorecardView
            topic={activeTopic}
            examResult={latestExam}
            previousScore={previousScore}
            language={state.preferences.language}
            muted={state.preferences.muted}
            misconceptionState={activeSession.misconceptionState}
            onTeachAgain={() => {
              setExamError(null);
              setView("teach");
            }}
            onStartFresh={() => startTopic(activeTopic)}
            onGoHome={() => setView("home")}
          />
        )}
      </main>
    </div>
  );
}
