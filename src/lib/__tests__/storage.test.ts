import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  computeRevisionList,
  computeTopicProgress,
  createEmptyState,
  createSession,
  deleteSessionById,
  loadAppState,
  saveAppState,
  STORAGE_KEY,
  upsertSession,
} from "../storage";
import { BUILT_IN_TOPICS } from "../topics";
import type { ExamResult, SessionRecord } from "../types";

function makeExam(score: number, takenAt: string): ExamResult {
  return {
    score,
    total: 5,
    questions: [],
    takenAt,
  };
}

describe("storage & derived state", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
      },
    });
  });

  it("saves and reloads sessions from localStorage so they survive refresh", () => {
    const topic = BUILT_IN_TOPICS[0];
    const session = createSession(topic, "en-IN");
    const state = {
      ...createEmptyState(),
      sessions: upsertSession([], session),
    };
    saveAppState(state);

    const reloaded = loadAppState();
    expect(reloaded.sessions).toHaveLength(1);
    expect(reloaded.sessions[0].id).toBe(session.id);
    expect(reloaded.sessions[0].topicTitle).toBe("Overfitting");
  });

  it("handles corrupted localStorage JSON gracefully", () => {
    window.localStorage.setItem(STORAGE_KEY, "{broken json");
    expect(loadAppState()).toEqual(createEmptyState());
  });

  it("deletes sessions by ID", () => {
    const s1 = createSession(BUILT_IN_TOPICS[0], "en-IN");
    const s2 = createSession(BUILT_IN_TOPICS[1], "hi-IN");
    const remaining = deleteSessionById([s1, s2], s1.id);
    expect(remaining.map((s) => s.id)).toEqual([s2.id]);
  });

  it("computes first -> latest topic progress across attempts and retests", () => {
    const s1: SessionRecord = {
      ...createSession(BUILT_IN_TOPICS[0], "en-IN"),
      examHistory: [
        makeExam(2, "2026-12-28T10:00:00Z"),
        makeExam(4, "2026-12-28T11:00:00Z"),
      ],
      updatedAt: "2026-12-28T11:00:00Z",
    };

    const progress = computeTopicProgress([s1]);
    expect(progress.overfitting.firstScore).toBe(2);
    expect(progress.overfitting.latestScore).toBe(4);
    expect(progress.overfitting.attemptCount).toBe(2);
  });

  it("collects missed/wrong points in revision list and removes them once covered", () => {
    const topic = BUILT_IN_TOPICS[2]; // Stack vs Queue
    const session = createSession(topic, "en-IN");
    session.turns = [
      {
        turnNumber: 1,
        explanation: "A stack is LIFO.",
        doubt: "What about queues?",
        turnEvaluations: [],
        coveredCount: 1,
        wrongCount: 1,
        missingCount: 6,
        createdAt: "2026-12-28T10:00:00Z",
      },
    ];
    session.coverage.kp1 = {
      status: "covered",
      quote: "stack is LIFO",
      reason: "Good",
      turnNumber: 1,
    };
    session.coverage.kp2 = {
      status: "wrong",
      quote: "queue is LIFO",
      reason: "Wrong",
      turnNumber: 1,
    };

    const rev1 = computeRevisionList([session]);
    expect(rev1).toHaveLength(1);
    expect(rev1[0].points).toHaveLength(7);
    expect(rev1[0].points.find((p) => p.pointId === "kp1")).toBeUndefined();
    expect(rev1[0].points.find((p) => p.pointId === "kp2")?.status).toBe("wrong");

    // Retest covers kp2 -> disappears from revision list!
    const retested: SessionRecord = {
      ...session,
      coverage: {
        ...session.coverage,
        kp2: {
          status: "covered",
          quote: "queue is FIFO",
          reason: "Fixed!",
          turnNumber: 2,
        },
      },
      updatedAt: "2026-12-28T10:05:00Z",
    };

    const rev2 = computeRevisionList([retested]);
    expect(rev2[0].points).toHaveLength(6);
    expect(rev2[0].points.find((p) => p.pointId === "kp2")).toBeUndefined();
  });
});
