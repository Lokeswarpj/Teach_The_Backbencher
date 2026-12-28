import type { Topic } from "./types";

export const BUILT_IN_TOPICS: Topic[] = [
  {
    id: "overfitting",
    title: "Overfitting",
    subtitle: "Why a model aces practice sets yet stumbles on real data.",
    keyPoints: [
      {
        id: "kp1",
        label: "Memorizes training noise",
        description:
          "The model fits random noise and quirks in the training data instead of learning the underlying general pattern.",
      },
      {
        id: "kp2",
        label: "High train, low test performance",
        description:
          "It achieves very high accuracy (or low loss) on training data but performs poorly on unseen test or real-world data.",
      },
      {
        id: "kp3",
        label: "Excessive model complexity",
        description:
          "Using too many parameters, deep trees, or high-degree polynomials gives the model enough capacity to overfit.",
      },
      {
        id: "kp4",
        label: "Limited or noisy training data",
        description:
          "Small, unrepresentative, or noisy datasets make it easier for the model to latch onto spurious correlations.",
      },
      {
        id: "kp5",
        label: "Low bias, high variance",
        description:
          "In the bias-variance tradeoff, overfitting corresponds to low bias and high variance across different training sets.",
      },
      {
        id: "kp6",
        label: "Regularization techniques",
        description:
          "Penalizing large weights or randomly dropping units (such as L1/L2 regularization, weight decay, or dropout) constrains complexity.",
      },
      {
        id: "kp7",
        label: "More data or augmentation",
        description:
          "Gathering more diverse training examples or applying data augmentation helps the model generalize better.",
      },
      {
        id: "kp8",
        label: "Validation and early stopping",
        description:
          "Monitoring a separate validation set (or cross-validation) and stopping training when validation loss worsens prevents overfitting.",
      },
    ],
    questions: [
      {
        id: "q1",
        prompt: "What happens inside a model when it overfits, and how do you spot it?",
        requiredPointIds: ["kp1", "kp2"],
      },
      {
        id: "q2",
        prompt: "Which model and data conditions make overfitting most likely?",
        requiredPointIds: ["kp3", "kp4"],
      },
      {
        id: "q3",
        prompt: "How does overfitting sit on the bias-variance tradeoff?",
        requiredPointIds: ["kp5"],
      },
      {
        id: "q4",
        prompt: "Name two ways to curb overfitting by changing the model or the data.",
        requiredPointIds: ["kp6", "kp7"],
      },
      {
        id: "q5",
        prompt: "How do you decide when to stop training before overfitting takes over?",
        requiredPointIds: ["kp2", "kp8"],
      },
    ],
    keyterms: [
      "overfitting",
      "underfitting",
      "generalization",
      "training data",
      "test data",
      "validation set",
      "cross-validation",
      "bias-variance tradeoff",
      "high variance",
      "low bias",
      "regularization",
      "L1",
      "L2",
      "dropout",
      "early stopping",
      "data augmentation",
      "hyperparameters",
      "memorization",
    ],
  },
  {
    id: "database-normalization",
    title: "Database Normalization",
    subtitle: "Structuring relational tables to prevent duplicate data and anomalies.",
    keyPoints: [
      {
        id: "kp1",
        label: "Removes redundancy and anomalies",
        description:
          "Normalization reduces duplicate data and prevents insertion, update, and deletion anomalies.",
      },
      {
        id: "kp2",
        label: "1NF: atomic values",
        description:
          "First Normal Form requires each cell to hold a single atomic value with no repeating groups or multi-valued lists.",
      },
      {
        id: "kp3",
        label: "Primary key and functional dependency",
        description:
          "Tables use a primary key so non-key attributes functionally depend on that key to uniquely identify each row.",
      },
      {
        id: "kp4",
        label: "2NF: no partial dependency",
        description:
          "In Second Normal Form (already 1NF), every non-key attribute must depend on the entire composite primary key, not just part of it.",
      },
      {
        id: "kp5",
        label: "3NF: no transitive dependency",
        description:
          "In Third Normal Form (already 2NF), non-key attributes cannot depend on other non-key attributes; they depend only on the key.",
      },
      {
        id: "kp6",
        label: "Split tables with foreign keys",
        description:
          "You decompose large tables into smaller focused tables and reconnect them using foreign key references.",
      },
      {
        id: "kp7",
        label: "Data integrity and single source of truth",
        description:
          "Each fact is stored in one place, making updates consistent and avoiding conflicting copies.",
      },
      {
        id: "kp8",
        label: "Join overhead and denormalization",
        description:
          "Heavy normalization can require more joins on reads, so systems sometimes selectively denormalize for read performance.",
      },
    ],
    questions: [
      {
        id: "q1",
        prompt: "Why do we normalize a database instead of dumping everything into one big table?",
        requiredPointIds: ["kp1", "kp7"],
      },
      {
        id: "q2",
        prompt: "What does First Normal Form (1NF) require, and why do keys matter?",
        requiredPointIds: ["kp2", "kp3"],
      },
      {
        id: "q3",
        prompt: "How do 2NF and 3NF differ in the dependencies they remove?",
        requiredPointIds: ["kp4", "kp5"],
      },
      {
        id: "q4",
        prompt: "How do you physically fix a table that fails 2NF or 3NF without losing relationships?",
        requiredPointIds: ["kp6"],
      },
      {
        id: "q5",
        prompt: "What is the main performance downside of normalizing too aggressively?",
        requiredPointIds: ["kp8"],
      },
    ],
    keyterms: [
      "normalization",
      "denormalization",
      "1NF",
      "2NF",
      "3NF",
      "atomic value",
      "repeating groups",
      "primary key",
      "composite key",
      "foreign key",
      "functional dependency",
      "partial dependency",
      "transitive dependency",
      "insertion anomaly",
      "update anomaly",
      "deletion anomaly",
      "redundancy",
      "SQL join",
    ],
  },
  {
    id: "stack-vs-queue",
    title: "Stack vs Queue",
    subtitle: "Two linear structures defined by which end items leave from.",
    keyPoints: [
      {
        id: "kp1",
        label: "Stack is LIFO",
        description:
          "A stack follows Last-In, First-Out order: the most recently added item is removed first.",
      },
      {
        id: "kp2",
        label: "Queue is FIFO",
        description:
          "A queue follows First-In, First-Out order: the earliest added item is removed first.",
      },
      {
        id: "kp3",
        label: "Stack operations at the top",
        description:
          "In a stack, push (insert), pop (remove), and peek all happen at a single end called the top.",
      },
      {
        id: "kp4",
        label: "Queue operations at rear and front",
        description:
          "In a queue, enqueue adds elements at the rear (back) while dequeue removes elements from the front.",
      },
      {
        id: "kp5",
        label: "O(1) insert and remove",
        description:
          "Standard push/pop and enqueue/dequeue take constant O(1) time in proper array or linked-list implementations.",
      },
      {
        id: "kp6",
        label: "Stack use cases",
        description:
          "Stacks power function call stacks, undo/redo history, expression evaluation/bracket matching, and DFS traversal.",
      },
      {
        id: "kp7",
        label: "Queue use cases",
        description:
          "Queues power CPU/task scheduling, print or message buffers, request handling, and BFS traversal.",
      },
      {
        id: "kp8",
        label: "Overflow, underflow, and circular queues",
        description:
          "Fixed arrays can hit overflow when full or underflow when empty; circular queues or linked lists avoid wasting freed front slots.",
      },
    ],
    questions: [
      {
        id: "q1",
        prompt: "What is the fundamental ordering difference between a stack and a queue?",
        requiredPointIds: ["kp1", "kp2"],
      },
      {
        id: "q2",
        prompt: "Which ends do you insert and remove from in each structure, and what are those operations called?",
        requiredPointIds: ["kp3", "kp4"],
      },
      {
        id: "q3",
        prompt: "What is the time complexity of adding and removing an element in a properly built stack or queue?",
        requiredPointIds: ["kp5"],
      },
      {
        id: "q4",
        prompt: "Give a real-world or algorithm example where you would pick a stack and one where you would pick a queue.",
        requiredPointIds: ["kp6", "kp7"],
      },
      {
        id: "q5",
        prompt: "What edge cases happen with fixed-size arrays, and how do you avoid wasting space in a queue?",
        requiredPointIds: ["kp8"],
      },
    ],
    keyterms: [
      "stack",
      "queue",
      "LIFO",
      "FIFO",
      "push",
      "pop",
      "peek",
      "enqueue",
      "dequeue",
      "front",
      "rear",
      "call stack",
      "DFS",
      "BFS",
      "circular queue",
      "linked list",
      "overflow",
      "underflow",
    ],
  },
];

export function findTopicById(topicId: string, customTopics: Topic[] = []): Topic | undefined {
  return (
    BUILT_IN_TOPICS.find((topic) => topic.id === topicId) ??
    customTopics.find((topic) => topic.id === topicId)
  );
}
