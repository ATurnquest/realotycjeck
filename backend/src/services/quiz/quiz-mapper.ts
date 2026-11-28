import type { Quiz, StudentQuiz, StudentQuizQuestion } from "../../types/quiz.js";

export function toStudentQuiz(quiz: Quiz): StudentQuiz {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    createdAt: quiz.createdAt,
    version: quiz.version,
    questions: quiz.questions.map((question): StudentQuizQuestion => ({
      id: question.id,
      kind: question.kind,
      prompt: question.prompt,
      choices: question.choices,
      topic: question.topic,
      difficulty: question.difficulty,
      category: question.category,
      ...(question.imageUrl !== undefined ? { imageUrl: question.imageUrl } : {}),
    })),
  };
}
