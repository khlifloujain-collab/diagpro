/* Description des formulaires d'administration : ajouter un champ ou une entité
 * se fait ici, sans toucher au reste du code.
 * Types : multi (cases à cocher vers une entité), text, area, num, sel (options), ref (entité liée), list (une valeur par ligne),
 * params (« libellé | valeur | unité »), pairs (« Titre :: Contenu »),
 * etapes (« Titre :: Question :: A* | B | C :: Retour »), bool, file. */
import { STATUT, FICHE, DOC_TYPES, CRIT } from './labels';

const opt = (o) => Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]);

export const ADMIN = {
  Equipement: { label: 'Équipements', title: 'nom', sub: 'modele', fields: [
    { k: 'nom', l: 'Nom', req: true }, { k: 'famille', l: 'Famille', t: 'ref', ref: ['Famille', 'nom'], req: true },
    { k: 'fabricant', l: 'Fabricant', req: true }, { k: 'modele', l: 'Modèle', req: true }, { k: 'service', l: 'Service hospitalier' },
    { k: 'statut', l: 'Statut', t: 'sel', opts: opt(STATUT), req: true }, { k: 'statut_fiche', l: 'Statut de la fiche', t: 'sel', opts: opt(FICHE) },
    { k: 'classe', l: 'Classe réglementaire' }, { k: 'definition', l: 'Définition', t: 'area' }, { k: 'fonction', l: 'Fonction médicale', t: 'area' },
    { k: 'principe', l: 'Principe de fonctionnement', t: 'area' }, { k: 'physique', l: 'Principe physique', t: 'area' },
    { k: 'electronique', l: 'Principe électronique', t: 'area' }, { k: 'architecture', l: 'Architecture interne', t: 'area' }, { k: 'cycle', l: 'Cycle de fonctionnement', t: 'area' },
    { k: 'parametres', l: 'Paramètres techniques', t: 'params', hint: 'Une ligne par paramètre : libellé | valeur | unité' },
    { k: 'composants', l: 'Composants clés', t: 'multi', ref: ['Composant', 'nom'] },
    { k: 'normes', l: 'Normes', t: 'list' }, { k: 'accessoires', l: 'Accessoires', t: 'list' }, { k: 'precautions', l: 'Précautions', t: 'list' },
    { k: 'demonstration', l: 'Exemple pédagogique', t: 'bool' } ] },
  Famille: { label: 'Familles', title: 'nom', sub: 'code', fields: [
    { k: 'nom', l: 'Nom', req: true }, { k: 'code', l: 'Code', req: true }, { k: 'lettre', l: 'Lettre' }, { k: 'ordre', l: 'Ordre', t: 'num' }, { k: 'description', l: 'Description', t: 'area' } ] },
  Composant: { label: 'Composants', title: 'nom', sub: 'categorie', fields: [
    { k: 'nom', l: 'Nom', req: true }, { k: 'categorie', l: 'Catégorie', req: true }, { k: 'fonction', l: 'Fonction', t: 'area', req: true },
    { k: 'physique', l: 'Principe physique', t: 'area' }, { k: 'electrique', l: 'Principe électrique', t: 'area' }, { k: 'entrees_sorties', l: 'Entrées / sorties' }, { k: 'signaux', l: 'Signaux' },
    { k: 'pannes', l: 'Pannes typiques', t: 'list' }, { k: 'controles', l: 'Contrôles recommandés', t: 'list' }, { k: 'precautions', l: 'Précautions', t: 'list' }, { k: 'demonstration', l: 'Exemple pédagogique', t: 'bool' } ] },
  Document: { label: 'Documents', title: 'titre', sub: 'version', fields: [
    { k: 'titre', l: 'Titre', req: true }, { k: 'type', l: 'Type', t: 'sel', opts: opt(DOC_TYPES), req: true }, { k: 'equipement', l: 'Équipement', t: 'ref', ref: ['Equipement', 'nom'] },
    { k: 'fabricant', l: 'Fabricant' }, { k: 'modele', l: 'Modèle' }, { k: 'version', l: 'Version' }, { k: 'date', l: 'Date (AAAA-MM-JJ)' }, { k: 'pages', l: 'Pages', t: 'num' },
    { k: 'mots_cles', l: 'Mots-clés', t: 'list' }, { k: 'description', l: 'Description', t: 'area' }, { k: 'verifie', l: 'Document vérifié', t: 'bool' },
    { k: 'fichier_data', l: 'Fichier (≤ 800 Ko)', t: 'file' }, { k: 'demonstration', l: 'Exemple pédagogique', t: 'bool' } ] },
  Symptome: { label: 'Symptômes', title: 'intitule', sub: 'code', fields: [
    { k: 'code', l: 'Code', req: true }, { k: 'intitule', l: 'Intitulé', req: true }, { k: 'equipement', l: 'Équipement', t: 'ref', ref: ['Equipement', 'nom'], req: true },
    { k: 'criticite', l: 'Criticité', t: 'sel', opts: opt(CRIT), req: true }, { k: 'description', l: 'Description', t: 'area' }, { k: 'demonstration', l: 'Exemple pédagogique', t: 'bool' } ] },
  Question: { label: 'Questions QCM', title: 'intitule', sub: 'domaine', fields: [
    { k: 'intitule', l: 'Intitulé', t: 'area', req: true }, { k: 'domaine', l: 'Domaine', req: true }, { k: 'niveau', l: 'Niveau (1 à 4)', t: 'num', req: true },
    { k: 'equipement', l: 'Équipement', t: 'ref', ref: ['Equipement', 'nom'] }, { k: 'options', l: 'Options (4 lignes, A à D)', t: 'list', req: true },
    { k: 'bonne_reponse', l: 'Bonne réponse', t: 'sel', num: true, opts: [['0', 'A'], ['1', 'B'], ['2', 'C'], ['3', 'D']], req: true },
    { k: 'explication', l: 'Explication', t: 'area', req: true }, { k: 'reference', l: 'Référence' }, { k: 'difficulte', l: 'Difficulté', t: 'sel', opts: [['facile', 'Facile'], ['moyenne', 'Moyenne'], ['difficile', 'Difficile']] } ] },
  Formation: { label: 'Formations', title: 'titre', sub: 'domaine', fields: [
    { k: 'titre', l: 'Titre', req: true }, { k: 'niveau', l: 'Niveau (1 à 4)', t: 'num', req: true }, { k: 'domaine', l: 'Domaine', req: true }, { k: 'duree', l: 'Durée (min)', t: 'num' },
    { k: 'objectifs', l: 'Objectifs', t: 'list' }, { k: 'sections', l: 'Sections', t: 'pairs', hint: 'Une ligne par section : Titre :: Contenu' },
    { k: 'exercices', l: 'Exercices', t: 'list' }, { k: 'publie', l: 'Publié', t: 'bool' } ] },
  ScenarioSimulation: { label: 'Scénarios', title: 'titre', sub: 'difficulte', fields: [
    { k: 'titre', l: 'Titre', req: true }, { k: 'equipement', l: 'Équipement', t: 'ref', ref: ['Equipement', 'nom'] },
    { k: 'difficulte', l: 'Difficulté', t: 'sel', opts: [['facile', 'Facile'], ['moyen', 'Moyen'], ['difficile', 'Difficile']], req: true },
    { k: 'contexte', l: 'Contexte', t: 'area', req: true }, { k: 'points', l: 'Points', t: 'num' },
    { k: 'etapes', l: 'Étapes', t: 'etapes', req: true, hint: 'Une ligne par étape : Titre :: Question :: Option A* | Option B | Option C :: Retour (* = bonne réponse)' },
    { k: 'solution', l: 'Démarche correcte', t: 'area' } ] },
};

/* ---- Conversion formulaire (texte) <-> données ---- */
const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
export function toText(f, v) {
  if (v === undefined || v === null) return f.t === 'bool' ? false : '';
  switch (f.t) {
    case 'multi': return v || [];
    case 'list': return (v || []).join('\n');
    case 'params': return (v || []).map((p) => [p.libelle, p.valeur, p.unite].join(' | ')).join('\n');
    case 'pairs': return (v || []).map((p) => `${p.titre} :: ${p.contenu}`).join('\n');
    case 'etapes': return (v || []).map((e) => `${e.titre} :: ${e.question} :: ${e.options.map((o) => o.texte + (o.correct ? '*' : '')).join(' | ')} :: ${e.options.find((o) => o.correct)?.retour || ''}`).join('\n');
    default: return typeof v === 'boolean' ? v : String(v);
  }
}
export function fromText(f, s) {
  switch (f.t) {
    case 'multi': return s || [];
    case 'list': return lines(s || '');
    case 'params': return lines(s || '').map((l) => { const [libelle, valeur, unite] = l.split('|').map((x) => x.trim()); return { libelle, valeur: valeur || '', unite: unite || '' }; });
    case 'pairs': return lines(s || '').map((l) => { const [titre, ...r] = l.split('::'); return { titre: titre.trim(), contenu: r.join('::').trim() }; });
    case 'etapes': return lines(s || '').map((l) => {
      const [titre, question, opts, retour] = l.split('::').map((x) => x.trim());
      return { titre, question, options: (opts || '').split('|').map((o) => o.trim()).filter(Boolean).map((o) => ({ texte: o.replace(/\*$/, '').trim(), correct: o.endsWith('*'), retour: o.endsWith('*') ? (retour || 'Correct.') : 'Ce n’est pas la bonne réponse.' })) };
    });
    case 'num': return s === '' || s === undefined ? undefined : Number(s);
    case 'sel': return f.num ? Number(s) : s;
    default: return s;
  }
}
