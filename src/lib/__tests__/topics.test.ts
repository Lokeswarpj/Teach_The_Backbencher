import { describe, expect, it } from "vitest";
import { TopicNotesRequestSchema, TopicSchema } from "../schemas";
import { BUILT_IN_TOPICS } from "../topics";

describe("BUILT_IN_TOPICS", () => {
  it("has all 3 required topics", () => {
    expect(BUILT_IN_TOPICS.map((t) => t.id)).toEqual([
      "overfitting",
      "database-normalization",
      "stack-vs-queue",
    ]);
  });

  for (const topic of BUILT_IN_TOPICS) {
    it(`validates ${topic.title} against TopicSchema (8 key points, 5 mapped questions)`, () => {
      const parsed = TopicSchema.safeParse(topic);
      expect(parsed.success).toBe(true);
      expect(topic.keyPoints).toHaveLength(8);
      expect(topic.questions).toHaveLength(5);
    });
  }
});

describe("TopicSchema validation", () => {
  const validTopic = BUILT_IN_TOPICS[0];

  it("rejects topics with fewer than 8 key points", () => {
    const parsed = TopicSchema.safeParse({
      ...validTopic,
      keyPoints: validTopic.keyPoints.slice(0, 7),
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects questions referencing unknown key point IDs", () => {
    const parsed = TopicSchema.safeParse({
      ...validTopic,
      questions: validTopic.questions.map((q, i) =>
        i === 0 ? { ...q, requiredPointIds: ["kp999"] } : q,
      ),
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects duplicate key point IDs", () => {
    const parsed = TopicSchema.safeParse({
      ...validTopic,
      keyPoints: validTopic.keyPoints.map((kp, i) => (i === 1 ? { ...kp, id: "kp1" } : kp)),
    });
    expect(parsed.success).toBe(false);
  });
});

describe("TopicNotesRequestSchema", () => {
  it("rejects notes under 50 characters or over 5,000 characters", () => {
    expect(TopicNotesRequestSchema.safeParse({ notes: "too short" }).success).toBe(false);
    expect(TopicNotesRequestSchema.safeParse({ notes: "a".repeat(5001) }).success).toBe(false);
  });

  it("accepts valid notes between 50 and 5,000 characters", () => {
    const notes = "Binary search works on sorted arrays by halving the search interval each step.";
    expect(TopicNotesRequestSchema.safeParse({ notes }).success).toBe(true);
  });
});
