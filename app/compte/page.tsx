import Link from 'next/link';
import { account } from './actions';
import { adminAccess, authConfigured, currentUser } from '../../lib/supabase';

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ message?: string; recovery?: string }>;
}) {
  const { message, recovery } = await searchParams;
  const user = await currentUser();

  return <main>
    <h1>Mon compte</h1>
    {message && <p role="status">{message}</p>}
    {!authConfigured() ? <p>La connexion est indisponible sur cette instance.</p> : user ? <>
      <p>{user.email}</p>
      {await adminAccess() && <p><Link href="/admin">Administration</Link></p>}
      {recovery === '1' && <form action={account} className="card">
        <label>Nouveau mot de passe<input required minLength={8} type="password" name="password" autoComplete="new-password" /></label>
        <button name="operation" value="update">Enregistrer le mot de passe</button>
      </form>}
      <form action={account}><button name="operation" value="logout">Se déconnecter</button></form>
    </> : <div className="grid">
      {(['login', 'signup', 'reset'] as const).map(operation => {
        const label = { login: 'Se connecter', signup: 'Créer un compte', reset: 'Récupérer le mot de passe' }[operation];
        return <form className="card" action={account} key={operation}>
          <h2>{label}</h2>
          <label>Adresse e-mail<input name="email" type="email" autoComplete="email" required /></label>
          {operation !== 'reset' && <label>Mot de passe<input name="password" type="password" minLength={8}
            autoComplete={operation === 'signup' ? 'new-password' : 'current-password'} required /></label>}
          <button name="operation" value={operation}>{label}</button>
        </form>;
      })}
    </div>}
  </main>;
}
