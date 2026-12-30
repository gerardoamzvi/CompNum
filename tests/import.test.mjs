import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateImport } from '../lib/import.ts';

const bank = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));

test('La banque V2 entière est acceptée et conservée sans modification', () => {
  const validated = validateImport(bank, bank.topics);
  assert.deepEqual(validated.errors, []);
  assert.deepEqual(validated.questions, bank.questions);
});

test('Les doublons et les corrections incohérentes sont signalés', () => {
  const question = bank.questions[0];
  const validated = validateImport({
    schemaVersion: 2,
    questions: [question, question, { ...bank.questions[1], correctOptionIds: ['absent'] }],
  }, bank.topics);
  assert.equal(validated.questions.length, 1);
  assert.match(validated.errors[0], /doublon/);
  assert.match(validated.errors[1], /incohérentes/);
});
