'use server';

import { randomUUID } from 'node:crypto';
import { questionBank, topics } from '../../lib/bank';
import { eligible, grade, orderTopicQuestions, publicQuestion, shuffle, statistics } from '../../lib/quiz';
import type { Answer, Mode, Progress, Question } from '../../lib/quiz';
import { currentUser, database } from '../../lib/supabase';

type Session = {
  id: string;
  mode: Mode;
  questions: ReturnType<typeof publicQuestion>[];
  answers: Record<number, Answer & { gradedAt?: string }>;
  finished: boolean;
};

type Stored = {
  id: string;
  mode: Mode;
  snapshots: Question[];
  answers: Record<number, Answer & { gradedAt?: string }>;
  finished: boolean;
  revision: number;
  updated_at: string;
};

const columns = 'id,mode,snapshots,answers,finished,revision,updated_at';
const modes: Mode[] = ['practice', 'exam', 'unseen', 'errors', 'review'];

function view(row: Stored): Session {
  return {
    id: row.id, mode: row.mode, questions: row.snapshots.map(publicQuestion),
    answers: row.answers, finished: row.finished,
  };
}

async function history(userId: string) {
  const client = database();
  const rows: Stored[] = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from('quiz_sessions').select(columns)
      .eq('user_id', userId).order('updated_at', { ascending: false }).order('id')
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error('Impossible de lire la progression.');
    rows.push(...data as Stored[]);
    if (data.length < pageSize) return rows;
  }
}

function attempts(rows: Stored[]) {
  return rows.flatMap(row => row.snapshots.flatMap(question => {
    const answer = row.answers[question.id];
    return typeof answer?.correct === 'boolean'
      ? [{ id: question.id, topic: question.topic, correct: answer.correct, date: answer.gradedAt ?? row.updated_at }]
      : [];
  })).sort((left, right) => right.date.localeCompare(left.date));
}

export async function dashboard() {
  const user = await currentUser();
  if (!user || !process.env.SUPABASE_SECRET_KEY) return null;
  const [rows, questions] = await Promise.all([history(user.id), questionBank()]);
  const items = attempts(rows);
  return {
    overall: statistics(questions, items),
    topics: Object.entries(topics).map(([id, label]) => ({
      id, label, ...statistics(questions.filter(question => question.topic === id), items.filter(item => item.topic === id)),
    })),
    sessions: rows.slice(0, 10).map(row => ({
      id: row.id, mode: row.mode, finished: row.finished, date: row.updated_at,
      total: row.snapshots.length, answered: Object.keys(row.answers).length,
    })),
  };
}

export async function startQuiz(mode: Mode, size: number, topic: string): Promise<Session | { error: string }> {
  if (!modes.includes(mode) || !Number.isSafeInteger(size) || size < 1 ||
      (topic && !Object.hasOwn(topics, topic))) throw new Error('Paramètres de session invalides.');

  const user = await currentUser();
  const progress: Progress = {};
  const personal = Boolean(user && process.env.SUPABASE_SECRET_KEY);
  const needsProgress = mode === 'errors' || mode === 'unseen';
  const orderedTopic = Boolean(topic) && (mode === 'practice' || mode === 'unseen');
  if (needsProgress && !personal) throw new Error('Connecte-toi pour utiliser ce mode.');
  if (user && personal && (needsProgress || orderedTopic)) {
    for (const item of attempts(await history(user.id))) progress[item.id] ??= item;
  }
  const pool = eligible(await questionBank(), mode, progress, mode === 'exam' ? undefined : topic);
  if (mode === 'exam' && pool.length < 60) return { error: 'Il faut 60 questions actives et notées pour lancer un examen.' };
  if (mode === 'unseen' && !pool.length) {
    return { error: 'Il ne reste aucune question inédite pour ce choix. Sélectionne « Toutes les questions » pour réviser.' };
  }
  if (!pool.length) return { error: 'Aucune question disponible pour ces critères.' };
  const ordered = orderedTopic ? orderTopicQuestions(pool, progress) : shuffle(pool);
  const snapshots = ordered.slice(0, mode === 'exam' ? 60 : size)
    .map(question => ({ ...question, options: shuffle(question.options) }));
  const row: Stored = {
    id: user && process.env.SUPABASE_SECRET_KEY ? randomUUID() : '',
    mode, snapshots, answers: {}, finished: false, revision: 0, updated_at: new Date().toISOString(),
  };
  if (row.id && user) {
    const { error } = await database().from('quiz_sessions').insert({ ...row, user_id: user.id });
    if (error) throw new Error('Impossible de créer la session.');
  }
  return view(row);
}

async function ownedSession(id: string) {
  const user = await currentUser();
  if (!user) throw new Error('Connecte-toi pour accéder à cette session.');
  const client = database();
  const { data, error } = await client.from('quiz_sessions').select(columns)
    .eq('id', id).eq('user_id', user.id).single();
  if (error) throw new Error('Session introuvable.');
  return { row: data as Stored, userId: user.id, client };
}

export async function resumeQuiz(id: string) {
  return view((await ownedSession(id)).row);
}

function feedback(question: Question, answer: Answer) {
  return {
    ...answer,
    options: question.options.map(({ id, correct, explanation }) => ({ id, correct, explanation })),
    takeaway: question.takeaway,
    pages: question.coursePages,
    reviewNote: question.reviewNote,
    referenceUrls: question.referenceUrls,
  };
}

export async function submitQuiz(
  id: string, mode: Mode, responses: Record<number, string[]>,
) {
  const owned = id ? await ownedSession(id) : null;
  const row = owned?.row;
  const actualMode = row?.mode ?? mode;
  const ids = Object.keys(responses).map(Number);
  if (!modes.includes(actualMode) || ids.length === 0) throw new Error('Réponses invalides.');
  if (actualMode === 'exam' && ids.length !== 60) throw new Error('Remets les 60 réponses ensemble.');
  const pool = row?.snapshots ?? await questionBank();
  if (ids.length > pool.length) throw new Error('Trop de réponses pour cette session.');
  const results: Record<number, ReturnType<typeof feedback>> = {};
  const answers = { ...row?.answers };
  for (const questionId of ids) {
    const question = pool.find(item => item.id === questionId);
    if (!question || !Array.isArray(responses[questionId])) throw new Error('Question inconnue.');
    if (row?.finished && !answers[questionId]) throw new Error('La session est terminée.');
    answers[questionId] ??= { ...grade(question, responses[questionId]), gradedAt: new Date().toISOString() };
    results[questionId] = feedback(question, answers[questionId]);
  }
  if (owned && !owned.row.finished && ids.some(questionId => !owned.row.answers[questionId])) {
    const { client, userId, row: stored } = owned;
    const finished = Object.keys(answers).length === stored.snapshots.length;
    const { data, error } = await client.from('quiz_sessions')
      .update({ answers, finished, revision: stored.revision + 1, updated_at: new Date().toISOString() })
      .eq('id', id).eq('user_id', userId).eq('revision', stored.revision).select('id').maybeSingle();
    if (error || !data) throw new Error('La session a changé. Recharge-la avant de réessayer.');
  }
  return results;
}
