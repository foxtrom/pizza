// Écrans de l'appli : chaque fonction renvoie le HTML d'une page (gabarits sûrs).
// Aucune action ici : les boutons portent des data-action, traités par app.js.

import { dosesRecette, lireGrille, releveDeReference } from './calculs.js';
import { aUnResultat, CONSTATS, instantane, libelleConstat, rappelRecette, resultatModifie } from './carnet.js';
import { calculerFournee, grammesLevure, levureDeLaGrille, plageGrille } from './fournee.js';
import {
  brut,
  degres,
  duree,
  dureeCompacte,
  grammes,
  html,
  nombre,
  plage,
  plageDuree,
  plageDureeCompacte,
  pluriel,
  pourcent,
  sansAccents,
} from './outils.js';
import { recetteDuMemeNom, TYPES_LEVURE } from './recettes.js';
import { aideAlerte, badge, ligneAction, message, noteCompacte, noteEditable, points, SYMBOLES, vide } from './composants.js';
import { ICONES, ILLUSTRATIONS, PAYSAGE } from './ui.js';
import { PALETTES } from './palettes.js';
import {
  choixDuree,
  choixJours,
  dansCombien,
  etapesPlanning,
  heureMinute,
  jour,
  lireRepas,
  minutesPlanning,
  planningEnCours,
  repasRetenu,
  repasAuPlusTot,
  texteJour,
} from './planning.js';

const coche = (vrai) => (vrai ? brut('checked') : '');
const invalide = (message) => (message ? brut('aria-invalid="true"') : '');
const libelleLevure = (r) => r.typeLevure || 'Levure';
const dateLisible = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/* ================================================================== */
/* En-têtes et barre d'actions                                         */
/* ================================================================== */

/** Grand titre façon iOS, sous-titre discret, boutons ronds éventuels à droite (écrans des onglets). */
export const enteteGrand = (titre, sousTitre = '', actions = null) => html`<div class="entete-grand">
  <div>
    <h1>${titre}</h1>
    ${sousTitre ? html`<p class="sous-titre">${sousTitre}</p>` : ''}
  </div>
  ${actions ? html`<div class="actions-rondes">${actions}</div>` : ''}
</div>`;

/**
 * En-tête de l'écran Fournée, comme le haut de l'étiquette de Brasserie Ensen : le paysage du
 * Naouri au lever du soleil, la frise de petits sommets (basilic et tomate), puis le nom lettré.
 * Le titre de l'écran reste pour VoiceOver ; le lettrage, décoratif, lui est caché.
 */
export const enteteMarque = (titre, devise) => html`<div class="e-marque">
  <div class="e-marque-paysage">${PAYSAGE}</div>
  <div class="e-sommets" aria-hidden="true"></div>
  <h1 class="e-cache">${titre}</h1>
  <p class="e-lettrage" aria-hidden="true"><span class="e-lettrage-petit">PIZZERIA</span><span class="e-lettrage-grand">ENSEN</span></p>
  <p class="e-marque-devise">${devise}</p>
</div>`;

export const enteteTitre = (titre, retour = null, droite = null) => html`<div class="barre-titre">
  ${retour ? html`<a class="lien-entete gauche" href="${retour}">${ICONES.retour}<span>Retour</span></a>` : html`<span class="gauche"></span>`}
  <h1>${titre}</h1>
  ${droite ?? html`<span class="droite"></span>`}
</div>`;

/** En haut à droite de la fiche d'une fournée du carnet : actif seulement s'il y a des changements. */
export const boutonEnregistrer = (modifie) => html`<button type="button" class="action-entete droite" id="enregistrer-resultat" data-action="enregistrer-resultat" ${modifie ? '' : brut('disabled')}>
  ${ICONES.disquette}<span>Enregistrer</span>
</button>`;

export const boutonsFormulaire = (retour) => html`
  <a class="e-btn e-btn--secondaire" href="${retour}">Annuler</a>
  <button type="submit" form="form-recette" class="e-btn e-btn--principal">Enregistrer</button>`;

/* ================================================================== */
/* Cartes en deux parties (voir DESIGN.md)                             */
/* ================================================================== */

/** Chiffres clés : nombre en gras, unité en gris, séparés par des points (aucun point en début de ligne). */
function chiffres(liste, ...enPlus) {
  return points([...liste.map(([valeur, unite]) => html`<span class="chiffre"><b>${valeur}</b> ${unite}</span>`), ...enPlus]);
}

/** Chiffres clés d'une recette : pâtons, poids, hydratation, durée au frigo. */
function chiffresRecette(r) {
  const liste = [
    [r.boules, r.boules >= 2 ? 'pâtons' : 'pâton'],
    [nombre(r.poidsBoule), 'g'],
    [nombre(r.hydratation, 1), '% eau'],
  ];
  if (r.froid.heures != null) liste.push([nombre(r.froid.heures, 1), 'h frigo']);
  return chiffres(liste);
}

/**
 * Couleur du bandeau d'une carte, d'après le style de pizza (encre brune dessus : 5,2:1 au moins) :
 * napolitaine en tomate, romaine et pinsa en basilic, teglia, pala et focaccia en croûte dorée.
 */
const COULEURS_STYLES = [
  [/napol/, '#e8775c'],
  [/romain|roman|pinsa/, '#9cb85c'],
  [/teglia|pala|focac|sicil/, '#e2b45a'],
  [/new york|detroit|chicago|americ/, '#d4843f'],
];
export function couleurStyle(style) {
  const nom = sansAccents(String(style ?? '')).toLowerCase();
  return COULEURS_STYLES.find(([motif]) => motif.test(nom))?.[1] ?? '#e9a24c';
}
const bandeauStyle = (style) => html`<span class="carte-bandeau" style="--style:${couleurStyle(style)}">${style || 'Pizza'}</span>`;

/** Contenu d'une carte recette : bandeau du style, en-tête farine (nom, farine, pâton), pied (chiffres clés). */
function contenuCarteRecette(r, { badge = '', marque = '' } = {}) {
  return html`${bandeauStyle(r.style)}<span class="carte-tete">
      <span class="carte-texte">
        <strong class="carte-nom">${r.nom}</strong>
        ${r.farine ? html`<small class="carte-sous">${r.farine}</small>` : ''}
        ${marque}
      </span>
      <span class="carte-illus">${ILLUSTRATIONS.paton}${badge}</span>
    </span>
    <span class="carte-pied">${chiffresRecette(r)}</span>`;
}

/* ================================================================== */
/* Fournée : les variables du jour, puis le récap                      */
/* ================================================================== */

/** Grammes de levure du champ de la fournée : la dose saisie, sinon celle proposée par la grille. */
export function texteLevure(recette, fournee) {
  const pct = fournee.levurePct ?? levureDeLaGrille(recette, fournee.tempPiece)?.pct ?? null;
  const g = grammesLevure(recette, fournee.boules, pct);
  return g == null ? '' : nombre(g, 2, 2);
}

/** Sous le champ de la levure : d'où vient la dose. */
export function aideLevure(recette, fournee, erreur = null) {
  if (erreur) return html`<p class="e-erreur">${erreur}</p>`;
  const proposee = levureDeLaGrille(recette, fournee.tempPiece);
  if (fournee.levurePct != null) {
    return html`<p class="e-aide">Dose saisie pour cette fournée (${pourcent(fournee.levurePct, 3)} de la farine) : la recette n’est pas modifiée.</p>
      ${proposee
        ? html`<button type="button" class="e-btn e-btn--discret e-btn--petit" data-action="levure-grille">Reprendre la dose de la grille : ${grammes(grammesLevure(recette, fournee.boules, proposee.pct), 2)}</button>`
        : ''}`;
  }
  if (fournee.tempPiece == null) return html`<p class="e-aide">Saisir d’abord la température de la pièce.</p>`;
  if (!proposee) {
    return aideAlerte(`À saisir : la grille de la recette n’a pas de dose pour ${degres(fournee.tempPiece)}. Prendre celle de Pizza App pour ${pluriel(fournee.boules, 'boule')}.`);
  }
  return html`<p class="e-aide">${proposee.calculee ? '≈ Calculée entre deux températures de la grille' : `Dose de la grille pour ${degres(fournee.tempPiece)}`} (${pourcent(proposee.pct, 3)} de la farine).</p>`;
}

/** Sous la température de la pièce : alerte si elle sort de la grille de la recette. */
export function aideTemperature(recette, fournee, erreur = null) {
  if (erreur) return html`<p class="e-erreur">${erreur}</p>`;
  const bornes = plageGrille(recette);
  const t = fournee.tempPiece;
  if (t == null || !bornes || bornes[0] === bornes[1] || (t >= bornes[0] && t <= bornes[1])) return '';
  return aideAlerte(`Hors de la grille de la recette (${plage(bornes, '°C')}) : durées et température de l’eau seront indicatives.`);
}

/** Variables de la fournée telles qu'affichées : la recette choisie et ses boules par défaut. */
export function variablesFournee(etat) {
  const { recettes, fournee } = etat.donnees;
  const recette = recettes.find((r) => r.id === fournee.recetteId) ?? recettes[0] ?? null;
  const repas = repasRetenu(fournee.repas, etat.donnees.fournees);
  return { recette, variables: { ...fournee, repas, boules: fournee.boules ?? recette?.boules ?? 1 } };
}

export function ecranFournee(etat, erreurs = {}) {
  const { recettes } = etat.donnees;
  if (!recettes.length) return videRecettes('Aucune recette enregistrée.', SYMBOLES.part);
  const { recette, variables: f } = variablesFournee(etat);
  return html`
    <div id="prochaine-etape">${prochaineEtapeFournee(etat.donnees.fournees)}</div>
    <h2 class="e-titre-section">Recette</h2>
    <div class="choix-recettes" role="radiogroup" aria-label="Recette">
      ${recettes.map(
        (r) => html`<label class="carte carte-choix">
          <input type="radio" name="recette" value="${r.id}" data-champ="recette" ${coche(r.id === recette.id)}>
          ${contenuCarteRecette(r, { badge: html`<span class="coche-ronde">${ICONES.coche}</span>` })}
        </label>`,
      )}
    </div>
    ${rappelFournees(etat, recette)}
    <h2 class="e-titre-section">Nombre de boules</h2>
    <div class="compteur-boules">
      <button type="button" class="btn-compteur" data-action="moins" aria-label="Une boule de moins">${ICONES.moins}</button>
      <input id="boules" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="${f.boules}" data-champ="boules" aria-label="Nombre de boules" autocomplete="off" enterkeyhint="done">
      <button type="button" class="btn-compteur" data-action="plus" aria-label="Une boule de plus">${ICONES.plus}</button>
    </div>
    <h2 class="e-titre-section">Variables du jour</h2>
    <div class="variables">
      <div class="variables-duo">
        <label class="champ-carte">
          <span class="libelle-carte">Pièce</span>
          <span class="valeur">
            <input id="temp-piece" type="text" inputmode="decimal" value="${f.tempPiece == null ? '' : nombre(f.tempPiece, 1)}" data-champ="temp-piece" aria-label="Température de la pièce" placeholder="—" autocomplete="off" enterkeyhint="done" ${invalide(erreurs.tempPiece)}>
            <span class="e-unite">°C</span>
          </span>
        </label>
        <label class="champ-carte">
          <span class="libelle-carte">Levure ${libelleLevure(recette)}</span>
          <span class="valeur">
            <input id="levure" type="text" inputmode="decimal" value="${texteLevure(recette, f)}" data-champ="levure" aria-label="Dose de levure en grammes" placeholder="—" autocomplete="off" enterkeyhint="done" ${invalide(erreurs.levure)}>
            <span class="e-unite">g</span>
          </span>
        </label>
      </div>
    </div>
    <div id="aide-temp">${aideTemperature(recette, f, erreurs.tempPiece)}</div>
    <div id="aide-levure">${aideLevure(recette, f, erreurs.levure)}</div>
    <div id="lien-planning" class="rappels">${lienPlanning(etat)}</div>
    <div id="doses-fournee">${dosesFournee(recette, f)}</div>
    <button type="button" class="e-btn e-btn--principal e-btn--large" data-action="valider-fournee">Valider</button>
    <p class="e-aide centre">Valider ouvre le récap : température de l’eau, pointage, frigo et remise à température.</p>`;
}

/** Aucune recette (écrans Fournée et Recettes) : importer depuis Pizza App, ou saisir à la main. */
function videRecettes(titre, symbole) {
  return vide({
    symbole,
    titre,
    actions: html`<a class="e-btn e-btn--principal e-btn--large" href="#/importer">${SYMBOLES.coller}Importer depuis Pizza App</a>
      <a class="e-btn e-btn--secondaire e-btn--large" href="#/nouvelle">${SYMBOLES.crayon}Saisir une recette</a>`,
  });
}


/** Valeur lue dans la grille, avec « ≈ » si calculée et « plus de / moins de » au-delà de la grille. */
function texteLu(lu, format) {
  const texte = format(lu.valeur);
  if (lu.limite) return `${lu.limite === 'plus' ? 'plus de' : 'moins de'} ${texte}`;
  return lu.calculee ? `≈ ${texte}` : texte;
}

const formatDuree = (h) => (Array.isArray(h) ? plageDuree(h.map(cinqMinutes)) : duree(cinqMinutes(h)));

/**
 * Les doses d'une fournée (farine, eau en deux versements, sel, levure), à partir
 * de sa photo figée : sur l'écran Fournée en direct, dans le récap et dans le carnet.
 */
function carteDoses(s, { titre = 'Doses' } = {}) {
  const r = s.recette;
  const d = s.doses;
  const origineLevure = {
    saisie: 'dose saisie pour cette fournée',
    grille: `dose de la grille pour ${s.tempPiece == null ? '' : degres(s.tempPiece)}`,
    calculee: 'calculée entre deux températures de la grille',
  }[s.levure?.source] ?? '';
  const ligne = (nom, detail, valeur, classe = '') => html`<li class="dose ${classe}">
    <span class="dose-nom">${nom}${detail ? html`<small>${detail}</small>` : ''}</span>
    <span class="dose-valeur">${valeur}</span>
  </li>`;
  return html`<section class="carte carte-doses recap-doses">
    <div class="carte-tete">
      <span class="carte-texte">
        <strong class="carte-nom">${titre}</strong>
        <small class="carte-sous"><b>${grammes(d.pate)}</b> de pâte · ${pluriel(s.boules, 'boule')} de ${grammes(r.poidsBoule)}</small>
      </span>
    </div>
    <ul class="doses carte-pied">
      ${ligne('Farine', r.farine, grammes(d.farine))}
      ${ligne('Eau', `${pourcent(r.hydratation)} de la farine`, grammes(s.eau.total))}
      <li class="versement"><span>1<sup>er</sup> versement · ${pourcent(s.eau.pctPremier, 1)}</span><strong>${grammes(s.eau.premier)}</strong></li>
      <li class="versement"><span>Bassinage</span><strong>${grammes(s.eau.bassinage)}</strong></li>
      ${ligne('Sel', pourcent(r.sel), grammes(d.sel))}
      ${d.levure == null
        ? ligne(libelleLevure(r), html`${SYMBOLES.alerte}à compléter`, '—', 'dose-manquante')
        : ligne(libelleLevure(r), `${pourcent(s.levure.pct, 3)} · ${origineLevure}`, grammes(d.levure, 2))}
    </ul>
  </section>`;
}

/** Doses de la fournée en cours, recalculées à chaque changement de variable. */
export function dosesFournee(recette, variables) {
  return carteDoses(instantane(recette, calculerFournee(recette, variables)), { titre: 'Doses de la fournée' });
}

/**
 * Récap d'une fournée à partir de sa photo figée (voir carnet.js) : sert pour la
 * fournée du jour comme pour une fournée du carnet.
 */
function vueRecap(s) {
  const r = s.recette;
  const [p1, p2] = r.remiseDefaut;
  const notePointage = !s.pointage
    ? 'non précisé dans la recette'
    : s.pointage.source === 'saisie'
    ? 'modifié pour cette fournée'
    : s.pointage.source === 'recette'
      ? 'durée de la recette'
      : s.pointage.calculee && !s.pointage.limite
        ? 'calculé entre deux températures de la grille'
        : 'selon la grille de la recette';
  const noteRemise =
    s.remise?.source === 'saisie'
      ? 'modifiée pour cette fournée'
      : s.remise?.source === 'defaut'
      ? `par défaut : ${duree(p1.heures)} à ${degres(p1.temp)}, ${duree(p2.heures)} à ${degres(p2.temp)}`
      : 'selon la grille de la recette';

  return html`
    <div class="fiche-tete">
      <p class="e-secondaire">${pluriel(s.boules, 'boule')} de ${grammes(r.poidsBoule)} · pièce à ${degres(s.tempPiece)}</p>
      <h2 class="fiche-nom">${r.nom}</h2>
    </div>
    ${s.horsGrille
      ? message('alerte', `La pièce est hors de la grille de la recette (${plage(s.horsGrille, '°C')}) : durées et température de l’eau sont indicatives.`)
      : ''}
    ${carteDoses(s)}
    <section class="e-bloc">
      <h3 class="e-titre-section">Pétrissage</h3>
      <dl class="infos">
        <dt>Eau à</dt><dd>${s.tempEau ? texteLu(s.tempEau, (t) => degres(demiDegre(t))) : '—'}${s.tempEau ? '' : html`<small>la recette n’indique pas de température d’eau</small>`}</dd>
        <dt>Pâte visée</dt><dd>${plage(s.tempPate, '°C')}<small>en fin de pétrissage</small></dd>
      </dl>
    </section>
    <section class="e-bloc">
      <h3 class="e-titre-section">Fermentation</h3>
      <dl class="infos">
        <dt>Pointage en masse</dt><dd>${s.pointage ? texteLu(s.pointage, formatDuree) : '—'}<small>${notePointage}</small></dd>
        <dt>Frigo</dt><dd>${s.froid.heures != null ? duree(s.froid.heures) : '—'}${s.froid.temp ? html`<small>à ${plage(s.froid.temp, '°C')}</small>` : ''}${s.froid.source === 'saisie' ? html`<small>modifié pour cette fournée</small>` : ''}</dd>
        <dt>Remise à température</dt><dd>${s.remise?.valeur != null ? texteLu(s.remise, formatDuree) : '—'}<small>${noteRemise}</small></dd>
      </dl>
      <p class="e-aide">Repère de remise à température : pâton gonflé, souple, qui revient lentement au doigt.</p>
    </section>
    ${blocPlanning(s)}`;
}

export function ecranRecap(etat) {
  return html`${vueRecap(photoFournee(etat))}
    <div class="e-pile actions-bas">
      <button type="button" class="e-btn e-btn--principal e-btn--large" data-action="ajouter-carnet">${SYMBOLES.carnet}Ajouter au carnet</button>
      <a class="e-btn e-btn--secondaire e-btn--large" href="#/">${SYMBOLES.retour}Modifier les variables</a>
    </div>
    <p class="e-aide centre">Le carnet garde ce récap ; le résultat s’y note après la cuisson.</p>`;
}

/* ================================================================== */
/* « Quand faire ma pâte ? » : planning à rebours (calculs dans planning.js) */
/* ================================================================== */

/** Photo de la fournée en cours (recette et variables du jour), comme le récap. dureesRecette : sans les durées modifiées. */
export function photoFournee(etat, { dureesRecette = false } = {}) {
  const { recette, variables } = variablesFournee(etat);
  return recette ? instantane(recette, calculerFournee(recette, dureesRecette ? { ...variables, durees: null } : variables)) : null;
}

/** « demain à 18:45 », « vendredi 25 déc. à 18:45 ». */
const quandLisible = (date, maintenant = new Date()) => `${jour(date, maintenant)} à ${heureMinute(date)}`;
const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

/** Écran Fournée : le lien vers le planning, avec l'heure de départ s'il y a un repas à venir. */
export function lienPlanning(etat, maintenant = new Date()) {
  const s = photoFournee(etat);
  const repas = lireRepas(s?.repas);
  let detail = 'Choisir l’heure du repas : chaque étape à rebours, jusqu’au pétrissage.';
  if (repas > maintenant) {
    const { debut } = etapesPlanning(s, repas);
    detail = `Pizzas ${quandLisible(repas, maintenant)}${debut ? `, pétrissage ${quandLisible(debut, maintenant)}` : ''}.`;
  }
  return html`<a class="rappel rappel--planning" href="#/planning">
    ${SYMBOLES.calendrier}
    <span class="rappel-texte"><b>Quand faire ma pâte ?</b><span>${detail}</span></span>
    ${SYMBOLES.suivant}
  </a>`;
}

/**
 * Écran Fournée, tout en haut : la prochaine étape de la fournée en cours (ajoutée au carnet
 * avec une heure de repas à venir), et le temps qu'il reste. Vide sinon.
 */
export function prochaineEtapeFournee(fournees, maintenant = new Date()) {
  const enCours = planningEnCours(fournees, maintenant);
  if (!enCours) return '';
  const { entree, etape, suivante } = enCours;
  return html`<a class="moment moment--lien" href="#/carnet/${entree.id}">
    <span class="moment-bandeau">Prochaine étape</span>
    <span class="moment-corps">
      <strong class="moment-titre">${etape.titre}</strong>
      <span class="moment-grand">${dansCombien(etape.quand, maintenant)}</span>
      <span class="moment-quand">${majuscule(quandLisible(etape.quand, maintenant))}</span>
      ${etape.detail ? html`<span class="moment-detail">${etape.detail}</span>` : ''}
    </span>
    <span class="moment-pied">
      <span>${suivante ? `Ensuite : ${suivante.titre.toLowerCase()}, ${quandLisible(suivante.quand, maintenant)}` : 'Bonne cuisson !'}<small>${entree.recette.nom}</small></span>
      ${SYMBOLES.suivant}
    </span>
  </a>`;
}

const LIBELLES_DUREE = { pointage: 'Pointage', frigo: 'Frigo', remise: 'Remise à température', allumage: 'Allumage' };

/** Menu de la durée d'une étape, avec le rappel de la recette si elle a été modifiée. */
function reglageDuree(code, titre, actuelle, recette) {
  const modifiee = actuelle !== recette;
  return html`<label class="duree-etape">
      <span>${code === 'remise' && titre === 'Boulage' ? 'Apprêt' : LIBELLES_DUREE[code]}</span>
      <select id="duree-${code}" data-champ="duree" data-duree="${code}">
        ${actuelle == null ? html`<option value="" selected>À choisir</option>` : ''}
        ${choixDuree(code, actuelle, recette).map((m) => html`<option value="${m}" ${m === actuelle ? brut('selected') : ''}>${duree(m / 60)}</option>`)}
      </select>
    </label>
    ${modifiee ? html`<small class="duree-note">Modifiée${recette == null ? '' : ` (recette : ${duree(recette / 60)})`}.</small>` : ''}`;
}

/** Champ d'une heure, tapée sur 24 h (« 1930 » devient « 19:30 »). reste : attributs propres au champ. */
const champHeure = (date, reste) => html`<input class="champ-heure" type="text" inputmode="numeric" value="${date ? heureMinute(date) : ''}" placeholder="hh:mm" autocomplete="off" enterkeyhint="done" ${reste}>`;

/** Le jour (menu, en français) et l'heure, côte à côte. prefixe : 'repas' ou 'debut' ; plage : voir choixJours. */
function champsJourHeure(prefixe, nom, date, plageJours, maintenant) {
  return html`<div class="jour-heure">
      <select id="${prefixe}-jour" data-champ="${prefixe}-jour" aria-label="Jour ${nom}">
        ${date ? '' : html`<option value="" selected>Jour</option>`}
        ${choixJours(date, plageJours, maintenant).map((j) => html`<option value="${texteJour(j)}" ${date && texteJour(j) === texteJour(date) ? brut('selected') : ''}>${majuscule(jour(j, maintenant))}</option>`)}
      </select>
      ${champHeure(date, html`id="${prefixe}-heure" data-champ="${prefixe}-heure" aria-label="Heure ${nom}, sur 24 heures"`)}
    </div>`;
}

/**
 * Une étape de la frise : heure (modifiable), titre, détail, durée réglable ; une étape passée est
 * atténuée (et dite à VoiceOver). suite : message sous l'étape dont on vient de changer l'heure.
 */
function etapeFrise(e, actuelles, recette, maintenant, suite) {
  const passee = e.quand && e.quand <= maintenant;
  return html`<li id="etape-${e.code}" class="etape-planning${passee ? ' passee' : ''}">
    ${e.quand
      ? html`<div class="etape-heure">${champHeure(e.quand, html`id="heure-${e.code}" data-champ="heure-etape" data-etape="${e.code}" aria-label="Heure : ${e.titre}, sur 24 heures"`)}</div>`
      : html`<div class="etape-heure etape-sans-heure">—</div>`}
    <div class="etape-texte">
      <strong>${passee ? html`<span class="e-cache">Passée : </span>` : ''}${e.titre}</strong>
      <span>${e.note ?? e.detail}</span>
      ${e.duree ? reglageDuree(e.duree, e.titre, actuelles[e.duree], recette[e.duree]) : ''}
      ${suite}
    </div>
  </li>`;
}

/** Les étapes groupées par jour : « Vendredi 25 déc. », puis ses étapes. */
function frisePlanning(etapes, actuelles, recette, maintenant, deplacee, suite) {
  const morceaux = [];
  let jourCourant = null;
  for (const e of etapes) {
    const j = e.quand ? jour(e.quand, maintenant) : jourCourant;
    if (j && j !== jourCourant) {
      morceaux.push(html`<li class="jour-planning">${majuscule(j)}</li>`);
      jourCourant = j;
    }
    morceaux.push(etapeFrise(e, actuelles, recette, maintenant, e.code === deplacee ? suite : ''));
  }
  return html`<ol class="frise-planning">${morceaux}</ol>`;
}

const LIBELLES_MANQUE = { pointage: 'du pointage', remise: 'de la remise à température' };

/** Le repas : le jour et l'heure de la première pizza. date : celle retenue, même passée. */
export const champsRepas = (date, maintenant = new Date()) => html`<span class="libelle-carte" id="titre-repas">Première pizza au four</span>
  ${champsJourHeure('repas', 'du repas', date, { de: 0, a: 30 }, maintenant)}`;

/** Heure de départ, en grand : le jour, l'heure du pétrissage, le temps qu'il reste ; au pied, de quoi la changer. */
function carteDepart(debut, maintenant) {
  return html`<section class="moment" id="depart" aria-label="Commencer la pâte">
    <span class="moment-bandeau">Commencer la pâte</span>
    <span class="moment-corps">
      <span class="moment-jour">${majuscule(jour(debut, maintenant))}</span>
      <strong class="moment-grand moment-heure">${heureMinute(debut)}</strong>
      <span class="moment-quand">${dansCombien(debut, maintenant)}</span>
    </span>
    <div class="moment-reglage" role="group" aria-labelledby="titre-debut">
      <span id="titre-debut">Changer l’heure de début</span>
      ${champsJourHeure('debut', 'du début', debut, { de: -2, a: 30 }, maintenant)}
    </div>
  </section>`;
}

/**
 * Heure d'une étape changée : ce que le frigo a absorbé, et l'autre choix (garder sa durée et décaler
 * l'autre bout du planning) ; ou, s'il ne pouvait pas, tout le planning décalé. Voir deplacerEtape.
 */
function messageDeplacement({ code, bloc, tient, avant }, minutes, debut, repas, maintenant) {
  const nom = code === 'frigo' ? 'Frigo' : 'Pointage';
  if (!tient) {
    return html`<div class="e-message e-message--info"><span>
      Le ${nom.toLowerCase()} ne peut pas absorber un tel écart : il garde ${duree(minutes[code] / 60)} et tout le planning se décale. Pétrissage ${quandLisible(debut, maintenant)}, pizzas ${quandLisible(repas, maintenant)}.
    </span></div>`;
  }
  const ecart = avant - minutes[code];
  if (!ecart) return '';
  const [reste, bouge, nomBouge] = bloc === 'pate' ? [repas, new Date(repas.getTime() + ecart * 60_000), 'pizzas'] : [debut, new Date(debut.getTime() - ecart * 60_000), 'pétrissage'];
  const quand = jour(bouge, maintenant) === jour(reste, maintenant) ? `à ${heureMinute(bouge)}` : quandLisible(bouge, maintenant);
  return html`<div class="e-message e-message--info message-choix"><span>
    ${nom} : ${duree(minutes[code] / 60)} au lieu de ${duree(avant / 60)}. ${bloc === 'pate' ? 'Les pizzas restent' : 'Le pétrissage reste'} ${quandLisible(reste, maintenant)}.
    <button type="button" class="e-btn e-btn--secondaire e-btn--petit" data-action="garder-duree">Garder ${duree(avant / 60)}, ${nomBouge} ${quand}</button>
  </span></div>`;
}

/**
 * Partie de l'écran Planning qui suit l'heure du repas, les durées et l'heure qu'il est : départ,
 * messages, étapes, bouton du Calendrier. Redessinée à chaque changement (app.js).
 * recette : photo de la fournée avec les durées de la recette ; deplacement : ce qui a bougé juste
 * après un changement d'heure, { etape, carte (changée sur la grande carte), code, bloc, tient, avant }.
 */
export function planningDynamique(s, { recette = s, deplacement = null, maintenant = new Date() } = {}) {
  const repas = lireRepas(s?.repas);
  if (!repas) return message('info', 'Choisir le jour et l’heure de la première pizza.');
  const { etapes, manque, debut } = etapesPlanning(s, repas);
  const actuelles = minutesPlanning(s);
  const deLaRecette = minutesPlanning(recette);
  const auPlusTot = repasAuPlusTot(s, maintenant);
  const aVenir = etapes.some((e) => e.quand > maintenant);
  const tropTard = debut && debut <= maintenant;
  const suite = deplacement && debut ? messageDeplacement(deplacement, actuelles, debut, repas, maintenant) : '';
  const modifiees = Object.keys(actuelles).some((code) => actuelles[code] !== deLaRecette[code]);
  return html`
    ${debut ? carteDepart(debut, maintenant) : ''}
    ${manque.length
      ? message('alerte', s.tempPiece == null
          ? 'Saisir la température de la pièce : les durées et l’heure de début en dépendent.'
          : `Durée ${manque.map((m) => LIBELLES_MANQUE[m]).join(' et ')} absente de la recette : la choisir dans les étapes ci-dessous pour avoir l’heure de départ.`)
      : ''}
    ${deplacement?.carte ? suite : ''}
    ${tropTard && aVenir
      ? html`<div class="e-message e-message--alerte message-choix">${SYMBOLES.alerte}<span>
          L’heure du pétrissage est passée (${dansCombien(debut, maintenant)}). Pâte déjà faite ? Les étapes à venir restent justes. Sinon, repas au plus tôt : ${quandLisible(auPlusTot, maintenant)}.
          <button type="button" class="e-btn e-btn--secondaire e-btn--petit" data-action="repas-au-plus-tot">Repas au plus tôt</button>
        </span></div>`
      : ''}
    ${!aVenir ? message('alerte', 'Ce repas est passé : choisir une nouvelle heure.') : ''}
    <h2 class="e-titre-section">Les étapes</h2>
    <section class="carte carte-planning">${frisePlanning(etapes, actuelles, deLaRecette, maintenant, deplacement?.carte ? null : deplacement?.etape, suite)}</section>
    <p class="e-aide">${actuelles.frigo
      ? 'Changer l’heure ou la durée d’une étape : le planning suit, et c’est le temps au frigo qui s’ajuste.'
      : 'Changer l’heure d’une étape : le planning suit, et c’est le pointage qui s’ajuste.'} Changer le repas, en haut, recalcule tout à rebours. Pour une heure, quatre chiffres suffisent : 1930 donne 19:30.</p>
    <p class="e-aide">Les durées restent pour les prochaines fournées de cette recette, sans modifier la recette.</p>
    ${modifiees
      ? html`<button type="button" class="e-btn e-btn--discret e-btn--petit" data-action="durees-recette">Reprendre les durées de la recette</button>`
      : ''}
    ${aVenir && debut
      ? html`<div class="e-pile actions-bas">
          <button type="button" class="e-btn e-btn--principal e-btn--large" data-action="calendrier">${SYMBOLES.calendrier}Ajouter au Calendrier</button>
        </div>
        <p class="e-aide centre">Une alerte à chaque étape à venir, qui s’affiche aussi sur la montre.</p>`
      : ''}`;
}

/** Écran « Quand faire ma pâte ? » : l'heure du repas, et tout le reste à rebours. */
export function ecranPlanning(etat, maintenant = new Date()) {
  const s = photoFournee(etat);
  const r = s.recette;
  return html`
    <div class="fiche-tete">
      <p class="e-secondaire">${pluriel(s.boules, 'boule')} de ${grammes(r.poidsBoule)}</p>
      <h2 class="fiche-nom">${r.nom}</h2>
    </div>
    <h2 class="e-titre-section">Le repas</h2>
    <div class="champ-carte champ-repas" id="champs-repas" role="group" aria-labelledby="titre-repas">${champsRepas(lireRepas(etat.donnees.fournee.repas), maintenant)}</div>
    <label class="champ-carte champ-piece">
      <span class="libelle-carte">Température de la pièce</span>
      <span class="valeur">
        <input id="temp-piece" type="text" inputmode="decimal" value="${s.tempPiece == null ? '' : nombre(s.tempPiece, 1)}" data-champ="temp-piece" placeholder="—" autocomplete="off" enterkeyhint="done">
        <span class="e-unite">°C</span>
      </span>
    </label>
    <div id="planning-dynamique">${planningDynamique(s, { recette: photoFournee(etat, { dureesRecette: true }), deplacement: etat.deplacement, maintenant })}</div>
    <p class="e-aide centre">Au pétrissage : « Valider », puis « Ajouter au carnet ». L’écran Fournée affiche alors la prochaine étape en grand.</p>`;
}

/** Récap et carnet : l'heure de chaque étape de la fournée (s'il y avait une heure de repas). */
function blocPlanning(s) {
  const repas = lireRepas(s.repas);
  if (!repas) return '';
  const { etapes } = etapesPlanning(s, repas);
  return html`<section class="e-bloc">
    <h3 class="e-titre-section">${SYMBOLES.calendrier}Planning</h3>
    <dl class="infos">
      ${etapes.map((e) => html`<dt>${e.titre}</dt><dd>${e.quand ? html`${heureMinute(e.quand)}<small>${jour(e.quand)}${e.code === 'four' ? `, ${duree(minutesPlanning(s).allumage / 60)} avant` : ''}</small>` : '—'}</dd>`)}
    </dl>
  </section>`;
}

/* ================================================================== */
/* Carnet des fournées                                                 */
/* ================================================================== */

/** « jeudi 13 novembre » (avec l'année si ce n'est pas celle en cours). */
export function dateFournee(iso) {
  const date = new Date(iso);
  const autreAnnee = date.getFullYear() !== new Date().getFullYear();
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', ...(autreAnnee ? { year: 'numeric' } : {}) });
}
const dateCourte = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const extrait = (texte) => `« ${texte.length > 90 ? `${texte.slice(0, 90)}…` : texte} »`;

/** « ★ 4/5 · Facile à étaler · « Très bonne pâte » ». */
function resumeResultat(e) {
  const commentaire = e.resultat.commentaire.trim();
  return points([noteCompacte(e.resultat.note), ...e.resultat.constats.map(libelleConstat), commentaire && extrait(commentaire)]);
}

/** Sur l'écran Fournée : ce qu'a donné la dernière fournée de cette recette. */
function rappelFournees(etat, recette) {
  const { derniere, dernierResultat } = rappelRecette(etat.donnees.fournees, recette.id);
  if (!derniere) return '';
  return html`<div class="rappels">
    ${dernierResultat
      ? html`<a class="rappel rappel--ok" href="#/carnet/${dernierResultat.id}">
          ${SYMBOLES.carnet}
          <span class="rappel-texte">
            <b>Dernier résultat · ${dateCourte(dernierResultat.date)} · pièce à ${degres(dernierResultat.tempPiece)}</b>
            <span>${resumeResultat(dernierResultat)}</span>
          </span>
          ${SYMBOLES.suivant}
        </a>`
      : ''}
    ${derniere !== dernierResultat
      ? html`<a class="rappel rappel--attente" href="#/carnet/${derniere.id}">
          ${SYMBOLES.horloge}<span class="rappel-texte">La fournée du ${dateCourte(derniere.date)} attend son résultat.</span>${SYMBOLES.suivant}
        </a>`
      : ''}
  </div>`;
}

export function ecranCarnet(etat) {
  const { fournees } = etat.donnees;
  if (!fournees.length) {
    return vide({
      symbole: SYMBOLES.carnet,
      titre: 'Aucune fournée dans le carnet.',
      texte: 'Sur le récap d’une fournée, « Ajouter au carnet » l’enregistre ici. Après la cuisson, y noter le résultat aide à ajuster les fournées suivantes.',
    });
  }
  return html`<ul class="liste-cartes">${fournees.map((e) => {
    const commentaire = e.resultat.commentaire.trim();
    return html`<li><a class="carte carte-lien" href="#/carnet/${e.id}">
      ${bandeauStyle(e.recette.style ?? etat.donnees.recettes.find((r) => r.id === e.recette.id)?.style)}
      <span class="carte-tete">
        <span class="carte-texte">
          <strong class="carte-nom">${dateFournee(e.date)}</strong>
          <small class="carte-sous">${e.recette.nom}</small>
          ${e.repas ? html`<small class="carte-sous">Pizzas ${quandLisible(lireRepas(e.repas))}</small>` : ''}
          <span class="e-badges">${aUnResultat(e)
            ? e.resultat.constats.map((code) => badge('neutre', libelleConstat(code)))
            : badge('attente', 'Résultat à compléter')}</span>
        </span>
        <span class="carte-illus">${ILLUSTRATIONS.pizza}</span>
      </span>
      <span class="carte-pied">
        ${chiffres(
          [
            [e.boules, e.boules >= 2 ? 'boules' : 'boule'],
            [nombre(e.tempPiece, 1), '°C'],
            [e.doses.levure == null ? '—' : nombre(e.doses.levure, 2, 2), `g ${e.recette.typeLevure}`],
          ],
          noteCompacte(e.resultat.note),
        )}
        ${commentaire ? html`<span class="carte-note">${extrait(commentaire)}</span>` : ''}
      </span>
    </a></li>`;
  })}</ul>`;
}

/** Sous le résultat : enregistré, ou des changements qui attendent « Enregistrer ». */
export function etatResultat(entree, brouillon) {
  if (resultatModifie(entree, brouillon)) {
    return aideAlerte('Modifications non enregistrées : toucher « Enregistrer » en haut à droite pour les garder.');
  }
  return aUnResultat(entree)
    ? html`<p class="e-aide">Résultat enregistré.</p>`
    : html`<p class="e-aide">Noter le résultat, puis toucher « Enregistrer » en haut à droite.</p>`;
}

/** Une fournée du carnet : le résultat à compléter (copie de travail), puis son récap figé. */
export function ecranEntree(etat, e, brouillon) {
  const r = brouillon;
  return html`
    <section class="e-bloc resultat-fournee">
      <h3 class="e-titre-section">Résultat · ${dateFournee(e.date)}</h3>
      ${noteEditable(r.note, e.id)}
      <div class="constats">
        ${CONSTATS.map(
          ([code, libelle]) => html`<label class="constat">
            <input type="checkbox" value="${code}" data-champ="constat" data-id="${e.id}" ${coche(r.constats.includes(code))}>
            <span>${libelle}</span>
          </label>`,
        )}
      </div>
      <label class="e-champ">
        <span class="e-libelle">Commentaire</span>
        <textarea rows="5" data-champ="commentaire" data-id="${e.id}" placeholder="Pâte facile à étaler ? Cuisson ? À changer la prochaine fois ?">${r.commentaire}</textarea>
      </label>
      <div id="etat-resultat">${etatResultat(e, brouillon)}</div>
    </section>
    ${vueRecap(e)}
    ${etat.donnees.recettes.some((recette) => recette.id === e.recette.id)
      ? html`<div class="e-pile actions-bas">
          <button type="button" class="e-btn e-btn--principal e-btn--large" data-action="refaire" data-id="${e.id}">${SYMBOLES.horloge}Refaire cette fournée</button>
        </div>
        <p class="e-aide centre">Reprend les boules, la pièce, la levure et les durées, pour un nouveau repas.</p>`
      : ''}
    <button type="button" class="e-btn e-btn--danger e-btn--large actions-bas" data-action="supprimer-entree" data-id="${e.id}">Supprimer cette fournée</button>`;
}

/* ================================================================== */
/* Recettes                                                            */
/* ================================================================== */

/** Boutons ronds du grand titre « Recettes » : importer depuis Pizza App, saisir à la main. */
export const actionsRecettes = () => html`
  <a class="bouton-rond" href="#/importer" aria-label="Importer depuis Pizza App">${ICONES.coller}</a>
  <a class="bouton-rond" href="#/nouvelle" aria-label="Saisir une recette">${ICONES.crayon}</a>`;

/** État de la levure d'une recette, sous son nom : grille, référence, ou à compléter. */
function etatLevure(r) {
  const releve = releveDeReference(r);
  if (!releve) return badge('alerte', `${libelleLevure(r)} à compléter`);
  if (r.grille.length > 1) return badge('neutre', `Grille ${plage([r.grille[0].temp, r.grille.at(-1).temp], '°C')}`, SYMBOLES.thermometre);
  return badge('neutre', `${libelleLevure(r)} à ${degres(releve.temp)}`, SYMBOLES.thermometre);
}

export function ecranRecettes(etat) {
  const { recettes, fournee } = etat.donnees;
  if (!recettes.length) return videRecettes('Aucune recette pour l’instant.', SYMBOLES.livre);
  return html`<ul class="liste-cartes">${recettes.map(
    (r) => html`<li><a class="carte carte-lien" href="#/recette/${r.id}">
      ${contenuCarteRecette(r, {
        marque: html`<span class="e-badges">${r.id === fournee.recetteId ? badge('fournee', 'Fournée') : ''}${etatLevure(r)}</span>`,
      })}
    </a></li>`,
  )}</ul>
  <p class="e-aide centre aide-liste">Importer depuis Pizza App ou saisir : boutons ronds en haut, ou « + » en bas.</p>`;
}

// Valeurs calculées entre deux températures : arrondies à ce qui sert en cuisine.
const cinqMinutes = (heures) => Math.round(heures * 12) / 12;
const demiDegre = (temp) => Math.round(temp * 2) / 2;

function blocGrille(r) {
  // [colonne, titre, mise en forme d'une valeur relevée, mise en forme d'une valeur calculée]
  const colonnes = [
    ['levure', libelleLevure(r), (v) => pourcent(v, 3), (v) => pourcent(v, 3)],
    ['tempEau', 'Eau', degres, (v) => degres(demiDegre(v))],
    ['pointage', 'Pointage', dureeCompacte, (v) => dureeCompacte(cinqMinutes(v))],
    ['remise', 'Remise', plageDureeCompacte, (v) => plageDureeCompacte(v.map(cinqMinutes))],
  ].filter(([nom], i) => i === 0 || r.grille.some((g) => g[nom] != null));

  let calculees = false;
  let manquantes = false;
  const lignes = r.grille.map((g) => {
    const lu = lireGrille(r.grille, g.temp);
    const cellules = colonnes.map(([nom, , releve, calcule]) => {
      const { valeur, calculee } = lu[nom];
      if (valeur == null) {
        if (nom === 'levure') manquantes = true;
        return html`<td>${nom === 'levure' ? '—' : ''}</td>`;
      }
      if (!calculee) return html`<td>${releve(valeur)}</td>`;
      calculees = true;
      return html`<td class="calcule">≈ ${calcule(valeur)}</td>`;
    });
    return html`<tr><th scope="row">${degres(g.temp)}</th>${cellules}</tr>`;
  });

  const legende = [
    `${libelleLevure(r)} en % de la farine`,
    calculees && '≈ : calculé entre les deux températures voisines',
    manquantes && '— : dose à compléter',
  ].filter(Boolean);
  return html`<section class="e-bloc">
    <h3 class="e-titre-section">Grille par température de la pièce</h3>
    <div class="defilement">
      <table class="grille-temp">
        <thead><tr><th scope="col">Pièce</th>${colonnes.map(([, titre]) => html`<th scope="col">${titre}</th>`)}</tr></thead>
        <tbody>${lignes}</tbody>
      </table>
    </div>
    <p class="e-aide">${legende.join(' ; ')}.${r.grille.some((g) => g.tempEau != null) ? ' Eau : température de l’eau du pétrissage.' : ''}</p>
  </section>`;
}

export function ecranRecette(etat, r) {
  const releve = releveDeReference(r);
  const [point1, point2] = r.remiseDefaut;
  const four = r.four;
  return html`
    <section class="carte carte-heros">${contenuCarteRecette(r, { marque: html`<span class="e-badges">${etatLevure(r)}</span>` })}</section>
    <button type="button" class="e-btn e-btn--principal e-btn--large" data-action="utiliser" data-id="${r.id}">${SYMBOLES.part}Préparer une fournée</button>
    <section class="e-bloc">
      <h3 class="e-titre-section">Pâte de référence</h3>
      <dl class="infos">
        <dt>Boules</dt><dd>${r.boules} × ${grammes(r.poidsBoule)}</dd>
        <dt>Eau</dt><dd>${pourcent(r.hydratation)}</dd>
        <dt>Sel</dt><dd>${pourcent(r.sel)}</dd>
        <dt>Levure</dt><dd>${releve
          ? html`${libelleLevure(r)} ${pourcent(releve.levure, 3)}<small>${grammes(dosesRecette(r, r.boules).levure, 2)} pour ${pluriel(r.boules, 'boule')}, pièce à ${degres(releve.temp)}</small>`
          : `${libelleLevure(r)} à compléter`}</dd>
        <dt>Pâte visée</dt><dd>${plage(r.tempPate, '°C')}<small>en fin de pétrissage</small></dd>
      </dl>
    </section>
    <section class="e-bloc">
      <h3 class="e-titre-section">Fermentation</h3>
      <dl class="infos">
        <dt>Pointage</dt><dd>${r.pointage != null ? duree(r.pointage) : 'selon la grille'}</dd>
        <dt>Frigo</dt><dd>${r.froid.heures != null ? duree(r.froid.heures) : '—'}${r.froid.temp ? html`<small>à ${plage(r.froid.temp, '°C')}</small>` : ''}</dd>
        <dt>Remise à température</dt><dd>${r.grille.some((g) => g.remise)
          ? 'selon la grille'
          : html`${duree(point1.heures)} à ${degres(point1.temp)}<small>${duree(point2.heures)} à ${degres(point2.temp)}</small>`}</dd>
      </dl>
    </section>
    ${r.grille.length ? blocGrille(r) : ''}
    ${four
      ? html`<section class="e-bloc">
          <h3 class="e-titre-section">Four</h3>
          <dl class="infos">
            ${four.type || four.sole ? html`<dt>Four</dt><dd>${[four.type, four.sole && `sole ${four.sole}`].filter(Boolean).join(', ')}</dd>` : ''}
            ${four.temp ? html`<dt>Température</dt><dd>${plage(four.temp, '°C', 0)}</dd>` : ''}
            ${four.cuisson ? html`<dt>Cuisson</dt><dd>${plage(four.cuisson, 's', 0)}</dd>` : ''}
          </dl>
        </section>`
      : ''}
    ${r.notes ? html`<section class="e-bloc"><h3 class="e-titre-section">Notes</h3><p class="notes">${r.notes}</p></section>` : ''}
    ${r.texteImporte
      ? html`<details class="e-bloc details-import">
          <summary>Texte importé${r.source === 'pizzapp' ? ' de Pizza App' : ''}</summary>
          <pre class="texte-importe">${r.texteImporte}</pre>
        </details>`
      : ''}
    <div class="e-pile actions-bas">
      <a class="e-btn e-btn--secondaire e-btn--large" href="#/recette/${r.id}/modifier">${SYMBOLES.crayon}Modifier</a>
      <button type="button" class="e-btn e-btn--danger e-btn--large" data-action="supprimer" data-id="${r.id}">Supprimer</button>
    </div>`;
}

/* ================================================================== */
/* Import                                                              */
/* ================================================================== */

export function ecranImport(etat) {
  const imp = etat.import;
  return html`
    <form id="form-import" data-form="lire-import" novalidate>
      <label class="e-champ">
        <span class="e-libelle">Texte de la recette</span>
        <textarea id="texte-import" data-champ="texte-import" rows="9" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="Coller ici le texte partagé depuis Pizza App, ou un bloc JSON.">${imp.texte}</textarea>
      </label>
      <p class="e-aide">Dans Pizza App : partager la recette, copier le texte, puis le coller ici.</p>
      <div class="e-actions">
        ${etat.peutColler
          ? html`<button type="button" class="e-btn e-btn--secondaire" data-action="coller">${SYMBOLES.coller}Coller</button>`
          : html`<button type="button" class="e-btn e-btn--secondaire" data-action="effacer-import">Effacer</button>`}
        <button type="submit" class="e-btn ${imp.resultats ? 'e-btn--secondaire' : 'e-btn--principal'}">Lire la recette</button>
      </div>
      ${etat.peutColler && imp.texte ? html`<button type="button" class="e-btn e-btn--discret e-btn--large" data-action="effacer-import">Effacer le texte</button>` : ''}
    </form>
    <div id="resultat-import">
      ${imp.erreur ? blocErreurImport(imp.erreur) : ''}
      ${imp.resultats
        ? html`${imp.resultats.map((res, i) => apercuImport(res, i, etat))}
          <button type="button" class="e-btn e-btn--principal e-btn--large" data-action="enregistrer-import">${
            imp.resultats.length > 1 ? `Enregistrer les ${imp.resultats.length} recettes` : 'Enregistrer la recette'
          }</button>`
        : ''}
    </div>`;
}

function blocErreurImport(erreur) {
  return html`<section class="e-bloc">
    <h3 class="e-titre-section">Lecture impossible</h3>
    ${message('erreur', erreur.message)}
    <div class="e-pile actions-bas">
      ${erreur.valeurs
        ? html`<button type="button" class="e-btn e-btn--secondaire e-btn--large" data-action="saisie-depuis-import">${SYMBOLES.crayon}Compléter à la main</button>`
        : html`<a class="e-btn e-btn--secondaire e-btn--large" href="#/nouvelle">${SYMBOLES.crayon}Saisir la recette à la main</a>`}
    </div>
  </section>`;
}

/** Choix proposé quand une recette du même nom existe déjà. */
export function zoneDoublon(res, i, doublon) {
  if (!doublon) return '';
  return html`<div class="doublon">
    ${aideAlerte(`« ${doublon.nom} » existe déjà.`)}
    <div class="e-segments" role="radiogroup" aria-label="Recette du même nom">
      <label><input type="radio" name="doublon-${i}" value="remplacer" data-champ="choix-doublon" data-index="${i}" ${coche(res.choix === 'remplacer')}><span>La remplacer</span></label>
      <label><input type="radio" name="doublon-${i}" value="garder" data-champ="choix-doublon" data-index="${i}" ${coche(res.choix === 'garder')}><span>Garder les deux</span></label>
    </div>
  </div>`;
}

function blocControle(v, r) {
  const ligne = (libelle, nom, decimales = 0) =>
    v.lues[nom] == null && v.doses[nom] == null
      ? ''
      : html`<tr>
          <th scope="row">${libelle}</th>
          <td>${v.lues[nom] == null ? '—' : grammes(v.lues[nom], decimales)}</td>
          <td>${v.doses[nom] == null ? '—' : grammes(v.doses[nom], decimales)}</td>
        </tr>`;
  const ok = !v.ecarts.length;
  const titre = v.identiques ? 'Doses identiques à Pizza App' : ok ? 'Doses identiques à Pizza App, à un arrondi près' : 'Écart avec les doses de Pizza App';
  return html`<div class="controle ${ok ? 'controle-ok' : 'controle-ecart'}">
    <p class="controle-titre">${ok ? SYMBOLES.ok : SYMBOLES.alerte}<span>${titre}</span></p>
    <table class="tableau-controle">
      <thead><tr><th scope="col">${pluriel(v.boules, 'boule')}</th><th scope="col">Pizza App</th><th scope="col">Recalcul</th></tr></thead>
      <tbody>${ligne('Farine', 'farine')}${ligne('Eau', 'eau')}${ligne('Sel', 'sel')}${ligne(libelleLevure(r), 'levure', 2)}</tbody>
    </table>
  </div>`;
}

function apercuImport(res, i, etat) {
  const r = res.recette;
  const releve = releveDeReference(r);
  const doublon = recetteDuMemeNom(etat.donnees.recettes, res.nom.trim() || r.nom);
  return html`<section class="e-bloc apercu">
    <h3 class="e-titre-section e-titre-ok">${SYMBOLES.ok}${r.source === 'pizzapp' ? 'Recette Pizza App lue' : 'Recette JSON lue'}</h3>
    <label class="e-champ">
      <span class="e-libelle">Nom de la recette</span>
      <input type="text" value="${res.nom}" data-champ="nom-import" data-index="${i}" autocomplete="off" enterkeyhint="done">
    </label>
    <div id="doublon-${i}">${zoneDoublon(res, i, doublon)}</div>
    <dl class="infos">
      <dt>Pâte</dt><dd>${r.boules} × ${grammes(r.poidsBoule)}</dd>
      <dt>Eau · sel</dt><dd>${pourcent(r.hydratation)} · ${pourcent(r.sel)}</dd>
      <dt>Levure</dt><dd>${releve
        ? html`${libelleLevure(r)} ${pourcent(releve.levure, 3)}<small>pièce à ${degres(releve.temp)}</small>`
        : `${libelleLevure(r)} à compléter`}</dd>
      ${r.pointage != null ? html`<dt>Pointage</dt><dd>${duree(r.pointage)}</dd>` : ''}
      ${r.froid.heures != null
        ? html`<dt>Frigo</dt><dd>${duree(r.froid.heures)}${r.froid.temp ? html`<small>à ${plage(r.froid.temp, '°C')}</small>` : ''}</dd>`
        : ''}
      ${r.grille.length > 1
        ? html`<dt>Grille</dt><dd>${pluriel(r.grille.length, 'température')}<small>${r.grille.map((g) => nombre(g.temp, 1)).join(', ')} °C</small></dd>`
        : ''}
    </dl>
    ${res.verification ? blocControle(res.verification, r) : ''}
    ${res.avertissements.map((a) => message('alerte', a))}
    ${res.ignorees.length
      ? html`<details>
          <summary>${pluriel(res.ignorees.length, 'ligne non reconnue', 'lignes non reconnues')}</summary>
          <pre class="texte-importe">${res.ignorees.join('\n')}</pre>
        </details>`
      : ''}
  </section>`;
}

/* ================================================================== */
/* Formulaire : nouvelle recette ou modification du modèle             */
/* ================================================================== */

export function ecranFormulaire(etat, recette = null) {
  const { valeurs: v, erreurs: e, general } = etat.formulaire;
  const nombreSaisi = (nom, libelle, { mode = 'decimal', unite = '', valeur = v[nom] } = {}) => html`
    <label class="e-champ">
      <span class="e-libelle">${libelle}</span>
      <span class="e-champ-unite">
        <input type="text" name="${nom}" value="${valeur ?? ''}" inputmode="${mode}" autocomplete="off" ${invalide(e[nom])}>
        <span class="e-unite" aria-hidden="${unite ? 'false' : 'true'}">${unite}</span>
      </span>
      ${e[nom] ? html`<span class="e-erreur">${e[nom]}</span>` : ''}
    </label>`;
  const texteSaisi = (nom, libelle, placeholder = '') => html`
    <label class="e-champ">
      <span class="e-libelle">${libelle}</span>
      <input type="text" name="${nom}" value="${v[nom] ?? ''}" placeholder="${placeholder}" autocomplete="off" ${invalide(e[nom])}>
      ${e[nom] ? html`<span class="e-erreur">${e[nom]}</span>` : ''}
    </label>`;
  const types = { ...TYPES_LEVURE };
  if (v.typeLevure && !types[v.typeLevure]) types[v.typeLevure] = v.typeLevure;
  const boules = v.boules || '…';

  // Une température de la grille : la pièce, la dose de Pizza App, et ce qui en dépend.
  const ligneGrille = (ligne, i) => {
    const champ = (colonne, libelle, unite) => nombreSaisi(`grille.${i}.${colonne}`, libelle, { unite, valeur: ligne[colonne] });
    return html`<div class="ligne-grille">
      <div class="ligne-grille-tete">
        <strong>${ligne.temp ? `Pièce à ${ligne.temp} °C` : 'Nouvelle température'}</strong>
        <button type="button" class="e-btn e-btn--discret e-btn--petit" data-action="supprimer-ligne" data-index="${i}">Retirer</button>
      </div>
      <div class="e-deux-colonnes">
        ${champ('temp', 'Pièce', '°C')}
        ${champ('levure', 'Levure', 'g')}
        ${champ('tempEau', 'Eau', '°C')}
        ${champ('pointage', 'Pointage', 'h')}
        ${champ('remiseMin', 'Remise de', 'h')}
        ${champ('remiseMax', 'à', 'h')}
      </div>
      <input type="hidden" name="grille.${i}.levurePct" value="${ligne.levurePct}">
      <input type="hidden" name="grille.${i}.levureG0" value="${ligne.levureG0}">
    </div>`;
  };

  return html`<form id="form-recette" class="e-formulaire" data-form="recette" novalidate>
    ${general ? message('info', general) : ''}
    <fieldset>
      <legend>Recette</legend>
      ${texteSaisi('nom', 'Nom', 'Napolitaine 24 h')}
      <div class="e-deux-colonnes">
        ${texteSaisi('style', 'Style', 'Napolitaine')}
        ${texteSaisi('farine', 'Farine', 'Caputo Cuoco')}
      </div>
    </fieldset>
    <fieldset>
      <legend>Pâte, comme dans Pizza App</legend>
      <div class="e-deux-colonnes">
        ${nombreSaisi('boules', 'N. boules', { mode: 'numeric' })}
        ${nombreSaisi('poidsBoule', 'Poids boule', { unite: 'g' })}
        ${nombreSaisi('hydratation', 'Eau', { unite: '%' })}
        ${nombreSaisi('sel', 'Sel', { unite: '%' })}
        ${nombreSaisi('premierVersement', '1er versement d’eau', { unite: '%' })}
      </div>
      <p class="e-aide">1er versement : part de l’eau versée au début du pétrissage ; le reste est ajouté en bassinage.</p>
    </fieldset>
    <fieldset>
      <legend>Levure et grille par température</legend>
      <label class="e-champ">
        <span class="e-libelle">Type de levure</span>
        <select name="typeLevure">${Object.entries(types).map(
          ([code, libelle]) => html`<option value="${code}" ${code === v.typeLevure ? brut('selected') : ''}>${libelle}</option>`,
        )}</select>
      </label>
      <p class="e-aide">Une ligne par température de la pièce. Levure : dose donnée par Pizza App pour ${boules} boules à cette température (« LBF » et « TA »). Eau, pointage et remise : facultatifs.</p>
      ${e.grille ? html`<p class="e-erreur erreur-grille">${e.grille}</p>` : ''}
      <div class="grille-edition">${v.grille.map(ligneGrille)}</div>
      <button type="button" class="e-btn e-btn--secondaire e-btn--large" data-action="ajouter-ligne">${SYMBOLES.plus}Ajouter une température</button>
    </fieldset>
    <fieldset>
      <legend>Fermentation</legend>
      <div class="e-deux-colonnes">
        ${nombreSaisi('pointage', 'Pointage', { unite: 'h' })}
        ${nombreSaisi('froidHeures', 'Frigo', { unite: 'h' })}
      </div>
      <p class="e-aide">Pointage : durée fixe (« Levage à TA » dans Pizza App), utilisée quand la grille n’en donne pas. Frigo : « Levage à CT ».</p>
      <input type="hidden" name="froidMin" value="${v.froidMin ?? ''}">
      <input type="hidden" name="froidMax" value="${v.froidMax ?? ''}">
    </fieldset>
    <fieldset>
      <legend>Four</legend>
      <div class="e-deux-colonnes">
        ${nombreSaisi('allumageFour', 'Allumage', { mode: 'numeric', unite: 'min' })}
      </div>
      <p class="e-aide">Temps de chauffe avant la première pizza, pour « Quand faire ma pâte ? ».</p>
    </fieldset>
    <fieldset>
      <legend>Notes</legend>
      <label class="e-champ">
        <span class="e-cache">Notes</span>
        <textarea name="notes" rows="4">${v.notes ?? ''}</textarea>
      </label>
    </fieldset>
  </form>`;
}

/* ================================================================== */
/* Réglages                                                            */
/* ================================================================== */

export function ecranReglages(etat) {
  const { reglages, meta, recettes, fournees } = etat.donnees;
  const themes = [
    ['auto', 'Auto'],
    ['clair', 'Clair'],
    ['sombre', 'Sombre'],
  ];
  return html`
    <section class="e-bloc">
      <h3 class="e-titre-section">Apparence</h3>
      <div class="e-segments" role="radiogroup" aria-label="Thème">
        ${themes.map(
          ([valeur, libelle]) => html`<label><input type="radio" name="theme" value="${valeur}" data-reglage="theme" ${coche(reglages.theme === valeur)}><span>${libelle}</span></label>`,
        )}
      </div>
      <p class="e-aide">Auto suit le réglage clair ou sombre de l’iPhone.</p>
      <p class="e-libelle e-palettes-titre" id="titre-palettes">Couleurs</p>
      <div class="e-palettes" role="radiogroup" aria-labelledby="titre-palettes">
        ${PALETTES.map(
          (p) => html`<label class="e-palette">
            <input type="radio" name="palette" value="${p.id}" data-reglage="palette" ${coche(reglages.palette === p.id)}>
            <span class="e-palette-apercu" data-palette="${p.id}" aria-hidden="true">
              <span class="e-palette-ciel">${PAYSAGE}</span>
              <span class="e-palette-frise"><span class="e-sommets"></span></span>
              <span class="e-palette-page"><span class="e-palette-carte"></span><span class="e-palette-bouton"></span></span>
            </span>
            <span class="e-palette-nom">${p.nom}</span>
            <span class="e-palette-desc">${p.description}</span>
          </label>`,
        )}
      </div>
      <p class="e-aide">Les bandeaux des styles de pizza gardent leurs couleurs.</p>
    </section>
    <section class="e-bloc">
      <h3 class="e-titre-section">Sauvegarde</h3>
      <p class="e-texte">Les recettes et le carnet sont enregistrés sur ce téléphone uniquement. Exporter régulièrement une sauvegarde dans Fichiers.</p>
      <p class="e-aide">Dernière sauvegarde : ${meta.derniereSauvegarde ? dateLisible(meta.derniereSauvegarde) : 'jamais'}</p>
      <div class="e-menu e-menu--separe">
        ${ligneAction({ action: 'exporter', symbole: SYMBOLES.exporter, titre: 'Exporter une sauvegarde', detail: 'Un fichier à enregistrer dans Fichiers' })}
        ${ligneAction({ action: 'restaurer', symbole: SYMBOLES.importer, titre: 'Restaurer une sauvegarde', detail: 'Remplace les données de ce téléphone' })}
      </div>
    </section>
    <section class="e-bloc">
      <h3 class="e-titre-section">À propos</h3>
      <p class="e-texte">Pizzeria Ensen · ${pluriel(recettes.length, 'recette')} · ${pluriel(fournees.length, 'fournée')} au carnet</p>
      <p class="e-aide">Version <span id="version">${etat.version ?? '…'}</span> · stockage ${etat.persistant ? 'persistant' : 'standard'}</p>
    </section>`;
}
