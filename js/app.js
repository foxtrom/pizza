// Pizzeria Ensen : démarrage, état de l'appli, navigation et actions.
// Les écrans (ecrans.js) ne font qu'afficher ; tout ce qui modifie les données passe ici.

import * as stockage from './db.js';
import {
  creerSauvegarde,
  donneesInitiales,
  donneesVides,
  lireSauvegarde,
  nomFichierSauvegarde,
  normaliserDonnees,
} from './donnees.js';
import {
  actionsRecettes,
  aideLevure,
  aideTemperature,
  boutonEnregistrer,
  boutonsFormulaire,
  champsRepas,
  dosesFournee,
  ecranCarnet,
  ecranEntree,
  ecranFormulaire,
  ecranFournee,
  ecranImport,
  ecranPlanning,
  ecranRecap,
  ecranRecette,
  ecranRecettes,
  ecranReglages,
  enteteGrand,
  enteteMarque,
  enteteTitre,
  etatResultat,
  lienPlanning,
  photoFournee,
  planningDynamique,
  prochaineEtapeFournee,
  texteLevure,
  variablesFournee,
  zoneDoublon,
} from './ecrans.js';
import { basculerConstat, brouillonResultat, enregistrerResultat, nouvelleEntree, parametresDepuisEntree, resultatModifie } from './carnet.js';
import { levureSaisie, lireVariable, verifierVariables } from './fournee.js';
import { ErreurImport, lireRecettes } from './import.js';
import {
  avecHeure,
  avecJour,
  deplacerEtape,
  DUREES,
  dureesAvecFrigo,
  etapesPlanning,
  fichierCalendrier,
  heureProche,
  lireHeure,
  lireRepas,
  minutesPlanning,
  normaliserDurees,
  repasAuPlusTot,
  repasPropose,
  saisieHeure,
  texteRepas,
} from './planning.js';
import { grammes, html, pluriel } from './outils.js';
import {
  champsDepuisEntrees,
  LIGNE_VIDE,
  nomLibre,
  recetteDepuisFormulaire,
  recetteDuMemeNom,
  valeursEnTexte,
  valeursFormulaire,
} from './recettes.js';
import { ligneAction, SYMBOLES } from './composants.js';
import { confirmer, fermerFeuille, ICONES, ouvrirFeuille, rafraichir, toast } from './ui.js';
import { PALETTE_DEFAUT, PALETTES } from './palettes.js';

const $ = (selecteur) => document.querySelector(selecteur);
const CLE_THEME = 'pizzeria-theme'; // distincte de celle de Brasserie Ensen (même domaine github.io)
const CLE_PALETTE = 'pizzeria-palette'; // idem (Brasserie Ensen : « ensen-palette »)

const etat = {
  donnees: donneesVides(),
  lectureImpossible: false,
  persistant: false,
  version: null,
  peutColler: Boolean(navigator.clipboard?.readText),
  import: { texte: '', resultats: null, erreur: null },
  formulaire: null, // { cle, recetteId, valeurs, erreurs, general, origine }
  erreursFournee: {}, // { tempPiece, levure } après un « Valider » refusé
  deplacement: null, // ce qui a bougé avec l'heure d'une étape (écran du planning, voir planningDynamique)
  repasAuto: false, // repas proposé par l'appli et pas encore touché : il suit la température de la pièce
  avantSaisie: null, // repas et durées d'avant la saisie de l'heure d'une étape, tant que le champ est ouvert
  brouillon: null, // résultat en cours de saisie d'une fournée du carnet (perdu sans « Enregistrer »)
  routeAffichee: null,
};

/* ================================================================== */
/* Enregistrement local                                                */
/* ================================================================== */

let fileEcriture = Promise.resolve();
let minuteurSauvegarde = null;

function sauver() {
  clearTimeout(minuteurSauvegarde);
  minuteurSauvegarde = null;
  if (etat.lectureImpossible) {
    toast('Enregistrement bloqué : les données existantes n’ont pas pu être lues.');
    return fileEcriture;
  }
  const copie = JSON.parse(JSON.stringify(etat.donnees));
  fileEcriture = fileEcriture
    .then(() => stockage.ecrire('donnees', copie))
    .catch((erreur) => {
      console.error(erreur);
      toast(`Erreur d’enregistrement : ${erreur.message}`, { duree: 10000 });
    });
  return fileEcriture;
}

/** Pour les changements rapides (boutons + et −) : un seul enregistrement après une courte pause. */
function sauverBientot() {
  clearTimeout(minuteurSauvegarde);
  minuteurSauvegarde = setTimeout(sauver, 400);
}

function appliquerTheme(theme) {
  const choisi = theme === 'clair' || theme === 'sombre' ? theme : null;
  if (choisi) document.documentElement.dataset.theme = choisi;
  else delete document.documentElement.dataset.theme;
  try {
    if (choisi) localStorage.setItem(CLE_THEME, choisi);
    else localStorage.removeItem(CLE_THEME);
  } catch {
    /* stockage indisponible : le thème reste appliqué pour cette ouverture */
  }
  majCouleurBarre();
}

/** Couleurs de l'appli (css/palettes.css) : « Farine », celle de base, ne pose pas d'attribut. */
function appliquerPalette(palette) {
  const choisie = palette && palette !== PALETTE_DEFAUT ? palette : null;
  if (choisie) document.documentElement.dataset.palette = choisie;
  else delete document.documentElement.dataset.palette;
  try {
    if (choisie) localStorage.setItem(CLE_PALETTE, choisie); // relue avant l'affichage, voir index.html
    else localStorage.removeItem(CLE_PALETTE);
  } catch {
    /* stockage indisponible : la palette reste appliquée pour cette ouverture */
  }
  majCouleurBarre();
}

function appliquerApparence(reglages) {
  appliquerTheme(reglages.theme);
  appliquerPalette(reglages.palette);
}

/** Barre de Safari (theme-color) à la couleur du fond : palette, et thème choisi à la main. */
function majCouleurBarre() {
  const palette = PALETTES.find((p) => p.id === (document.documentElement.dataset.palette ?? PALETTE_DEFAUT)) ?? PALETTES[0];
  const theme = document.documentElement.dataset.theme;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    const sombre = theme ? theme === 'sombre' : meta.media.includes('dark');
    meta.content = palette.fond[sombre ? 'sombre' : 'clair'];
  }
}

/* ================================================================== */
/* Navigation                                                          */
/* ================================================================== */

function lireRoute() {
  const morceaux = location.hash.replace(/^#\/?/, '').split('/').map((m) => decodeURIComponent(m));
  const [page = '', id = null, sousPage = null] = morceaux;
  return { page, id, sousPage, cle: `#/${morceaux.join('/')}` };
}

function naviguer(chemin) {
  if (location.hash === chemin) afficher();
  else location.hash = chemin;
}

const trouverRecette = (id) => etat.donnees.recettes.find((r) => r.id === id) ?? null;
const trouverEntree = (id) => etat.donnees.fournees.find((e) => e.id === id) ?? null;
const recetteFournee = () => trouverRecette(etat.donnees.fournee.recetteId) ?? etat.donnees.recettes[0] ?? null;

/** Après un ajout ou une suppression : la fournée pointe toujours vers une recette existante. */
function corrigerFournee() {
  const { fournee } = etat.donnees;
  const recette = recetteFournee();
  fournee.recetteId = recette?.id ?? null;
  if (fournee.boules == null && recette) fournee.boules = recette.boules;
}

function preparerFormulaire(cle, recette) {
  if (etat.formulaire?.cle === cle) return; // déjà ouvert : garde la saisie et les erreurs
  etat.formulaire = { cle, recetteId: recette?.id ?? null, valeurs: valeursFormulaire(recette), erreurs: {}, general: null, origine: null };
}

function afficher() {
  const route = lireRoute();
  const nouvellePage = route.cle !== etat.routeAffichee;
  if (etat.formulaire && etat.formulaire.cle !== route.cle) etat.formulaire = null; // formulaire quitté
  if (etat.brouillon && !(route.page === 'carnet' && route.id === etat.brouillon.id)) etat.brouillon = null; // fiche quittée sans enregistrer

  if (route.page !== 'planning') etat.deplacement = null;

  let entete;
  let contenu;
  let actions = '';
  let onglet = null;
  let collant = true;

  switch (route.page) {
    case '':
      onglet = 'fournee';
      entete = enteteMarque('Fournée', 'la pâte du jour');
      collant = false; // en-tête de la pizzeria : défile avec l'écran
      contenu = ecranFournee(etat, etat.erreursFournee);
      break;
    case 'recap': {
      const { recette, variables } = variablesFournee(etat);
      if (!recette || Object.keys(verifierVariables(recette, variables)).length) return naviguer('#/');
      onglet = 'fournee';
      entete = enteteTitre('Récap de la fournée', '#/');
      contenu = ecranRecap(etat);
      break;
    }
    case 'planning': {
      if (!recetteFournee()) return naviguer('#/');
      preparerRepas();
      onglet = 'fournee';
      entete = enteteTitre('Quand faire ma pâte ?', '#/');
      contenu = ecranPlanning(etat);
      break;
    }
    case 'recettes':
      onglet = 'recettes';
      entete = enteteGrand('Recettes', `${pluriel(etat.donnees.recettes.length, 'recette enregistrée', 'recettes enregistrées')}`, actionsRecettes());
      collant = false; // grand titre : défile avec l'écran, comme sur iOS
      contenu = ecranRecettes(etat);
      break;
    case 'recette': {
      const recette = trouverRecette(route.id);
      if (!recette) return naviguer('#/recettes');
      if (route.sousPage === 'modifier') {
        preparerFormulaire(route.cle, recette);
        entete = enteteTitre('Modifier la recette', `#/recette/${recette.id}`);
        contenu = ecranFormulaire(etat, recette);
        actions = boutonsFormulaire(`#/recette/${recette.id}`);
      } else {
        onglet = 'recettes';
        entete = enteteTitre(recette.nom, '#/recettes', html`<a class="bouton-rond bouton-rond-petit droite" href="#/recette/${recette.id}/modifier" aria-label="Modifier la recette">${ICONES.crayon}</a>`);
        contenu = ecranRecette(etat, recette);
      }
      break;
    }
    case 'nouvelle':
      preparerFormulaire(route.cle, null);
      entete = enteteTitre('Nouvelle recette', '#/recettes');
      contenu = ecranFormulaire(etat);
      actions = boutonsFormulaire('#/recettes');
      break;
    case 'importer':
      onglet = 'recettes';
      entete = enteteTitre('Importer une recette', '#/recettes');
      contenu = ecranImport(etat);
      break;
    case 'carnet': {
      onglet = 'carnet';
      if (!route.id) {
        entete = enteteGrand('Carnet', `${pluriel(etat.donnees.fournees.length, 'fournée', 'fournées')} au carnet`);
        collant = false; // grand titre : défile avec l'écran, comme sur iOS
        contenu = ecranCarnet(etat);
        break;
      }
      const entree = trouverEntree(route.id);
      if (!entree) return naviguer('#/carnet');
      etat.brouillon ??= brouillonResultat(entree);
      entete = enteteTitre(entree.recette.nom, '#/carnet', boutonEnregistrer(resultatModifie(entree, etat.brouillon)));
      contenu = ecranEntree(etat, entree, etat.brouillon);
      break;
    }
    case 'reglages':
      onglet = 'reglages';
      entete = enteteGrand('Réglages', 'Thème, sauvegarde, version');
      collant = false; // grand titre : défile avec l'écran, comme sur iOS
      contenu = ecranReglages(etat);
      break;
    default:
      return naviguer('#/');
  }

  const zoneEntete = $('#entete');
  zoneEntete.innerHTML = String(entete);
  zoneEntete.classList.toggle('collant', collant);
  $('#vue').innerHTML = String(contenu);
  $('#barre-actions').innerHTML = String(actions);
  ajusterBarre();

  const avecActions = String(actions).trim() !== '';
  const onglets = $('#onglets');
  onglets.hidden = avecActions;
  $('#bouton-plus').hidden = avecActions;
  document.body.classList.toggle('avec-onglets', !avecActions);
  document.body.classList.toggle('avec-actions', avecActions);
  for (const lien of onglets.querySelectorAll('a')) {
    const actif = lien.dataset.onglet === onglet;
    lien.classList.toggle('actif', actif);
    if (actif) lien.setAttribute('aria-current', 'page');
    else lien.removeAttribute('aria-current');
  }

  if (nouvellePage) {
    // Petite apparition de l'écran (désactivée si l'iPhone demande moins d'animations).
    const vue = $('#vue');
    vue.classList.remove('apparait');
    void vue.offsetWidth;
    vue.classList.add('apparait');
    window.scrollTo(0, 0);
    $('#vue').focus({ preventScroll: true });
  }
  etat.routeAffichee = route.cle;
}

/** Texte agrandi : quand les boutons de la barre du bas passent l'un sous l'autre, la barre se resserre (classe « empilee »). */
function ajusterBarre() {
  const barre = $('#barre-actions');
  const boutons = [...barre.children];
  barre.classList.remove('empilee');
  barre.classList.toggle('empilee', boutons.length > 1 && boutons.at(-1).offsetTop > boutons[0].offsetTop);
}

/* ================================================================== */
/* Fournée                                                             */
/* ================================================================== */

/**
 * Met à jour les aides de l'écran Fournée sans redessiner les champs en cours de saisie.
 * remplirLevure : réécrit aussi le champ de la levure (dose saisie ou proposée par la grille).
 */
function rafraichirVariables({ remplirLevure = true } = {}) {
  const { recette, variables } = variablesFournee(etat);
  if (!recette) return;
  etat.erreursFournee = {};
  const champLevure = $('#levure');
  if (champLevure && remplirLevure) champLevure.value = texteLevure(recette, variables);
  for (const champ of document.querySelectorAll('#temp-piece, #levure')) champ.removeAttribute('aria-invalid');
  const zones = {
    '#aide-boules': html`${pluriel(variables.boules, 'boule')} de ${grammes(recette.poidsBoule)}`,
    '#aide-temp': aideTemperature(recette, variables),
    '#aide-levure': aideLevure(recette, variables),
    '#doses-fournee': dosesFournee(recette, variables),
    '#lien-planning': lienPlanning(etat),
  };
  for (const [selecteur, contenu] of Object.entries(zones)) {
    const zone = $(selecteur);
    if (zone) zone.innerHTML = String(contenu);
  }
}

function changerBoules(valeur, { depuisSaisie = false } = {}) {
  const n = Number(valeur);
  if (!Number.isInteger(n) || n < 1 || n > 99) return; // saisie en cours ou hors limites
  etat.donnees.fournee.boules = n;
  const champ = $('#boules');
  if (champ && !depuisSaisie) champ.value = String(n);
  rafraichirVariables(); // la dose saisie est gardée en pourcentage : ses grammes suivent les boules
  sauverBientot();
}

function changerTemperature(texte) {
  etat.donnees.fournee.tempPiece = lireVariable(texte);
  rafraichirVariables({ remplirLevure: etat.donnees.fournee.levurePct == null });
  if ($('#planning-dynamique')) { // le champ est aussi sur l'écran du planning
    if (etat.repasAuto) etat.donnees.fournee.repas = texteRepas(repasPropose(photoFournee(etat)));
    majPlanning();
  }
  sauverBientot();
}

/** Dose tapée dans le champ de la fournée : elle ne vaut que pour cette fournée. */
function changerLevure(texte) {
  const { recette, variables } = variablesFournee(etat);
  const g = lireVariable(texte);
  const pate = variables.boules * recette.poidsBoule;
  etat.donnees.fournee.levurePct = g != null && g > 0 && g < pate / 2 ? levureSaisie(recette, variables.boules, g) : null;
  rafraichirVariables({ remplirLevure: false });
  sauverBientot();
}

function validerFournee() {
  const { recette, variables } = variablesFournee(etat);
  if (!recette) return;
  document.activeElement?.blur();
  const erreurs = verifierVariables(recette, variables);
  if (Object.keys(erreurs).length) {
    etat.erreursFournee = erreurs;
    afficher();
    etat.erreursFournee = {};
    return;
  }
  sauver();
  naviguer('#/recap');
}

/* ================================================================== */
/* Import d'une recette                                                */
/* ================================================================== */

function lireImport() {
  const imp = etat.import;
  imp.resultats = null;
  imp.erreur = null;
  try {
    imp.resultats = lireRecettes(imp.texte).resultats.map((res) => ({ ...res, nom: res.recette.nom, choix: 'remplacer' }));
  } catch (erreur) {
    if (!(erreur instanceof ErreurImport)) throw erreur;
    imp.erreur = { message: erreur.message, valeurs: erreur.valeurs };
  }
  document.activeElement?.blur(); // referme le clavier pour laisser voir le résultat
  afficher();
  $('#resultat-import')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function coller() {
  let texte;
  try {
    texte = await navigator.clipboard.readText();
  } catch {
    toast('Collage refusé : appuyer longuement dans la zone de texte, puis « Coller ».', { duree: 7000 });
    return;
  }
  if (!texte.trim()) {
    toast('Rien à coller : copier d’abord le texte de la recette dans Pizza App.');
    return;
  }
  etat.import.texte = texte;
  lireImport();
}

function enregistrerImport() {
  const { resultats } = etat.import;
  if (!resultats?.length) return;
  const avant = { recettes: [...etat.donnees.recettes], fournee: { ...etat.donnees.fournee } };
  const enregistrees = [];
  let remplacees = 0;

  for (const res of resultats) {
    const nom = res.nom.trim() || res.recette.nom;
    const existante = recetteDuMemeNom(etat.donnees.recettes, nom);
    const recette = { ...res.recette, nom };
    if (existante && res.choix === 'remplacer') {
      Object.assign(recette, { id: existante.id, creeLe: existante.creeLe });
      etat.donnees.recettes[etat.donnees.recettes.indexOf(existante)] = recette;
      remplacees += 1;
    } else {
      if (existante) recette.nom = nomLibre(etat.donnees.recettes, nom);
      etat.donnees.recettes.push(recette);
    }
    enregistrees.push(recette);
  }

  corrigerFournee();
  sauver();
  etat.import = { texte: '', resultats: null, erreur: null };
  naviguer(enregistrees.length === 1 ? `#/recette/${enregistrees[0].id}` : '#/recettes');
  let message = remplacees ? 'Recette remplacée.' : 'Recette enregistrée.';
  if (enregistrees.length > 1) message = `${pluriel(enregistrees.length, 'recette')} enregistrées.`;
  toast(message, {
    action: () => {
      etat.donnees.recettes = avant.recettes;
      etat.donnees.fournee = avant.fournee;
      corrigerFournee();
      sauver();
      naviguer('#/recettes');
    },
  });
}

/** Import refusé : ouvre le formulaire avec ce qui a pu être lu. */
function saisieDepuisImport() {
  const { erreur, texte } = etat.import;
  if (!erreur?.valeurs) return;
  const valeurs = valeursEnTexte(erreur.valeurs);
  etat.formulaire = {
    cle: '#/nouvelle',
    recetteId: null,
    valeurs,
    erreurs: recetteDepuisFormulaire(valeurs).erreurs,
    general: 'Valeurs lues dans le texte de Pizza App : compléter ou corriger les champs en rouge, puis enregistrer.',
    origine: { source: 'pizzapp', texteImporte: texte.trim() },
  };
  naviguer('#/nouvelle');
}

/* ================================================================== */
/* Formulaire et suppression                                           */
/* ================================================================== */

/** Fiche d'une fournée du carnet : bouton « Enregistrer » allumé seulement s'il y a des changements. */
function majEtatResultat() {
  const b = etat.brouillon;
  const entree = b && trouverEntree(b.id);
  if (!entree) return;
  const bouton = $('#enregistrer-resultat');
  if (bouton) bouton.disabled = !resultatModifie(entree, b);
  const zone = $('#etat-resultat');
  if (zone) zone.innerHTML = String(etatResultat(entree, b));
}

/** Garde ce qui est tapé dans le formulaire avant de le redessiner (ligne de grille ajoutée ou retirée). */
function lireFormulaireOuvert() {
  const form = $('#form-recette');
  if (form && etat.formulaire) {
    etat.formulaire.valeurs = { ...etat.formulaire.valeurs, ...champsDepuisEntrees(new FormData(form)) };
  }
}

function enregistrerFormulaire(form) {
  const f = etat.formulaire;
  if (!f) return;
  const champs = champsDepuisEntrees(new FormData(form));
  const existante = f.recetteId ? trouverRecette(f.recetteId) : null;
  const { recette, erreurs } = recetteDepuisFormulaire(champs, existante, f.origine ?? {});
  if (recette && recetteDuMemeNom(etat.donnees.recettes, recette.nom, existante?.id)) {
    erreurs.nom = 'Une autre recette porte déjà ce nom.';
  }
  if (Object.keys(erreurs).length) {
    Object.assign(f, { valeurs: { ...f.valeurs, ...champs }, erreurs, general: null });
    afficher();
    const premier = document.querySelector('[aria-invalid="true"]');
    premier?.scrollIntoView({ block: 'center' });
    premier?.focus({ preventScroll: true });
    return;
  }
  if (existante) etat.donnees.recettes[etat.donnees.recettes.indexOf(existante)] = recette;
  else etat.donnees.recettes.push(recette);
  corrigerFournee();
  sauver();
  etat.formulaire = null;
  naviguer(`#/recette/${recette.id}`);
  toast(existante ? 'Modifications enregistrées.' : 'Recette enregistrée.');
}

async function supprimerRecette(id) {
  const recette = trouverRecette(id);
  if (!recette) return;
  const ok = await confirmer({
    titre: 'Supprimer cette recette ?',
    message: `« ${recette.nom} » sera supprimée de ce téléphone.`,
    ok: 'Supprimer',
    danger: true,
  });
  if (!ok) return;
  const index = etat.donnees.recettes.indexOf(recette);
  const fournee = { ...etat.donnees.fournee };
  etat.donnees.recettes.splice(index, 1);
  corrigerFournee();
  sauver();
  naviguer('#/recettes');
  toast(`« ${recette.nom} » supprimée.`, {
    action: () => {
      etat.donnees.recettes.splice(index, 0, recette);
      etat.donnees.fournee = fournee;
      corrigerFournee();
      sauver();
      afficher();
    },
  });
}

/* ================================================================== */
/* « Quand faire ma pâte ? » : planning à rebours                      */
/* ================================================================== */

/** En ouvrant le planning sans repas à venir : le premier soir à 20 h qui laisse le temps. */
function preparerRepas() {
  const { fournee } = etat.donnees;
  if (lireRepas(fournee.repas) > new Date()) return;
  fournee.repas = texteRepas(repasPropose(photoFournee(etat)));
  etat.repasAuto = true;
  sauver();
}

/** Autre jour ou autre heure de repas. calcul : repas retenu → le nouveau. */
function changerRepas(calcul) {
  const { fournee } = etat.donnees;
  const repas = calcul(lireRepas(fournee.repas) ?? repasPropose(photoFournee(etat)));
  if (!repas || fournee.repas === texteRepas(repas)) return;
  fournee.repas = texteRepas(repas);
  etat.repasAuto = false;
  etat.deplacement = null;
  majPlanning();
  sauverBientot();
}

/** Durée modifiée pour cette fournée (minutes) ; celle de la recette efface la modification. */
function poserDuree(code, minutes) {
  const deLaRecette = minutesPlanning(photoFournee(etat, { dureesRecette: true }))[code];
  const { fournee } = etat.donnees;
  fournee.durees = normaliserDurees({ ...fournee.durees, [code]: minutes === deLaRecette ? null : minutes });
}

/** Autre réglage que l'heure d'une étape : le dernier changement d'heure ne se reprend plus. */
function oublierDeplacement() {
  etat.deplacement = null;
  etat.avantSaisie = null; // l'iPhone garde parfois le champ actif quand on touche un bouton
}

function changerDuree(code, minutes) {
  if (!DUREES[code] || !minutes) return;
  etat.repasAuto = false;
  for (const [c, m] of Object.entries(dureesAvecFrigo(photoFournee(etat), code, minutes))) poserDuree(c, m);
  oublierDeplacement();
  majPlanning();
  sauverBientot();
}

/**
 * Heure d'une étape choisie, toujours acceptée : le planning suit, le frigo s'ajuste (deplacerEtape).
 * calcul : heure actuelle → la nouvelle ; carte : changée sur la grande carte. Tout part de l'état d'avant
 * la saisie (etat.avantSaisie) : les valeurs de passage du menu ou du clavier ne laissent pas de trace.
 */
function changerEtape(etape, calcul, { carte = false } = {}) {
  etat.repasAuto = false;
  const { fournee } = etat.donnees;
  if (etat.avantSaisie) {
    const { repas, durees, deplacement } = etat.avantSaisie;
    Object.assign(fournee, { repas, durees });
    etat.deplacement = deplacement;
  }
  const s = photoFournee(etat);
  const repas = lireRepas(s.repas);
  const actuelle = etapesPlanning(s, repas).etapes.find((e) => e.code === etape)?.quand;
  const quand = actuelle && calcul(actuelle);
  if (quand && texteRepas(quand) !== texteRepas(actuelle)) {
    const dejaAjustee = etat.deplacement?.avant ?? null;
    const resultat = deplacerEtape(s, repas, etape, quand, dejaAjustee);
    const avant = dejaAjustee ?? minutesPlanning(s)[resultat.code];
    fournee.repas = texteRepas(resultat.repas);
    poserDuree(resultat.code, resultat.minutes);
    etat.deplacement = { etape, carte, code: resultat.code, bloc: resultat.bloc, tient: resultat.tient, avant };
  }
  majPlanning();
  sauverBientot();
}

/** Heure tapée (« 19:30 ») dans un champ : le même jour pour le repas et le début, la plus proche pour une étape. */
function retenirHeure({ dataset }, heure) {
  if (dataset.champ === 'repas-heure') changerRepas((repas) => avecHeure(repas, heure));
  else if (dataset.champ === 'debut-heure') changerEtape('petrissage', (debut) => avecHeure(debut, heure), { carte: true });
  else changerEtape(dataset.etape, (actuelle) => heureProche(actuelle, heure));
}

/** Après un changement d'heure : le frigo reprend sa durée d'avant, et c'est l'autre bout du planning qui se décale. */
function garderDuree() {
  if (!etat.deplacement) return;
  const { code, avant, bloc } = etat.deplacement;
  const s = photoFournee(etat);
  if (bloc === 'pate') {
    const decalage = (avant - minutesPlanning(s)[code]) * 60_000;
    etat.donnees.fournee.repas = texteRepas(new Date(lireRepas(s.repas).getTime() + decalage));
  }
  poserDuree(code, avant);
  oublierDeplacement();
  majPlanning();
  sauver();
}

/**
 * Redessine ce qui dépend du repas, des durées et des minutes qui passent, sans déranger un champ en
 * cours de saisie ni un menu ouvert (rafraichir, ui.js).
 */
function majPlanning() {
  const s = photoFournee(etat);
  const zones = {
    '#prochaine-etape': () => prochaineEtapeFournee(etat.donnees.fournees),
    '#lien-planning': () => lienPlanning(etat),
    '#champs-repas': () => champsRepas(lireRepas(etat.donnees.fournee.repas)),
    '#planning-dynamique': () =>
      planningDynamique(s, { recette: photoFournee(etat, { dureesRecette: true }), deplacement: etat.deplacement }),
  };
  for (const [selecteur, contenu] of Object.entries(zones)) {
    const zone = $(selecteur);
    if (zone) rafraichir(zone, contenu());
  }
}

const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const CACHE_CALENDRIER = 'pizzeria-calendrier'; // lu par sw.js
const ADRESSE_CALENDRIER = './calendrier.ics';

/**
 * Les étapes à venir dans le Calendrier, une alerte chacune. Sur l'iPhone, le Calendrier ne
 * propose « Tout ajouter » que pour une vraie adresse servie en text/calendar (un fichier
 * blob: ou data: n'ouvre rien dans l'appli installée) : le fichier est confié au service
 * worker, qui le sert à ./calendrier.ics. Ailleurs, il se télécharge.
 */
async function ajouterAuCalendrier() {
  const s = photoFournee(etat);
  const repas = lireRepas(s?.repas);
  if (!repas) return;
  const maintenant = new Date();
  const aVenir = etapesPlanning(s, repas).etapes.filter((e) => e.quand > maintenant);
  if (!aVenir.length) {
    toast('Aucune étape à venir pour ce repas.');
    return;
  }
  const ics = fichierCalendrier({ etapes: aVenir, nom: s.recette.nom, id: `repas-${s.repas.replace(/\D/g, '')}` }, maintenant);
  if (IPHONE && navigator.serviceWorker?.controller && 'caches' in window) {
    const cache = await caches.open(CACHE_CALENDRIER);
    await cache.put(ADRESSE_CALENDRIER, new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } }));
    location.assign(`${ADRESSE_CALENDRIER}?${maintenant.getTime()}`);
    return;
  }
  telecharger(new File([ics], `pizza-${s.repas.slice(0, 10)}.ics`, { type: 'text/calendar' }));
  toast('Fichier du Calendrier téléchargé : l’ouvrir pour ajouter les étapes.');
}

/* ================================================================== */
/* Sauvegarde : export et restauration                                 */
/* ================================================================== */

async function exporter() {
  // Tout est préparé sans attendre : iOS n'autorise le partage que juste après le toucher.
  const maintenant = new Date();
  const contenu = JSON.stringify(creerSauvegarde(etat.donnees, maintenant), null, 2);
  const fichier = new File([contenu], nomFichierSauvegarde(maintenant), { type: 'application/json' });

  let partage = false;
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] }); // feuille de partage iOS : « Enregistrer dans Fichiers »
      partage = true;
    } catch (erreur) {
      if (erreur.name === 'AbortError') return; // partage annulé : rien n'est exporté
    }
  }
  if (!partage) telecharger(fichier);

  etat.donnees.meta.derniereSauvegarde = maintenant.toISOString();
  await sauver();
  afficher();
  toast('Sauvegarde exportée.');
}

function telecharger(fichier) {
  const url = URL.createObjectURL(fichier);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = fichier.name;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function restaurer() {
  const champ = document.createElement('input');
  champ.type = 'file';
  champ.accept = '.json,application/json';
  champ.hidden = true;
  document.body.append(champ);
  champ.addEventListener('cancel', () => champ.remove(), { once: true });
  champ.addEventListener(
    'change',
    async () => {
      const fichier = champ.files?.[0];
      champ.remove();
      if (!fichier) return;
      try {
        const { donnees, exporteLe } = lireSauvegarde(await fichier.text());
        const date = exporteLe ? ` du ${new Date(exporteLe).toLocaleDateString('fr-FR')}` : '';
        const ok = await confirmer({
          titre: 'Restaurer cette sauvegarde ?',
          message: `Sauvegarde${date} : ${pluriel(donnees.recettes.length, 'recette')}, ${pluriel(donnees.fournees.length, 'fournée')} au carnet. Les données actuelles de ce téléphone seront remplacées.`,
          ok: 'Restaurer',
          danger: true,
        });
        if (!ok) return;
        etat.donnees = donnees;
        etat.lectureImpossible = false;
        appliquerApparence(donnees.reglages);
        await sauver();
        naviguer('#/');
        toast(`Sauvegarde restaurée : ${pluriel(donnees.recettes.length, 'recette')}.`);
      } catch (erreur) {
        toast(erreur.message, { duree: 10000 });
      }
    },
    { once: true },
  );
  champ.click();
}

/* ================================================================== */
/* Écouteurs                                                           */
/* ================================================================== */

const ACTIONS = {
  moins: () => changerBoules((etat.donnees.fournee.boules ?? 2) - 1),
  plus: () => changerBoules((etat.donnees.fournee.boules ?? 0) + 1),
  utiliser: (bouton) => {
    Object.assign(etat.donnees.fournee, { recetteId: bouton.dataset.id, levurePct: null, durees: null });
    corrigerFournee();
    sauver();
    naviguer('#/');
  },
  'valider-fournee': () => validerFournee(),
  calendrier: () => ajouterAuCalendrier(),
  'repas-au-plus-tot': () => {
    const repas = repasAuPlusTot(photoFournee(etat));
    if (!repas) return;
    etat.donnees.fournee.repas = texteRepas(repas);
    oublierDeplacement();
    majPlanning();
    sauver();
  },
  'garder-duree': () => garderDuree(),
  refaire: (bouton) => {
    const entree = trouverEntree(bouton.dataset.id);
    const recette = entree && trouverRecette(entree.recette.id);
    if (!recette) return;
    Object.assign(etat.donnees.fournee, parametresDepuisEntree(entree, recette), { repas: null });
    sauver();
    naviguer('#/planning'); // propose un nouveau repas
    toast('Paramètres de la fournée repris. Choisir l’heure du repas.');
  },
  'durees-recette': () => {
    etat.donnees.fournee.durees = null;
    oublierDeplacement();
    majPlanning();
    sauver();
  },
  'ajouter-carnet': () => {
    const { recette, variables } = variablesFournee(etat);
    if (!recette || Object.keys(verifierVariables(recette, variables)).length) return;
    const entree = nouvelleEntree(recette, variables);
    etat.donnees.fournees.unshift(entree);
    sauver();
    naviguer(`#/carnet/${entree.id}`);
    toast('Fournée ajoutée au carnet. Le résultat se note ici après la cuisson.');
  },
  noter: (bouton) => {
    const b = etat.brouillon;
    if (!b || b.id !== bouton.dataset.id) return;
    const note = Number(bouton.dataset.note);
    b.note = b.note === note ? null : note; // toucher la même étoile retire la note
    document.querySelectorAll('.e-note-edition button').forEach((etoile) => {
      const i = Number(etoile.dataset.note);
      const pleine = i <= (b.note ?? 0);
      etoile.classList.toggle('pleine', pleine);
      etoile.textContent = pleine ? '★' : '☆'; // la forme dit la note, pas seulement la couleur
      etoile.setAttribute('aria-pressed', String(i === b.note));
    });
    majEtatResultat();
  },
  'enregistrer-resultat': () => {
    const b = etat.brouillon;
    const entree = b && trouverEntree(b.id);
    if (!entree) return;
    document.activeElement?.blur();
    enregistrerResultat(entree, b);
    sauver();
    majEtatResultat();
    toast('Résultat enregistré.', { duree: 3000 });
  },
  'supprimer-entree': async (bouton) => {
    const entree = trouverEntree(bouton.dataset.id);
    if (!entree) return;
    const ok = await confirmer({
      titre: 'Supprimer cette fournée ?',
      message: 'Elle sera retirée du carnet, avec son résultat.',
      ok: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    const index = etat.donnees.fournees.indexOf(entree);
    etat.donnees.fournees.splice(index, 1);
    sauver();
    naviguer('#/carnet');
    toast('Fournée supprimée.', {
      action: () => {
        etat.donnees.fournees.splice(index, 0, entree);
        sauver();
        afficher();
      },
    });
  },
  'levure-grille': () => {
    etat.donnees.fournee.levurePct = null;
    rafraichirVariables();
    sauver();
  },
  'ajouter-ligne': () => {
    lireFormulaireOuvert();
    etat.formulaire.valeurs.grille.push({ ...LIGNE_VIDE });
    afficher();
    const lignes = document.querySelectorAll('.ligne-grille');
    lignes[lignes.length - 1]?.querySelector('input')?.focus();
  },
  'supprimer-ligne': (bouton) => {
    lireFormulaireOuvert();
    etat.formulaire.valeurs.grille.splice(Number(bouton.dataset.index), 1);
    afficher();
  },
  supprimer: (bouton) => supprimerRecette(bouton.dataset.id),
  coller: () => coller(),
  'effacer-import': () => {
    etat.import = { texte: '', resultats: null, erreur: null };
    afficher();
    $('#texte-import')?.focus();
  },
  'enregistrer-import': () => enregistrerImport(),
  'saisie-depuis-import': () => saisieDepuisImport(),
  exporter: () => exporter(),
  restaurer: () => restaurer(),
  'fermer-feuille': () => fermerFeuille(),
  'ajouter-recette': () => {
    ouvrirFeuille(html`<div class="feuille-contenu">
      <h2 tabindex="-1" autofocus>Ajouter une recette</h2>
      <div class="e-menu">
        ${ligneAction({ action: 'aller', cible: '#/importer', symbole: SYMBOLES.coller, titre: 'Importer depuis Pizza App', detail: 'Coller le texte partagé par Pizza App' })}
        ${ligneAction({ action: 'aller', cible: '#/nouvelle', symbole: SYMBOLES.crayon, titre: 'Saisir une recette', detail: 'Remplir le formulaire à la main' })}
      </div>
      <button type="button" class="e-btn e-btn--secondaire e-btn--large" data-action="fermer-feuille">Annuler</button>
    </div>`);
  },
  aller: (bouton) => {
    fermerFeuille();
    naviguer(bouton.dataset.cible);
  },
};

const FORMULAIRES = {
  'lire-import': () => {
    etat.import.texte = $('#texte-import').value;
    lireImport();
  },
  recette: (form) => enregistrerFormulaire(form),
};

function signalerErreur(erreur) {
  console.error(erreur);
  toast(erreur?.message || 'Une erreur est survenue.', { duree: 8000 });
}

function installerEcouteurs() {
  window.addEventListener('hashchange', afficher);

  document.addEventListener('click', (e) => {
    const element = e.target.closest('[data-action]');
    const action = element && ACTIONS[element.dataset.action];
    if (!action) return;
    e.preventDefault();
    try {
      Promise.resolve(action(element)).catch(signalerErreur); // appel immédiat : garde le « geste » pour le partage iOS
    } catch (erreur) {
      signalerErreur(erreur);
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    try {
      FORMULAIRES[form.dataset.form]?.(form);
    } catch (erreur) {
      signalerErreur(erreur);
    }
  });

  document.addEventListener('input', (e) => {
    const element = e.target;
    switch (element.dataset?.champ) {
      case 'boules':
        changerBoules(element.value.trim(), { depuisSaisie: true });
        break;
      case 'temp-piece':
        changerTemperature(element.value);
        break;
      case 'levure':
        changerLevure(element.value);
        break;
      case 'repas-heure':
      case 'debut-heure':
      case 'heure-etape': { // seule une heure complète compte
        const { texte, heure } = saisieHeure(element.value);
        if (element.value !== texte) element.value = texte;
        if (heure) retenirHeure(element, heure);
        break;
      }
      case 'texte-import':
        etat.import.texte = element.value;
        break;
      case 'commentaire':
        if (etat.brouillon?.id === element.dataset.id) {
          etat.brouillon.commentaire = element.value;
          majEtatResultat();
        }
        break;
      case 'nom-import': {
        const i = Number(element.dataset.index);
        const res = etat.import.resultats?.[i];
        if (!res) break;
        res.nom = element.value;
        const zone = document.getElementById(`doublon-${i}`);
        const doublon = recetteDuMemeNom(etat.donnees.recettes, res.nom.trim() || res.recette.nom);
        if (zone) zone.innerHTML = String(zoneDoublon(res, i, doublon));
        break;
      }
      default:
    }
  });

  document.addEventListener('change', (e) => {
    const element = e.target;
    if (element.dataset?.reglage === 'theme') {
      etat.donnees.reglages.theme = element.value;
      appliquerTheme(element.value);
      sauver();
      return;
    }
    if (element.dataset?.reglage === 'palette') {
      etat.donnees.reglages.palette = element.value;
      appliquerPalette(element.value);
      sauver();
      return;
    }
    switch (element.dataset?.champ) {
      case 'recette':
        // Autre recette : la dose et les durées saisies pour la précédente ne valent plus.
        Object.assign(etat.donnees.fournee, { recetteId: element.value, levurePct: null, durees: null });
        sauver();
        afficher();
        break;
      case 'boules':
        // Saisie abandonnée (vide, 0, 120…) : on réaffiche le nombre retenu.
        element.value = String(etat.donnees.fournee.boules ?? '');
        break;
      case 'levure':
        rafraichirVariables(); // remet en forme (« 1,2 » → « 1,20 ») ou reprend la dose de la grille si vidé
        break;
      case 'repas-jour':
        changerRepas((repas) => avecJour(repas, element.value));
        break;
      case 'debut-jour':
        changerEtape('petrissage', (debut) => avecJour(debut, element.value), { carte: true });
        break;
      case 'duree':
        changerDuree(element.dataset.duree, Number(element.value));
        break;
      case 'constat':
        if (etat.brouillon?.id === element.dataset.id) {
          basculerConstat(etat.brouillon, element.value, element.checked);
          majEtatResultat();
        }
        break;
      case 'choix-doublon': {
        const res = etat.import.resultats?.[Number(element.dataset.index)];
        if (res) res.choix = element.value;
        break;
      }
      default:
    }
  });

  // Planning. En entrant dans un champ d'heure, tout est sélectionné : on tape la nouvelle par-dessus.
  // L'heure d'une étape se recalcule depuis l'état d'avant la saisie. En quittant le champ, « 19 » ou
  // « 930 » sont lus aussi ; effacé ou illisible, il reprend l'heure retenue.
  const HEURES_ETAPES = '#debut-jour, #debut-heure, [data-champ="heure-etape"]';
  document.addEventListener('focusin', ({ target: champ }) => {
    if (champ.matches?.('.champ-heure')) setTimeout(() => champ.setSelectionRange(0, champ.value.length));
    if (!champ.matches?.(HEURES_ETAPES)) return;
    const { repas, durees } = etat.donnees.fournee;
    etat.avantSaisie = { repas, durees, deplacement: etat.deplacement };
  });
  document.addEventListener('focusout', ({ target: champ }) => {
    if (!champ.matches?.(`.champ-heure, ${HEURES_ETAPES}`)) return;
    if (champ.matches('.champ-heure') && !lireHeure(champ.value)) { // complète, elle est déjà prise en compte
      const heure = lireHeure(champ.value, { finie: true });
      if (heure) retenirHeure(champ, heure);
    }
    setTimeout(() => {
      if (!document.activeElement?.matches(HEURES_ETAPES)) etat.avantSaisie = null;
      majPlanning();
    });
  });

  // Touche « OK » du clavier : referme le clavier.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches?.('#boules, #temp-piece, #levure, .champ-heure, [data-champ="nom-import"]')) {
      e.preventDefault();
      e.target.blur();
    }
  });

  // Hauteur réelle de la barre d'actions (elle grandit avec la taille du texte) : réservée sous la page.
  const barre = $('#barre-actions');
  new ResizeObserver(() => {
    document.body.style.setProperty('--hauteur-barre', `${barre.offsetHeight}px`);
    requestAnimationFrame(ajusterBarre); // taille du texte ou largeur changée : les boutons s'empilent peut-être
  }).observe(barre);

  const feuille = $('#feuille');
  feuille.addEventListener('click', (e) => {
    if (e.target === feuille) fermerFeuille(); // toucher le fond grisé referme la feuille
  });

  // L'iPhone peut fermer l'appli en arrière-plan : enregistrer tout de suite ce qui attend.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && minuteurSauvegarde) sauver();
    if (document.visibilityState === 'visible') majPlanning(); // l'heure a tourné pendant l'absence
  });

  // Compte à rebours de la prochaine étape et de l'écran Planning : à jour à la demi-minute.
  setInterval(() => {
    if (document.visibilityState === 'visible') majPlanning();
  }, 30_000);
}

/* ================================================================== */
/* Mode hors ligne et mises à jour                                     */
/* ================================================================== */

function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  let miseAJourDemandee = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (miseAJourDemandee) location.reload();
  });
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type !== 'version') return;
    etat.version = e.data.version;
    const zone = document.getElementById('version');
    if (zone) zone.textContent = e.data.version;
  });
  navigator.serviceWorker
    .register('./sw.js')
    .then((inscription) => {
      const proposer = () => {
        if (!inscription.waiting || !navigator.serviceWorker.controller) return;
        const zone = $('#maj');
        zone.innerHTML = String(html`<span>Une nouvelle version est disponible.</span>
          <button type="button" class="e-btn e-btn--secondaire e-btn--petit">Mettre à jour</button>`);
        zone.hidden = false;
        zone.querySelector('button').addEventListener('click', () => {
          miseAJourDemandee = true;
          inscription.waiting?.postMessage('activer');
        });
      };
      proposer();
      inscription.addEventListener('updatefound', () => {
        const nouveau = inscription.installing;
        nouveau?.addEventListener('statechange', () => {
          if (nouveau.state === 'installed') proposer();
        });
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') inscription.update().catch(() => {});
      });
      return navigator.serviceWorker.ready;
    })
    .then((pret) => pret?.active?.postMessage('version'))
    .catch((erreur) => console.warn('Mode hors ligne indisponible :', erreur));
}

/* ================================================================== */
/* Démarrage                                                           */
/* ================================================================== */

async function demarrer() {
  installerEcouteurs();
  try {
    const lu = await stockage.lire('donnees');
    if (lu) {
      etat.donnees = normaliserDonnees(lu);
    } else {
      etat.donnees = donneesInitiales(); // premier lancement : les deux recettes du cahier des charges
      await sauver();
    }
  } catch (erreur) {
    console.error(erreur);
    etat.lectureImpossible = true;
  }
  appliquerApparence(etat.donnees.reglages);
  afficher();
  if (etat.lectureImpossible) {
    toast('Les données enregistrées n’ont pas pu être lues. Rien ne sera écrasé : restaurer une sauvegarde pour repartir.', { duree: 0 });
  }
  enregistrerServiceWorker();
  etat.persistant = await stockage.demanderPersistance();
}

demarrer();
