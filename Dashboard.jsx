import { Link } from 'react-router-dom';
import { Stethoscope, Activity, ClipboardList, AlertTriangle, ShieldAlert, BookOpen } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useEntity } from '../lib/hooks';
import { STATUT, fmtDate, nameOf } from '../lib/labels';
import { Card, Badge, Button, PageHeader, Micro, EmptyState } from '../components/ui';

function Stat({ icon: Icon, label, value, sub, tone = 'text-ink', delay }) {
  return (
    <Card hover delay={delay} className="p-5">
      <div className="flex items-start justify-between"><Micro>{label}</Micro><span className="rounded-[10px] bg-soft p-2 text-primary"><Icon className="h-4 w-4" /></span></div>
      <p className={`mt-4 font-serif text-[40px] leading-none ${tone}`}>{value}</p>
      <p className="mt-2 text-[12px] text-muted">{sub}</p>
    </Card>
  );
}

export default function Dashboard() {
  const equips = useEntity('Equipement'), fams = useEntity('Famille'), sess = useEntity('SessionDiagnostic');
  const trees = useEntity('ArbreDiagnostic'), syms = useEntity('Symptome'), forms = useEntity('Formation'), prog = useEntity('Progression');
  const hs = equips.filter((e) => e.statut === 'hors_service').length;
  const byFam = fams.map((f) => ({ nom: f.nom, n: equips.filter((e) => e.famille === f.id).length }));
  const recent = [...sess].sort((a, b) => b.created_date.localeCompare(a.created_date)).slice(0, 5);
  const vigilance = equips.filter((e) => e.statut === 'maintenance' || e.statut === 'hors_service').slice(0, 4);

  return (
    <>
      <PageHeader label="Plateforme biomédicale" title="Tableau de bord"
        desc="Vision consolidée du parc, du diagnostic technique et de la progression pédagogique de votre service biomédical."
        actions={<Link to="/diagnostic"><Button><Activity className="h-4 w-4" /> Démarrer un diagnostic</Button></Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Stethoscope} label="Équipements suivis" value={equips.length} sub={`${fams.length} familles hospitalières`} delay={0} />
        <Stat icon={Activity} label="Diagnostics enregistrés" value={sess.length} sub={`${trees.length} arbres interactifs`} delay={60} />
        <Stat icon={ClipboardList} label="Symptômes documentés" value={syms.length} sub={`${forms.length} modules de formation`} delay={120} />
        <Stat icon={AlertTriangle} label="Équipements hors service" value={hs} sub="Nécessitent une action" tone={hs ? 'text-brick' : 'text-ink'} delay={180} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-5" delay={240}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg">Répartition par famille</h2></div>
          {equips.length ? (
            <div className="h-56"><ResponsiveContainer><BarChart data={byFam} layout="vertical" margin={{ left: 20 }}>
              <XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="nom" width={150} tick={{ fontSize: 11 }} />
              <Tooltip /><Bar dataKey="n" name="Équipements" fill="#7A1F2B" radius={[0, 8, 8, 0]} />
            </BarChart></ResponsiveContainer></div>
          ) : <EmptyState title="Aucun équipement" text="Ajoutez des équipements depuis l’administration." />}
        </Card>
        <Card className="p-5" delay={300}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg">Points de vigilance</h2></div>
          {vigilance.length ? vigilance.map((e) => (
            <Link key={e.id} to={`/equipements/${e.id}`} className="flex items-center justify-between border-b border-line py-2 text-[13px] last:border-0">
              <span>{e.nom}<span className="block text-[11px] text-muted">{e.service}</span></span><Badge tone={STATUT[e.statut][1]}>{STATUT[e.statut][0]}</Badge>
            </Link>
          )) : <p className="py-6 text-center text-[13px] text-muted">Aucun équipement en maintenance ou hors service.</p>}
        </Card>
        <Card className="p-5" delay={360}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg">Derniers diagnostics</h2><Link to="/historique" className="text-[12px] text-primary underline">Tout voir</Link></div>
          {recent.length ? recent.map((s) => (
            <div key={s.id} className="border-b border-line py-2 text-[13px] last:border-0">
              <p>{nameOf(syms, s.symptome, 'intitule')} <span className="text-muted">· {nameOf(equips, s.equipement)}</span></p>
              <p className="text-[11px] text-muted"><code>{s.reference}</code> · {s.technicien} · {fmtDate(s.created_date)}</p>
            </div>
          )) : <p className="py-6 text-center text-[13px] text-muted">Aucun diagnostic enregistré pour le moment.</p>}
        </Card>
        <Card className="p-5" delay={420}>
          <h2 className="mb-3 text-lg">Progression en formation</h2>
          {forms.slice(0, 3).map((f) => {
            const p = prog.find((x) => x.formation === f.id)?.pourcentage || 0;
            return (<div key={f.id} className="mb-3"><div className="flex justify-between text-[12px]"><span>{f.titre}</span><span>{p} %</span></div>
              <div className="mt-1 h-1.5 rounded-full bg-line"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${p}%` }} /></div></div>);
          })}
        </Card>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="bg-soft p-5"><Micro className="mb-1 flex items-center gap-1 !text-primary"><ShieldAlert className="h-3 w-3" /> Sécurité patient</Micro><p className="text-[12px] text-muted">Aucune intervention sur un appareil connecté au patient. Consignation obligatoire.</p></Card>
        <Link to="/examens"><Card hover className="h-full p-5"><Micro className="mb-1 !text-primary">Banque pédagogique</Micro><p className="text-[12px] text-muted">Évaluez vos connaissances avec les QCM commentés.</p></Card></Link>
        <Link to="/equipements"><Card hover className="h-full p-5"><Micro className="mb-1 flex items-center gap-1 !text-primary"><BookOpen className="h-3 w-3" /> Catalogue biomédical</Micro><p className="text-[12px] text-muted">Consultez les fiches techniques des équipements.</p></Card></Link>
      </div>
    </>
  );
}
