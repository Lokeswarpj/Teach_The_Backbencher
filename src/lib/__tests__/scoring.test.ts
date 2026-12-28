import { describe, expect, it } from "vitest";
import {
  countCoverage,
  enforceQuotesOnTurn,
  isLikelyGibberish,
  isTrivialOrEmptyExplanation,
  mergeCoverage,
  scoreExam,
  verifyQuoteInExplanation,
} from "../scoring";
import { BUILT_IN_TOPICS, findTopicById } from "../topics";
import { EVAL_SAMPLES } from "./samples";

describe("verifyQuoteInExplanation", () => {
  it("accepts exact case-insensitive whitespace-normalized substrings", () => {
    expect(
      verifyQuoteInExplanation(
        "  HIGH training accuracy  ",
        "The model shows high\ntraining accuracy and poor test accuracy.",
      ),
    ).toBe(true);
  });

  it("strips wrapping quotes and trailing punctuation", () => {
    expect(
      verifyQuoteInExplanation(
        '"low bias and high variance."',
        "Overfitting means low bias and high variance!",
      ),
    ).toBe(true);
  });

  it("rejects paraphrased or fabricated quotes", () => {
    expect(
      verifyQuoteInExplanation(
        "memorizes noise instead of generalizing",
        "Overfitting means the model is too smart for the dataset.",
      ),
    ).toBe(false);
  });

  it("rejects quotes shorter than 4 non-whitespace characters", () => {
    expect(verifyQuoteInExplanation("top", "push happens at the top end")).toBe(false);
    expect(verifyQuoteInExplanation("a b", "a b c d e")).toBe(false);
  });

  it("handles Indic script Unicode normalization safely", () => {
    expect(
      verifyQuoteInExplanation(
        "ಅರ್ಥ ಆಯ್ತು",
        "ನನಗೆ ಈಗ ಪೂರ್ತಿ ಅರ್ಥ ಆಯ್ತು, ಟೆಸ್ಟ್ ಮಾಡೋಣ.",
      ),
    ).toBe(true);
  });
});

describe("isTrivialOrEmptyExplanation", () => {
  it("detects empty, whitespace-only, and punctuation-only inputs", () => {
    expect(isTrivialOrEmptyExplanation("")).toBe(true);
    expect(isTrivialOrEmptyExplanation("   \n\t  ")).toBe(true);
    expect(isTrivialOrEmptyExplanation("...!!!???")).toBe(true);
    expect(isTrivialOrEmptyExplanation("hi there")).toBe(true);
  });

  it("allows real explanations", () => {
    expect(
      isTrivialOrEmptyExplanation("A stack is LIFO where the last item leaves first."),
    ).toBe(false);
  });
});

describe("isLikelyGibberish", () => {
  it("flags random keyboard mashing, repeated chars, and pure digits", () => {
    expect(isLikelyGibberish("asdfghjklqwert")).toBe(true);
    expect(isLikelyGibberish("fghjkl dfghjkl")).toBe(true);
    expect(isLikelyGibberish("zzzzzzzzzz")).toBe(true);
    expect(isLikelyGibberish("1234567890")).toBe(true);
    expect(isLikelyGibberish("jklmnopqr")).toBe(true);
  });

  it("allows normal English, code-mixed, and Indic script explanations", () => {
    expect(
      isLikelyGibberish("Overfitting means the model memorizes training noise."),
    ).toBe(false);
    expect(
      isLikelyGibberish("Stack andre LIFO, queue andre FIFO."),
    ).toBe(false);
    expect(
      isLikelyGibberish("ಓವರ್‌ಫಿಟ್ಟಿಂಗ್ ಅಂದ್ರೆ ಮಾಡೆಲ್ ಟ್ರೇನಿಂಗ್ ನಾಯ್ಸ್ ನೆನಪಿಟ್ಟುಕೊಳ್ಳುತ್ತದೆ."),
    ).toBe(false);
  });
});

describe("enforceQuotesOnTurn", () => {
  const topic = BUILT_IN_TOPICS[0];

  it("downgrades covered marks without verbatim quotes to missing", () => {
    const explanation = "Overfitting happens when a model remembers noise.";
    const result = enforceQuotesOnTurn(
      [
        {
          pointId: "kp1",
          status: "covered",
          quote: "model remembers noise",
          reason: "Valid",
        },
        {
          pointId: "kp2",
          status: "covered",
          quote: "low test accuracy on unseen data",
          reason: "Hallucinated quote",
        },
      ],
      explanation,
      topic.keyPoints,
    );

    expect(result).toHaveLength(8);
    expect(result.find((r) => r.pointId === "kp1")?.status).toBe("covered");
    const kp2 = result.find((r) => r.pointId === "kp2");
    expect(kp2?.status).toBe("missing");
    expect(kp2?.quoteRejected).toBe(true);
  });

  it("ignores wrong marks whose quotes do not appear verbatim (protects valid prior credit)", () => {
    const explanation = "I talked about regularization today.";
    const result = enforceQuotesOnTurn(
      [
        {
          pointId: "kp1",
          status: "wrong",
          quote: "invented wrong quote not in input",
          reason: "Hallucinated",
        },
      ],
      explanation,
      topic.keyPoints,
    );

    const kp1 = result.find((r) => r.pointId === "kp1");
    expect(kp1?.status).toBe("missing");
    expect(kp1?.quoteRejected).toBe(true);
  });
});

describe("mergeCoverage & scoreExam", () => {
  const topic = findTopicById("stack-vs-queue")!;

  it("carries covered points forward across turns and raises score when gaps are filled", () => {
    const turn1 = enforceQuotesOnTurn(
      [
        { pointId: "kp1", status: "covered", quote: "stack is LIFO last-in first-out" },
      ],
      "A stack is LIFO last-in first-out.",
      topic.keyPoints,
    );
    const cov1 = mergeCoverage({}, turn1, 1);
    expect(scoreExam(topic.questions, cov1).score).toBe(0);

    // Turn 2 adds Queue FIFO without repeating Stack LIFO -> Q1 now passes!
    const turn2 = enforceQuotesOnTurn(
      [
        { pointId: "kp2", status: "covered", quote: "queue is FIFO first-in first-out" },
      ],
      "A queue is FIFO first-in first-out.",
      topic.keyPoints,
    );
    const cov2 = mergeCoverage(cov1, turn2, 2);
    const exam2 = scoreExam(topic.questions, cov2);
    expect(exam2.score).toBe(1);
    expect(exam2.questions.find((q) => q.questionId === "q1")?.isCorrect).toBe(true);
  });

  it("removes credit when a later turn makes a verified wrong statement on a previously covered point", () => {
    const turn1 = enforceQuotesOnTurn(
      [
        { pointId: "kp1", status: "covered", quote: "stack follows LIFO" },
        { pointId: "kp2", status: "covered", quote: "queue follows FIFO" },
      ],
      "A stack follows LIFO and a queue follows FIFO.",
      topic.keyPoints,
    );
    const cov1 = mergeCoverage({}, turn1, 1);
    expect(scoreExam(topic.questions, cov1).score).toBe(1);

    const turn2 = enforceQuotesOnTurn(
      [
        { pointId: "kp1", status: "wrong", quote: "actually stack is FIFO" },
      ],
      "Wait, actually stack is FIFO.",
      topic.keyPoints,
    );
    const cov2 = mergeCoverage(cov1, turn2, 2);
    expect(cov2.kp1.status).toBe("wrong");
    expect(cov2.kp2.status).toBe("covered");
    expect(scoreExam(topic.questions, cov2).score).toBe(0);
    expect(countCoverage(topic.keyPoints, cov2)).toEqual({
      coveredCount: 1,
      wrongCount: 1,
      missingCount: 6,
    });
  });
});

describe("15-sample evaluation suite (deterministic scoring + quote guard)", () => {
  it("contains exactly 15 curated evaluation samples", () => {
    expect(EVAL_SAMPLES).toHaveLength(15);
  });

  for (const sample of EVAL_SAMPLES) {
    it(`Sample ${sample.id}: ${sample.label} -> score ${sample.expectedScore}/5`, () => {
      const topic = findTopicById(sample.topicId)!;
      let coverage = {};

      if (sample.priorExplanation && sample.priorEvaluations) {
        const priorTurn = enforceQuotesOnTurn(
          sample.priorEvaluations,
          sample.priorExplanation,
          topic.keyPoints,
        );
        coverage = mergeCoverage(coverage, priorTurn, 1);
      }

      if (isTrivialOrEmptyExplanation(sample.explanation)) {
        const emptyTurn = topic.keyPoints.map((kp) => ({
          pointId: kp.id,
          status: "missing" as const,
          quote: "",
          reason: "Empty",
        }));
        coverage = mergeCoverage(coverage, emptyTurn, 2);
      } else {
        const turn = enforceQuotesOnTurn(
          sample.simulatedModelOutput,
          sample.explanation,
          topic.keyPoints,
        );
        coverage = mergeCoverage(coverage, turn, sample.priorExplanation ? 2 : 1);
      }

      const result = scoreExam(topic.questions, coverage);
      expect(result.score).toBe(sample.expectedScore);
      expect(result.total).toBe(5);
    });
  }
});
