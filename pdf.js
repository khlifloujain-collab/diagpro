/* Export PDF d'un rapport de diagnostic (jsPDF, entièrement côté client). */
import { jsPDF } from 'jspdf';
import { PROBA, CRIT, fmtDate, fmtDur } from './labels';

export function exportDiagnosticPdf(s, equipement, symptome) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 20;
  // Les polices PDF standard ne gèrent que le Latin-1 : on normalise les autres caractères
  const norm = (t) => String(t).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x00-\xFF]/g, '?');
  const write = (text, size = 10, bold = false, indent = 0) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size);
    doc.splitTextToSize(norm(text), 170 - indent).forEach((l) => {
      if (y > 280) { doc.addPage(); y = 20; }
      doc.text(l, 20 + indent, y); y += size * 0.45 + 1.6;
    });
  };
  const section = (titre, items) => {
    if (!items || !items.length) return;
    y += 3; write(titre, 11, true);
    items.forEach((i) => write('- ' + i, 10, false, 3));
  };

  write('DiagPro - Rapport de diagnostic', 17, true);
  write(`Référence : ${s.reference}`, 10); write(`Date : ${fmtDate(s.created_date)}`, 10);
  write(`Technicien : ${s.technicien}    Durée : ${fmtDur(s.duree_s || 0)}`, 10);
  y += 2;
  write(`Équipement : ${equipement?.nom || '—'} (${equipement?.fabricant || ''} ${equipement?.modele || ''})`, 11, true);
  write(`Symptôme : ${symptome?.code || ''} ${symptome?.intitule || '—'}`, 11);
  if (s.mode === 'exemple_pedagogique') write('Mode : exemple pédagogique (non documenté sur une panne réelle)', 10, true);
  y += 3;
  write(`Cause ${s.cause_confirmee ? 'confirmée' : 'probable (à confirmer)'} : ${s.cause_principale}`, 11, true);
  write(`Probabilité : ${PROBA[s.probabilite] || s.probabilite}    Confiance : ${s.score_confiance} % (${s.niveau_confiance})    Criticité : ${CRIT[s.criticite]?.[0] || s.criticite}`);
  if (s.explication) { y += 2; write(s.explication); }
  section('Réponses du parcours', (s.reponses || []).map((r, i) => `${i + 1}. ${r.question} -> ${r.reponse}`));
  section('Contrôles restants', s.controles);
  section('Actions correctives', s.actions);
  section('Pièces', s.pieces);
  section('Outillage', s.outillage);
  section('Tests de validation', s.tests);
  section('Précautions', s.precautions);
  y += 6;
  write('Ce rapport présente des hypothèses : aucune pièce ne doit être déclarée défectueuse sans vérification. Se référer aux notices du fabricant.', 9);
  doc.save(`${s.reference}.pdf`);
}
