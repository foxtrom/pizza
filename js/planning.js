// « Quand faire ma pâte ? » : planning à rebours. On part de l'heure du repas (la première
// pizza au four) et on remonte le temps avec les durées de la fournée : allumage du four,
// remise à température, frigo, pointage en masse, jusqu'au pétrissage.
// Aussi : la prochaine étape d'une fournée en cours, et le fichier .ics des étapes pour le
// Calendrier de l'iPhone (une alerte par étape).
// Aucun accès à la page : testable avec Node.

import { duree, plage } from './outils.js';

const MINUTE = 60_000;
const HEURE = 60 * MINUTE;
const INSECABLE = ' ';
export const HEURE_REPAS_PROPOSEE = 20; // l'heure habituelle du repas, proposée par défaut
const MARGE_MINUTES = 15; // pour commencer la pâte sans courir

/* ---------- Heure du repas (gardée en texte : « 2026-12-26T20:00 », heure locale) ---------- */

const deux = (n) => String(n).padStart(2, '0');

/** Date → « 2026-12-26T20:00 » (heure locale, à la minute). */
export const texteRepas = (date) =>
  `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}T${deux(date.getHours())}:${deux(date.getMinutes())}`;

/** « 2026-12-26T20:00 » → Date (heure locale), ou null si illisible. */
export function lireRepas(texte) {
  const m = typeof texte === 'string' && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(texte);
  if (!m) return null;
  const [, a, mois, j, h, min] = m.map(Number);
  const date = new Date(a, mois - 1, j, h, min);
  return date.getMonth() === mois - 1 && date.getDate() === j && date.getHours() === h ? date : null;
}

/* ---------- Champs de l'heure et du jour ----------
   Le sélecteur d'heure du navigateur suit la langue de l'appareil (« 07:30 PM » en anglais) : l'appli a
   ses propres champs, l'heure tapée sur 24 h et le jour dans un menu. */

/**
 * Heure tapée → « 19:30 », ou null : « 1930 », « 19:30 », « 19h30 », « 9:30 ». finie (le champ est
 * quitté) : aussi « 930 » (09:30), « 19 » et « 19h » (19:00).
 */
export function lireHeure(texte, { finie = false } = {}) {
  const t = String(texte ?? '').trim();
  const m = /^(\d{1,2})\s*[:.,h ]\s*(\d{2})$/i.exec(t) ?? /^(\d{2})(\d{2})$/.exec(t)
    ?? (finie ? /^(\d)(\d{2})$/.exec(t) ?? /^(\d{1,2})\s*[:h]?$/i.exec(t) : null);
  if (!m) return null;
  const [h, min] = [Number(m[1]), Number(m[2] ?? 0)];
  return h < 24 && min < 60 ? `${deux(h)}:${deux(min)}` : null;
}

/**
 * Champ d'heure pendant la frappe : { texte à y laisser, heure (« 19:30 ») dès qu'elle est complète,
 * sinon null }. « 1930 » devient « 19:30 » ; un chiffre tapé après une heure complète en commence une autre.
 */
export function saisieHeure(texte) {
  const tape = /^\d{2}:\d{2}(\d+)$/.exec(texte)?.[1] ?? texte;
  const heure = lireHeure(tape);
  return { texte: heure && /^\d{4}$/.test(tape) ? heure : tape, heure };
}

/** La même date à une autre heure (« 19:30 »). */
export function avecHeure(date, texte) {
  const [h, min] = texte.split(':').map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, min);
}

/** La même heure un autre jour (« 2026-12-26 »). */
export const avecJour = (date, texte) => lireRepas(`${texte}T${heureMinute(date)}`);

/** Date → « 2026-12-26 ». */
export const texteJour = (date) => texteRepas(date).slice(0, 10);

/** Jours d'un menu : de « de » à « a » jours d'aujourd'hui, avec le jour actuel s'il est plus loin. */
export function choixJours(actuel, { de = 0, a = 30 } = {}, maintenant = new Date()) {
  const jours = [];
  for (let i = de; i <= a; i++) jours.push(new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + i));
  if (actuel && !jours.some((j) => texteJour(j) === texteJour(actuel))) jours.push(actuel);
  return jours.sort((x, y) => x - y);
}

const DELAI_NOTE = 48 * HEURE; // un repas passé reste celui de la fournée deux jours, le temps de la noter au carnet

/**
 * Repas de la fournée en cours : à venir, ou passé depuis moins de deux jours et pas encore au
 * carnet (la fournée notée après le repas garde ainsi son planning). Sinon null.
 */
export function repasRetenu(repas, fournees = [], maintenant = new Date()) {
  const date = lireRepas(repas);
  if (!date) return null;
  if (date > maintenant) return repas;
  return maintenant - date <= DELAI_NOTE && !fournees.some((e) => e.repas === repas) ? repas : null;
}

/* ---------- Durées de la fournée ---------- */

const cinqMinutes = (heures) => Math.round(heures * 12) / 12;
/** Valeur lue (nombre ou plage [min, max]) → heures au 5 min ; une plage donne son milieu. */
function heures(valeur) {
  if (Array.isArray(valeur)) return valeur.length ? cinqMinutes((valeur[0] + valeur.at(-1)) / 2) : null;
  return Number.isFinite(valeur) ? cinqMinutes(valeur) : null;
}

/**
 * Durées réglables pour une fournée, en minutes. min et max : bornes acceptées ;
 * paliers : valeurs du menu, [jusqu'à, pas].
 */
export const DUREES = {
  pointage: { min: 15, max: 72 * 60, paliers: [[6 * 60, 15], [12 * 60, 30], [24 * 60, 60]] },
  frigo: { min: 60, max: 240 * 60, paliers: [[48 * 60, 60], [120 * 60, 240]] },
  remise: { min: 15, max: 48 * 60, paliers: [[8 * 60, 15]] },
  allumage: { min: 5, max: 180, paliers: [[90, 5], [180, 15]] },
};

/** Durées modifiées pour la fournée, contrôlées : { pointage: 150 } (minutes), ou null s'il n'y en a pas. */
export function normaliserDurees(source) {
  const valides = Object.entries(DUREES)
    .filter(([code, { min, max }]) => Number.isInteger(source?.[code]) && source[code] >= min && source[code] <= max)
    .map(([code]) => [code, source[code]]);
  return valides.length ? Object.fromEntries(valides) : null;
}

/** Valeurs du menu d'une durée (minutes), avec celles à toujours proposer (durée actuelle, celle de la recette). */
export function choixDuree(code, ...enPlus) {
  const { min, paliers } = DUREES[code];
  const valeurs = new Set(enPlus.filter((v) => v != null));
  let v = min;
  for (const [jusque, pas] of paliers) for (; v <= jusque; v += pas) valeurs.add(v);
  return [...valeurs].sort((a, b) => a - b);
}

/** Durée lue : exacte si elle a été modifiée pour la fournée, sinon au 5 min. */
const enHeures = (lu) => (lu?.source === 'saisie' ? lu.valeur : heures(lu?.valeur));

/**
 * Durées du planning (heures) d'après la photo d'une fournée (carnet.js, instantane) :
 * pointage et remise à null s'ils manquent ; frigo à 0 pour une pâte sans frigo.
 */
export function dureesPlanning(s) {
  return {
    pointage: enHeures(s.pointage),
    frigo: s.froid?.heures > 0 ? enHeures({ valeur: s.froid.heures, source: s.froid.source }) : 0,
    remise: enHeures(s.remise),
    allumage: (s.allumage ?? s.recette?.allumageFour ?? 60) / 60,
  };
}

/** Les mêmes durées en minutes, null si absente : { pointage, frigo, remise, allumage }. */
export const minutesPlanning = (s) =>
  Object.fromEntries(Object.entries(dureesPlanning(s)).map(([code, h]) => [code, h == null ? null : Math.round(h * 60)]));

const tientDans = (code, minutes) => minutes >= DUREES[code].min && minutes <= DUREES[code].max;

/**
 * Donner une autre heure à une étape : le planning suit, et c'est le temps au frigo qui s'ajuste
 * (le pointage, pour une pâte sans frigo). Avant lui, pétrissage et boulage bougent ensemble et le
 * repas reste (bloc 'pate') ; après lui, sortie, four et première pizza bougent ensemble et le
 * pétrissage reste (bloc 'repas'). Si le frigo ne peut pas absorber l'écart (tient : false), il
 * garde sa durée (avant : celle d'avant un premier ajustement) et tout le planning se décale.
 * Renvoie { code, bloc, tient, minutes, repas (Date) }, ou null s'il manque une durée.
 */
export function deplacerEtape(s, repas, etape, quand, avant = null) {
  const { etapes, debut } = etapesPlanning(s, repas);
  const actuelle = etapes.find((e) => e.code === etape)?.quand;
  if (!debut || !actuelle || !quand) return null;
  const minutes = minutesPlanning(s);
  const code = minutes.frigo ? 'frigo' : 'pointage';
  const bloc = etape === 'petrissage' || (etape === 'boulage' && code === 'frigo') ? 'pate' : 'repas';
  const ecartMinutes = Math.round((quand - actuelle) / MINUTE);
  const ajustee = minutes[code] + (bloc === 'pate' ? -ecartMinutes : ecartMinutes);
  const tient = tientDans(code, ajustee);
  const gardee = avant ?? minutes[code];
  let decalageRepas = bloc === 'repas' ? ecartMinutes : 0;
  if (!tient && bloc === 'pate') decalageRepas = ecartMinutes + gardee - minutes[code];
  return { code, bloc, tient, minutes: tient ? ajustee : gardee, repas: new Date(repas.getTime() + decalageRepas * MINUTE) };
}

/**
 * Durées à poser quand on en change une (minutes) : le frigo compense un pointage ou une remise plus
 * longs ou plus courts, début et repas restent. S'il ne peut pas, c'est le début qui bouge.
 */
export function dureesAvecFrigo(s, code, minutes) {
  const d = minutesPlanning(s);
  const frigo = d.frigo - (minutes - d[code]);
  return ['pointage', 'remise'].includes(code) && d.frigo && d[code] != null && tientDans('frigo', frigo)
    ? { [code]: minutes, frigo }
    : { [code]: minutes };
}

/** « 21:30 » → la date la plus proche de reference qui porte cette heure (12 h avant ou après au plus), ou null. */
export function heureProche(reference, texte) {
  const m = /^(\d{2}):(\d{2})/.exec(texte ?? '');
  if (!m || !reference) return null;
  const date = new Date(reference);
  date.setHours(Number(m[1]), Number(m[2]), 0, 0);
  const ecartHeures = (date - reference) / HEURE;
  if (ecartHeures > 12) date.setDate(date.getDate() - 1);
  else if (ecartHeures <= -12) date.setDate(date.getDate() + 1);
  return date;
}

/** Temps total de la pâte, du pétrissage à la première pizza (heures), ou null s'il manque une durée. */
export function dureeTotale(s) {
  const d = dureesPlanning(s);
  return d.pointage == null || d.remise == null ? null : d.pointage + d.frigo + d.remise;
}

/**
 * Les étapes, dans l'ordre du temps : { code, titre, quand (Date ou null), detail, note, duree }.
 * duree : la durée réglable de l'étape (clé de DUREES) ; note : le détail sans cette durée.
 * manque : durées absentes ('pointage', 'remise') ; les étapes qui en dépendent n'ont pas d'heure.
 */
export function etapesPlanning(s, repas) {
  const d = dureesPlanning(s);
  const avant = (date, h) => (date && h != null ? new Date(date.getTime() - Math.round(h * 60) * MINUTE) : null);
  const avecFrigo = d.frigo > 0;
  const sortie = avant(repas, d.remise);
  const boulage = avecFrigo ? avant(sortie, d.frigo) : sortie;
  const petrissage = avant(boulage, d.pointage);
  const frigo = s.froid?.temp ? ` à ${plage(s.froid.temp, '°C')}` : '';
  const four = s.recette?.four ? ` (${s.recette.four})` : '';

  const etapes = [
    {
      code: 'petrissage',
      titre: 'Pétrissage',
      quand: petrissage,
      detail: d.pointage == null ? 'Durée du pointage absente de la recette.' : `Puis repos en masse (pointage) : ${duree(d.pointage)} à température ambiante.`,
      note: 'Puis repos en masse, à température ambiante.',
      duree: 'pointage',
    },
    avecFrigo
      ? { code: 'boulage', titre: 'Boulage, puis frigo', quand: boulage, detail: `Les pâtons au frigo pour ${duree(d.frigo)}${frigo}.`, note: `Les pâtons au frigo${frigo}.`, duree: 'frigo' }
      : { code: 'boulage', titre: 'Boulage', quand: boulage, detail: d.remise == null ? '' : `Puis apprêt à température ambiante : ${duree(d.remise)}.`, note: 'Puis apprêt, à température ambiante.', duree: 'remise' },
    ...(avecFrigo
      ? [{
          code: 'sortie',
          titre: 'Sortie du frigo',
          quand: sortie,
          detail: d.remise == null ? '' : `Remise à température : ${duree(d.remise)}. Prêt quand le pâton est gonflé, souple, et revient lentement au doigt.`,
          note: 'Remise à température. Prêt quand le pâton est gonflé, souple, et revient lentement au doigt.',
          duree: 'remise',
        }]
      : []),
    { code: 'four', titre: 'Allumage du four', quand: avant(repas, d.allumage), detail: `${duree(d.allumage)} avant la première pizza${four}.`, note: `Chauffe avant la première pizza${four}.`, duree: 'allumage' },
    { code: 'pizza', titre: 'Première pizza', quand: repas, detail: 'L’heure du repas.' },
  ];
  // Ordre du temps (le four peut passer avant la sortie du frigo) ; une étape sans heure garde sa place.
  const datees = etapes.filter((e) => e.quand).sort((a, b) => a.quand - b.quand);
  const ordre = etapes.map((e) => (e.quand ? datees.shift() : e));
  const manque = [d.pointage == null && 'pointage', d.remise == null && 'remise'].filter(Boolean);
  return { etapes: ordre, manque, debut: petrissage };
}

/** Repas au plus tôt : maintenant + toute la pâte (+ une petite marge), au quart d'heure suivant. */
export function repasAuPlusTot(s, maintenant = new Date()) {
  const total = dureeTotale(s);
  if (total == null) return null;
  const quart = 15 * MINUTE;
  return new Date(Math.ceil((maintenant.getTime() + total * HEURE + MARGE_MINUTES * MINUTE) / quart) * quart);
}

/** Heure de repas proposée : le premier soir à 20 h qui laisse le temps de faire la pâte. */
export function repasPropose(s, maintenant = new Date()) {
  const auPlusTot = repasAuPlusTot(s, maintenant) ?? maintenant;
  const soir = new Date(auPlusTot);
  soir.setHours(HEURE_REPAS_PROPOSEE, 0, 0, 0);
  if (soir < auPlusTot) soir.setDate(soir.getDate() + 1);
  return soir;
}

/* ---------- Compte à rebours ---------- */

/** Prochaine étape (et la suivante) : la première dont l'heure n'est pas passée ; null si tout est passé. */
export function prochaineEtape(etapes, maintenant = new Date()) {
  const datees = etapes.filter((e) => e.quand);
  const i = datees.findIndex((e) => e.quand > maintenant);
  return i < 0 ? null : { etape: datees[i], suivante: datees[i + 1] ?? null };
}

/** Fournée du carnet dont le planning est en cours (la plus récente) : { entree, etapes, ... } ou null. */
export function planningEnCours(fournees, maintenant = new Date()) {
  for (const entree of fournees) {
    const repas = lireRepas(entree.repas);
    if (!repas || repas <= maintenant) continue;
    const { etapes } = etapesPlanning(entree, repas);
    const prochaine = prochaineEtape(etapes, maintenant);
    if (prochaine) return { entree, etapes, ...prochaine };
  }
  return null;
}

/** Écart lisible : « 45 min », « 2 h 05 », « 1 jour et 3 h ». */
export function ecart(ms) {
  const minutes = Math.round(Math.abs(ms) / MINUTE);
  if (minutes < 60) return `${minutes}${INSECABLE}min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h < 24) return m ? `${h}${INSECABLE}h${INSECABLE}${deux(m)}` : `${h}${INSECABLE}h`;
  const jours = Math.floor(h / 24);
  const reste = h % 24;
  return `${jours}${INSECABLE}jour${jours > 1 ? 's' : ''}${reste ? ` et ${reste}${INSECABLE}h` : ''}`;
}

/** « dans 2 h 05 », « il y a 10 min », « maintenant ». */
export function dansCombien(date, maintenant = new Date()) {
  const ms = date - maintenant;
  if (Math.abs(ms) < MINUTE) return 'maintenant';
  return ms > 0 ? `dans ${ecart(ms)}` : `il y a ${ecart(ms)}`;
}

/** « 19:00 ». */
export const heureMinute = (date) => `${deux(date.getHours())}:${deux(date.getMinutes())}`;

/** « aujourd’hui », « demain », « vendredi 26 déc. ». */
export function jour(date, maintenant = new Date()) {
  const minuit = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const ecartJours = Math.round((minuit(date) - minuit(maintenant)) / (24 * HEURE));
  if (ecartJours === 0) return 'aujourd’hui';
  if (ecartJours === 1) return 'demain';
  if (ecartJours === -1) return 'hier';
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
}

/* ---------- Calendrier de l'iPhone : fichier .ics, une alerte par étape ---------- */

const horodatage = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); // 20261226T180000Z
const echapper = (texte) => String(texte).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Lignes de 75 octets au plus (UTF-8), la suite commence par une espace (RFC 5545). */
function plier(ligne) {
  const morceaux = [];
  let courant = '';
  let octets = 0;
  for (const caractere of ligne) {
    const taille = new TextEncoder().encode(caractere).length;
    if (octets + taille > (morceaux.length ? 74 : 75)) {
      morceaux.push(courant);
      courant = '';
      octets = 0;
    }
    courant += caractere;
    octets += taille;
  }
  morceaux.push(courant);
  return morceaux.join('\r\n ');
}

/**
 * Fichier .ics des étapes datées : un rendez-vous de 15 min par étape (la première pizza : 1 h),
 * avec une alerte à l'heure. id : identifiant stable de la fournée (mêmes UID si on recommence).
 */
export function fichierCalendrier({ etapes, nom, id }, maintenant = new Date()) {
  const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pizzeria Ensen//Planning//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of etapes.filter((etape) => etape.quand)) {
    const fin = new Date(e.quand.getTime() + (e.code === 'pizza' ? 60 : 15) * MINUTE);
    lignes.push(
      'BEGIN:VEVENT',
      `UID:${id}-${e.code}@pizzeria-ensen`,
      `DTSTAMP:${horodatage(maintenant)}`,
      `DTSTART:${horodatage(e.quand)}`,
      `DTEND:${horodatage(fin)}`,
      `SUMMARY:${echapper(`${e.titre} · ${nom}`)}`,
      `DESCRIPTION:${echapper(e.detail)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:PT0M',
      `DESCRIPTION:${echapper(e.titre)}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lignes.push('END:VCALENDAR');
  return `${lignes.map(plier).join('\r\n')}\r\n`;
}
