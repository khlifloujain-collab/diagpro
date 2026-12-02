/* Libellés et tons d'affichage partagés par toutes les pages. */
export const STATUT = {
  operationnel: ['Opérationnel', 'ok'], maintenance: ['En maintenance', 'warn'],
  hors_service: ['Hors service', 'crit'], retire: ['Retiré', 'neutral'],
};
export const CRIT = { faible: ['Faible', 'ok'], moyenne: ['Moyenne', 'warn'], elevee: ['Élevée', 'crit'], critique: ['Critique', 'crit'] };
export const PROBA = { elevee: 'Élevée', moyenne: 'Moyenne', faible: 'Faible', indeterminee: 'Indéterminée' };
export const FICHE = { brouillon: 'Brouillon', a_valider: 'À valider', validee: 'Validée' };
export const DOC_TYPES = {
  manuel_utilisateur: 'Manuel utilisateur', manuel_maintenance: 'Manuel de maintenance', manuel_service: 'Manuel de service',
  schema: 'Schéma', notice: 'Notice', bulletin: 'Bulletin', procedure: 'Procédure', pieces: 'Pièces détachées',
};
export const NIVEAUX = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé', 4: 'Expert' };
export const fmtDate = (d) => (d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '');
export const fmtDur = (s) => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
export const nameOf = (rows, id, key = 'nom') => rows.find((r) => r.id === id)?.[key] ?? '—';
