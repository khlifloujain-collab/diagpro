/* Formation : catalogue par niveau, lecteur de module, progression par utilisateur. */
import { useState } from 'react';
import { BookOpen, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEntity } from '../lib/hooks';
import { create, update } from '../lib/db';
import { useAuth } from '../lib/auth';
import { NIVEAUX } from '../lib/labels';
import { Card, Badge, DemoBadge, Button, PageHeader, Pills, Micro, EmptyState, ErrorBox } from '../components/ui';

function Lecteur({ formation, onBack }) {
  const { user } = useAuth();
  const progs = useEntity('Progression');
  const prog = progs.find((p) => p.formation === formation.id);
  const [idx, setIdx] = useState(0);
  const [err, setErr] = useState(null);
  const sections = formation.sections || [];
  const vues = prog?.sections_vues || [];
  const sec = sections[idx];

  async function marquer() {
    setErr(null);
    try {
      const v = [...new Set([...vues, idx])];
      const pct = Math.round((v.length / sections.length) * 100);
      const data = { formation: formation.id, niveau: formation.niveau, sections_vues: v, pourcentage: pct, statut: pct === 100 ? 'termine' : 'en_cours', candidat: user.name };
      if (prog) await update('Progression', prog.id, data); else await create('Progression', data);
    } catch (e) { setErr(e.message); }
  }
  if (!sec) return <EmptyState title="Module vide" text="Ce module ne contient aucune section." action={<Button variant="ghost" onClick={onBack}>Retour</Button>} />;
  return (
    <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
      <Card className="p-5">
        <button className="mb-3 text-[12px] text-primary underline" onClick={onBack}>Tous les modules</button>
        <h2 className="mb-1 text-lg">{formation.titre}</h2>
        <div className="mb-3 h-1.5 rounded-full bg-line"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${prog?.pourcentage || 0}%` }} /></div>
        <ol className="space-y-1">{sections.map((s, i) => (
          <li key={i}><button onClick={() => setIdx(i)} className={`flex w-full items-center gap-2 rounded-[10px] px-2 py-1.5 text-left text-[13px] ${i === idx ? 'bg-soft text-primary' : ''}`}>
            {vues.includes(i) ? <Check className="h-3 w-3 text-sage" /> : <span className="w-3 text-[11px] text-muted">{i + 1}</span>}{s.titre}</button></li>))}</ol>
      </Card>
      <Card className="p-6">
        {idx === 0 && <div className="mb-5"><Micro className="mb-1">Objectifs</Micro><ul className="list-disc pl-5 text-[13px]">{(formation.objectifs || []).map((o, i) => <li key={i}>{o}</li>)}</ul></div>}
        <h2 className="text-xl">{sec.titre}</h2><p className="mt-3 text-[14px] leading-relaxed">{sec.contenu}</p>
        {idx === sections.length - 1 && (formation.exercices || []).length > 0 && <div className="mt-6 rounded-[12px] bg-soft p-4"><Micro className="mb-1 !text-primary">Exercices</Micro><ul className="list-disc pl-5 text-[13px]">{formation.exercices.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
        {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}
        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Précédent</Button>
          <Button onClick={marquer} disabled={vues.includes(idx)}>{vues.includes(idx) ? 'Section vue' : 'Marquer comme vue'}</Button>
          <Button variant="ghost" disabled={idx === sections.length - 1} onClick={() => setIdx(idx + 1)}>Suivant</Button>
          {prog?.pourcentage === 100 && <Link to="/examens"><Button>Évaluer mon niveau</Button></Link>}
        </div>
      </Card>
    </div>
  );
}

export default function Formation() {
  const forms = useEntity('Formation'), progs = useEntity('Progression');
  const [niv, setNiv] = useState('all'), [open, setOpen] = useState(null);
  const rows = forms.filter((f) => f.publie && (niv === 'all' || String(f.niveau) === niv)).sort((a, b) => a.niveau - b.niveau);
  const cur = forms.find((f) => f.id === open);
  return (
    <>
      <PageHeader label="Académie biomédicale" title="Formation" desc="Quatre niveaux progressifs, du vocabulaire de base au diagnostic complexe, avec exercices et évaluations." />
      {cur ? <Lecteur formation={cur} onBack={() => setOpen(null)} /> : (<>
        <div className="mb-5"><Pills value={niv} onChange={setNiv} items={[['all', 'Tous les niveaux'], ...Object.entries(NIVEAUX).map(([k, v]) => [k, `Niveau ${k} · ${v}`])]} /></div>
        {rows.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map((f, i) => { const p = progs.find((x) => x.formation === f.id)?.pourcentage || 0; return (
          <button key={f.id} onClick={() => setOpen(f.id)} className="text-left"><Card hover delay={i * 60} className="h-full p-5">
            <div className="flex items-center justify-between"><Badge>Niveau {f.niveau}</Badge><BookOpen className="h-4 w-4 text-muted" /></div>
            <h2 className="mt-3 text-lg leading-snug">{f.titre}</h2><p className="mt-1 text-[12px] text-muted">{f.domaine} · {f.duree} min · {(f.sections || []).length} sections</p>
            {f.demonstration && <div className="mt-2"><DemoBadge /></div>}
            <div className="mt-4 h-1.5 rounded-full bg-line"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${p}%` }} /></div><p className="mt-1 text-[11px] text-muted">{p ? `${p} %` : 'Non commencé'}</p></Card></button>); })}</div>
          : <EmptyState title="Aucun module" text="Aucun module publié pour ce niveau." />}</>)}
    </>
  );
}
