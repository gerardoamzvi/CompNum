export type Mode = 'practice' | 'exam' | 'unseen' | 'errors' | 'review';

export type Question = {
  id: number;
  legacyId: string;
  version: number;
  active: boolean;
  subject: string;
  topic: string;
  prompt: string;
  selection: string;
  answerType: string;
  scoringMode: string;
  correctionStatus: string;
  options: { id: string; text: string; correct: boolean; explanation: string }[];
  correctOptionIds: string[];
  takeaway: string;
  coursePages: number[];
  reviewNote?: string;
  referenceUrls?: string[];
};

export type Answer = { selected: string[]; correct: boolean | null };
export type Progress = Record<number, { correct: boolean; date: string }>;

export function scored(question: Question) {
  return question.scoringMode === 'exact_set' && question.correctionStatus === 'proposee';
}

export function eligible(questions: Question[], mode: Mode, progress: Progress, topic?: string) {
  return questions.filter(question => {
    if (!question.active || (topic && question.topic !== topic)) return false;
    if (mode === 'review') return !scored(question);
    if (!scored(question)) return false;
    if (mode === 'unseen') return !progress[question.id];
    if (mode === 'errors') return progress[question.id]?.correct === false;
    return true;
  });
}

export function orderTopicQuestions(questions: Question[], progress: Progress) {
  return [...questions].sort((first, second) =>
    Number(Boolean(progress[first.id])) - Number(Boolean(progress[second.id])) || first.id - second.id,
  );
}

export function shuffle<T>(values: T[], random = Math.random): T[] {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

export function grade(question: Question, selected: string[]): Answer {
  const ids = new Set(selected);
  if (ids.size !== selected.length || selected.some(id => !question.options.some(option => option.id === id))) {
    throw new Error('Choix invalides.');
  }
  if (question.selection === 'single' && ids.size > 1) throw new Error('Un seul choix est autorisé.');
  return {
    selected,
    correct: scored(question)
      ? ids.size === question.correctOptionIds.length && question.correctOptionIds.every(id => ids.has(id))
      : null,
  };
}

export function publicQuestion(question: Question) {
  return {
    id: question.id,
    topic: question.topic,
    prompt: question.prompt,
    selection: question.selection,
    options: question.options.map(({ id, text }) => ({ id, text })),
  };
}

export function statistics(questions: Question[], attempts: { id: number; correct: boolean }[]) {
  const active = new Set(questions.filter(question => question.active && scored(question)).map(question => question.id));
  const covered = new Set(attempts.filter(attempt => active.has(attempt.id)).map(attempt => attempt.id));
  return {
    correct: attempts.filter(attempt => attempt.correct).length,
    attempts: attempts.length,
    covered: covered.size,
    eligible: active.size,
  };
}
