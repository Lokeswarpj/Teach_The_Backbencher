export type LanguageCode = "en-IN" | "kn-IN" | "hi-IN" | "ta-IN" | "te-IN";

export type PointStatus = "covered" | "wrong" | "missing";

export interface KeyPoint {
  id: string;
  label: string;
  description: string;
}

export interface Question {
  id: string;
  prompt: string;
  requiredPointIds: string[];
}

export interface Misconception {
  id: string;
  statement: string;
  correctIdea: string;
  linkedPointId: string;
  localizedStatements?: Partial<Record<LanguageCode, string>>;
  localizedCorrectIdeas?: Partial<Record<LanguageCode, string>>;
}

export type MisconceptionVerdict = "corrected" | "accepted" | "unclear";

export interface MisconceptionSessionState {
  misconceptionId: string;
  linkedPointId: string;
  status: "pending" | "asked_why" | "resolved";
  finalVerdict?: MisconceptionVerdict;
  quote?: string;
  reply?: string;
  resolvedAt?: string;
}

export interface Topic {
  id: string;
  title: string;
  subtitle: string;
  keyPoints: KeyPoint[];
  questions: Question[];
  keyterms: string[];
  misconception?: Misconception;
  isCustom?: boolean;
  createdAt?: string;
}

export interface PointEvaluation {
  pointId: string;
  status: PointStatus;
  quote: string;
  reason: string;
  quoteRejected?: boolean;
}

export interface CoverageEntry {
  status: PointStatus;
  quote: string;
  reason: string;
  turnNumber: number;
}

export type CoverageMap = Record<string, CoverageEntry>;

export interface QuestionResult {
  questionId: string;
  prompt: string;
  requiredPointIds: string[];
  coveredPointIds: string[];
  missingPointIds: string[];
  wrongPointIds: string[];
  isCorrect: boolean;
  backbencherAnswer?: string;
}

export interface ExamResult {
  score: number;
  total: number;
  questions: QuestionResult[];
  takenAt: string;
}

export interface TeachTurn {
  turnNumber: number;
  explanation: string;
  doubt: string;
  turnEvaluations: PointEvaluation[];
  coveredCount: number;
  wrongCount: number;
  missingCount: number;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  topicId: string;
  topicTitle: string;
  isCustomTopic?: boolean;
  language: LanguageCode;
  coverage: CoverageMap;
  turns: TeachTurn[];
  examHistory: ExamResult[];
  misconceptionState?: MisconceptionSessionState;
  createdAt: string;
  updatedAt: string;
}

export interface TopicProgress {
  topicId: string;
  topicTitle: string;
  firstScore: number;
  latestScore: number;
  total: number;
  attemptCount: number;
  lastUpdated: string;
}

export interface RevisionItem {
  topicId: string;
  topicTitle: string;
  points: Array<{
    pointId: string;
    label: string;
    description: string;
    status: "missing" | "wrong";
    reason?: string;
  }>;
}

export type ThemePreference = "system" | "light" | "dark";

export interface AppPreferences {
  language: LanguageCode;
  muted: boolean;
  theme: ThemePreference;
}

export interface StoredAppState {
  version: 1;
  sessions: SessionRecord[];
  customTopics: Topic[];
  preferences: AppPreferences;
}
