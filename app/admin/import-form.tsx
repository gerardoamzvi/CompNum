'use client';

import { useState, useTransition } from 'react';
import { importBank } from './actions';

export default function ImportForm() {
  const [file, setFile] = useState<File>();
  const [report, setReport] = useState<{ errors: string[]; count: number }>();
  const [imported, setImported] = useState(false);
  const [pending, transition] = useTransition();

  function submit(commit: boolean) {
    if (!file) return;
    if (file.size > 700_000) {
      setReport({ errors: ['La taille maximale du fichier est de 700 Ko.'], count: 0 });
      return;
    }
    transition(async () => {
      try {
        const result = await importBank(await file.text(), commit);
        setReport(result);
        setImported(commit && !result.errors.length);
      } catch {
        setReport({ errors: ['Le fichier n’a pas pu être traité.'], count: 0 });
      }
    });
  }

  return <section className="card">
    <h2>Importer des questions</h2>
    <p>Pour une mise à jour, conserve l’ID et le legacyId et incrémente la version si le contenu change.</p>
    <label>Fichier JSON V2 <input type="file" accept=".json,application/json" disabled={pending}
      onChange={event => { setFile(event.target.files?.[0]); setReport(undefined); setImported(false); }} /></label>
    <div className="controls">
      <button disabled={!file || pending} onClick={() => submit(false)}>Vérifier le fichier</button>
      {report && !report.errors.length && !imported &&
        <button disabled={pending} onClick={() => submit(true)}>Confirmer l’import</button>}
    </div>
    {report && <div role="status"><p>{report.count} question(s) {imported ? 'importée(s)' : 'validée(s)'}</p>
      <ul>{report.errors.map((error, index) => <li key={index}>{error}</li>)}</ul></div>}
  </section>;
}
