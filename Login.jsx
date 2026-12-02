/* Connexion / création de compte. Validation côté client avant tout appel. */
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { Card, Field, Input, Button, ErrorBox, Pills } from '../components/ui';

export default function Login() {
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      if (mode === 'login') await login(f.email, f.password); else await register(f.name, f.email, f.password);
      nav('/');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-md p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-primary text-onprimary"><Activity /></span>
          <div><h1 className="text-2xl text-primary">DiagPro</h1><p className="text-[11px] text-muted">Maintenance biomédicale hospitalière</p></div>
        </div>
        <Pills value={mode} onChange={setMode} items={[['login', 'Connexion'], ['register', 'Créer un compte']]} />
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          {mode === 'register' && <Field label="Nom complet"><Input value={f.name} onChange={set('name')} autoComplete="name" /></Field>}
          <Field label="Email"><Input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
          <Field label="Mot de passe" hint={mode === 'register' ? '8 caractères minimum, avec une lettre et un chiffre.' : undefined}>
            <Input type="password" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          </Field>
          {err && <ErrorBox>{err}</ErrorBox>}
          <Button className="w-full" disabled={busy}>{mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</Button>
        </form>
        <p className="mt-5 text-[11px] leading-relaxed text-muted">Compte administrateur de démonstration : admin@diagpro.local / Admin123!</p>
      </Card>
    </div>
  );
}
