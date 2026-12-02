/* ---------------------------------------------------------------------------
 * db.js - couche de données (CRUD) avec cache local et file hors connexion.
 *  - Lecture : toujours depuis le cache local (rapide, fonctionne hors ligne).
 *  - Écriture : envoyée au serveur si en ligne ; sinon placée dans une file
 *    persistante (localStorage) et rejouée au retour du réseau.
 *  - La réussite n'est annoncée qu'après confirmation du serveur.
 * ------------------------------------------------------------------------- */
import { remote, rd, wr, uid, ENTITIES, PERSONAL } from './remote';
import { getSession } from './auth';

const ck = (e) => `diagpro:cache:${e}`;
const QK = 'diagpro:queue';
const now = () => new Date().toISOString();

let sync = { syncing: false, message: null };
const subs = new Set();
const emit = () => subs.forEach((f) => f());
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const getSyncState = () => sync;
export const getQueue = () => rd(QK, []);
const setQueue = (q) => { wr(QK, q); emit(); };
const putCache = (e, rows) => { wr(ck(e), rows); emit(); };

/** Efface cache et file locale (déconnexion, changement d'utilisateur). */
export function clearLocal() {
  Object.keys(localStorage).filter((k) => k.startsWith('diagpro:cache:') || k === QK).forEach((k) => localStorage.removeItem(k));
  emit();
}

/** Lecture (synchrone) depuis le cache, filtrée selon le rôle. */
export function list(e) {
  const u = getSession();
  const rows = rd(ck(e), []);
  return PERSONAL.includes(e) && u?.role !== 'admin' ? rows.filter((r) => r.created_by === u?.id) : rows;
}
export const get = (e, id) => list(e).find((r) => r.id === id);

function assertCanWrite(e, u) {
  if (!u) throw new Error('Authentification requise.');
  if (!PERSONAL.includes(e) && u.role !== 'admin') throw new Error('Action réservée aux administrateurs.');
}

/** Crée un enregistrement. Retourne { record, queued }. */
export async function create(e, data) {
  const u = getSession(); assertCanWrite(e, u);
  const rec = { ...data, id: 'tmp_' + uid(), created_by: u.id, created_date: now(), updated_date: now() };
  const rows = rd(ck(e), []);
  if (navigator.onLine) {
    try { const saved = await remote.create(e, rec); putCache(e, [...rows, saved]); return { record: saved, queued: false }; }
    catch (err) { if (err.code !== 'OFFLINE') throw err; }
  }
  putCache(e, [...rows, rec]);
  setQueue([...getQueue(), { opId: uid(), type: 'create', entity: e, id: rec.id, data: rec, status: 'pending' }]);
  return { record: rec, queued: true };
}

export async function update(e, id, data) {
  const u = getSession(); assertCanWrite(e, u);
  const rows = rd(ck(e), []);
  const cur = rows.find((r) => r.id === id); if (!cur) throw new Error('Enregistrement introuvable.');
  const next = { ...cur, ...data, updated_date: now() };
  const swap = (r) => rows.map((x) => (x.id === id ? r : x));
  if (id.startsWith('tmp_')) {            // création pas encore synchronisée : on met à jour l'opération en file
    putCache(e, swap(next));
    setQueue(getQueue().map((op) => (op.id === id ? { ...op, data: next } : op)));
    return { record: next, queued: true };
  }
  if (navigator.onLine) {
    try { const saved = await remote.update(e, id, data, cur.updated_date); putCache(e, swap(saved)); return { record: saved, queued: false }; }
    catch (err) { if (err.code !== 'OFFLINE') throw err; }
  }
  putCache(e, swap(next));
  setQueue([...getQueue(), { opId: uid(), type: 'update', entity: e, id, data, base: cur.updated_date, status: 'pending' }]);
  return { record: next, queued: true };
}

export async function remove(e, id) {
  const u = getSession(); assertCanWrite(e, u);
  const rows = rd(ck(e), []).filter((r) => r.id !== id);
  if (id.startsWith('tmp_')) { putCache(e, rows); setQueue(getQueue().filter((op) => op.id !== id)); return { queued: false }; }
  if (navigator.onLine) {
    try { await remote.remove(e, id); putCache(e, rows); return { queued: false }; }
    catch (err) { if (err.code !== 'OFFLINE') throw err; }
  }
  putCache(e, rows);
  setQueue([...getQueue(), { opId: uid(), type: 'remove', entity: e, id, status: 'pending' }]);
  return { queued: true };
}

/** Précharge toutes les entités depuis le serveur (en ligne uniquement). */
export async function refreshCache(force = false) {
  const u = getSession();
  if (!u || !navigator.onLine) return false;
  if (!force && getQueue().length) return false;   // ne pas écraser des écritures locales non envoyées
  for (const e of ENTITIES) putCache(e, await remote.list(e, u));
  return true;
}

/** Rejoue la file. Succès annoncé uniquement après confirmation serveur. */
export async function syncQueue() {
  if (sync.syncing || !navigator.onLine || !getSession()) return;
  sync = { syncing: true, message: null }; emit();
  let q = getQueue(); let ok = 0; let failed = 0;
  for (const op of q) {
    if (op.status === 'conflict') { failed++; continue; }
    try {
      if (op.type === 'create') await remote.create(op.entity, op.data);
      else if (op.type === 'update') await remote.update(op.entity, op.id, op.data, op.base, op.force);
      else await remote.remove(op.entity, op.id);
      q = q.filter((x) => x.opId !== op.opId); setQueue(q); ok++;
    } catch (err) {
      if (err.code === 'OFFLINE') break;
      failed++;
      q = q.map((x) => (x.opId === op.opId ? { ...x, status: err.code === 'CONFLICT' ? 'conflict' : 'error', error: err.message } : x));
      setQueue(q);
    }
  }
  if (!getQueue().length) await refreshCache(true);   // sinon on garde les écritures locales en échec
  sync = { syncing: false, message: failed
    ? { type: 'error', text: `${ok} opération(s) confirmée(s), ${failed} en échec : consultez le détail.` }
    : ok ? { type: 'ok', text: `${ok} opération(s) confirmée(s) par le serveur.` } : null };
  emit();
}

/** Actions sur une opération en échec ou en conflit. */
export function retryOp(opId, force = false) {
  setQueue(getQueue().map((x) => (x.opId === opId ? { ...x, status: 'pending', error: null, force } : x)));
  return syncQueue();
}
export async function discardOp(opId) {
  const op = getQueue().find((x) => x.opId === opId);
  setQueue(getQueue().filter((x) => x.opId !== opId));
  if (op?.type === 'create') putCache(op.entity, rd(ck(op.entity), []).filter((r) => r.id !== op.id));
  await refreshCache(true);
}
