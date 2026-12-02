/* Documentation : recherche par mots-clés, filtres, ouverture des fichiers joints. */
import { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { useEntity } from '../lib/hooks';
import { DOC_TYPES, nameOf } from '../lib/labels';
import { Card, Badge, DemoBadge, Button, PageHeader, Input, Select, EmptyState } from '../components/ui';

/** Ouvre un fichier stocké en data-URL via un lien blob temporaire (jamais d'URL publique). */
function openFile(d) {
  const [meta, b64] = d.fichier_data.split(',');
  const mime = meta.match(/:(.*?);/)?.[1] || 'application/octet-stream';
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export default function Documentation() {
  const docs = useEntity('Document'), equips = useEntity('Equipement');
  const [q, setQ] = useState(''), [type, setType] = useState(''), [eq, setEq] = useState('');
  const rows = docs.filter((d) => (!type || d.type === type) && (!eq || d.equipement === eq) &&
    (!q || `${d.titre} ${d.description} ${(d.mots_cles || []).join(' ')}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <PageHeader label="Ressources constructeur" title="Documentation" desc="Manuels, schémas, notices et procédures rattachés aux équipements." />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Input placeholder="Mot-clé, titre..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
        <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type"><option value="">Tous les types</option>{Object.entries(DOC_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Select value={eq} onChange={(e) => setEq(e.target.value)} aria-label="Équipement"><option value="">Tous les équipements</option>{equips.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}</Select>
      </div>
      {rows.length ? <div className="grid gap-4 md:grid-cols-2">{rows.map((d, i) => (
        <Card key={d.id} hover delay={i * 60} className="p-5">
          <div className="flex items-start gap-3"><FileText className="mt-1 h-5 w-5 text-primary" />
            <div className="flex-1"><h2 className="text-base">{d.titre}</h2>
              <p className="text-[12px] text-muted">{DOC_TYPES[d.type]} · {nameOf(equips, d.equipement)} · v{d.version} · {d.pages} p.</p>
              <p className="mt-2 text-[12px] text-muted">{d.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone={d.verifie ? 'ok' : 'warn'}>{d.verifie ? 'Vérifié' : 'Non vérifié'}</Badge>{d.demonstration && <DemoBadge />}
                {d.fichier_data
                  ? <Button variant="ghost" className="ml-auto !py-1 !text-[12px]" onClick={() => openFile(d)}><Download className="h-3 w-3" /> Ouvrir</Button>
                  : <span className="ml-auto text-[11px] text-muted">Aucun fichier joint</span>}
              </div></div></div>
        </Card>))}</div>
        : <EmptyState title="Aucun document" text="Aucun document ne correspond à la recherche." />}
    </>
  );
}
