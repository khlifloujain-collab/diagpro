/* Mise en page : sidebar fixe (tiroir sur mobile), barre supérieure, bandeau hors ligne. */
import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, LayoutGrid, Stethoscope, Cpu, BookOpen, History, GraduationCap, FlaskConical, ClipboardCheck,
  Settings, Search, Menu, X, Sun, Moon, LogOut, ShieldAlert, WifiOff, RefreshCw } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useOnline, useSyncStatus } from '../lib/hooks';
import { syncQueue, retryOp, discardOp, getQueue } from '../lib/db';
import { cn, Button, Micro } from './ui';

const NAV = [
  ['Explorer', [['/', 'Tableau de bord', LayoutGrid], ['/equipements', 'Équipements & fiches', Stethoscope], ['/composants', 'Composants', Cpu]]],
  ['Terrain', [['/diagnostic', 'Diagnostic & symptômes', Activity], ['/documentation', 'Documentation', BookOpen], ['/historique', 'Historique', History]]],
  ['Académie', [['/formation', 'Formation', GraduationCap], ['/simulateur', 'Simulateur', FlaskConical], ['/examens', 'QCM et examens', ClipboardCheck]]],
];

function NavItem({ to, label, icon: Icon, onClick }) {
  return (
    <NavLink to={to} end={to === '/'} onClick={onClick}
      className={({ isActive }) => cn('relative flex items-center gap-3 rounded-[10px] px-3 py-2 text-[13px] transition duration-200',
        isActive ? 'bg-card font-medium text-primary before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[2px] before:bg-primary' : 'text-ink hover:bg-soft')}>
      <Icon className="h-4 w-4" /> {label}
    </NavLink>
  );
}

/** Bandeau : mode hors connexion, opérations en attente, erreurs et conflits. */
function SyncBanner() {
  const online = useOnline();
  const { queue, syncing, message } = useSyncStatus();
  const [open, setOpen] = useState(false);
  const problems = queue.filter((o) => o.status !== 'pending');
  if (online && !queue.length && !message) return null;
  return (
    <div className={cn('border-b border-line px-4 py-2 text-[12px]', online ? 'bg-sagesoft text-sage' : 'bg-[#F2E6D2] text-ochre dark:bg-[#3A2F1E]')}>
      <div className="flex flex-wrap items-center gap-3">
        {!online && <span className="flex items-center gap-2 font-medium"><WifiOff className="h-4 w-4" /> Mode hors connexion</span>}
        <span>{queue.length} opération(s) en attente</span>
        {message && <span className={message.type === 'error' ? 'text-brick' : ''}>{message.text}</span>}
        {problems.length > 0 && <button className="underline" onClick={() => setOpen(!open)}>{problems.length} à traiter</button>}
        <button disabled={!online || syncing} onClick={syncQueue} className="ml-auto flex items-center gap-1 rounded-full border border-current px-3 py-1 disabled:opacity-50">
          <RefreshCw className={cn('h-3 w-3', syncing && 'animate-spin')} /> Synchroniser
        </button>
      </div>
      {open && (
        <ul className="mt-2 space-y-2">
          {problems.map((o) => (
            <li key={o.opId} className="flex flex-wrap items-center gap-2 rounded-[10px] bg-card p-2 text-ink">
              <code className="text-[11px]">{o.type} {o.entity}</code><span className="text-brick">{o.error}</span>
              <span className="ml-auto flex gap-1">
                <Button variant="ghost" className="!px-2 !py-1 !text-[11px]" onClick={() => retryOp(o.opId)}>Réessayer</Button>
                {o.status === 'conflict' && <Button variant="ghost" className="!px-2 !py-1 !text-[11px]" onClick={() => retryOp(o.opId, true)}>Appliquer ma version</Button>}
                <Button variant="ghost" className="!px-2 !py-1 !text-[11px]" onClick={() => discardOp(o.opId)}>Abandonner</Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const online = useOnline();
  const [drawer, setDrawer] = useState(false);
  const [q, setQ] = useState('');
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('diagpro:theme', dark ? 'dark' : 'light'); }, [dark]);

  const close = () => setDrawer(false);
  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-primary text-onprimary shadow-warm"><Activity className="h-5 w-5" /></span>
        <div><p className="font-serif text-[23px] leading-none text-primary">DiagPro</p><p className="mt-1 text-[9px] font-semibold uppercase tracking-[.26em] text-muted">Biomédical</p></div>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {NAV.map(([g, items]) => (
          <div key={g}>
            <Micro className="mb-1 px-3 !text-primary">{g}</Micro>
            {items.map(([to, label, icon]) => <NavItem key={to} to={to} label={label} icon={icon} onClick={close} />)}
          </div>
        ))}
        {user.role === 'admin' && (<><hr className="border-line" /><NavItem to="/administration" label="Administration" icon={Settings} onClick={close} /></>)}
      </nav>
      <div className="m-3 rounded-[14px] border border-line bg-card p-3">
        <Micro className="mb-1 flex items-center gap-1 !text-primary"><ShieldAlert className="h-3 w-3" /> Sécurité patient</Micro>
        <p className="text-[11px] leading-relaxed text-muted">Aucune intervention sur un appareil connecté au patient. Consignation obligatoire.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-line bg-paper lg:block">{sidebar}</aside>
      {drawer && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={close} />}
      <aside className={cn('fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-paper transition-transform duration-200 lg:hidden', drawer ? 'translate-x-0' : '-translate-x-full')}>{sidebar}</aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
          <button className="lg:hidden" aria-label="Ouvrir le menu" onClick={() => setDrawer(!drawer)}>{drawer ? <X /> : <Menu />}</button>
          <form className="relative max-w-md flex-1" onSubmit={(e) => { e.preventDefault(); nav(`/equipements?q=${encodeURIComponent(q)}`); }}>
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un équipement, un symptôme, un code..." aria-label="Recherche"
              className="w-full rounded-full border border-line bg-card py-2 pl-9 pr-3 text-[13px]" />
          </form>
          <span className={cn('hidden rounded-full px-3 py-1 text-[11px] sm:inline', online ? 'bg-sagesoft text-sage' : 'bg-[#F2E6D2] text-ochre')}>{online ? 'En ligne' : 'Hors ligne'}</span>
          <button aria-label="Changer de thème" onClick={() => setDark(!dark)} className="rounded-full border border-line bg-card p-2">{dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
          <div className="flex items-center gap-2 rounded-[12px] border border-line bg-card px-3 py-1.5">
            <div className="hidden text-right sm:block"><p className="text-[12px] font-medium leading-tight">{user.name}</p><Micro className="!text-[9px] !text-primary">{user.role === 'admin' ? 'Administrateur' : 'Utilisateur'}</Micro></div>
            <button aria-label="Se déconnecter" title="Se déconnecter" onClick={() => { if (getQueue().length && !window.confirm('Des opérations ne sont pas encore synchronisées et seront perdues à la déconnexion. Continuer ?')) return; logout(); }}><LogOut className="h-4 w-4" /></button>
          </div>
        </header>
        <SyncBanner />
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-8"><Outlet /></main>
      </div>
    </div>
  );
}
