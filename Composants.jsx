/* Bibliothèque de composants : filtre par catégorie, recherche, fiche détaillée. */
import { useState } from 'react';
import { useEntity } from '../lib/hooks';
import { Card, DemoBadge, PageHeader, Micro, Input, Select, EmptyState } from '../components/ui';

const Row = ({ label, children }) => children ? <div className="mb-3"><Micro className="mb-1">{label}</Micro><div className="text-[13px] leading-relaxed">{Array.isArray(children) ? <ul className="list-disc pl-5">{children.map((x, i) => <li key={i}>{x}</li>)}</ul> : children}</div></div> : null;

export default function Composants() {
  const comps = useEntity('Composant'), equips = useEntity('Equipement');
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [sel, setSel] = useState(null);
  const cats = [...new Set(comps.map((c) => c.categorie).filter(Boolean))];
  const rows = comps.filter((c) => (!cat || c.categorie === cat) && (!q || `${c.nom} ${c.fonction}`.toLowerCase().includes(q.toLowerCase())));
  const cur = comps.find((c) => c.id === sel);
  return (
    <>
      <PageHeader label="Bibliothèque technique" title="Composants" desc="Capteurs, actionneurs, alimentations, cartes : fonction, principes, pannes typiques et contrôles." />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Input placeholder="Rechercher un composant..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
        <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Catégorie"><option value="">Toutes les catégories</option>{cats.map((c) => <option key={c}>{c}</option>)}</Select>
      </div>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="space-y-2">
          {rows.length ? rows.map((c) => (
            <button key={c.id} onClick={() => setSel(c.id)} className="w-full text-left">
              <Card hover className={`p-4 ${sel === c.id ? 'border-primary' : ''}`}><Micro className="!text-primary">{c.categorie}</Micro><p className="mt-1 text-[14px] font-medium">{c.nom}</p></Card>
            </button>
          )) : <EmptyState title="Aucun composant" text="Modifiez la recherche ou le filtre." />}
        </div>
        {cur ? (
          <Card className="p-6">
            <div className="mb-4 flex items-start justify-between"><h2 className="text-xl">{cur.nom}</h2>{cur.demonstration && <DemoBadge />}</div>
            <Row label="Fonction">{cur.fonction}</Row><Row label="Principe physique">{cur.physique}</Row><Row label="Principe électrique">{cur.electrique}</Row>
            <Row label="Entrées / sorties">{cur.entrees_sorties}</Row><Row label="Signaux">{cur.signaux}</Row>
            <Row label="Pannes typiques">{cur.pannes}</Row><Row label="Contrôles recommandés">{cur.controles}</Row><Row label="Précautions">{cur.precautions}</Row>
            <Row label="Équipements liés">{equips.filter((e) => (e.composants || []).includes(cur.id)).map((e) => e.nom)}</Row>
          </Card>
        ) : <EmptyState title="Sélectionnez un composant" text="Sa fiche détaillée s’affiche ici." />}
      </div>
    </>
  );
}
