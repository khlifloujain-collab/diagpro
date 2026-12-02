/* ---------------------------------------------------------------------------
 * remote.js - SERVEUR SIMULÉ.
 * Seul fichier à remplacer pour brancher un vrai backend (Base44, Supabase,
 * API REST...). Ici, le "serveur" est simulé dans le localStorage du
 * navigateur (clés diagpro:server:*), ce qui permet de tester la file hors
 * connexion, la synchronisation et les conflits sans infrastructure.
 * Toute fonction lève une erreur code 'OFFLINE' si le réseau est coupé.
 * ------------------------------------------------------------------------- */
import { SEED } from './seed';

export const PERSONAL = ['SessionDiagnostic', 'Intervention', 'Progression', 'ResultatExamen'];
export const REFERENCE = ['Famille', 'Equipement', 'Composant', 'Document', 'Symptome', 'ArbreDiagnostic', 'Formation', 'Question', 'ScenarioSimulation'];
export const ENTITIES = [...REFERENCE, ...PERSONAL];

const sk = (e) => `diagpro:server:${e}`;
export const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const wr = (k, v) => localStorage.setItem(k, JSON.stringify(v));
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const now = () => new Date().toISOString();

function guard() {
  if (!navigator.onLine) { const e = new Error('Hors connexion : le serveur est injoignable.'); e.code = 'OFFLINE'; throw e; }
}

/** Initialise le serveur simulé avec les données de démonstration (une seule fois). */
export function ensureSeed() {
  if (localStorage.getItem('diagpro:seeded')) return;
  for (const e of ENTITIES) {
    wr(sk(e), (SEED[e] || []).map((r) => ({ ...r, created_by: 'system', created_date: now(), updated_date: now() })));
  }
  localStorage.setItem('diagpro:seeded', '1');
}

export const remote = {
  async list(entity, user) {
    guard();
    let rows = rd(sk(entity), []);
    // Contrôle d'accès côté "serveur" : données personnelles = auteur + admins
    if (PERSONAL.includes(entity) && user.role !== 'admin') rows = rows.filter((r) => r.created_by === user.id);
    return rows;
  },
  async create(entity, rec) {
    guard();
    const rows = rd(sk(entity), []);
    const saved = { ...rec, id: uid(), updated_date: now() };
    wr(sk(entity), [...rows, saved]);
    return saved;
  },
  async update(entity, id, data, base, force) {
    guard();
    const rows = rd(sk(entity), []);
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) { const e = new Error('Enregistrement introuvable sur le serveur.'); e.code = 'NOTFOUND'; throw e; }
    if (!force && base && rows[i].updated_date !== base) {
      const e = new Error('Conflit : modifié ailleurs. La version serveur est conservée.'); e.code = 'CONFLICT'; throw e;
    }
    rows[i] = { ...rows[i], ...data, id, updated_date: now() };
    wr(sk(entity), rows);
    return rows[i];
  },
  async remove(entity, id) {
    guard();
    wr(sk(entity), rd(sk(entity), []).filter((r) => r.id !== id));
  },
};
