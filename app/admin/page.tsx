import Link from 'next/link';
import { notFound } from 'next/navigation';
import { seedBank, toggleQuestion } from './actions';
import { adminAccess } from '../../lib/supabase';
import ImportForm from './import-form';
import { topics, storedQuestions } from '../../lib/bank';

export const dynamic = 'force-dynamic';

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ topic?: string; page?: string }> }) {
  const access = await adminAccess();
  if (!access) notFound();
  const { topic, page } = await searchParams;
  const pageNumber = Math.max(1, Number.parseInt(page ?? '1', 10) || 1);
  const items = await storedQuestions(access.client);
  const users = await access.client.auth.admin.listUsers({ page: pageNumber, perPage: 25 });
  const filtered = items.filter(item => !topic || item.topic === topic);

  return <main>
    <h1>Administration</h1>
    {!items.length ? <form action={seedBank}><button>Initialiser la banque V2 de référence</button></form>
      : <ImportForm />}
    <section>
      <h2>Questions</h2>
      <div className="controls"><Link href="/admin">Tous les thèmes</Link>
        {Object.entries(topics).map(([id, label]) => <Link key={id} href={'/admin?topic=' + id}>{label}</Link>)}
      </div>
      <ul>{filtered.map(item => <li key={item.id}>
        <form action={toggleQuestion} className="controls">
          <input type="hidden" name="id" value={item.id} />
          <span>#{item.id} · v{item.version} · {item.prompt}</span>
          <button className="secondary" name="active" value={String(!item.active)}>
            {item.active ? 'Désactiver' : 'Activer'} la question {item.id}
          </button>
        </form>
      </li>)}</ul>
    </section>
    <section>
      <h2>Utilisateurs</h2>
      {users.error ? <p>Impossible de charger la liste.</p> : <ul>{users.data.users.map(user =>
        <li key={user.id}>{user.email ?? user.id} · {user.email_confirmed_at ? 'Adresse confirmée' : 'Confirmation en attente'}</li>)}</ul>}
      <div className="controls">
        {pageNumber > 1 && <Link href={'/admin?page=' + (pageNumber - 1)}>Page précédente</Link>}
        {(users.data?.users.length ?? 0) === 25 && <Link href={'/admin?page=' + (pageNumber + 1)}>Page suivante</Link>}
      </div>
    </section>
  </main>;
}
