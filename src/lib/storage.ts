import type {
  AppPreferences,
  CoverageMap,
  RevisionItem,
  SessionRecord,
  StoredAppState,
  Topic,
  TopicProgress,
} from "./types";
import { BUILT_IN_TOPICS } from "./topics";

export const STORAGE_KEY = "ttb_state_v1";

export const DEFAULT_PREFERENCES: AppPreferences = {
  language: "en-IN",
  muted: false,
  theme: "system",
};

export function createEmptyState(): StoredAppState {
  return {
    version: 1,
    sessions: [],
    customTopics: [],
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

export function loadAppState(): StoredAppState {
  if (typeof window === "undefined") {
    return createEmptyState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<StoredAppState>;
    if (!parsed || parsed.version !== 1) return createEmptyState();

    return {
      version: 1,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      customTopics: Array.isArray(parsed.customTopics) ? parsed.customTopics : [],
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences ?? {}),
      },
    };
  } catch {
    return createEmptyState();
  }
}

export function saveAppState(state: StoredAppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function createSession(topic: Topic, language: AppPreferences["language"]): SessionRecord {
  const now = new Date().toISOString();
  const coverage: CoverageMap = {};
  for (const kp of topic.keyPoints) {
    coverage[kp.id] = {
      status: "missing",
      quote: "",
      reason: "Not explained yet.",
      turnNumber: 1,
    };
  }

  return {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    topicId: topic.id,
    topicTitle: topic.title,
    isCustomTopic: Boolean(topic.isCustom),
    language,
    coverage,
    turns: [],
    examHistory: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function upsertSession(sessions: SessionRecord[], updated: SessionRecord): SessionRecord[] {
  const existingIndex = sessions.findIndex((s) => s.id === updated.id);
  const next =
    existingIndex >= 0
      ? sessions.map((s, idx) => (idx === existingIndex ? updated : s))
      : [updated, ...sessions];
  return [...next].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function deleteSessionById(sessions: SessionRecord[], sessionId: string): SessionRecord[] {
  return sessions.filter((s) => s.id !== sessionId);
}

/**
 * Computes first and latest exam score per topic across all sessions (ordered chronologically).
 * Example: 2/5 -> 4/5 across attempts or retests.
 */
export function computeTopicProgress(sessions: SessionRecord[]): Record<string, TopicProgress> {
  const byTopic = new Map<string, { title: string; exams: Array<{ score: number; total: number; takenAt: string }> }>();

  for (const session of sessions) {
    if (session.examHistory.length === 0) continue;
    const bucket = byTopic.get(session.topicId) ?? {
      title: session.topicTitle,
      exams: [],
    };
    for (const exam of session.examHistory) {
      bucket.exams.push({
        score: exam.score,
        total: exam.total,
        takenAt: exam.takenAt,
      });
    }
    byTopic.set(session.topicId, bucket);
  }

  const progress: Record<string, TopicProgress> = {};
  for (const [topicId, bucket] of byTopic.entries()) {
    const sorted = [...bucket.exams].sort(
      (a, b) => new Date(a.takenAt).getTime() - new Date(b.takenAt).getTime(),
    );
    const first = sorted[0];
    const latest = sorted[sorted.length - 1];
    progress[topicId] = {
      topicId,
      topicTitle: bucket.title,
      firstScore: first.score,
      latestScore: latest.score,
      total: latest.total,
      attemptCount: sorted.length,
      lastUpdated: latest.takenAt,
    };
  }

  return progress;
}

/**
 * Builds the revision list from the most recent active session for each topic
 * (only topics where the student has submitted at least one turn or taken an exam).
 * Any point that becomes "covered" on a retest is automatically removed.
 */
export function computeRevisionList(
  sessions: SessionRecord[],
  customTopics: Topic[] = [],
): RevisionItem[] {
  const allTopics = [...BUILT_IN_TOPICS, ...customTopics];
  const topicMap = new Map(allTopics.map((t) => [t.id, t]));

  // Find latest session per topic that has at least 1 turn or 1 exam
  const latestByTopic = new Map<string, SessionRecord>();
  const sortedSessions = [...sessions].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  for (const session of sortedSessions) {
    if (session.turns.length === 0 && session.examHistory.length === 0) continue;
    if (!latestByTopic.has(session.topicId)) {
      latestByTopic.set(session.topicId, session);
    }
  }

  const items: RevisionItem[] = [];
  for (const [topicId, session] of latestByTopic.entries()) {
    const topic = topicMap.get(topicId);
    if (!topic) continue;

    const pendingPoints = topic.keyPoints
      .map((kp) => {
        const entry = session.coverage[kp.id];
        const status = entry?.status ?? "missing";
        if (status === "covered") return null;
        return {
          pointId: kp.id,
          label: kp.label,
          description: kp.description,
          status,
          reason: entry?.reason,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (pendingPoints.length > 0) {
      items.push({
        topicId,
        topicTitle: topic.title,
        points: pendingPoints,
      });
    }
  }

  return items;
}
