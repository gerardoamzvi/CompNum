'use client';

import { useState, useTransition } from 'react';
import { startQuiz, submitQuiz } from './actions';
import type { Mode } from '../../lib/quiz';

type Session = Exclude<Awaited<ReturnType<typeof startQuiz>>, { error: string }>;
type Feedback = Awaited<ReturnType<typeof submitQuiz>>;

export const modeLabels: Record<Mode, string> = {
  practice: 'Entraînement', exam: 'Examen blanc', unseen: 'Questions inédites',
  errors: 'Erreurs à refaire', review: 'Révision non notée',
};

export default function Quiz({ topics, initialTopic, initialMode, initialSession, personal, bankSize }: {
  topics: Record<string, string>;
  initialTopic: string;
  initialMode: Mode;
  initialSession: Session | null;
  personal: boolean;
  bankSize: number;
}) {
  const [mode, setMode] = useState(initialMode);
  const [topic, setTopic] = useState(initialTopic);
  const maxSize = Math.max(1, bankSize);
  const [size, setSize] = useState(Math.min(10, maxSize));
  const [session, setSession] = useState(initialSession);
  const firstUnanswered = initialSession?.questions.findIndex(item => !initialSession.answers[item.id]) ?? 0;
  const [index, setIndex] = useState(Math.max(0, firstUnanswered));
  const [selected, setSelected] = useState<Record<number, string[]>>({});
  const [feedback, setFeedback] = useState<Feedback>({});
  const [complete, setComplete] = useState(initialSession?.finished ?? false);
  const [error, setError] = useState('');
  const [pending, transition] = useTransition();
  const question = session?.questions[index];
  const choices = question ? selected[question.id] ?? session?.answers[question.id]?.selected ?? [] : [];
  const correction = question ? feedback[question.id] : undefined;
  const exam = session?.mode === 'exam';
  const review = session?.mode === 'review';
  const historical = session?.answers[question?.id ?? 0];
  const answers = { ...session?.answers, ...feedback };

  function run(action: () => Promise<void>) {
    setError('');
    transition(async () => {
      try { await action(); }
      catch (failure) { setError(failure instanceof Error ? failure.message : 'Une erreur est survenue.'); }
    });
  }

  function submit() {
    if (!session || !question) return;
    if (exam && !complete && index < session.questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    run(async () => {
      const responses = exam
        ? Object.fromEntries(session.questions.map(item => [item.id, selected[item.id] ?? session.answers[item.id]?.selected ?? []]))
        : { [question.id]: choices };
      const result = await submitQuiz(session.id, session.mode, responses);
      setFeedback(previous => ({ ...previous, ...result }));
      if (exam) { setComplete(true); setIndex(0); }
    });
  }

  return <>
    {error && <p role="alert" className="notice">{error}</p>}
    {!session || !question ? <form className="card setup" onSubmit={event => {
      event.preventDefault();
      run(async () => {
        const result = await startQuiz(mode, size, topic);
        if ('error' in result) {
          setError(result.error);
          return;
        }
        setSession(result);
        setIndex(0);
        setSelected({});
        setFeedback({});
        setComplete(false);
      });
    }}>
      <label>Mode<select value={mode} onChange={event => setMode(event.target.value as Mode)}>
        {Object.entries(modeLabels).map(([id, label]) => <option key={id} value={id}
          disabled={!personal && (id === 'errors' || id === 'unseen')}>{id === 'practice' ? 'Toutes les questions' : label}</option>)}
      </select></label>
      {mode === 'exam' ? <p>60 questions tirées dans toute la banque notée, y compris celles déjà faites. Correction après la remise.</p> : <>
        <label>Thème<select value={topic} onChange={event => setTopic(event.target.value)}>
          <option value="">Tous les thèmes</option>
          {Object.entries(topics).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        <label>Nombre de questions souhaité<input type="number" min={1} max={maxSize} value={size}
          required onChange={event => setSize(event.target.valueAsNumber)} /></label>
        {mode === 'unseen' && <p>Seules les questions encore jamais notées sont tirées. La session peut comporter moins de questions que demandé.</p>}
        {mode === 'practice' && topic && personal &&
          <p>Les questions inédites passent en premier. Les questions déjà faites complètent la session si besoin.</p>}
      </>}
      <button disabled={pending}>{pending ? 'Préparation…' : 'Commencer'}</button>
    </form> : <section className="card quiz" aria-label="Session de révision">
      {complete && <p role="status" className="notice">{review
        ? 'Révision terminée'
        : 'Score · ' + Object.values(answers).filter(answer => answer.correct).length + ' / ' + session.questions.length}</p>}
      <p className="eyebrow">{modeLabels[session.mode]} · {index + 1} / {session.questions.length} · Question nº {question.id}</p>
      <p>{topics[question.topic]}</p>
      {review && <p className="notice">Interprétation à vérifier. Cette question ne compte pas dans le score.</p>}
      <fieldset disabled={pending || Boolean(correction || historical) || complete}>
        <legend>{question.prompt}</legend>
        {question.options.map(option => {
          const detail = correction?.options.find(item => item.id === option.id);
          return <div key={option.id} className="option">
            <label>
              <input type={question.selection === 'single' ? 'radio' : 'checkbox'} name="choice"
                checked={choices.includes(option.id)} onChange={event => {
                  const next = question.selection === 'single' ? [option.id]
                    : event.target.checked ? [...choices, option.id] : choices.filter(id => id !== option.id);
                  setSelected(previous => ({ ...previous, [question.id]: next }));
                }} />
              <span>{option.text}</span>
            </label>
            {detail && <p>{detail.correct ? 'Correct' : 'Incorrect'} · {detail.explanation}</p>}
          </div>;
        })}
      </fieldset>
      {correction && <aside className="notice">
        {correction.correct !== null && <strong>{correction.correct ? 'Bonne réponse' : 'Réponse incorrecte'}</strong>}
        {correction.reviewNote && <p>{correction.reviewNote}</p>}
        <p>{correction.takeaway}</p>
        {correction.pages.length > 0 && <p>Pages du cours · {correction.pages.join(', ')}</p>}
        {correction.referenceUrls?.filter(url => /^https?:\/\//i.test(url)).map(url =>
          <p key={url}><a href={url}>Consulter la référence</a></p>)}
        <small>Correction proposée</small>
      </aside>}
      <div className="controls">
        {index > 0 && <button className="secondary" disabled={pending} onClick={() => setIndex(index - 1)}>Précédente</button>}
        {!correction && (!complete || historical) && <button disabled={pending || (!exam && !review && !historical && !choices.length)}
          onClick={submit}>{pending ? 'Validation…' : historical || complete ? 'Voir la correction'
          : exam ? index === session.questions.length - 1 ? 'Remettre l’examen' : 'Suivante'
          : review ? 'Voir la correction proposée' : 'Valider'}</button>}
        {(correction || historical || complete) && index < session.questions.length - 1 &&
          <button disabled={pending} onClick={() => setIndex(index + 1)}>Suivante</button>}
        {correction && !complete && index === session.questions.length - 1 &&
          <button onClick={() => setComplete(true)}>Voir le bilan</button>}
        {complete && <button className="secondary" onClick={() => setSession(null)}>Nouvelle session</button>}
      </div>
    </section>}
  </>;
}
