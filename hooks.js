import { useEffect, useState } from 'react';
import { list, subscribe, getQueue, getSyncState } from './db';

/** Retourne les enregistrements d'une entité, remis à jour à chaque changement du cache. */
export function useEntity(entity) {
  const [rows, setRows] = useState(() => list(entity));
  useEffect(() => { const f = () => setRows(list(entity)); f(); return subscribe(f); }, [entity]);
  return rows;
}

export function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false);
    window.addEventListener('online', a); window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return on;
}

/** État de la file de synchronisation (opérations en attente, erreurs, message). */
export function useSyncStatus() {
  const read = () => ({ queue: getQueue(), ...getSyncState() });
  const [s, setS] = useState(read);
  useEffect(() => subscribe(() => setS(read())), []);
  return s;
}
