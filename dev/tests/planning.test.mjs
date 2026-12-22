// Planning à rebours (js/planning.js) : l'exemple du cahier des charges, les cas sans frigo ou
// sans durée, l'heure proposée, le compte à rebours, le carnet et le fichier du Calendrier.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { donneesInitiales, normaliserDonnees } from '../../js/donnees.js';
import { instantane, nouvelleEntree, normaliserEntree, parametresDepuisEntree } from '../../js/carnet.js';
import { calculerFournee } from '../../js/fournee.js';
import { recetteDepuisFormulaire, valeursFormulaire } from '../../js/recettes.js';
import {
  avecHeure,
  avecJour,
  choixDuree,
  choixJours,
  dansCombien,
  deplacerEtape,
  dureesAvecFrigo,
  dureesPlanning,
  ecart,
  etapesPlanning,
  fichierCalendrier,
  heureMinute,
  heureProche,
  jour,
  lireHeure,
  lireRepas,
  minutesPlanning,
  normaliserDurees,
  planningEnCours,
  prochaineEtape,
  repasAuPlusTot,
  repasPropose,
  repasRetenu,
  saisieHeure,
  texteJour,
  texteRepas,
} from '../../js/planning.js';

const [PIZZA_APP, RECETTE_48H] = donneesInitiales().recettes; // 20 h au frigo ; 48 h au frigo, avec grille
const photo = (recette, variables) => instantane(recette, calculerFournee(recette, { boules: recette.boules, ...variables }));
const heures = (etapes) => Object.fromEntries(etapes.map((e) => [e.code, e.quand && `${e.quand.getDate()} ${heureMinute(e.quand)}`]));
const SAMEDI_20H = '2026-12-26T20:00';

test('heure du repas : lue et écrite en heure locale, rien d’inventé', () => {
  const date = lireRepas(SAMEDI_20H);
  assert.equal(date.getHours(), 20);
  assert.equal(date.getDate(), 26);
  assert.equal(texteRepas(date), SAMEDI_20H);
  assert.equal(lireRepas('2026-02-30T20:00'), null);
  assert.equal(lireRepas(''), null);
  assert.equal(lireRepas(null), null);
});

test('cahier des charges : recette Pizza App (20 h au frigo) à 25 °C, pizzas samedi à 20 h', () => {
  const s = photo(PIZZA_APP, { tempPiece: 25 });
  assert.deepEqual(dureesPlanning(s), { pointage: 2, frigo: 20, remise: 3.25, allumage: 1 });
  const { etapes, manque, debut } = etapesPlanning(s, lireRepas(SAMEDI_20H));
  assert.deepEqual(manque, []);
  // « pétrissage vendredi 19 h, boulage vendredi 21 h, sortie du frigo samedi vers 17 h » :
  // au quart d'heure près, avec la remise de 3 h 15 à 25 °C
  assert.deepEqual(heures(etapes), {
    petrissage: '25 18:45',
    boulage: '25 20:45',
    sortie: '26 16:45',
    four: '26 19:00', // 1 h avant
    pizza: '26 20:00',
  });
  assert.equal(debut, etapes[0].quand);
  assert.deepEqual(etapes.map((e) => e.titre), ['Pétrissage', 'Boulage, puis frigo', 'Sortie du frigo', 'Allumage du four', 'Première pizza']);
  assert.match(etapes[0].detail, /repos en masse \(pointage\) : 2\sh/);
  assert.match(etapes[1].detail, /20\sh/);
  assert.match(etapes[2].detail, /3\sh\s15.*revient lentement au doigt/);
});

test('recette 48 h : durées lues dans la grille selon la pièce', () => {
  const s = photo(RECETTE_48H, { tempPiece: 22 });
  const d = dureesPlanning(s);
  assert.equal(d.frigo, 48);
  assert.ok(d.pointage > 0 && d.remise > 0);
  const { etapes } = etapesPlanning(s, lireRepas(SAMEDI_20H));
  const total = (lireRepas(SAMEDI_20H) - etapes[0].quand) / 3_600_000;
  assert.ok(Math.abs(total - (d.pointage + 48 + d.remise)) < 1 / 60);
});

test('sans frigo : boulage puis apprêt ; durée absente : pas d’heure inventée', () => {
  const direct = photo({ ...PIZZA_APP, froid: { heures: null, temp: null } }, { tempPiece: 25 });
  const { etapes } = etapesPlanning(direct, lireRepas(SAMEDI_20H));
  assert.deepEqual(etapes.map((e) => e.code), ['petrissage', 'boulage', 'four', 'pizza']);
  assert.equal(heureMinute(etapes[1].quand), '16:45'); // apprêt de 3 h 15
  assert.match(etapes[1].detail, /apprêt/);

  const sansPointage = photo({ ...PIZZA_APP, pointage: null }, { tempPiece: 25 });
  const res = etapesPlanning(sansPointage, lireRepas(SAMEDI_20H));
  assert.deepEqual(res.manque, ['pointage']);
  assert.equal(res.etapes[0].quand, null);
  assert.equal(res.debut, null);
  assert.match(res.etapes[0].detail, /absente/);
  assert.equal(repasAuPlusTot(sansPointage), null);
});

test('heure proposée : le premier soir à 20 h qui laisse le temps', () => {
  const s = photo(PIZZA_APP, { tempPiece: 25 }); // 25 h 15 de pâte
  const lundi10h = new Date(2026, 11, 21, 10, 0);
  assert.equal(texteRepas(repasAuPlusTot(s, lundi10h)), '2026-12-22T11:30'); // + 25 h 15 + 15 min, au quart d'heure
  assert.equal(texteRepas(repasPropose(s, lundi10h)), '2026-12-22T20:00');
  const lundi19h = new Date(2026, 11, 21, 19, 0); // au plus tôt mardi 20 h 30 : mardi 20 h est trop tôt
  assert.equal(texteRepas(repasPropose(s, lundi19h)), '2026-12-23T20:00');
});

test('compte à rebours : prochaine étape, écarts lisibles', () => {
  const { etapes } = etapesPlanning(photo(PIZZA_APP, { tempPiece: 25 }), lireRepas(SAMEDI_20H));
  const vendredi20h = new Date(2026, 11, 25, 20, 0);
  const { etape, suivante } = prochaineEtape(etapes, vendredi20h);
  assert.equal(etape.code, 'boulage');
  assert.equal(suivante.code, 'sortie');
  assert.equal(dansCombien(etape.quand, vendredi20h), 'dans 45 min');
  assert.equal(prochaineEtape(etapes, new Date(2026, 11, 26, 21, 0)), null);
  assert.equal(ecart(2 * 3_600_000 + 5 * 60_000), '2 h 05');
  assert.equal(ecart(27 * 3_600_000), '1 jour et 3 h');
  assert.equal(ecart(48 * 3_600_000), '2 jours');
  assert.equal(dansCombien(new Date(2026, 11, 25, 19, 50), vendredi20h), 'il y a 10 min');
  assert.equal(dansCombien(vendredi20h, vendredi20h), 'maintenant');
  assert.equal(jour(etape.quand, vendredi20h), 'aujourd’hui');
  assert.equal(jour(lireRepas(SAMEDI_20H), vendredi20h), 'demain');
  assert.match(jour(lireRepas(SAMEDI_20H), new Date(2026, 11, 22, 9, 0)), /samedi 26 déc/);
});

test('carnet : la fournée garde son repas à venir, et son planning se retrouve', () => {
  const vendredi18h = new Date(2026, 11, 25, 18, 0);
  const entree = nouvelleEntree(PIZZA_APP, { boules: 5, tempPiece: 25, repas: SAMEDI_20H }, vendredi18h);
  assert.equal(entree.repas, SAMEDI_20H);
  assert.equal(entree.recette.allumageFour, 60);
  const relue = normaliserEntree(JSON.parse(JSON.stringify(entree)));
  const enCours = planningEnCours([relue], new Date(2026, 11, 26, 10, 0));
  assert.equal(enCours.entree.id, entree.id);
  assert.equal(enCours.etape.code, 'sortie');
  assert.equal(planningEnCours([relue], new Date(2026, 11, 26, 20, 30)), null); // repas passé

  // Fournée notée le lendemain du repas : son planning est gardé ; bien plus tard, c'est un repas d'une autre fois
  const notee = (date) => nouvelleEntree(PIZZA_APP, { boules: 5, tempPiece: 25, repas: SAMEDI_20H }, date).repas;
  assert.equal(notee(new Date(2026, 11, 27, 12)), SAMEDI_20H);
  assert.equal(notee(new Date(2026, 11, 30)), null);
  const lendemain = new Date(2026, 11, 27, 12);
  assert.equal(repasRetenu(SAMEDI_20H, [], lendemain), SAMEDI_20H);
  assert.equal(repasRetenu(SAMEDI_20H, [relue], lendemain), null); // déjà au carnet : la fournée suivante repart sans repas
  assert.equal(repasRetenu(SAMEDI_20H, [relue], vendredi18h), SAMEDI_20H); // deux pâtes pour le même repas à venir
  // Fournée d'avant la 0.6.0, ou repas illisible
  assert.equal(normaliserEntree({ ...relue, repas: undefined }).repas, null);
  assert.equal(normaliserEntree({ ...relue, repas: 'samedi soir' }).repas, null);
  assert.equal(normaliserDonnees({ recettes: [], fournee: { repas: 'n’importe quoi' } }).fournee.repas, null);
});

test('Calendrier : un rendez-vous avec alerte par étape, en heure universelle', () => {
  const { etapes } = etapesPlanning(photo(PIZZA_APP, { tempPiece: 25 }), lireRepas(SAMEDI_20H));
  const ics = fichierCalendrier({ etapes, nom: 'Napolitaine 20h CT, bien levée', id: 'f1' }, new Date(Date.UTC(2026, 11, 22, 9)));
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 5);
  assert.equal(ics.match(/BEGIN:VALARM/g).length, 5);
  assert.equal(ics.match(/TRIGGER:PT0M/g).length, 5);
  assert.match(ics, new RegExp(`DTSTART:${etapes[0].quand.toISOString().replace(/[-:]/g, '').replace('.000', '')}`));
  assert.match(ics, /UID:f1-petrissage@pizzeria-ensen/);
  assert.match(ics, /SUMMARY:Pétrissage · Napolitaine 20h CT\\, bien levée/); // virgule protégée
  assert.match(ics, /DTSTAMP:20261222T090000Z/);
  // Aucune ligne de plus de 75 octets ; les lignes longues continuent par une espace
  for (const ligne of ics.split('\r\n')) assert.ok(new TextEncoder().encode(ligne).length <= 75, ligne);
  assert.match(ics, /\r\n /);
});

test('allumage du four : réglable dans la recette (1 h par défaut)', () => {
  assert.equal(valeursFormulaire().allumageFour, '60');
  const valeurs = { ...valeursFormulaire(PIZZA_APP), allumageFour: '45' };
  const { recette, erreurs } = recetteDepuisFormulaire(valeurs, PIZZA_APP);
  assert.deepEqual(erreurs, {});
  assert.equal(recette.allumageFour, 45);
  const { etapes } = etapesPlanning(photo(recette, { tempPiece: 25 }), lireRepas(SAMEDI_20H));
  assert.equal(heureMinute(etapes.find((e) => e.code === 'four').quand), '19:15');
  assert.equal(recetteDepuisFormulaire({ ...valeurs, allumageFour: '' }, recette).recette.allumageFour, 60);
  assert.equal(recetteDepuisFormulaire({ ...valeurs, allumageFour: '7,5' }, recette).erreurs.allumageFour, 'Nombre entier entre 0 et 180.');
});

test('durées modifiées pour la fournée : tout le planning suit, la recette ne bouge pas', () => {
  const avant = JSON.stringify(PIZZA_APP);
  const s = photo(PIZZA_APP, { tempPiece: 25, durees: { pointage: 90, frigo: 24 * 60, remise: 150, allumage: 45 } });
  assert.deepEqual(minutesPlanning(s), { pointage: 90, frigo: 1440, remise: 150, allumage: 45 });
  assert.deepEqual(heures(etapesPlanning(s, lireRepas(SAMEDI_20H)).etapes), {
    petrissage: '25 16:00',
    boulage: '25 17:30',
    sortie: '26 17:30',
    four: '26 19:15',
    pizza: '26 20:00',
  });
  assert.equal(s.pointage.source, 'saisie');
  assert.equal(s.froid.source, 'saisie');
  assert.equal(JSON.stringify(PIZZA_APP), avant);
  // Le carnet garde les durées modifiées
  const entree = nouvelleEntree(PIZZA_APP, { boules: 5, tempPiece: 25, repas: SAMEDI_20H, durees: { frigo: 1440, allumage: 45 } }, new Date(2026, 11, 25, 12));
  const relue = normaliserEntree(JSON.parse(JSON.stringify(entree)));
  assert.deepEqual(minutesPlanning(relue), { pointage: 120, frigo: 1440, remise: 195, allumage: 45 });
  // Une durée absente de la recette se choisit pour la fournée
  const choisie = photo({ ...PIZZA_APP, pointage: null }, { tempPiece: 25, durees: { pointage: 120 } });
  assert.equal(heureMinute(etapesPlanning(choisie, lireRepas(SAMEDI_20H)).debut), '18:45');
});

test('heure d’une étape changée : le planning suit, le frigo s’ajuste', () => {
  const repas = lireRepas(SAMEDI_20H);
  const s = photo(PIZZA_APP, { tempPiece: 25 }); // 18:45, 20:45, frigo 20 h, 16:45, four 19:00, pizza 20:00
  /** Déplace une étape, puis rend les heures du nouveau planning et la durée du frigo. */
  const deplacer = (etape, quand, depart = s, avant = null) => {
    const r = deplacerEtape(depart, repas, etape, lireRepas(quand), avant);
    const apres = photo(PIZZA_APP, { tempPiece: 25, durees: { [r.code]: r.minutes } });
    return { ...heures(etapesPlanning(apres, r.repas).etapes), frigo: r.minutes / 60, tient: r.tient };
  };
  // Pétrissage et boulage bougent ensemble : la fin ne bouge pas, à la minute près
  assert.deepEqual(deplacer('petrissage', '2026-12-25T19:32'), {
    petrissage: '25 19:32', boulage: '25 21:32', sortie: '26 16:45', four: '26 19:00', pizza: '26 20:00', frigo: 20 - 47 / 60, tient: true,
  });
  assert.deepEqual(deplacer('boulage', '2026-12-25T22:00'), {
    petrissage: '25 20:00', boulage: '25 22:00', sortie: '26 16:45', four: '26 19:00', pizza: '26 20:00', frigo: 18.75, tient: true,
  });
  // Sortie, four et pizza bougent ensemble : le début ne bouge pas
  const finAvancee = { petrissage: '25 18:45', boulage: '25 20:45', sortie: '26 15:45', four: '26 18:00', pizza: '26 19:00', frigo: 19, tient: true };
  assert.deepEqual(deplacer('sortie', '2026-12-26T15:45'), finAvancee);
  assert.deepEqual(deplacer('four', '2026-12-26T18:00'), finAvancee);
  assert.deepEqual(deplacer('pizza', '2026-12-26T19:00'), finAvancee);
  // Le frigo ne peut pas absorber l'écart : il garde ses 20 h, tout se décale
  assert.deepEqual(deplacer('petrissage', '2026-12-26T18:45'), {
    petrissage: '26 18:45', boulage: '26 20:45', sortie: '27 16:45', four: '27 19:00', pizza: '27 20:00', frigo: 20, tient: false,
  });
  assert.deepEqual(deplacer('sortie', '2026-12-25T20:45'), {
    petrissage: '24 22:45', boulage: '25 00:45', sortie: '25 20:45', four: '25 23:00', pizza: '26 00:00', frigo: 20, tient: false,
  });
  // Après un premier ajustement (frigo à 2 h), c'est la durée d'origine qui revient
  const court = photo(PIZZA_APP, { tempPiece: 25, durees: { frigo: 120 } });
  assert.equal(deplacer('petrissage', '2026-12-26T18:45', court, 1200).pizza, '27 20:00');
  // Sans frigo : le pointage s'ajuste
  const direct = photo({ ...PIZZA_APP, froid: { heures: null, temp: null } }, { tempPiece: 25 }); // 14:45, 16:45, 20:00
  const debut = deplacerEtape(direct, repas, 'petrissage', lireRepas('2026-12-26T12:45'));
  assert.deepEqual([debut.code, debut.minutes, texteRepas(debut.repas)], ['pointage', 240, SAMEDI_20H]);
  const boulage = deplacerEtape(direct, repas, 'boulage', lireRepas('2026-12-26T17:15'));
  assert.deepEqual([boulage.code, boulage.minutes, texteRepas(boulage.repas)], ['pointage', 150, '2026-12-26T20:30']);
  // Durée manquante : rien à déplacer
  assert.equal(deplacerEtape(photo({ ...PIZZA_APP, pointage: null }, { tempPiece: 25 }), repas, 'sortie', repas), null);
});

test('durée d’une étape changée : le frigo compense, sinon le début bouge', () => {
  const s = photo(PIZZA_APP, { tempPiece: 25 });
  assert.deepEqual(dureesAvecFrigo(s, 'pointage', 180), { pointage: 180, frigo: 19 * 60 });
  assert.deepEqual(dureesAvecFrigo(s, 'remise', 120), { remise: 120, frigo: 1200 + 75 });
  assert.deepEqual(dureesAvecFrigo(s, 'frigo', 600), { frigo: 600 });
  assert.deepEqual(dureesAvecFrigo(s, 'allumage', 45), { allumage: 45 });
  const court = photo(PIZZA_APP, { tempPiece: 25, durees: { frigo: 60 } });
  assert.deepEqual(dureesAvecFrigo(court, 'pointage', 180), { pointage: 180 }); // plus rien à prendre au frigo
});

test('heure tapée : toujours sur 24 h, avec ou sans séparateur', () => {
  for (const texte of ['1930', '19:30', '19h30', '19 h 30', '19.30', ' 19:30 ']) assert.equal(lireHeure(texte), '19:30', texte);
  assert.equal(lireHeure('9:30'), '09:30');
  assert.equal(lireHeure('0000'), '00:00');
  for (const texte of ['', null, '1', '19', '193', '19:3', '2400', '1960', '7:30 PM', 'midi']) assert.equal(lireHeure(texte), null, String(texte));
  // Champ quitté : les formes courtes aussi
  assert.equal(lireHeure('930', { finie: true }), '09:30');
  assert.equal(lireHeure('19', { finie: true }), '19:00');
  assert.equal(lireHeure('7h', { finie: true }), '07:00');
  for (const texte of ['', '25', '193', '19:3']) assert.equal(lireHeure(texte, { finie: true }), null, texte);
});

test('heure pendant la frappe : les deux-points se mettent seuls, retaper recommence', () => {
  assert.deepEqual(saisieHeure('193'), { texte: '193', heure: null });
  assert.deepEqual(saisieHeure('1930'), { texte: '19:30', heure: '19:30' });
  assert.deepEqual(saisieHeure('9:30'), { texte: '9:30', heure: '09:30' });
  assert.deepEqual(saisieHeure('19:302'), { texte: '2', heure: null });
  assert.deepEqual(saisieHeure('2575'), { texte: '2575', heure: null });
});

test('changer le jour ou l’heure : l’autre reste ; le menu des jours garde le jour choisi', () => {
  const repas = lireRepas(SAMEDI_20H);
  assert.equal(texteRepas(avecHeure(repas, '00:15')), '2026-12-26T00:15');
  assert.equal(texteRepas(avecJour(repas, '2027-01-02')), '2027-01-02T20:00');
  assert.equal(avecJour(repas, ''), null);
  const mardi = new Date(2026, 11, 22, 23, 50);
  const jours = choixJours(repas, { de: -2, a: 30 }, mardi).map(texteJour);
  assert.deepEqual([jours[0], jours[2], jours.at(-1), jours.length], ['2026-12-20', '2026-12-22', '2027-01-21', 33]);
  assert.equal(texteJour(choixJours(new Date(2026, 11, 18, 20), {}, mardi)[0]), '2026-12-18');
  assert.equal(texteJour(choixJours(new Date(2027, 2, 1, 20), {}, mardi).at(-1)), '2027-03-01');
});

test('heure tapée pour une étape : la date la plus proche', () => {
  const vendredi2045 = new Date(2026, 11, 25, 20, 45);
  assert.equal(texteRepas(heureProche(vendredi2045, '22:00')), '2026-12-25T22:00');
  assert.equal(texteRepas(heureProche(vendredi2045, '00:30')), '2026-12-26T00:30'); // après minuit
  assert.equal(texteRepas(heureProche(new Date(2026, 11, 26, 0, 30), '23:15')), '2026-12-25T23:15'); // avant minuit
  assert.equal(heureProche(vendredi2045, ''), null);
});

test('durées gardées : contrôlées à la lecture, et menu qui propose toujours la durée actuelle', () => {
  assert.deepEqual(normaliserDurees({ pointage: 150, frigo: -5, remise: 'x', autre: 3 }), { pointage: 150 });
  assert.equal(normaliserDurees({ pointage: null }), null);
  assert.equal(normaliserDurees(null), null);
  const donnees = donneesInitiales();
  donnees.fournee.durees = { frigo: 1440 };
  assert.deepEqual(normaliserDonnees(donnees).fournee.durees, { frigo: 1440 });
  donnees.fournee.recetteId = 'inconnue';
  assert.equal(normaliserDonnees(donnees).fournee.durees, null);
  const choix = choixDuree('frigo', 1153, null);
  assert.ok(choix.includes(1153) && choix.includes(2880));
  assert.deepEqual(choix, [...choix].sort((x, y) => x - y));
});

test('allumage du four : les recettes d’avant (30 min d’office) passent à 1 h, une seule fois', () => {
  const avant = JSON.parse(JSON.stringify(donneesInitiales()));
  delete avant.reglages.allumage1h;
  avant.recettes[0].allumageFour = 30;
  avant.recettes[1].allumageFour = 45;
  const converties = normaliserDonnees(avant);
  assert.deepEqual(converties.recettes.map((r) => r.allumageFour), [60, 45]);
  converties.recettes[0].allumageFour = 30; // choisi ensuite dans la recette : respecté
  assert.equal(normaliserDonnees(JSON.parse(JSON.stringify(converties))).recettes[0].allumageFour, 30);
});

test('refaire une fournée du carnet : ses paramètres reviennent, sans son repas', () => {
  const variables = { boules: 8, tempPiece: 23, levurePct: 0.4, repas: SAMEDI_20H, durees: { frigo: 1440, allumage: 45 } };
  const entree = normaliserEntree(JSON.parse(JSON.stringify(nouvelleEntree(PIZZA_APP, variables, new Date(2026, 11, 25)))));
  assert.deepEqual(parametresDepuisEntree(entree, PIZZA_APP), {
    recetteId: PIZZA_APP.id, boules: 8, tempPiece: 23, levurePct: 0.4, durees: { frigo: 1440, allumage: 45 },
  });
  // Rien de modifié à l'époque : rien de modifié aujourd'hui
  const simple = nouvelleEntree(PIZZA_APP, { boules: 5, tempPiece: 25, repas: null }, new Date(2026, 11, 25));
  assert.deepEqual(parametresDepuisEntree(simple, PIZZA_APP), { recetteId: PIZZA_APP.id, boules: 5, tempPiece: 25, levurePct: null, durees: null });
  // Recette changée depuis : la fournée garde ses durées d'alors
  assert.deepEqual(parametresDepuisEntree(simple, { ...PIZZA_APP, pointage: 3 }).durees, { pointage: 120 });
});
