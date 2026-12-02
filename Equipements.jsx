/* Catalogue d'équipements (grille filtrable) et fiche détaillée à onglets. */
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Activity, ArrowLeft, AlertTriangle } from 'lucide-react';
import { useEntity } from '../lib/hooks';
import { STATUT, FICHE, DOC_TYPES, nameOf } from '../lib/labels';
import { Card, Badge, DemoBadge, Button, PageHeader, Micro, Pills, Select, Input, EmptyState } from '../components/ui';

function Catalogue() {
  const equips = useEntity('Equipement'), fams = useEntity('Famille'), syms = useEntity('Symptome');
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  const [fam, setFam] = useState(''), [fab, setFab] = useState(''), [st, setSt] = useState('');
  const fabs = [...new Set(equips.map((e) => e.fabricant).filter(Boolean))];
  const rows = equips.filter((e) =>
    (!fam || e.famille === fam) && (!fab || e.fabricant === fab) && (!st || e.statut === st) &&
    (!q || `${e.nom} ${e.modele} ${e.fabricant}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <PageHeader label="Catalogue biomédical" title="Équipements & fiches" desc="Fiches techniques complètes : principes, architecture, paramètres, normes et précautions." />
      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        <Input placeholder="Rechercher..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un équipement" />
        <Select value={fam} onChange={(e) => setFam(e.target.value)} aria-label="Famille"><option value="">Toutes les familles</option>{fams.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}</Select>
        <Select value={fab} onChange={(e) => setFab(e.target.value)} aria-label="Fabricant"><option value="">Tous les fabricants</option>{fabs.map((f) => <option key={f}>{f}</option>)}</Select>
        <Select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Statut"><option value="">Tous les statuts</option>{Object.entries(STATUT).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</Select>
      </div>
      {rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((e, i) => (
            <Link key={e.id} to={`/equipements/${e.id}`}>
              <Card hover delay={i * 60} className="h-full p-5">
                <div className="flex items-start justify-between gap-2"><Micro className="!text-primary">{nameOf(fams, e.famille)}</Micro><Badge tone={STATUT[e.statut]?.[1]}>{STATUT[e.statut]?.[0]}</Badge></div>
                <h2 className="mt-2 text-lg">{e.nom}</h2>
                <p className="text-[12px] text-muted">{e.fabricant} · <code>{e.modele}</code></p>
                <div className="mt-3 flex items-center justify-between text-[12px] text-muted">
                  <span>{syms.filter((s) => s.equipement === e.id).length} symptôme(s) documenté(s)</span>{e.demonstration && <DemoBadge />}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : <EmptyState title="Aucun équipement ne correspond" text="Modifiez les filtres ou la recherche." />}
    </>
  );
}

const Block = ({ title, text }) => text ? <div className="mb-5"><h3 className="mb-1 text-base">{title}</h3><p className="text-[13px] leading-relaxed text-muted">{text}</p></div> : null;
const Bullets = ({ items }) => <ul className="list-disc space-y-1 pl-5 text-[13px] text-muted">{(items || []).map((x, i) => <li key={i}>{x}</li>)}</ul>;

function Fiche({ id }) {
  const equips = useEntity('Equipement'), fams = useEntity('Famille'), comps = useEntity('Composant');
  const syms = useEntity('Symptome'), docs = useEntity('Document'), trees = useEntity('ArbreDiagnostic');
  const [tab, setTab] = useState('vue');
  const e = equips.find((x) => x.id === id);
  if (!e) return <EmptyState title="Équipement introuvable" text="Il a peut-être été supprimé ou n’est pas encore synchronisé." action={<Link to="/equipements"><Button variant="ghost">Retour au catalogue</Button></Link>} />;
  const myComps = comps.filter((c) => (e.composants || []).includes(c.id));
  return (
    <>
      <Link to="/equipements" className="mb-4 inline-flex items-center gap-1 text-[12px] text-primary"><ArrowLeft className="h-3 w-3" /> Catalogue</Link>
      <PageHeader label={nameOf(fams, e.famille)} title={e.nom} desc={`${e.fabricant} · ${e.modele} · Service : ${e.service || '—'} · Classe ${e.classe || '—'}`}
        actions={<Link to={`/diagnostic?equipement=${e.id}`}><Button><Activity className="h-4 w-4" /> Lancer un diagnostic</Button></Link>} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Badge tone={STATUT[e.statut]?.[1]}>{STATUT[e.statut]?.[0]}</Badge><Badge>Fiche : {FICHE[e.statut_fiche] || '—'}</Badge>{e.demonstration && <DemoBadge />}
      </div>
      <Pills value={tab} onChange={setTab} items={[['vue', 'Vue d’ensemble'], ['principes', 'Principes'], ['technique', 'Technique'], ['ressources', 'Ressources']]} />
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card className="p-6">
          {tab === 'vue' && <><Block title="Définition" text={e.definition} /><Block title="Fonction médicale" text={e.fonction} /></>}
          {tab === 'principes' && <><Block title="Principe de fonctionnement" text={e.principe} /><Block title="Principe physique" text={e.physique} /><Block title="Principe électronique" text={e.electronique} /><Block title="Architecture interne" text={e.architecture} /><Block title="Cycle de fonctionnement" text={e.cycle} /></>}
          {tab === 'technique' && <>
            <h3 className="mb-2 text-base">Paramètres techniques</h3>
            {(e.parametres || []).length ? <table className="mb-5 w-full text-[13px]"><tbody>{e.parametres.map((p, i) => <tr key={i} className="border-b border-line"><td className="py-2 text-muted">{p.libelle}</td><td className="py-2 text-right"><code>{p.valeur} {p.unite}</code></td></tr>)}</tbody></table> : <p className="mb-5 text-[13px] text-muted">Aucun paramètre renseigné.</p>}
            <h3 className="mb-2 text-base">Normes</h3><Bullets items={e.normes} /></>}
          {tab === 'ressources' && <div className="space-y-5">
            <div><h3 className="mb-2 text-base">Composants liés</h3>{myComps.length ? <Bullets items={myComps.map((c) => c.nom)} /> : <p className="text-[13px] text-muted">Aucun composant lié.</p>}</div>
            <div><h3 className="mb-2 text-base">Symptômes</h3>{syms.filter((s) => s.equipement === e.id).map((s) => <p key={s.id} className="text-[13px] text-muted"><code>{s.code}</code> {s.intitule}</p>)}</div>
            <div><h3 className="mb-2 text-base">Documents</h3>{docs.filter((d) => d.equipement === e.id).map((d) => <p key={d.id} className="text-[13px] text-muted">{d.titre} <span>({DOC_TYPES[d.type]})</span></p>)}</div>
            <div><h3 className="mb-2 text-base">Arbres de diagnostic</h3>{trees.filter((t) => t.equipement === e.id).map((t) => <p key={t.id} className="text-[13px] text-muted">{t.nom} {t.publie ? '' : '(non publié)'}</p>)}</div>
          </div>}
        </Card>
        <div className="space-y-4">
          <Card className="p-5"><Micro className="mb-2">Composants clés</Micro><Bullets items={myComps.map((c) => c.nom)} /></Card>
          <Card className="p-5"><Micro className="mb-2">Accessoires</Micro><Bullets items={e.accessoires} /></Card>
          <Card className="bg-[#F6DEDB] p-5 dark:bg-[#40201D]"><Micro className="mb-2 flex items-center gap-1 !text-brick"><AlertTriangle className="h-3 w-3" /> Précautions avant intervention</Micro><Bullets items={e.precautions} /></Card>
        </div>
      </div>
    </>
  );
}

export default function Equipements() {
  const { id } = useParams();
  return id ? <Fiche id={id} /> : <Catalogue />;
}
