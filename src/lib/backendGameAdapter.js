const CATEGORY_LABELS = {
  image_detection: "IMAGE CHALLENGE",
  text_detection: "TEXT CHALLENGE",
  fact_checking: "FACT CHECK",
  verification_strategy: "VERIFY IT",
};

export function quizToGameConfig({ quiz, sessionId, proof, title, mode = "classroom" }) {
  return {
    live: true,
    sessionId,
    proof,
    mode,
    title: title || quiz.title,
    tag: quiz.description,
    competition: mode === "human",
    challenges: quiz.questions.map((question) => ({
      id: question.id,
      kind: "question",
      label: CATEGORY_LABELS[question.category] || "AI LITERACY",
      prompt: question.prompt,
      topic: question.topic,
      difficulty: question.difficulty,
      category: question.category,
      options: question.choices.map((choice) => ({ id: choice.id, text: choice.text })),
      ...(question.imageUrl ? { media: { imageUrl: question.imageUrl } } : {}),
    })),
  };
}

export function submissionToRound({ challenge, choice, submission, ai, aiUnavailable = false, points }) {
  const selected = challenge.options.find((option) => option.id === choice);
  const correct = challenge.options.find(
    (option) => option.id === submission.reveal.correctChoiceId,
  );
  const aiChoice = challenge.options.find((option) => option.id === ai?.selectedChoiceId);
  return {
    id: challenge.id,
    label: challenge.label,
    prompt: challenge.prompt,
    choice,
    choiceText: selected?.text || (choice === "timeout" ? "No answer" : "Unsure"),
    correct: submission.isCorrect,
    points,
    tell: challenge.topic,
    explanation: submission.reveal.explanation,
    visualLesson: submission.reveal.visualLesson,
    correctAnswerText: correct?.text || "Answer unavailable",
    sources: submission.reveal.sourceCitations,
    source: submission.reveal.sourceCitations[0]?.url || "No public source link is attached; see the creation record or explanation above.",
    geminiCorrect: ai?.isCorrect ?? false,
    geminiPick: ai?.selectedChoiceId,
    geminiPickText: aiChoice?.text,
    geminiConfidence: ai?.confidence,
    geminiExplanation: ai?.explanation,
    geminiUnavailable: aiUnavailable,
  };
}
