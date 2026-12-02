/* Simulateur de pannes : scénarios fictifs, retour pédagogique immédiat, bilan noté. */
import { useState, useRef } from 'react';
import { FlaskConical } from 'lucide-react';
import { useEntity } from '../lib/hooks';
import { create } from '../lib/db';
import { useAuth } from '../lib/auth';
import { fmtDur, nameOf } from '../lib/labels';
import { Card, Badge, DemoBadge, Button, PageHeader, Micro, EmptyState, ErrorBox, cn } from '../components/ui';

const DIFF = { facile: 'ok', moyen: 'warn', difficile: 'crit' };

function Jeu({ sc, onExit }) {
  const { user } = useAuth();
  const [i, setI] = useState(0), [choix, setChoix] = useState(null), [rep, setRep] = useState([]), [done, setDone] = useState(false);
  const [saved, setSaved] = useState(null), [err, setErr] = useState(null);
  const t0 = useRef(Date.now());
  const etapes = sc.etapes || [], e = etapes[i];
  const ok = rep.filter((r) => r.correct).length, pct = etapes.length ? Math.round((ok / etapes.length) * 100) : 0;

  const valider = () => setRep([...rep, { titre: e.titre, choix: e.options[choix].texte, correct: !!e.options[choix].correct }]);
  const suivant = () => { setChoix(null); if (i + 1 < etapes.length) setI(i + 1); else setDone(true); };
  async function enregistrer() {
    setErr(null);
    try {
      const r = await create('ResultatExamen', { examen: `Simulation : ${sc.titre}`, niveau: null, domaine: 'Simulateur', score: ok, total: etapes.length, pourcentage: pct, duree_s: Math.round((Date.now() - t0.current) / 1000), candidat: user.name, details: rep });
      setSaved(r.queued ? 'En file d’attente (hors connexion).' : 'Résultat enregistré (confirmé par le serveur).');
    } catch (x) { setErr(x.message); }
  }
  if (!etapes.length) return <EmptyState title="Scénario vide" action={<Button variant="ghost" onClick={onExit}>Retour</Button>} />;
  if (done) return (
    <Card className="p-6"><Micro>Bilan</Micro><p className="font-serif text-5xl">{pct} %</p><p className="text-[13px] text-muted">{ok}/{etapes.length} étapes correctes · {fmtDur(Math.round((Date.now() - t0.current) / 1000))}</p>
      <ul className="mt-4 space-y-1 text-[13px]">{rep.map((r, k) => <li key={k} className={r.correct ? 'text-sage' : 'text-brick'}>{k + 1}. {r.titre} : {r.choix}</li>)}</ul>
      <div className="mt-4 rounded-[12px] bg-soft p-3 text-[13px]"><b>Démarche correcte :</b> {sc.solution}</div>
      {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}{saved && <p className="mt-3 text-[13px] text-sage">{saved}</p>}
      <div className="mt-5 flex gap-2">{!saved && <Button onClick={enregistrer}>Enregistrer le résultat</Button>}<Button variant="ghost" onClick={() => { setI(0); setChoix(null); setRep([]); setDone(false); setSaved(null); t0.current = Date.now(); }}>Rejouer</Button><Button variant="ghost" onClick={onExit}>Retour aux scénarios</Button></div></Card>);
  const answered = rep.length > i;
  return (
    <Card className="p-6">
      <div className="mb-4 flex gap-1">{etapes.map((_, k) => <span key={k} className={cn('h-1.5 flex-1 rounded-full', k < rep.length ? 'bg-primary' : k === i ? 'bg-ochre' : 'bg-line')} />)}</div>
      <Micro className="!text-primary">Étape {i + 1} / {etapes.length} · {e.titre}</Micro>
      <h2 className="mt-1 text-xl">{e.question}</h2>
      <div className="mt-4 grid gap-2">{e.options.map((o, k) => (
        <button key={k} disabled={answered} onClick={() => setChoix(k)} className={cn('rounded-[12px] border p-3 text-left text-[14px]', answered ? (o.correct ? 'border-sage bg-sagesoft' : k === choix ? 'border-brick bg-[#F6DEDB] dark:bg-[#40201D]' : 'border-line') : choix === k ? 'border-primary bg-soft' : 'border-line hover:bg-soft')}>{o.texte}</button>))}</div>
      {answered && <p className="mt-3 rounded-[10px] bg-soft p-3 text-[13px]">{e.options[choix].retour}</p>}
      <div className="mt-4 flex gap-2">{!answered ? <Button disabled={choix === null} onClick={valider}>Valider</Button> : <Button onClick={suivant}>{i + 1 < etapes.length ? 'Étape suivante' : 'Voir le bilan'}</Button>}<Button variant="ghost" onClick={onExit}>Quitter</Button></div>
    </Card>);
}

export default function Simulateur() {
  const scs = useEntity('ScenarioSimulation'), equips = useEntity('Equipement');
  const [cur, setCur] = useState(null);
  const sc = scs.find((s) => s.id === cur);
  return (
    <>
      <PageHeader label="Pédagogie par la pratique" title="Simulateur" desc="Scénarios de panne fictifs, progressifs. Aucun équipement réel n’est piloté." />
      {sc ? <Jeu sc={sc} onExit={() => setCur(null)} /> : scs.length ? <div className="grid gap-4 md:grid-cols-2">{scs.map((s, i) => (
        <button key={s.id} onClick={() => setCur(s.id)} className="text-left"><Card hover delay={i * 60} className="h-full p-5">
          <div className="flex items-center justify-between"><Badge tone={DIFF[s.difficulte]}>{s.difficulte}</Badge><FlaskConical className="h-4 w-4 text-muted" /></div>
          <h2 className="mt-3 text-lg">{s.titre}</h2><p className="text-[12px] text-muted">{nameOf(equips, s.equipement)} · {(s.etapes || []).length} étapes · {s.points} pts</p>
          <p className="mt-2 text-[13px] text-muted">{s.contexte}</p>{s.demonstration && <div className="mt-2"><DemoBadge /></div>}</Card></button>))}</div>
        : <EmptyState icon={FlaskConical} title="Aucun scénario" text="Un administrateur peut en créer depuis l’administration." />}
    </>
  );
}
