import Quiz from './quiz';
import { resumeQuiz } from './actions';
import { questionBank, questions, topics } from '../../lib/bank';
import { requireUserWhenConfigured } from '../../lib/supabase';

export default async function QuizPage({ searchParams }: {
  searchParams: Promise<{ topic?: string; mode?: string; session?: string }>;
}) {
  const { topic, mode, session } = await searchParams;
  const user = await requireUserWhenConfigured();
  const personal = Boolean(user && process.env.SUPABASE_SECRET_KEY);
  const selectedTopic = topic && Object.hasOwn(topics, topic) ? topic : '';
  const initialMode = mode === 'exam' || mode === 'review' || (mode === 'unseen' && personal)
    ? mode : 'practice';
  const bankSize = (await questionBank().catch(() => questions)).filter(question => question.active).length;
  let resumed = null;
  if (session && user) {
    try { resumed = await resumeQuiz(session); }
    catch { /* The requested session is unavailable to this user. */ }
  }

  return <main>
    <h1>Réviser</h1>
    {session && !resumed && <p role="status">Cette session est indisponible.</p>}
    <Quiz key={JSON.stringify([selectedTopic, initialMode, session])} topics={topics}
      initialTopic={selectedTopic} initialMode={initialMode}
      bankSize={bankSize}
      initialSession={resumed} personal={personal} />
  </main>;
}
