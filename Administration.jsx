/* Administration (admins uniquement) : vue d'ensemble, CRUD générique, éditeur d'arbres. */
import { useState } from 'react';
import { useEntity } from '../lib/hooks';
import { ADMIN } from '../lib/adminConfig';
import { Card, PageHeader, Pills, Micro } from '../components/ui';
import AdminCrud from '../components/AdminCrud';
import TreeEditor from '../components/TreeEditor';

function Overview() {
  const entities = [...Object.keys(ADMIN), 'ArbreDiagnostic'];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{entities.map((e) => <Count key={e} entity={e} />)}</div>
  );
}
function Count({ entity }) {
  const rows = useEntity(entity);
  return <Card className="p-5"><Micro>{ADMIN[entity]?.label || 'Arbres de diagnostic'}</Micro><p className="mt-2 font-serif text-4xl">{rows.length}</p></Card>;
}

export default function Administration() {
  const [tab, setTab] = useState('overview');
  const items = [['overview', 'Vue d’ensemble'], ...Object.entries(ADMIN).map(([k, v]) => [k, v.label]), ['trees', 'Arbres de diagnostic']];
  return (
    <>
      <PageHeader label="Administration" title="Gestion du contenu" desc="Création et modification de tout le contenu sans programmation. Section réservée aux administrateurs." />
      <div className="mb-6"><Pills value={tab} onChange={setTab} items={items} /></div>
      {tab === 'overview' ? <Overview /> : tab === 'trees' ? <TreeEditor /> : <AdminCrud key={tab} entity={tab} />}
    </>
  );
}
