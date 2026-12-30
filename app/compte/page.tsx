import Link from 'next/link';
import { account } from './actions';
import { adminAccess, authConfigured, currentUser } from '../../lib/supabase';

const titles = {
  login: 'Se connecter',
  signup: 'Créer un compte',
  reset: 'Mot de passe oublié',
};

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ message?: string; recovery?: string; mode?: string; confirmation?: string }>;
}) {
  const { message, recovery, mode, confirmation } = await searchParams;
  const user = await currentUser();
  const operation = mode === 'signup' || mode === 'reset' ? mode : 'login';

  if (!user && authConfigured() && confirmation === 'signup') {
    return <main className="auth-screen signup-confirmation">
      <h1>Merci pour ton inscription</h1>
      <p>Consulte ta boîte mail et clique sur le lien reçu pour confirmer ton adresse.</p>
    </main>;
  }

  return <main className={user ? undefined : 'auth-screen'}>
    <h1>{user ? 'Mon compte' : titles[operation]}</h1>
    {message && <p role="status">{message}</p>}
    {!authConfigured() ? <p>La connexion est indisponible sur cette instance.</p> : user ? <>
      <p>{user.email}</p>
      {await adminAccess() && <p><Link href="/admin">Administration</Link></p>}
      {recovery === '1' && <form action={account} className="card">
        <label>Nouveau mot de passe<input required minLength={8} type="password" name="password" autoComplete="new-password" /></label>
        <button name="operation" value="update">Enregistrer le mot de passe</button>
      </form>}
      <form action={account}><button name="operation" value="logout">Se déconnecter</button></form>
    </> : <>
      <form className="auth-form" action={account} key={operation}>
        <input type="hidden" name="operation" value={operation} />
        <label>Adresse e-mail<input name="email" type="email" autoComplete={operation === 'reset' ? 'email' : 'username'} required /></label>
        {operation !== 'reset' && <label>Mot de passe<input name="password" type="password" minLength={8}
          autoComplete={operation === 'signup' ? 'new-password' : 'current-password'} required /></label>}
        <button>{operation === 'reset' ? 'Envoyer le lien' : titles[operation]}</button>
      </form>
      <div className="auth-links">
        {operation !== 'login' && <Link href="/compte">Retour à la connexion</Link>}
        {operation === 'login' && <>
          <Link href="/compte?mode=signup">Créer un compte</Link>
          <Link href="/compte?mode=reset">Mot de passe oublié ?</Link>
        </>}
      </div>
    </>}
  </main>;
}
