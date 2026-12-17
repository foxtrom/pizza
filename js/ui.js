// Composants d'interface : icônes des barres, illustrations, messages, feuilles.
// Les icônes du contenu (taille du texte de l'iPhone) sont les SYMBOLES de js/composants.js.

import { brut, html } from './outils.js';

const icone = (traces, epaisseur = 1.75) =>
  brut(
    `<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${epaisseur}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${traces}</svg>`,
  );

/** Icônes des barres et des boutons ronds (taille fixe en px, comme sur iOS). */
export const ICONES = {
  retour: icone('<path d="M15 18l-6-6 6-6"/>', 2.25),
  disquette: icone('<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>'),
  coller: icone(
    '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  ),
  crayon: icone('<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>'),
  moins: icone('<path d="M5 12h14"/>', 3),
  plus: icone('<path d="M12 5v14M5 12h14"/>', 3),
  coche: icone('<path d="M20 6 9 17l-5-5"/>', 3),
};

/**
 * Design « Sac de farine » (0.5.0) : la crête du Puy de Naouri tracée d'un trait, la même que sur
 * Brasserie Ensen (son js/naouri.js, ligne de crête seule). Elle signe la bande rouge de l'en-tête de
 * l'écran Fournée, comme le dessin imprimé sur un sac de farine. Couleur : celle du texte (currentColor).
 */
export const CRETE = brut(`<svg class="e-crete" viewBox="0 0 1000 110" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
  <path d="M0 62.2C2.17 62.19 8.42 62.6 13 62.15C17.58 61.7 21.7 59.55 27.5 59.5C33.3 59.45 41.52 61.48 47.8 61.85C54.08 62.22 58.67 62.06 65.2 61.7C71.73 61.34 79.52 59.61 87 59.7C94.48 59.79 102.87 61.98 110.1 62.25C117.33 62.53 115.42 64.5 130.4 61.35C145.38 58.2 180.67 47.9 200 43.35C219.33 38.8 235.05 36.67 246.4 34.05C257.75 31.42 260.37 30.33 268.1 27.6C275.83 24.88 285.8 19.66 292.8 17.7C299.8 15.74 301.9 17.31 310.1 15.85C318.3 14.39 332.08 10.73 342 8.95C351.92 7.17 355.35 5.98 369.6 5.15C383.85 4.33 402.87 3.13 427.5 4C452.13 4.87 485.03 8.45 517.4 10.35C549.77 12.25 597.78 12.86 621.7 15.4C645.62 17.94 636.02 18.23 660.9 25.6C685.78 32.97 747.1 52.89 771 59.6C794.9 66.31 795.6 64.58 804.3 65.85C813 67.12 814.5 64.69 823.2 67.2C831.9 69.71 849.25 78.37 856.5 80.9C863.75 83.43 859.45 80.48 866.7 82.4C873.95 84.32 890.1 90.85 900 92.4C909.9 93.95 917.65 90.83 926.1 91.7C934.55 92.58 942.97 96.8 950.7 97.65C958.43 98.5 964.28 96.38 972.5 96.8C980.72 97.23 995.42 99.63 1000 100.2"/>
</svg>`);

/**
 * Illustrations rondes des cartes (64 px), dessinées pour l'appli. Couleurs en
 * variables CSS (classes illus-…) : elles suivent le thème clair ou sombre.
 */
export const ILLUSTRATIONS = {
  paton: brut(`<svg class="illus" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <circle class="illus-disque" cx="32" cy="32" r="32"/>
    <ellipse class="illus-ombre" cx="32" cy="45.5" rx="18.5" ry="4.5"/>
    <path class="paton" d="M13 40.5C13 29 21.5 20 32 20s19 9 19 20.5c0 3.6-8.5 5.5-19 5.5s-19-1.9-19-5.5Z"/>
    <path class="paton-dessous" d="M13.6 42.6c2.6 2.2 9.6 3.4 18.4 3.4s15.8-1.2 18.4-3.4c-.6 2.4-8.4 4.2-18.4 4.2s-17.8-1.8-18.4-4.2Z"/>
    <path class="paton-reflet" d="M21 30.5c2.6-3.6 6.4-5.6 10.8-6"/>
    <circle class="farine-point" cx="40" cy="31" r="1.1"/>
    <circle class="farine-point" cx="26" cy="37" r="0.9"/>
    <circle class="farine-point" cx="37" cy="39" r="1"/>
    <circle class="farine-point" cx="44.5" cy="37" r="0.8"/>
  </svg>`),
  pizza: brut(`<svg class="illus" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <circle class="illus-disque" cx="32" cy="32" r="32"/>
    <circle class="pizza-croute" cx="32" cy="32" r="21"/>
    <circle class="pizza-cuisson" cx="15" cy="27" r="1.6"/>
    <circle class="pizza-cuisson" cx="24" cy="13.5" r="1.3"/>
    <circle class="pizza-cuisson" cx="44" cy="15.5" r="1.5"/>
    <circle class="pizza-cuisson" cx="50.5" cy="35" r="1.3"/>
    <circle class="pizza-cuisson" cx="37" cy="51" r="1.5"/>
    <circle class="pizza-cuisson" cx="17.5" cy="43" r="1.2"/>
    <circle class="pizza-tomate" cx="32" cy="32" r="16.5"/>
    <circle class="pizza-mozza" cx="26" cy="27" r="4"/>
    <circle class="pizza-mozza" cx="38" cy="30" r="3.6"/>
    <circle class="pizza-mozza" cx="30" cy="39" r="3.4"/>
    <path class="pizza-basilic" d="M32.5 24.5c2.5-2.6 6-2.8 8-1.2-2.2 2.6-5.6 2.9-8 1.2Z"/>
    <path class="pizza-basilic" d="M36.5 38c1.4-3 4.6-4.2 7-3.4-1.4 3-4.6 4.2-7 3.4Z"/>
  </svg>`),
};

/* ---------- Message temporaire (avec « Annuler ») ---------- */

let minuteurMessage = null;

export function toast(message, { action = null, libelle = 'Annuler', duree = 6000 } = {}) {
  const zone = document.getElementById('toast');
  zone.innerHTML = String(html`<p>${message}</p>${action ? html`<button type="button">${libelle}</button>` : ''}`);
  if (action) {
    zone.querySelector('button').addEventListener(
      'click',
      () => {
        masquerToast();
        action();
      },
      { once: true },
    );
  }
  zone.classList.add('visible');
  clearTimeout(minuteurMessage);
  if (duree) minuteurMessage = setTimeout(masquerToast, duree);
}

export function masquerToast() {
  clearTimeout(minuteurMessage);
  document.getElementById('toast').classList.remove('visible');
}

/* ---------- Feuille (panneau qui monte du bas de l'écran) ---------- */

export function ouvrirFeuille(contenu) {
  const feuille = document.getElementById('feuille');
  feuille.innerHTML = String(contenu);
  if (!feuille.open) feuille.showModal();
  else feuille.querySelector('[autofocus]')?.focus();
  return feuille;
}

export function fermerFeuille() {
  const feuille = document.getElementById('feuille');
  if (feuille.open) feuille.close();
}

/** Demande de confirmation. Renvoie une promesse : true si confirmé. */
export function confirmer({ titre, message, ok = 'Confirmer', danger = false }) {
  return new Promise((resoudre) => {
    const feuille = ouvrirFeuille(html`<div class="feuille-contenu">
      <h2 tabindex="-1" autofocus>${titre}</h2>
      <p>${message}</p>
      <div class="boutons-feuille">
        <button type="button" class="e-btn e-btn--secondaire" data-reponse="non">Annuler</button>
        <button type="button" class="e-btn ${danger ? 'e-btn--danger' : 'e-btn--principal'}" data-reponse="oui">${ok}</button>
      </div>
    </div>`);
    const surFermeture = () => resoudre(false);
    feuille.addEventListener('close', surFermeture, { once: true });
    feuille.querySelectorAll('[data-reponse]').forEach((bouton) =>
      bouton.addEventListener('click', () => {
        feuille.removeEventListener('close', surFermeture);
        fermerFeuille();
        resoudre(bouton.dataset.reponse === 'oui');
      }),
    );
  });
}
