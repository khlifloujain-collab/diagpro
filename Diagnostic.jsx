/* Diagnostic guidé : Équipement -> Symptôme -> Questions -> Conclusion.
 * Règles métier : une cause n'est jamais présentée comme certaine ; le niveau
 * de confiance est plafonné à 90 % ; "confirmée" seulement après vérification explicite. */
import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronLeft, FileDown, AlertTriangle, RotateCcw } from 'lucide-react';
import { useEntity } from '../lib/hooks';
import { create } from '../lib/db';
import { useAuth } from '../lib/auth';
import { exportDiagnosticPdf } from '../lib/pdf';
import { CRIT, PROBA, nameOf } from '../lib/labels';
import { Card, Badge, DemoBadge, Button, PageHeader, Micro, Pills, Input, Select, EmptyState, ErrorBox, cn } from '../components/ui';

const BASE = { elevee: 75, moyenne: 55, faible: 35, indeterminee: 15 };
/** Confiance = base selon la probabilité, moins 10 points par contrôle impossible. Jamais 100 %. */
export const confiance = (proba, impossibles) => {
  const score = Math.min(90, Math.max(5, (BASE[proba] ?? 15) - 10 * impossibles));
  return { score, niveau: score >= 70 ? 'élevé' : score >= 45 ? 'moyen' : 'faible' };
};

function Steps({ step }) {
  const labels = ['Équipement', 'Symptôme', 'Questions', 'Conclusion'];
  return (
    <ol className="mb-6 flex flex-wrap gap-2 text-[12px]">
      {labels.map((l, i) => (
        <li key={l} className={cn('flex items-center gap-2 rounded-full border px-3 py-1', step === i + 1 ? 'border-primary bg-primary text-onprimary' : step > i + 1 ? 'border-sage bg-sagesoft text-sage' : 'border-line text-muted')}>
          {step > i + 1 ? <Check className="h-3 w-3" /> : <span>{i + 1}</span>} {l}
        </li>
      ))}
    </ol>
  );
}
const List = ({ title, items }) => items?.length ? <div className="mb-4"><Micro className="mb-1">{title}</Micro><ul className="list-disc pl-5 text-[13px]">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></div> : null;

function Parcours({ pre }) {
  const { user } = useAuth();
  const [sp] = useSearchParams();
  const equips = useEntity('Equipement'), fams = useEntity('Famille'), syms = useEntity('Symptome'), trees = useEntity('ArbreDiagnostic');
  const [eqId, setEqId] = useState(pre?.equipement || sp.get('equipement') || null);
  const [symId, setSymId] = useState(pre?.id || null);
  const [nodeId, setNodeId] = useState(null);
  const [log, setLog] = useState([]);           // réponses données
  const [stack, setStack] = useState([]);       // historique pour "Retour"
  const [impossibles, setImpossibles] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const t0 = useRef(null);

  const eq = equips.find((e) => e.id === eqId), sym = syms.find((s) => s.id === symId);
  const tree = trees.find((t) => t.symptome === symId && t.publie);
  const node = tree?.noeuds.find((n) => n.id === nodeId);
  const step = !eq ? 1 : !sym ? 2 : node?.type === 'fin' ? 4 : 3;

  // Démarre l'arbre dès que symptôme choisi (y compris depuis la banque de symptômes)
  useEffect(() => { if (symId && tree && !nodeId) { setNodeId(tree.noeud_depart); t0.current = Date.now(); } }, [symId, tree, nodeId]);

  const reset = (full) => { setNodeId(null); setLog([]); setStack([]); setImpossibles(0); setConfirmed(false); setSaved(null); setError(null); t0.current = null; if (full) { setEqId(null); setSymId(null); } else if (tree) { setNodeId(tree.noeud_depart); t0.current = Date.now(); } };
  const go = (opt) => { setLog([...log, { question: node.texte, reponse: opt.libelle }]); setStack([...stack, { nodeId, logLen: log.length, imp: impossibles }]); setNodeId(opt.vers); };
  const impossible = () => {
    const fin = node.vers_impossible || tree.noeuds.find((n) => n.type === 'fin' && n.resultat?.probabilite === 'indeterminee')?.id || tree.noeuds.find((n) => n.type === 'fin')?.id;
    setLog([...log, { question: node.texte, reponse: 'Contrôle impossible à réaliser' }]); setStack([...stack, { nodeId, logLen: log.length, imp: impossibles }]);
    setImpossibles(impossibles + 1); setNodeId(fin);
  };
  const back = () => { const s = stack[stack.length - 1]; setNodeId(s.nodeId); setLog(log.slice(0, s.logLen)); setImpossibles(s.imp); setStack(stack.slice(0, -1)); };

  async function save(r, conf) {
    setError(null);
    try {
      const d = new Date();
      const rec = {
        reference: `DIAG-${d.toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        equipement: eqId, symptome: symId, arbre: tree.id, arbre_version: tree.version,
        mode: tree.demonstration ? 'exemple_pedagogique' : 'parcours_documente',
        reponses: log, cause_principale: r.cause, cause_confirmee: confirmed, probabilite: r.probabilite,
        niveau_confiance: conf.niveau, score_confiance: conf.score, criticite: r.criticite, difficulte: r.difficulte, explication: r.explication,
        controles: r.controles, actions: r.actions, pieces: r.pieces, outillage: r.outillage, tests: r.tests, precautions: r.precautions,
        technicien: user.name, duree_s: Math.round((Date.now() - (t0.current || Date.now())) / 1000), statut: 'enregistre',
      };
      const res = await create('SessionDiagnostic', rec);
      setSaved({ ...res.record, queued: res.queued });
    } catch (e) { setError(e.message); }
  }

  /* ---- Étape 1 : équipement ---- */
  if (step === 1) return (<><Steps step={1} />{equips.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{equips.map((e) => (
    <button key={e.id} onClick={() => setEqId(e.id)} className="text-left"><Card hover className="h-full p-5"><Micro className="!text-primary">{nameOf(fams, e.famille)}</Micro><p className="mt-1 font-serif text-lg">{e.nom}</p><p className="text-[12px] text-muted">{e.fabricant} · <code>{e.modele}</code></p><p className="mt-2 text-[11px] text-muted">{syms.filter((s) => s.equipement === e.id).length} symptôme(s)</p></Card></button>))}</div>
    : <EmptyState title="Aucun équipement" text="Le catalogue est vide." />}</>);

  /* ---- Étape 2 : symptôme ---- */
  if (step === 2) {
    const rows = syms.filter((s) => s.equipement === eqId && (!q || `${s.code} ${s.intitule}`.toLowerCase().includes(q.toLowerCase())));
    return (<><Steps step={2} /><div className="mb-3 flex gap-2"><Input placeholder="Rechercher un symptôme..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /><Button variant="ghost" onClick={() => setEqId(null)}>Changer d’équipement</Button></div>
      <div className="space-y-2">{rows.length ? rows.map((s) => { const has = trees.some((t) => t.symptome === s.id && t.publie); return (
        <button key={s.id} disabled={!has} onClick={() => setSymId(s.id)} className={cn('flex w-full items-center justify-between rounded-[14px] border p-4 text-left', has ? 'border-line bg-card hover:bg-soft' : 'border-dashed border-line text-muted')}>
          <span><code className="text-[11px] text-primary">{s.code}</code> <span className="ml-2 text-[14px]">{s.intitule}</span></span>
          <span className="flex items-center gap-2"><Badge tone={CRIT[s.criticite]?.[1]}>{CRIT[s.criticite]?.[0]}</Badge>{has ? '→' : <span className="text-[11px]">fiche seule</span>}</span></button>); })
        : <EmptyState title="Aucun symptôme" text="Aucun symptôme documenté pour cet équipement." />}</div></>);
  }

  /* ---- Étape 3 : questions ---- */
  if (step === 3 && !tree) return <EmptyState title="Aucun arbre publié" text="Ce symptôme n’a pas d’arbre de diagnostic publié." action={<Button variant="ghost" onClick={() => reset(true)}>Nouveau diagnostic</Button>} />;
  if (step === 3 && !node) return <Steps step={3} />;
  if (step === 3) return (<><Steps step={3} />
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <Card className="p-5"><Micro>Équipement</Micro><p className="mb-3 text-[13px]">{eq.nom}</p><Micro>Symptôme</Micro><p className="mb-3 text-[13px]">{sym.intitule}</p>
        <p className="text-[11px] text-muted">{tree.noeuds.length} nœuds · version {tree.version}</p>{tree.demonstration && <div className="mt-2"><DemoBadge /></div>}
        <Micro className="mt-4 mb-1">Journal</Micro>{log.length ? <ol className="list-decimal space-y-1 pl-4 text-[12px]">{log.map((l, i) => <li key={i}>{l.reponse}</li>)}</ol> : <p className="text-[12px] text-muted">Aucune réponse pour l’instant.</p>}</Card>
      <Card className="p-6">
        <div className="mb-4 flex items-start gap-2 rounded-[10px] bg-[#F6DEDB] p-3 text-[12px] text-brick dark:bg-[#40201D]"><AlertTriangle className="h-4 w-4 shrink-0" /> Appareil hors patient, consigné. Se référer aux notices du fabricant avant tout contrôle.</div>
        <h2 className="text-xl">{node.texte}</h2>{node.aide && <p className="mt-2 text-[13px] text-muted">{node.aide}</p>}
        <div className="mt-5 grid gap-2">{node.options.map((o, i) => <button key={i} onClick={() => go(o)} className="rounded-[12px] border border-line bg-card p-3 text-left text-[14px] transition duration-200 hover:border-primary hover:bg-soft">{o.libelle}</button>)}</div>
        <div className="mt-5 flex flex-wrap gap-2"><Button variant="ghost" disabled={!stack.length} onClick={back}><ChevronLeft className="h-4 w-4" /> Retour</Button><Button variant="ghost" onClick={impossible}>Contrôle impossible à réaliser</Button></div>
      </Card></div></>);

  /* ---- Étape 4 : conclusion ---- */
  const r = node.resultat, conf = confiance(r.probabilite, impossibles);
  return (<><Steps step={4} />
    <Card className="p-6">
      <div className="flex flex-wrap items-center gap-2"><Badge tone="warn">{confirmed ? 'Cause confirmée' : 'Cause probable : à confirmer'}</Badge><Badge tone={CRIT[r.criticite]?.[1]}>Criticité {CRIT[r.criticite]?.[0]}</Badge>{tree.demonstration && <DemoBadge />}</div>
      <h2 className="mt-3 text-2xl">{r.cause}</h2>
      <p className="mt-2 text-[13px] text-muted">Probabilité : <b>{PROBA[r.probabilite]}</b> · Difficulté : {r.difficulte} · Confiance : <b>{conf.score} %</b> ({conf.niveau})</p>
      <div className="mt-1 h-1.5 w-full max-w-xs rounded-full bg-line"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${conf.score}%` }} /></div>
      <p className="mt-4 text-[13px] leading-relaxed">{r.explication}</p>
      <div className="mt-5 grid gap-x-8 md:grid-cols-2"><List title="Contrôles restants" items={r.controles} /><List title="Actions correctives" items={r.actions} /><List title="Pièces" items={r.pieces} /><List title="Outillage" items={r.outillage} /><List title="Tests de validation" items={r.tests} /><List title="Précautions" items={r.precautions} /></div>
      <label className="mt-2 flex items-start gap-2 text-[13px]"><input type="checkbox" className="mt-1" checked={confirmed} disabled={!!saved} onChange={(e) => setConfirmed(e.target.checked)} /> J’ai vérifié cette cause par un contrôle ou une mesure : la considérer comme confirmée.</label>
      {error && <div className="mt-3"><ErrorBox>{error}</ErrorBox></div>}
      {saved && <p className="mt-3 rounded-[10px] bg-sagesoft p-3 text-[13px] text-sage">{saved.queued ? 'Hors connexion : diagnostic placé en file d’attente, il sera envoyé au retour du réseau.' : 'Diagnostic enregistré et confirmé par le serveur.'} Référence <code>{saved.reference}</code></p>}
      <div className="mt-5 flex flex-wrap gap-2">
        {!saved ? <Button onClick={() => save(r, conf)}>Enregistrer le diagnostic</Button> : <Button onClick={() => exportDiagnosticPdf(saved, eq, sym)}><FileDown className="h-4 w-4" /> Exporter en PDF</Button>}
        <Button variant="ghost" onClick={() => reset(false)}><RotateCcw className="h-4 w-4" /> Recommencer</Button><Button variant="ghost" onClick={() => reset(true)}>Nouveau diagnostic</Button>
      </div></Card></>);
}

/* Banque des symptômes : liste complète avec lancement direct */
function Banque({ onLaunch }) {
  const syms = useEntity('Symptome'), equips = useEntity('Equipement'), trees = useEntity('ArbreDiagnostic');
  const [q, setQ] = useState(''), [eq, setEq] = useState('');
  const rows = syms.filter((s) => (!eq || s.equipement === eq) && (!q || `${s.code} ${s.intitule}`.toLowerCase().includes(q.toLowerCase())));
  return (<><div className="mb-4 grid gap-3 sm:grid-cols-3"><Input placeholder="Code ou intitulé..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
    <Select value={eq} onChange={(e) => setEq(e.target.value)} aria-label="Équipement"><option value="">Tous les équipements</option>{equips.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}</Select></div>
    <div className="space-y-2">{rows.length ? rows.map((s) => <Card key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-4"><div><code className="text-[11px] text-primary">{s.code}</code> <span className="ml-2 text-[14px]">{s.intitule}</span><p className="text-[12px] text-muted">{nameOf(equips, s.equipement)} · {s.description}</p></div>
      <div className="flex items-center gap-2"><Badge tone={CRIT[s.criticite]?.[1]}>{CRIT[s.criticite]?.[0]}</Badge>{trees.some((t) => t.symptome === s.id && t.publie) ? <Button variant="ghost" className="!py-1" onClick={() => onLaunch(s)}>Lancer</Button> : <span className="text-[11px] text-muted">fiche seule</span>}</div></Card>)
      : <EmptyState title="Aucun symptôme" text="Aucun symptôme ne correspond." />}</div></>);
}

export default function Diagnostic() {
  const [view, setView] = useState('start');
  const [key, setKey] = useState(0);
  const [pre, setPre] = useState(null);
  return (<><PageHeader label="Moteur de diagnostic" title="Diagnostic & symptômes" desc="Parcours guidé dans un arbre de décision. Les résultats sont des hypothèses à vérifier, jamais des certitudes." />
    <div className="mb-5"><Pills value={view} onChange={setView} items={[['start', 'Démarrer un diagnostic'], ['bank', 'Banque des symptômes']]} /></div>
    {view === 'start' ? <Parcours key={key} pre={pre} /> : <Banque onLaunch={(s) => { setPre(s); setKey(key + 1); setView('start'); }} />}</>);
}
