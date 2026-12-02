/* Écran CRUD générique piloté par adminConfig.js (créer, modifier, supprimer). */
import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useEntity } from '../lib/hooks';
import { create, update, remove } from '../lib/db';
import { ADMIN, toText, fromText } from '../lib/adminConfig';
import { validateFields, clean } from '../lib/validate';
import { FICHE } from '../lib/labels';
import { Card, Button, Field, Input, Textarea, Select, EmptyState, ErrorBox, DemoBadge, Badge } from './ui';

function FieldInput({ f, value, onChange }) {
  const refRows = useEntity(f.ref?.[0] || 'Famille');
  if (f.t === 'area' || f.t === 'list' || f.t === 'params' || f.t === 'pairs' || f.t === 'etapes') return <Textarea rows={f.t === 'area' ? 3 : 4} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  if (f.t === 'sel') return <Select value={value ?? ''} onChange={(e) => onChange(e.target.value)}><option value="">—</option>{f.opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>;
  if (f.t === 'ref') return <Select value={value ?? ''} onChange={(e) => onChange(e.target.value)}><option value="">—</option>{refRows.map((r) => <option key={r.id} value={r.id}>{r[f.ref[1]]}</option>)}</Select>;
  if (f.t === 'multi') return <div className="max-h-32 space-y-1 overflow-y-auto rounded-[10px] border border-line p-2">{refRows.map((r) => <label key={r.id} className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={(value || []).includes(r.id)} onChange={(e) => onChange(e.target.checked ? [...(value || []), r.id] : (value || []).filter((x) => x !== r.id))} /> {r[f.ref[1]]}</label>)}</div>;
  if (f.t === 'bool') return <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />;
  if (f.t === 'file') return <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={(e) => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 800 * 1024) { alert('Fichier trop volumineux (800 Ko maximum).'); e.target.value = ''; return; }
    const r = new FileReader(); r.onload = () => onChange(r.result); r.readAsDataURL(file);
  }} />;
  return <Input type={f.t === 'num' ? 'number' : 'text'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
}

export default function AdminCrud({ entity }) {
  const cfg = ADMIN[entity];
  const rows = useEntity(entity);
  const [form, setForm] = useState(null);     // { id?, values }
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);

  const open = (row) => setForm({ id: row?.id, values: Object.fromEntries(cfg.fields.map((f) => [f.k, toText(f, row?.[f.k])])) });
  const close = () => { setForm(null); setErrors({}); };

  async function submit(e) {
    e.preventDefault(); setMsg(null);
    const errs = validateFields(cfg.fields, form.values);
    if (entity === 'Question' && (form.values.options.split('\n').filter((x) => x.trim()).length !== 4)) errs.options = 'Saisissez exactement 4 options, une par ligne.';
    if (['Question', 'Formation'].includes(entity) && (Number(form.values.niveau) < 1 || Number(form.values.niveau) > 4)) errs.niveau = 'Le niveau doit être compris entre 1 et 4.';
    setErrors(errs); if (Object.keys(errs).length) return;
    const data = {};
    for (const f of cfg.fields) { const v = fromText(f, f.t === 'bool' || f.t === 'file' || f.t === 'multi' ? form.values[f.k] : clean2(f, form.values[f.k])); if (v !== undefined && v !== '') data[f.k] = v; else if (f.t === 'bool') data[f.k] = false; }
    try {
      const r = form.id ? await update(entity, form.id, data) : await create(entity, data);
      setMsg({ ok: true, text: r.queued ? 'Enregistré localement : en attente de synchronisation.' : 'Enregistré et confirmé par le serveur.' }); close();
    } catch (x) { setMsg({ ok: false, text: x.message }); }
  }
  const clean2 = (f, v) => (['list', 'params', 'pairs', 'etapes'].includes(f.t) ? String(v ?? '').replace(/[<>]/g, '') : clean(v));

  async function del(row) {
    if (!window.confirm(`Supprimer « ${row[cfg.title]} » ?`)) return;
    try { await remove(entity, row.id); } catch (x) { setMsg({ ok: false, text: x.message }); }
  }
  async function setFiche(row, v) { try { await update(entity, row.id, { statut_fiche: v }); } catch (x) { setMsg({ ok: false, text: x.message }); } }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-lg">{cfg.label} ({rows.length})</h2><Button onClick={() => open(null)}><Plus className="h-4 w-4" /> Nouveau</Button></div>
      {msg && <div className="mb-3">{msg.ok ? <p className="rounded-[10px] bg-sagesoft p-3 text-[13px] text-sage">{msg.text}</p> : <ErrorBox>{msg.text}</ErrorBox>}</div>}
      {form && (
        <Card className="mb-5 p-5"><form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-2">
          {cfg.fields.map((f) => (
            <div key={f.k} className={['area', 'list', 'params', 'pairs', 'etapes'].includes(f.t) ? 'md:col-span-2' : ''}>
              {f.t === 'bool' ? <label className="flex items-center gap-2 text-[13px]"><FieldInput f={f} value={form.values[f.k]} onChange={(v) => setForm({ ...form, values: { ...form.values, [f.k]: v } })} /> {f.l}</label>
                : <Field label={f.l + (f.req ? ' *' : '')} error={errors[f.k]} hint={f.hint}><FieldInput f={f} value={form.values[f.k]} onChange={(v) => setForm({ ...form, values: { ...form.values, [f.k]: v } })} /></Field>}
            </div>))}
          <div className="flex gap-2 md:col-span-2"><Button>Enregistrer</Button><Button type="button" variant="ghost" onClick={close}>Annuler</Button></div>
        </form></Card>)}
      {rows.length ? <div className="space-y-2">{rows.map((r) => (
        <Card key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
          <div className="text-[13px]"><span className="font-medium">{r[cfg.title]}</span> <span className="text-muted">{r[cfg.sub]}</span> {r.demonstration && <DemoBadge />}</div>
          <div className="flex items-center gap-2">
            {entity === 'Equipement' && <Select className="!w-auto !py-1 text-[12px]" value={r.statut_fiche || 'brouillon'} onChange={(e) => setFiche(r, e.target.value)} aria-label="Validation de la fiche">{Object.entries(FICHE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>}
            <Button variant="ghost" className="!p-2" aria-label="Modifier" onClick={() => open(r)}><Pencil className="h-3 w-3" /></Button>
            <Button variant="ghost" className="!p-2" aria-label="Supprimer" onClick={() => del(r)}><Trash2 className="h-3 w-3" /></Button>
          </div></Card>))}</div>
        : <EmptyState title={`Aucun enregistrement`} text="Utilisez « Nouveau » pour créer le premier." />}
    </div>
  );
}
