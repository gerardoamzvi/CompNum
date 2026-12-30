'use server';

import { redirect } from 'next/navigation';
import { authClient, authConfigured } from '../../lib/supabase';

function status(message: string, operation?: FormDataEntryValue | null): never {
  const query = new URLSearchParams({ message });
  if (operation === 'signup' || operation === 'reset') query.set('mode', operation);
  if (operation === 'update') query.set('recovery', '1');
  redirect('/compte?' + query.toString());
}

export async function account(form: FormData) {
  if (!authConfigured()) status('La connexion est indisponible sur cette instance.');
  const client = await authClient();
  const operation = form.get('operation');
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  const site = process.env.COMPNUM_SITE_URL ??
    (process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : 'http://localhost:3000');

  if (operation === 'logout') {
    await client.auth.signOut();
    redirect('/compte');
  }
  if (operation === 'reset') {
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: site + '/auth/callback?recovery=1' });
    if (error) status('La demande de récupération a échoué. Réessaie dans quelques instants.', operation);
    status('Si un compte correspond à cette adresse, un lien de récupération sera envoyé.', operation);
  }
  if (password.length < 8) status('Le mot de passe doit comporter au moins 8 caractères.', operation);
  if (operation === 'update') {
    const { error } = await client.auth.updateUser({ password });
    if (error) redirect('/compte?recovery=1&message=Modification%20du%20mot%20de%20passe%20impossible.');
    status('Mot de passe mis à jour.');
  }
  if (operation === 'signup') {
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: site + '/auth/callback' } });
    if (error) status('Inscription impossible. Vérifie ton adresse et réessaie.', operation);
    if (data.session) redirect('/');
    status('Vérifie ta boîte de réception pour confirmer ton adresse.', operation);
  }
  if (operation !== 'login') status('Action inconnue.');
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) status('Connexion impossible. Vérifie ton adresse, ton mot de passe et la confirmation de ton compte.');
  redirect('/');
}
