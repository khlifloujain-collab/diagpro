/* Racine : authentification, préchargement des données, routes (HashRouter = compatible hors ligne). */
import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, ensureAdmin } from './lib/auth';
import { ensureSeed } from './lib/remote';
import { refreshCache, syncQueue, list } from './lib/db';
import Layout from './components/Layout';
import { Skeleton, EmptyState } from './components/ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Equipements from './pages/Equipements';
import Composants from './pages/Composants';
import Diagnostic from './pages/Diagnostic';
import Documentation from './pages/Documentation';
import Formation from './pages/Formation';
import Simulateur from './pages/Simulateur';
import Examens from './pages/Examens';
import Historique from './pages/Historique';
import Administration from './pages/Administration';

function Protected() {
  const { user } = useAuth();
  const [state, setState] = useState('loading');
  useEffect(() => {
    if (!user) return;
    (async () => {
      try { await refreshCache(); await syncQueue(); } catch { /* hors ligne : on garde le cache */ }
      setState('ready');
    })();
    const on = () => syncQueue();                       // synchronisation automatique au retour du réseau
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [user]);

  if (!user) return <Navigate to="/connexion" replace />;
  if (state === 'loading') return <div className="mx-auto max-w-3xl space-y-4 p-10"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>;
  if (!list('Equipement').length && !navigator.onLine)
    return <div className="p-10"><EmptyState title="Données non préchargées" text="Ouvrez DiagPro au moins une fois en ligne pour préparer le mode hors connexion." /></div>;
  return <Layout />;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  return user.role === 'admin' ? children : <div className="p-6"><EmptyState title="Accès refusé" text="Cette section est réservée aux administrateurs." /></div>;
}

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => { ensureSeed(); ensureAdmin().then(() => setReady(true)); }, []);
  if (!ready) return null;
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/connexion" element={<Login />} />
          <Route element={<Protected />}>
            <Route index element={<Dashboard />} />
            <Route path="equipements" element={<Equipements />} />
            <Route path="equipements/:id" element={<Equipements />} />
            <Route path="composants" element={<Composants />} />
            <Route path="diagnostic" element={<Diagnostic />} />
            <Route path="documentation" element={<Documentation />} />
            <Route path="historique" element={<Historique />} />
            <Route path="formation" element={<Formation />} />
            <Route path="simulateur" element={<Simulateur />} />
            <Route path="examens" element={<Examens />} />
            <Route path="administration" element={<AdminOnly><Administration /></AdminOnly>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
