/* Historique : diagnostics et évaluations de l'utilisateur (tous pour un admin). */
import { useState } from 'react';
import { FileDown, History } from 'lucide-react';
import { useEntity } from '../lib/hooks';
import { exportDiagnosticPdf } from '../lib/pdf';
import { fmtDate, nameOf } from '../lib/labels';
import { Card, Badge, Button, PageHeader, Pills, Input, EmptyState } from '../components/ui';

export default function Historique() {
  const sess = useEntity('SessionDiagnostic'), res = useEntity('ResultatExamen');
  const equips = useEntity('Equipement'), syms = useEntity('Symptome');
  const [tab, setTab] = useState('diag'), [q, setQ] = useState('');
  const sort = (a) => [...a].sort((x, y) => y.created_date.localeCompare(x.created_date));
  const diag = sort(sess).filter((s) => !q || `${s.reference} ${nameOf(equips, s.equipement)} ${nameOf(syms, s.symptome, 'intitule')}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader label="Traçabilité" title="Historique" desc="Journal de vos diagnostics et évaluations. Les données personnelles ne sont visibles que par leur auteur et les administrateurs." />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Pills value={tab} onChange={setTab} items={[['diag', `Diagnostics (${sess.length})`], ['eval', `Évaluations (${res.length})`]]} />
        {tab === 'diag' && <Input className="max-w-xs" placeholder="Filtrer..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filtrer" />}
      </div>
      {tab === 'diag' ? (diag.length ? <div className="space-y-2">{diag.map((s) => (
        <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div><code className="text-[12px] text-primary">{s.reference}</code><p className="text-[14px]">{nameOf(syms, s.symptome, 'intitule')} <span className="text-muted">· {nameOf(equips, s.equipement)}</span></p>
            <p className="text-[11px] text-muted">{s.technicien} · {fmtDate(s.created_date)} · confiance {s.score_confiance} %</p></div>
          <div className="flex items-center gap-2"><Badge tone={s.cause_confirmee ? 'ok' : 'warn'}>{s.cause_confirmee ? 'Cause confirmée' : 'Cause probable'}</Badge>
            <Button variant="ghost" className="!py-1 !text-[12px]" onClick={() => exportDiagnosticPdf(s, equips.find((e) => e.id === s.equipement), syms.find((x) => x.id === s.symptome))}><FileDown className="h-3 w-3" /> PDF</Button></div>
        </Card>))}</div> : <EmptyState icon={History} title="Aucun diagnostic" text="Les diagnostics enregistrés apparaîtront ici." />)
      : (res.length ? <div className="space-y-2">{sort(res).map((r) => (
        <Card key={r.id} className="flex items-center justify-between p-4"><div><p className="text-[14px]">{r.examen}</p><p className="text-[11px] text-muted">{r.candidat} · {fmtDate(r.created_date)}</p></div>
          <Badge tone={r.pourcentage >= 70 ? 'ok' : 'crit'}>{r.score}/{r.total} · {r.pourcentage} %</Badge></Card>))}</div>
        : <EmptyState icon={History} title="Aucune évaluation" text="Passez un QCM ou une simulation pour alimenter l’historique." />)}
    </>
  );
}
