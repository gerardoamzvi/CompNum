import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import bank from '../data/questions.json';
import type { Question } from './quiz';
import { database } from './supabase';

export const questions: Question[] = bank.questions;
export const topics: Record<string, string> = bank.topics;

export async function storedQuestions(client: SupabaseClient): Promise<Question[]> {
  const size = 200;
  const items: Question[] = [];
  let lastId = 0;
  while (true) {
    const { data, error } = await client.from('question_bank').select('id,active,payload')
      .gt('id', lastId).order('id').limit(size);
    if (error) throw new Error('La banque de questions est indisponible.');
    items.push(...data.map(row => ({ ...row.payload as Question, active: row.active })));
    if (data.length < size) return items;
    lastId = data[data.length - 1].id;
  }
}

export async function questionBank() {
  if (!process.env.SUPABASE_SECRET_KEY) return questions;
  const stored = await storedQuestions(database());
  return stored.length ? stored : questions;
}
