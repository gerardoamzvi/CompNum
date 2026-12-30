import 'server-only';
import bank from '../data/questions.json';
import type { Question } from './quiz';

export const questions: Question[] = bank.questions;
export const topics: Record<string, string> = bank.topics;
