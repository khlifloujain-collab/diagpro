/* Authentification locale (email / mot de passe) + rôles utilisateur / admin.
 * Les mots de passe ne sont jamais stockés en clair : hachage SHA-256 salé
 * (Web Crypto, requiert localhost ou HTTPS).
 * Limite : ce n'est PAS une sécurité de niveau production (hash côté client).
 * En production, déléguer à un vrai backend (voir remote.js). */
import { createContext, useContext, useState, useCallback } from 'react';
import { rd, wr, uid } from './remote';
import { isEmail, passwordError, clean } from './validate';
import { clearLocal } from './db';

const USERS = 'diagpro:server:users';
const SESSION = 'diagpro:session';

async function hash(pw, salt) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pw));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compte administrateur de démonstration créé au premier lancement. */
export async function ensureAdmin() {
  if (rd(USERS, []).length) return;
  const salt = uid();
  wr(USERS, [{ id: 'u_admin', email: 'admin@diagpro.local', name: 'Administrateur', role: 'admin', salt, hash: await hash('Admin123!', salt) }]);
}

const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role });
export const getSession = () => rd(SESSION, null);

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSession);

  const login = useCallback(async (email, password) => {
    if (!navigator.onLine) throw new Error('Connexion impossible hors ligne : l’authentification nécessite le réseau.');
    const u = rd(USERS, []).find((x) => x.email === clean(email).toLowerCase());
    if (!u || (await hash(password, u.salt)) !== u.hash) throw new Error('Email ou mot de passe incorrect.');
    // Changement d'utilisateur : on efface le cache et la file locale
    const prev = getSession();
    if (!prev || prev.id !== u.id) clearLocal();
    wr(SESSION, publicUser(u)); setUser(publicUser(u));
  }, []);

  const register = useCallback(async (name, email, password) => {
    if (!navigator.onLine) throw new Error('Inscription impossible hors ligne.');
    const e = clean(email).toLowerCase();
    if (clean(name).length < 2) throw new Error('Le nom doit contenir au moins 2 caractères.');
    if (!isEmail(e)) throw new Error('Adresse email invalide.');
    const pe = passwordError(password); if (pe) throw new Error(pe);
    const users = rd(USERS, []);
    if (users.some((x) => x.email === e)) throw new Error('Un compte existe déjà avec cet email.');
    const salt = uid();
    const u = { id: 'u_' + uid(), email: e, name: clean(name), role: 'user', salt, hash: await hash(password, salt) };
    wr(USERS, [...users, u]);
    await login(e, password);
  }, [login]);

  const logout = useCallback(() => {
    clearLocal();                       // données locales effacées à la déconnexion
    localStorage.removeItem(SESSION); setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, login, register, logout }}>{children}</Ctx.Provider>;
}
