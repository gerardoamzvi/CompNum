import Quiz from './quiz';
import { resumeQuiz } from './actions';
import { questionBank, questions, topics } from '../../lib/bank';
import { requireUserWhenConfigured } from '../../lib/supabase';

export default async function QuizPage({ searchParams }: {
  searchParams: Promise<{ topic?: string; mode?: string; session?: string }>;
}) {
  const { topic, mode, session } = await searchParams;
  const user = await requireUserWhenConfigured();
  const bankSize = (await questionBank().catch(() => questions)).filter(question => question.active).length;
  let resumed = null;
  if (session && user) {
    try { resumed = await resumeQuiz(session); }
    catch { /* The requested session is unavailable to this user. */ }
  }

  return <main>
    <h1>Réviser</h1>
    {session && !resumed && <p role="status">Cette session est indisponible.</p>}
    <Quiz topics={topics} initialTopic={topic && Object.hasOwn(topics, topic) ? topic : ''}
      initialMode={mode === 'exam' ? 'exam' : mode === 'review' ? 'review' : 'practice'}
      bankSize={bankSize}
      initialSession={resumed} personal={Boolean(user && process.env.SUPABASE_SECRET_KEY)} />
  </main>;
}
