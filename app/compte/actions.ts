'use server';

import { redirect } from 'next/navigation';
import { authClient, authConfigured } from '../../lib/supabase';

function status(message: string): never {
  redirect('/compte?message=' + encodeURIComponent(message));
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
    redirect('/');
  }
  if (operation === 'reset') {
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: site + '/auth/callback?recovery=1' });
    if (error) status('La demande de récupération a échoué. Réessaie dans quelques instants.');
    status('Si un compte correspond à cette adresse, un lien de récupération sera envoyé.');
  }
  if (password.length < 8) status('Le mot de passe doit comporter au moins 8 caractères.');
  if (operation === 'update') {
    const { error } = await client.auth.updateUser({ password });
    if (error) redirect('/compte?recovery=1&message=Modification%20du%20mot%20de%20passe%20impossible.');
    status('Mot de passe mis à jour.');
  }
  if (operation === 'signup') {
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: site + '/auth/callback' } });
    if (error) status('Inscription impossible. Vérifie ton adresse et réessaie.');
    if (data.session) redirect('/');
    status('Vérifie ta boîte de réception pour confirmer ton adresse.');
  }
  if (operation !== 'login') status('Action inconnue.');
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) status('Connexion impossible. Vérifie ton adresse, ton mot de passe et la confirmation de ton compte.');
  redirect('/');
}
