import { z } from "zod";

export const LanguageCodeSchema = z.enum(["en-IN", "kn-IN", "hi-IN", "ta-IN", "te-IN"]);

export const PointStatusSchema = z.enum(["covered", "wrong", "missing"]);

export const MisconceptionVerdictSchema = z.enum(["corrected", "accepted", "unclear"]);

export const MisconceptionSchema = z.object({
  id: z.string().trim().min(1).max(64),
  statement: z.string().trim().min(8).max(400),
  correctIdea: z.string().trim().min(8).max(400),
  linkedPointId: z.string().trim().min(1).max(32),
  localizedStatements: z.partialRecord(LanguageCodeSchema, z.string().min(1)).optional(),
  localizedCorrectIdeas: z.partialRecord(LanguageCodeSchema, z.string().min(1)).optional(),
});

export const KeyPointSchema = z.object({
  id: z.string().trim().min(1).max(32),
  label: z.string().trim().min(2).max(100),
  description: z.string().trim().min(8).max(320),
});

export const QuestionSchema = z.object({
  id: z.string().trim().min(1).max(32),
  prompt: z.string().trim().min(8).max(300),
  requiredPointIds: z.array(z.string().trim().min(1)).min(1).max(4),
});

export const TopicSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    title: z.string().trim().min(2).max(80),
    subtitle: z.string().trim().min(4).max(180),
    keyPoints: z.array(KeyPointSchema).length(8),
    questions: z.array(QuestionSchema).length(5),
    keyterms: z.array(z.string().trim().min(1).max(64)).max(50).default([]),
    misconception: MisconceptionSchema.optional(),
    isCustom: z.boolean().optional(),
    createdAt: z.string().optional(),
  })
  .superRefine((topic, ctx) => {
    const pointIds = new Set<string>();
    for (const kp of topic.keyPoints) {
      if (pointIds.has(kp.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate key point id: ${kp.id}`,
          path: ["keyPoints"],
        });
      }
      pointIds.add(kp.id);
    }

    const questionIds = new Set<string>();
    for (const q of topic.questions) {
      if (questionIds.has(q.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate question id: ${q.id}`,
          path: ["questions"],
        });
      }
      questionIds.add(q.id);

      for (const reqId of q.requiredPointIds) {
        if (!pointIds.has(reqId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Question ${q.id} references unknown key point id: ${reqId}`,
            path: ["questions"],
          });
        }
      }
    }

    if (topic.misconception && !pointIds.has(topic.misconception.linkedPointId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Misconception ${topic.misconception.id} references unknown key point id: ${topic.misconception.linkedPointId}`,
        path: ["misconception", "linkedPointId"],
      });
    }
  });

export const CoverageEntrySchema = z.object({
  status: PointStatusSchema,
  quote: z.string().max(1000),
  reason: z.string().max(500),
  turnNumber: z.number().int().min(1),
});

export const CoverageMapSchema = z.record(z.string(), CoverageEntrySchema);

export const EvaluateRequestSchema = z.object({
  topicTitle: z.string().trim().min(1).max(100),
  keyPoints: z.array(KeyPointSchema).length(8),
  explanation: z.string().max(3000),
  previousCoverage: CoverageMapSchema.default({}),
  language: LanguageCodeSchema.default("en-IN"),
  turnNumber: z.number().int().min(1).max(100).default(1),
  sessionId: z.string().trim().min(1).max(128).optional(),
});

export const ModelPointEvalSchema = z.object({
  pointId: z.string().min(1),
  status: PointStatusSchema,
  quote: z.string().default(""),
  reason: z.string().default(""),
});

export const ModelCoverageResponseSchema = z.object({
  evaluations: z.array(ModelPointEvalSchema).min(1).max(12),
});

export const ModelDoubtResponseSchema = z.object({
  doubt: z.string().trim().min(2).max(500),
});

export const ExamRequestSchema = z.object({
  topic: TopicSchema,
  coverage: CoverageMapSchema,
  language: LanguageCodeSchema.default("en-IN"),
  sessionId: z.string().trim().min(1).max(128).optional(),
});

export const ModelExamAnswersSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().min(1),
      answer: z.string().trim().min(1).max(450),
    }),
  ),
});

export const TopicNotesRequestSchema = z.object({
  notes: z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length >= 50, {
      message: "Please paste at least 50 characters of notes so we can build a meaningful quiz.",
    })
    .refine((s) => s.length <= 5000, {
      message: "Notes must be 5,000 characters or fewer.",
    }),
});

export const GeneratedTopicDraftSchema = z.object({
  title: z.string().trim().min(2).max(80),
  subtitle: z.string().trim().min(4).max(180),
  keyPoints: z.array(KeyPointSchema).length(8),
  questions: z.array(QuestionSchema).length(5),
  keyterms: z.array(z.string().trim().min(1).max(64)).max(50),
});

export const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(2500),
  language_code: LanguageCodeSchema.default("en-IN"),
});

export const MisconceptionJudgeRequestSchema = z.object({
  statement: z.string().trim().min(4).max(500),
  correctIdea: z.string().trim().min(4).max(500),
  reply: z.string().max(3000),
  language: LanguageCodeSchema.default("en-IN"),
  sessionId: z.string().trim().min(1).max(128).optional(),
});

export const ModelMisconceptionResponseSchema = z.object({
  verdict: MisconceptionVerdictSchema,
  quote: z.string().default(""),
});

export const TranslateRequestSchema = z.object({
  texts: z.array(z.string().trim().min(1).max(1000)).min(1).max(30),
  target_language_code: LanguageCodeSchema,
  source_language_code: z.union([LanguageCodeSchema, z.literal("auto")]).default("en-IN"),
});
