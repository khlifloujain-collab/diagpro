/* Validation des entrées : toujours côté client avant envoi, et nettoyage du texte. */
export const clean = (s) => String(s ?? '').replace(/[<>]/g, '').trim();   // retire les chevrons (anti-injection HTML)
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

/** Mot de passe : 8 caractères minimum, avec une lettre et un chiffre. */
export function passwordError(p) {
  if (!p || p.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Le mot de passe doit contenir au moins une lettre et un chiffre.';
  return null;
}

/** Valide un objet selon une liste de champs {k,l,req,t}. Retourne {champ: message}. */
export function validateFields(fields, values) {
  const errors = {};
  for (const f of fields) {
    const v = values[f.k];
    const empty = v === undefined || v === null || String(v).trim() === '';
    if (f.req && empty) errors[f.k] = `« ${f.l} » est obligatoire.`;
    else if (f.t === 'num' && !empty && Number.isNaN(Number(v))) errors[f.k] = `« ${f.l} » doit être un nombre.`;
  }
  return errors;
}
