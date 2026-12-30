'use server';

import { isDeepStrictEqual } from 'node:util';
import { revalidatePath } from 'next/cache';
import { adminAccess } from '../../lib/supabase';
import { questions, storedQuestions, topics } from '../../lib/bank';
import { validateImport } from '../../lib/import';

export async function importBank(input: string, commit: boolean) {
  const access = await adminAccess();
  if (!access) return { errors: ['Accès administrateur requis.'], count: 0 };
  if (typeof input !== 'string' || Buffer.byteLength(input, 'utf8') > 700_000) return { errors: ['Fichier trop volumineux.'], count: 0 };
  try {
    const { questions: items, errors } = validateImport(JSON.parse(input.replace(/^\uFEFF/, '')), topics);
    if (errors.length) return { errors, count: items.length };

    const existing = await storedQuestions(access.client);
    const byId = new Map(existing.map(item => [item.id, item]));
    const byLegacy = new Map(existing.map(item => [item.legacyId, item]));
    for (const item of items) {
      const match = byLegacy.get(item.legacyId);
      if ((match && match.id !== item.id) || (!match && byId.has(item.id))) errors.push('Conflit d’identifiant pour la question ' + item.id + '.');
      else if (!match && item.version !== 1) errors.push('Version initiale attendue pour ' + item.legacyId + '.');
      else if (match && !isDeepStrictEqual({ ...match, active: item.active }, item) && item.version !== match.version + 1) {
        errors.push('Version incompatible pour la question ' + item.id + '.');
      }
    }
    if (errors.length || !commit) return { errors, count: items.length };
    if (!existing.length) return { errors: ['Initialise d’abord la banque de référence.'], count: 0 };
    const imported = await access.client.rpc('compnum_import', { actor_id: access.user.id, items });
    if (imported.error) return { errors: [imported.error.message], count: 0 };
    revalidatePath('/');
    revalidatePath('/admin');
    return { errors: [], count: items.length };
  } catch (failure) {
    return { errors: [failure instanceof Error ? failure.message : 'Import impossible.'], count: 0 };
  }
}

export async function seedBank() {
  const access = await adminAccess();
  if (!access) return;
  const result = await access.client.rpc('compnum_import', { actor_id: access.user.id, items: questions, initial_seed: true });
  if (result.error) throw new Error(result.error.message);
  revalidatePath('/');
  revalidatePath('/admin');
}

export async function toggleQuestion(form: FormData) {
  const access = await adminAccess();
  if (!access) return;
  const id = Number(form.get('id'));
  const active = form.get('active');
  if (!Number.isSafeInteger(id) || id < 1 || (active !== 'true' && active !== 'false')) return;
  const { error } = await access.client.from('question_bank').update({ active: active === 'true' }).eq('id', id);
  if (error) throw new Error('Modification impossible.');
  revalidatePath('/');
  revalidatePath('/admin');
}
