import Link from 'next/link';
import { ArrowRight, BookOpen, ClipboardList } from 'lucide-react';
import { questionBank, questions as reference, topics } from '../lib/bank';
import { dashboard } from './quiz/actions';

const labels = {
  practice: 'Entraînement', exam: 'Examen blanc', unseen: 'Questions inédites',
  errors: 'Erreurs à refaire', review: 'Révision non notée',
};

function rate(correct: number, total: number) {
  return total ? new Intl.NumberFormat('fr-FR', { style: 'percent' }).format(correct / total) : '—';
}

export const dynamic = 'force-dynamic';

export default async function Home() {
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
        <Link className="button" href="/quiz"><BookOpen size={18} /> S’entraîner</Link>
        <Link className="button secondary" href="/quiz?mode=exam"><ClipboardList size={18} /> Examen blanc</Link>
      </div>
    </section>
    {unavailable && <p role="status">La progression est momentanément indisponible.</p>}
    {progress && <section>
      <h2>Ma progression</h2>
      <p>Réussite · {rate(progress.overall.correct, progress.overall.attempts)} ({progress.overall.correct}/{progress.overall.attempts})</p>
      <p>Couverture · {progress.overall.covered}/{progress.overall.eligible} questions</p>
    </section>}
    <section>
      <h2>Thèmes</h2>
      <div className="grid">{Object.entries(topics).map(([id, label]) => {
        const stats = progress?.topics.find(topic => topic.id === id);
        return <Link className="card topic" href={'/quiz?topic=' + id} key={id}>
          <div><strong>{label}</strong>
            <p>{stats ? stats.covered + '/' + stats.eligible + ' tentées · ' + rate(stats.correct, stats.attempts)
              : questions.filter(question => question.active && question.topic === id).length + ' questions'}</p>
          </div><ArrowRight size={18} aria-hidden />
        </Link>;
      })}</div>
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
