/* QCM et examens : composition, session question par question, correction commentée. */
import { useState, useMemo } from 'react';
import { useEntity } from '../lib/hooks';
import { create } from '../lib/db';
import { useAuth } from '../lib/auth';
import { NIVEAUX, fmtDate } from '../lib/labels';
import { Card, Badge, Button, PageHeader, Micro, Field, Select, EmptyState, ErrorBox, cn } from '../components/ui';

const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);

function Session({ questions, label, onExit }) {
  const { user } = useAuth();
  const [i, setI] = useState(0), [sel, setSel] = useState(null), [ok, setOk] = useState(false);
  const [rep, setRep] = useState([]), [done, setDone] = useState(false), [saved, setSaved] = useState(null), [err, setErr] = useState(null);
  const q = questions[i];
  const score = rep.filter((r) => r.correct).length, pct = Math.round((score / questions.length) * 100);

  function valider() { setOk(true); setRep([...rep, { q: q.intitule, correct: sel === q.bonne_reponse, explication: q.explication, reference: q.reference }]); }
  function suite() { setSel(null); setOk(false); if (i + 1 < questions.length) setI(i + 1); else setDone(true); }
  async function enregistrer() {
    setErr(null);
    try {
      const r = await create('ResultatExamen', { examen: label, niveau: null, domaine: label, score, total: questions.length, pourcentage: pct, candidat: user.name, details: rep });
      setSaved(r.queued ? 'En file d’attente (hors connexion).' : 'Score enregistré (confirmé par le serveur).');
    } catch (e) { setErr(e.message); }
  }
  if (done) return (
    <Card className="p-6"><p className="font-serif text-6xl">{pct} %</p><p className="mt-1 text-[14px]">{pct >= 70 ? 'Évaluation réussie' : 'Évaluation non réussie (seuil : 70 %)'} · {score}/{questions.length}</p>
      <ul className="mt-4 space-y-3">{rep.map((r, k) => <li key={k} className="text-[13px]"><span className={r.correct ? 'text-sage' : 'text-brick'}>{r.correct ? 'Correct' : 'Incorrect'}</span> : {r.q}<p className="text-[12px] text-muted">{r.explication} {r.reference && `(${r.reference})`}</p></li>)}</ul>
      {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}{saved && <p className="mt-3 text-[13px] text-sage">{saved}</p>}
      <div className="mt-5 flex gap-2">{!saved && <Button onClick={enregistrer}>Enregistrer le score</Button>}<Button variant="ghost" onClick={onExit}>Nouvel examen</Button></div></Card>);
  return (
    <Card className="p-6"><div className="mb-3 h-1.5 rounded-full bg-line"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(i / questions.length) * 100}%` }} /></div>
      <Micro className="!text-primary">Question {i + 1} / {questions.length}</Micro><h2 className="mt-1 text-xl">{q.intitule}</h2>
      <div className="mt-4 grid gap-2">{q.options.map((o, k) => (
        <button key={k} disabled={ok} onClick={() => setSel(k)} className={cn('flex gap-3 rounded-[12px] border p-3 text-left text-[14px]', ok ? (k === q.bonne_reponse ? 'border-sage bg-sagesoft' : k === sel ? 'border-brick bg-[#F6DEDB] dark:bg-[#40201D]' : 'border-line') : sel === k ? 'border-primary bg-soft' : 'border-line hover:bg-soft')}>
          <code className="text-primary">{'ABCD'[k]}</code>{o}</button>))}</div>
      {ok && <p className="mt-3 rounded-[10px] bg-soft p-3 text-[13px]">{q.explication} {q.reference && <span className="text-muted">({q.reference})</span>}</p>}
      <div className="mt-4 flex gap-2">{!ok ? <Button disabled={sel === null} onClick={valider}>Valider</Button> : <Button onClick={suite}>{i + 1 < questions.length ? 'Question suivante' : 'Voir le résultat'}</Button>}<Button variant="ghost" onClick={onExit}>Quitter</Button></div></Card>);
}

export default function Examens() {
  const qs = useEntity('Question'), res = useEntity('ResultatExamen');
  const [niv, setNiv] = useState('all'), [dom, setDom] = useState(''), [n, setN] = useState(5), [run, setRun] = useState(null);
  const domaines = [...new Set(qs.map((q) => q.domaine))];
  const pool = useMemo(() => qs.filter((q) => (niv === 'all' || String(q.niveau) === niv) && (!dom || q.domaine === dom)), [qs, niv, dom]);
  const last = [...res].sort((a, b) => b.created_date.localeCompare(a.created_date)).slice(0, 5);
  return (
    <>
      <PageHeader label="Évaluation des connaissances" title="QCM et examens" desc="Composez une évaluation, corrigez-la question par question et conservez votre score." />
      {run ? <Session questions={run.q} label={run.label} onExit={() => setRun(null)} /> : (
        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <Card className="p-6"><h2 className="mb-4 text-lg">Composer une évaluation</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Niveau"><Select value={niv} onChange={(e) => setNiv(e.target.value)}><option value="all">Tous</option>{Object.entries(NIVEAUX).map(([k, v]) => <option key={k} value={k}>Niveau {k} · {v}</option>)}</Select></Field>
              <Field label="Domaine"><Select value={dom} onChange={(e) => setDom(e.target.value)}><option value="">Tous</option>{domaines.map((d) => <option key={d}>{d}</option>)}</Select></Field>
              <Field label="Nombre de questions"><Select value={n} onChange={(e) => setN(Number(e.target.value))}>{[5, 10, 15, 20].map((x) => <option key={x}>{x}</option>)}</Select></Field></div>
            <p className="mt-4 text-[12px] text-muted">{pool.length} question(s) disponible(s) dans cette sélection.</p>
            <Button className="mt-4" disabled={!pool.length} onClick={() => setRun({ q: shuffle(pool).slice(0, n), label: dom || 'Évaluation générale' })}>Commencer</Button>
            {!pool.length && <div className="mt-4"><EmptyState title="Aucune question" text="Élargissez la sélection de niveau ou de domaine." /></div>}</Card>
          <Card className="p-5"><Micro className="mb-2">Derniers résultats</Micro>{last.length ? last.map((r) => <div key={r.id} className="flex items-center justify-between border-b border-line py-2 text-[12px] last:border-0"><span>{r.examen}<span className="block text-[11px] text-muted">{fmtDate(r.created_date)}</span></span><Badge tone={r.pourcentage >= 70 ? 'ok' : 'crit'}>{r.pourcentage} %</Badge></div>) : <p className="text-[12px] text-muted">Aucun résultat enregistré.</p>}</Card>
        </div>)}
    </>
  );
}
