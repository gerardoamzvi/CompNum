import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { eligible, grade, orderTopicQuestions, publicQuestion, shuffle, statistics } from '../lib/quiz.ts';

const bank = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));

test('La banque contient les 150 ID uniques, dont 144 notés et 6 à vérifier', () => {
  assert.deepEqual(bank.questions.map(question => question.id), Array.from({ length: 150 }, (_, index) => index + 1));
  assert.equal(eligible(bank.questions, 'exam', {}).length, 144);
  assert.equal(bank.questions.filter(question => question.origin === 'entrainement_cours').length, 127);
  assert.equal(new Set(bank.questions.map(question => question.legacyId)).size, 150);
  assert.deepEqual(eligible(bank.questions, 'review', {}).map(question => question.id), [7, 9, 11, 15, 16, 21]);
  for (const question of bank.questions) {
    assert.ok(bank.topics[question.topic]);
    assert.deepEqual(question.options.filter(option => option.correct).map(option => option.id).sort(), [...question.correctOptionIds].sort());
  }
});

test('Un thème propose les inédites en premier et reprend l’ordre des ID une fois tout tenté', () => {
  const pool = eligible(bank.questions, 'practice', {}, 'intro').reverse();
  const progress = {
    24: { correct: true, date: '2026-12-30' },
    122: { correct: false, date: '2026-12-30' },
  };
  assert.deepEqual(orderTopicQuestions(pool, progress).map(question => question.id), [25, 121, 123, 124, 24, 122]);
  const done = Object.fromEntries(pool.map(question => [question.id, { correct: true, date: '2026-12-30' }]));
  assert.deepEqual(orderTopicQuestions(pool, done).map(question => question.id), [24, 25, 121, 122, 123, 124]);
  assert.deepEqual(pool.map(question => question.id), [124, 123, 122, 121, 25, 24]);
});

test('Le tirage est sans doublon et préserve la source', () => {
  const pool = eligible(bank.questions, 'exam', {});
  const draw = shuffle(pool, () => 0).slice(0, 60);
  assert.equal(new Set(draw.map(question => question.id)).size, 60);
  assert.equal(pool[0].id, 1);
  assert.notEqual(draw[0].id, pool[0].id);
});

test('La correction exacte ignore l’ordre et rejette les choix invalides', () => {
  const question = eligible(bank.questions, 'exam', {}).find(item => item.correctOptionIds.length > 1);
  assert.equal(grade(question, [...question.correctOptionIds].reverse()).correct, true);
  assert.equal(grade(question, question.correctOptionIds.slice(1)).correct, false);
  assert.throws(() => grade(question, ['inconnu']));
  assert.throws(() => grade(question, [question.options[0].id, question.options[0].id]));
  assert.equal(grade(eligible(bank.questions, 'review', {})[0], []).correct, null);
});

test('Le DTO public ne contient aucune correction', () => {
  const { options, ...fields } = publicQuestion(bank.questions[0]);
  assert.deepEqual(Object.keys(fields), ['id', 'topic', 'prompt', 'selection']);
  assert.deepEqual(Object.keys(options[0]), ['id', 'text']);
});

test('Les filtres et statistiques distinguent tentatives et couverture', () => {
  const progress = { 1: { correct: false, date: '2026-12-30' } };
  assert.deepEqual(eligible(bank.questions, 'errors', progress).map(question => question.id), [1]);
  assert.equal(eligible(bank.questions, 'unseen', progress).length, 143);
  assert.deepEqual(statistics(bank.questions, [{ id: 1, correct: false }, { id: 1, correct: true }]),
    { attempts: 2, correct: 1, covered: 1, eligible: 144 });
});
