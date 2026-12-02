/* Éditeur visuel d'arbres de diagnostic : questions, transitions et conclusions,
 * sans programmation. La publication est refusée tant que l'arbre est incohérent. */
import { useState } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { useEntity } from '../lib/hooks';
import { create, update, remove } from '../lib/db';
import { clean } from '../lib/validate';
import { PROBA, CRIT } from '../lib/labels';
import { Card, Button, Field, Input, Textarea, Select, ErrorBox, Badge, DemoBadge, EmptyState } from './ui';

const blankRes = { cause: '', probabilite: 'indeterminee', criticite: 'moyenne', difficulte: 'moyenne', explication: '', controles: [], actions: [], pieces: [], outillage: [], tests: [], precautions: [] };
const LISTS = [['controles', 'Contrôles restants'], ['actions', 'Actions correctives'], ['pieces', 'Pièces'], ['outillage', 'Outillage'], ['tests', 'Tests de validation'], ['precautions', 'Précautions']];
const toLines = (s) => s.split('\n').map((x) => clean(x)).filter(Boolean);

/** Retourne la liste des problèmes qui empêchent la publication. */
export function checkTree(t) {
  const errs = []; const ids = new Set(t.noeuds.map((n) => n.id));
  if (!t.equipement || !t.symptome) errs.push('Choisissez un équipement et un symptôme.');
  if (!ids.has(t.noeud_depart)) errs.push('Le nœud de départ est introuvable.');
  if (!t.noeuds.some((n) => n.type === 'fin')) errs.push('Ajoutez au moins une conclusion.');
  t.noeuds.forEach((n) => {
    if (!clean(n.texte)) errs.push(`Le nœud ${n.id} n’a pas de texte.`);
    if (n.type === 'question') {
      if (n.options.length < 2) errs.push(`La question ${n.id} doit avoir au moins 2 options.`);
      n.options.forEach((o) => { if (!clean(o.libelle)) errs.push(`Option sans libellé dans ${n.id}.`); if (!ids.has(o.vers)) errs.push(`Une option de ${n.id} n’a pas de destination valide.`); });
    } else if (!clean(n.resultat?.cause)) errs.push(`La conclusion ${n.id} n’a pas de cause.`);
  });
  return errs;
}

export default function TreeEditor() {
  const trees = useEntity('ArbreDiagnostic'), equips = useEntity('Equipement'), syms = useEntity('Symptome');
  const [t, setT] = useState(null), [msg, setMsg] = useState(null), [errs, setErrs] = useState([]);
  const neu = () => setT({ nom: '', equipement: '', symptome: '', description: '', publie: false, version: 1, noeud_depart: 'n1', noeuds: [{ id: 'n1', type: 'question', texte: '', aide: '', options: [{ libelle: '', vers: '' }, { libelle: '', vers: '' }] }] });
  const setNode = (id, patch) => setT({ ...t, noeuds: t.noeuds.map((n) => (n.id === id ? { ...n, ...patch } : n)) });
  const addNode = (type) => {
    const id = 'n' + (Math.max(0, ...t.noeuds.map((n) => Number(n.id.slice(1)) || 0)) + 1);
    setT({ ...t, noeuds: [...t.noeuds, type === 'fin' ? { id, type, texte: '', resultat: { ...blankRes } } : { id, type, texte: '', aide: '', options: [{ libelle: '', vers: '' }, { libelle: '', vers: '' }] }] });
  };
  const delNode = (id) => setT({ ...t, noeuds: t.noeuds.filter((n) => n.id !== id).map((n) => (n.options ? { ...n, options: n.options.map((o) => (o.vers === id ? { ...o, vers: '' } : o)) } : n)) });

  async function save(publish) {
    setMsg(null);
    const problems = checkTree(t); setErrs(problems);
    if (!clean(t.nom)) { setErrs(['Le nom de l’arbre est obligatoire.', ...problems]); return; }
    if (publish && problems.length) return;           // publication impossible si incohérent
    const data = { ...t, nom: clean(t.nom), publie: publish, version: t.id ? (t.version || 1) + 1 : 1, demonstration: !!t.demonstration };
    try {
      const r = t.id ? await update('ArbreDiagnostic', t.id, data) : await create('ArbreDiagnostic', data);
      if (data.symptome) { const rr = r.record; await update('Symptome', data.symptome, { arbre: rr.id }).catch(() => {}); }
      setMsg(r.queued ? 'Enregistré localement : en attente de synchronisation.' : publish ? 'Arbre publié (confirmé par le serveur).' : 'Brouillon enregistré.'); setT(null);
    } catch (x) { setErrs([x.message]); }
  }

  if (!t) return (
    <div><div className="mb-4 flex items-center justify-between"><h2 className="text-lg">Arbres de diagnostic ({trees.length})</h2><Button onClick={neu}><Plus className="h-4 w-4" /> Nouvel arbre</Button></div>
      {msg && <p className="mb-3 rounded-[10px] bg-sagesoft p-3 text-[13px] text-sage">{msg}</p>}
      {trees.length ? <div className="space-y-2">{trees.map((r) => (
        <Card key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3"><div className="text-[13px]"><b>{r.nom}</b> <span className="text-muted">v{r.version} · {r.noeuds.length} nœuds</span> {r.demonstration && <DemoBadge />}</div>
          <div className="flex items-center gap-2"><Badge tone={r.publie ? 'ok' : 'warn'}>{r.publie ? 'Publié' : 'Brouillon'}</Badge>
            <Button variant="ghost" className="!p-2" aria-label="Modifier" onClick={() => setT(JSON.parse(JSON.stringify(r)))}><Pencil className="h-3 w-3" /></Button>
            <Button variant="ghost" className="!p-2" aria-label="Supprimer" onClick={() => window.confirm('Supprimer cet arbre ?') && remove('ArbreDiagnostic', r.id)}><Trash2 className="h-3 w-3" /></Button></div></Card>))}</div>
        : <EmptyState title="Aucun arbre" text="Créez un arbre pour guider le diagnostic d’un symptôme." />}</div>);

  const symOpts = syms.filter((s) => !t.equipement || s.equipement === t.equipement);
  const nodeOpts = t.noeuds.map((n) => <option key={n.id} value={n.id}>{n.id} · {(n.texte || '(vide)').slice(0, 40)}</option>);
  return (
    <div className="space-y-4">
      <h2 className="text-lg">{t.id ? 'Modifier' : 'Nouvel'} arbre de diagnostic</h2>
      <Card className="grid gap-4 p-5 md:grid-cols-2">
        <Field label="Nom *"><Input value={t.nom} onChange={(e) => setT({ ...t, nom: e.target.value })} /></Field>
        <Field label="Nœud de départ"><Select value={t.noeud_depart} onChange={(e) => setT({ ...t, noeud_depart: e.target.value })}>{t.noeuds.filter((n) => n.type === 'question').map((n) => <option key={n.id} value={n.id}>{n.id}</option>)}</Select></Field>
        <Field label="Équipement"><Select value={t.equipement} onChange={(e) => setT({ ...t, equipement: e.target.value, symptome: '' })}><option value="">—</option>{equips.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}</Select></Field>
        <Field label="Symptôme"><Select value={t.symptome} onChange={(e) => setT({ ...t, symptome: e.target.value })}><option value="">—</option>{symOpts.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.intitule}</option>)}</Select></Field>
      </Card>
      {t.noeuds.map((n) => (
        <Card key={n.id} className="p-5"><div className="mb-3 flex items-center justify-between"><Badge tone={n.type === 'fin' ? 'ok' : 'neutral'}>{n.id} · {n.type === 'fin' ? 'Conclusion' : 'Question'}</Badge>
          <Button variant="ghost" className="!p-2" aria-label="Supprimer le nœud" disabled={t.noeuds.length < 2} onClick={() => delNode(n.id)}><Trash2 className="h-3 w-3" /></Button></div>
          <Field label={n.type === 'fin' ? 'Titre de la conclusion' : 'Question'}><Textarea rows={2} value={n.texte} onChange={(e) => setNode(n.id, { texte: e.target.value })} /></Field>
          {n.type === 'question' ? (<>
            <div className="mt-3"><Field label="Aide (facultative)"><Input value={n.aide || ''} onChange={(e) => setNode(n.id, { aide: e.target.value })} /></Field></div>
            <div className="mt-3 space-y-2">{n.options.map((o, k) => (
              <div key={k} className="grid gap-2 md:grid-cols-[1fr_1fr_auto]"><Input placeholder="Libellé de l’option" value={o.libelle} onChange={(e) => setNode(n.id, { options: n.options.map((x, j) => (j === k ? { ...x, libelle: e.target.value } : x)) })} />
                <Select value={o.vers} onChange={(e) => setNode(n.id, { options: n.options.map((x, j) => (j === k ? { ...x, vers: e.target.value } : x)) })} aria-label="Destination"><option value="">Destination…</option>{nodeOpts}</Select>
                <Button variant="ghost" className="!p-2" aria-label="Supprimer l’option" disabled={n.options.length < 3} onClick={() => setNode(n.id, { options: n.options.filter((_, j) => j !== k) })}><Trash2 className="h-3 w-3" /></Button></div>))}
              <Button variant="ghost" className="!py-1 !text-[12px]" onClick={() => setNode(n.id, { options: [...n.options, { libelle: '', vers: '' }] })}>Ajouter une option</Button></div>
            <div className="mt-3"><Field label="Si le contrôle est impossible, aller à"><Select value={n.vers_impossible || ''} onChange={(e) => setNode(n.id, { vers_impossible: e.target.value || undefined })}><option value="">Conclusion « indéterminée » par défaut</option>{nodeOpts}</Select></Field></div></>)
          : (<div className="mt-3 grid gap-3 md:grid-cols-2">
            <Field label="Cause *"><Input value={n.resultat.cause} onChange={(e) => setNode(n.id, { resultat: { ...n.resultat, cause: e.target.value } })} /></Field>
            <Field label="Probabilité"><Select value={n.resultat.probabilite} onChange={(e) => setNode(n.id, { resultat: { ...n.resultat, probabilite: e.target.value } })}>{Object.entries(PROBA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <Field label="Criticité"><Select value={n.resultat.criticite} onChange={(e) => setNode(n.id, { resultat: { ...n.resultat, criticite: e.target.value } })}>{Object.entries(CRIT).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</Select></Field>
            <Field label="Difficulté"><Select value={n.resultat.difficulte} onChange={(e) => setNode(n.id, { resultat: { ...n.resultat, difficulte: e.target.value } })}>{['facile', 'moyenne', 'difficile'].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <div className="md:col-span-2"><Field label="Explication"><Textarea value={n.resultat.explication} onChange={(e) => setNode(n.id, { resultat: { ...n.resultat, explication: e.target.value } })} /></Field></div>
            {LISTS.map(([k, l]) => <Field key={k} label={`${l} (une par ligne)`}><Textarea rows={2} defaultValue={(n.resultat[k] || []).join('\n')} onBlur={(e) => setNode(n.id, { resultat: { ...n.resultat, [k]: toLines(e.target.value) } })} /></Field>)}</div>)}
        </Card>))}
      <div className="flex flex-wrap gap-2"><Button variant="ghost" onClick={() => addNode('question')}><Plus className="h-4 w-4" /> Question</Button><Button variant="ghost" onClick={() => addNode('fin')}><Plus className="h-4 w-4" /> Conclusion</Button></div>
      {errs.length > 0 && <ErrorBox><ul className="list-disc pl-4">{errs.map((e, i) => <li key={i}>{e}</li>)}</ul></ErrorBox>}
      <div className="flex gap-2"><Button variant="ghost" onClick={() => save(false)}>Enregistrer en brouillon</Button><Button onClick={() => save(true)}>Enregistrer et publier</Button><Button variant="ghost" onClick={() => { setT(null); setErrs([]); }}>Annuler</Button></div>
    </div>
  );
}
