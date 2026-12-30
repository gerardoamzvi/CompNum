import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const fromRoot = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(/^\uFEFF/, '');
const bank = JSON.parse(fromRoot('data/questions.json'));
const admin = '11111111-1111-4111-8111-111111111111';
const student = '22222222-2222-4222-8222-222222222222';

test('Les migrations isolent les données, préservent les versions et importent atomiquement', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create schema auth;
      create table auth.users (id uuid primary key);
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
    `);
    for (const migration of ['202612300001_quiz_sessions.sql', '202612300002_question_bank.sql']) {
      await db.exec(fromRoot('supabase/migrations/' + migration));
    }
    await db.query('insert into auth.users (id) values ($1), ($2)', [admin, student]);
    await db.query('insert into public.compnum_admins values ($1)', [admin]);
    await db.exec('set role authenticated');
    await assert.rejects(db.query('select * from public.question_bank'), /permission denied/);
    await assert.rejects(db.query('select * from public.quiz_sessions'), /permission denied/);
    await db.exec('set role service_role');

    const runImport = (items, initial = false, actor = admin) =>
      db.query('select public.compnum_import($1, $2::jsonb, $3)', [actor, JSON.stringify(items), initial]);

    await assert.rejects(runImport(bank.questions, true, student), /administrateur/);
    const reviewedIds = [3, 12, 20];
    const originalQuestions = bank.questions.slice(0, 120).map(question => {
      if (!reviewedIds.includes(question.id)) return question;
      const { referenceUrls, ...original } = question;
      return { ...original, version: 1, correctionStatus: 'interpretation_a_verifier', scoringMode: 'review_only' };
    });
    await runImport(originalQuestions, true);
    await db.exec('reset role');
    const reviewMigration = fromRoot('supabase/migrations/202612300003_reviewed_questions.sql');
    await db.exec(reviewMigration);
    await db.exec(reviewMigration);
    for (const id of reviewedIds) {
      const { rows } = await db.query(
        'select payload from public.question_versions where question_id = $1 order by version', [id],
      );
      assert.deepEqual(rows.map(row => row.payload), [
        originalQuestions.find(question => question.id === id),
        bank.questions.find(question => question.id === id),
      ]);
    }
    await db.exec('set role service_role');
    await runImport(bank.questions.slice(120));
    const actualBank = await db.query('select payload from public.question_bank order by id');
    assert.deepEqual(actualBank.rows.map(row => row.payload), bank.questions);
    assert.deepEqual((await db.query('select id from public.question_bank order by id')).rows.map(row => row.id),
      bank.questions.map(question => question.id));

    const edited = { ...bank.questions[0], version: 2, takeaway: 'Rappel modifié en test.' };
    const newQuestion = { ...bank.questions[0], id: 850, legacyId: 'test-nouveau' };
    await runImport([edited, newQuestion]);
    const created = await db.query('select id, payload from public.question_bank where legacy_id = $1', [newQuestion.legacyId]);
    assert.equal(created.rows[0].id, 151);
    assert.equal(created.rows[0].payload.id, 151);
    await assert.rejects(runImport([
      { ...newQuestion, id: 860, legacyId: 'test-annulation' },
      { ...edited, takeaway: 'Version inchangée.' },
    ]), /Version attendue/);
    assert.equal((await db.query("select id from public.question_bank where legacy_id = 'test-annulation'")).rows.length, 0);

    await db.query('update public.question_bank set active = false where id = 1');
    assert.equal((await db.query('select active from public.question_bank where id = 1')).rows[0].active, false);
    await db.exec('reset role');
    const versions = await db.query('select version, payload from public.question_versions where question_id = 1 order by version');
    assert.deepEqual(versions.rows.map(row => row.payload.takeaway), [bank.questions[0].takeaway, edited.takeaway]);
  } finally {
    await db.close();
  }
});
