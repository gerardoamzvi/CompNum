import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { questionBank, questions as reference, topics } from '../lib/bank';
import { dashboard } from './quiz/actions';
import { requireUserWhenConfigured } from '../lib/supabase';

const labels = {
  practice: 'Entraînement', exam: 'Examen blanc', unseen: 'Questions inédites',
  errors: 'Erreurs à refaire', review: 'Révision non notée',
};

function rate(correct: number, total: number) {
  return total ? new Intl.NumberFormat('fr-FR', { style: 'percent' }).format(correct / total) : '—';
}

export const dynamic = 'force-dynamic';

export default async function Home() {
  await requireUserWhenConfigured();
  let progress: Awaited<ReturnType<typeof dashboard>> = null;
  const questions = await questionBank().catch(() => reference);
  let unavailable = false;
  try { progress = await dashboard(); } catch { unavailable = true; }

  return <main>
    <section className="hero">
      <p className="eyebrow">L1 Économie-Gestion</p>
      <h1>Compétences numériques</h1>
      <p>{questions.length} questions d’annales et d’entraînement</p>
      <div className="controls">
        <Link className="button" href="/quiz">S’entraîner</Link>
        <Link className="button secondary" href="/quiz?mode=exam">Examen blanc</Link>
        {progress && <Link className="button secondary" href="/quiz?mode=unseen">Questions inédites</Link>}
      </div>
    </section>
    {unavailable && <p role="status">La progression est momentanément indisponible.</p>}
    {progress && <section className="progress-summary">
      <h2>Ma progression</h2>
      <div className="progress-figures">
        <p>{progress.overall.covered}/{progress.overall.eligible} questions notées tentées</p>
        <p>{progress.overall.attempts ? rate(progress.overall.correct, progress.overall.attempts) + ' de réussite' : 'Aucune tentative notée'}</p>
      </div>
    </section>}
    <section>
      <h2>Thèmes</h2>
      <ul className="topic-grid">{Object.entries(topics).map(([id, label]) => {
        const stats = progress?.topics.find(topic => topic.id === id);
        const total = stats?.eligible ?? questions.filter(question => question.active && question.topic === id).length;
        const detail = stats
          ? `${stats.covered} sur ${total} questions notées tentées${stats.attempts ? ' · ' + rate(stats.correct, stats.attempts) + ' de réussite' : ''}`
          : `${total} ${total === 1 ? 'question' : 'questions'}`;
        return <li key={id}>
          <Link className="topic" href={'/quiz?topic=' + id}>
            <span className="topic-name">{label}{' '}
              <span className="topic-detail" aria-hidden="true" title={detail}>({stats ? stats.covered + '/' : ''}{total})</span>
              <span className="sr-only">, {detail}</span>
            </span>
            <ChevronRight size={16} aria-hidden />
          </Link>
        </li>;
      })}</ul>
    </section>
    {progress && progress.sessions.length > 0 && <section>
      <h2>Sessions récentes</h2>
      <ul>{progress.sessions.map(session => <li key={session.id}>
        <Link href={'/quiz?session=' + session.id}>{labels[session.mode]} · {session.answered}/{session.total} · {session.finished ? 'Terminée' : 'En cours'}</Link>
      </li>)}</ul>
    </section>}
    <footer><Link href="/quiz?mode=review">Réviser les questions dont la correction reste à vérifier</Link></footer>
  </main>;
}
