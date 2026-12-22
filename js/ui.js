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
 * Paysage de l'en-tête de l'écran Fournée : le Puy de Naouri au lever du soleil, le même que sur
 * Brasserie Ensen (dessin repris de son js/naouri.js). Couleurs en variables CSS (css/etiquette.css) :
 * ciel, soleil (une tomate) et lointain changent avec la palette ; la colline a la couleur du fond
 * de l'écran et s'y fond.
 */
export const PAYSAGE = brut(`<svg class="e-paysage" viewBox="0 0 1000 175" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <rect class="ciel" width="1000" height="175"/>
  <circle class="soleil" cx="640" cy="64" r="50"/>
  <path class="lointain" d="M-43.5 175L-43.5 76.6C-39.63 77.3 -26.83 77.99 -20.3 80.78C-13.77 83.57 -12.75 89.07 -4.3 93.32C4.15 97.57 10.85 104.65 30.4 106.3C49.95 107.95 89.08 101.83 113 103.22C136.92 104.61 151.92 111.74 173.9 114.66C195.88 117.58 229.43 120.47 244.9 120.71C260.37 120.95 258.48 119.59 266.7 116.09C274.92 112.59 278.75 106.54 294.2 99.7C309.65 92.86 344.9 79.86 359.4 75.06C373.9 70.26 370.08 71.72 381.2 70.88C392.32 70.04 403.17 67.78 426.1 70C449.03 72.22 486.92 80.21 518.8 84.19C550.68 88.17 591.55 87.14 617.4 93.87C643.25 100.6 660.62 118.16 673.9 124.56C687.18 130.96 683.57 131.44 697.1 132.26C710.63 133.08 727.57 129.84 755.1 129.51C782.63 129.18 833.32 129.13 862.3 130.28C891.28 131.44 906.05 135.1 929 136.44C951.95 137.78 988.17 138 1000 138.31L1000 175Z"/>
  <path class="colline" d="M0 175L0 131.81C2.17 131.8 8.42 132.38 13 131.74C17.58 131.09 21.7 127.99 27.5 127.92C33.3 127.85 41.52 130.78 47.8 131.3C54.08 131.83 58.67 131.6 65.2 131.09C71.73 130.57 79.52 128.08 87 128.21C94.48 128.34 102.87 131.48 110.1 131.88C117.33 132.28 115.42 135.12 130.4 130.58C145.38 126.05 180.67 111.22 200 104.66C219.33 98.11 235.05 95.05 246.4 91.27C257.75 87.49 260.37 85.91 268.1 81.98C275.83 78.06 285.8 70.55 292.8 67.73C299.8 64.91 301.9 67.16 310.1 65.06C318.3 62.96 332.08 57.7 342 55.13C351.92 52.56 355.35 50.84 369.6 49.66C383.85 48.47 402.87 46.75 427.5 48C452.13 49.25 485.03 54.41 517.4 57.14C549.77 59.88 597.78 60.76 621.7 64.42C645.62 68.08 636.02 68.5 660.9 79.1C685.78 89.71 747.1 118.4 771 128.06C794.9 137.72 795.6 135.24 804.3 137.06C813 138.89 814.5 135.4 823.2 139.01C831.9 142.62 849.25 155.09 856.5 158.74C863.75 162.38 859.45 158.14 866.7 160.9C873.95 163.66 890.1 173.06 900 175.3C909.9 177.53 917.65 173.03 926.1 174.29C934.55 175.55 942.97 181.63 950.7 182.86C958.43 184.08 964.28 181.02 972.5 181.63C980.72 182.24 995.42 185.71 1000 186.53L1000 175Z"/>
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

/* ---------- Mise à jour d'une zone sans déranger un champ ou un menu ouvert ---------- */

/**
 * Remplace le contenu d'une zone en ne touchant que ce qui change : le champ en cours de saisie (et
 * le sélecteur de l'iPhone ouvert dessus) reste en place. Les éléments répétés se repèrent par leur id.
 */
export function rafraichir(zone, contenu) {
  const modele = document.createElement('template');
  modele.innerHTML = String(contenu);
  accorder(zone, modele.content);
}

function accorder(ancien, nouveau) {
  let courant = ancien.firstChild;
  const retirer = () => {
    const suivant = courant.nextSibling;
    courant.remove();
    courant = suivant;
  };
  for (const n of [...nouveau.childNodes]) {
    if (n.id) {
      let connu = courant;
      while (connu && connu.id !== n.id) connu = connu.nextSibling;
      if (connu) while (courant !== connu) retirer();
    }
    if (!courant || courant.nodeName !== n.nodeName || (courant.id ?? '') !== (n.id ?? '')) {
      ancien.insertBefore(n, courant);
      continue;
    }
    if (n.nodeType === Node.ELEMENT_NODE) accorderElement(courant, n);
    else if (courant.nodeValue !== n.nodeValue) courant.nodeValue = n.nodeValue;
    courant = courant.nextSibling;
  }
  while (courant) retirer();
}

function accorderElement(ancien, nouveau) {
  for (const { name } of [...ancien.attributes]) if (!nouveau.hasAttribute(name)) ancien.removeAttribute(name);
  for (const { name, value } of nouveau.attributes) if (ancien.getAttribute(name) !== value) ancien.setAttribute(name, value);
  accorder(ancien, nouveau);
  if (ancien === document.activeElement && ancien.nodeName === 'INPUT') return; // saisie en cours
  if (ancien.nodeName === 'INPUT' || ancien.nodeName === 'SELECT') {
    const valeur = ancien.nodeName === 'INPUT' ? nouveau.getAttribute('value') ?? '' : nouveau.value;
    if (ancien.value !== valeur) ancien.value = valeur;
  }
}
