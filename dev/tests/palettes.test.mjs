// Couleurs de l'appli au choix (css/palettes.css, js/palettes.js) : palettes complètes, lisibles,
// sombre écrit à l'identique deux fois, « Farine » fidèle aux couleurs de base.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PALETTES, PALETTE_DEFAUT, paletteValide } from '../../js/palettes.js';
import { donneesVides, normaliserDonnees } from '../../js/donnees.js';
import { couleurStyle } from '../../js/ecrans.js';

const lire = (chemin) => readFileSync(new URL(`../../${chemin}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const PALETTES_CSS = lire('css/palettes.css');
const SYSTEME_CSS = lire('css/systeme.css');
const SAC_CSS = lire('css/sac.css');

/** Jetons --e-… du bloc qui commence par ce sélecteur. */
function jetons(css, selecteur) {
  const debut = css.indexOf(selecteur);
  assert.ok(debut >= 0, `bloc introuvable : ${selecteur}`);
  const corps = css.slice(css.indexOf('{', debut) + 1, css.indexOf('}', debut));
  return Object.fromEntries([...corps.matchAll(/--e-([\w-]+):\s*([^;]+);/g)].map(([, nom, valeur]) => [nom, valeur.trim()]));
}

const clair = (id) => jetons(PALETTES_CSS, `\n[data-palette="${id}"] {`);
const sombreManuel = (id) => jetons(PALETTES_CSS, `[data-theme="sombre"][data-palette="${id}"],`);
const sombreIphone = (id) => jetons(PALETTES_CSS, `:root:not([data-theme="clair"])[data-palette="${id}"],`);

// Contraste WCAG entre deux couleurs #rrggbb
const luminance = (hex) =>
  [0, 2, 4]
    .map((i) => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((somme, c, i) => somme + c * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// Couleurs communes à toutes les palettes (css/systeme.css)
const FIXES = {
  clair: { alerte: '#9c5600', erreur: '#b3261e' },
  sombre: { alerte: '#f3b25c', erreur: '#ff8e85' },
};
// [texte, fonds, contraste minimal] ; « @… » : couleur commune
const PAIRES = [
  ['texte', ['fond', 'surface', 'surface-2', 'farine'], 7],
  ['texte-2', ['fond', 'surface', 'surface-2', 'farine'], 4.5],
  ['tomate', ['fond', 'surface', 'surface-2'], 4.5], // liens, onglet actif (sur la surface 2)
  ['sur-tomate', ['tomate', 'tomate-presse'], 4.5], // texte des boutons principaux
  ['tomate-texte', ['tomate-doux', 'farine'], 4.5],
  ['segment-texte', ['segment-actif'], 4.5],
  ['cadre', ['fond', 'surface'], 3], // cadre d'encre des cartes et des champs
  ['@alerte', ['fond', 'surface'], 4.5],
  ['@erreur', ['fond', 'surface'], 4.5],
];

test('palettes : la liste des Réglages et le CSS se correspondent, « Farine » en premier', () => {
  assert.equal(PALETTES[0].id, PALETTE_DEFAUT);
  assert.equal(new Set(PALETTES.map((p) => p.id)).size, PALETTES.length);
  const dansLeCss = [...PALETTES_CSS.matchAll(/\n\[data-palette="([a-z]+)"\] \{/g)].map(([, id]) => id);
  assert.deepEqual(dansLeCss, PALETTES.map((p) => p.id));
  for (const p of PALETTES) {
    assert.match(p.id, /^[a-z]+$/); // relu tel quel avant l'affichage (index.html)
    assert.ok(p.nom && p.description, p.id);
    // Couleur de la barre de Safari : le fond de la palette
    assert.equal(p.fond.clair, clair(p.id).fond, `${p.id} : fond clair`);
    assert.equal(p.fond.sombre, sombreManuel(p.id).fond, `${p.id} : fond sombre`);
  }
});

test('palettes : mêmes jetons en clair et en sombre, sombre identique (choix manuel et iPhone)', () => {
  const reference = Object.keys(clair(PALETTE_DEFAUT));
  for (const { id } of PALETTES) {
    assert.deepEqual(Object.keys(clair(id)), reference, `${id} clair`);
    assert.deepEqual(Object.keys(sombreManuel(id)), reference, `${id} sombre`);
    assert.deepEqual(sombreIphone(id), sombreManuel(id), `${id} : sombre de l'iPhone différent du sombre choisi`);
    for (const valeur of [...Object.values(clair(id)), ...Object.values(sombreManuel(id))]) {
      assert.match(valeur, /^(#[0-9a-f]{6}|rgb\(\d+ \d+ \d+ \/ 0\.\d+\))$/);
    }
  }
});

test('palettes : textes, liens et boutons lisibles en clair et en sombre', () => {
  const echecs = [];
  for (const { id } of PALETTES) {
    for (const [mode, j] of [
      ['clair', clair(id)],
      ['sombre', sombreManuel(id)],
    ]) {
      for (const [texte, fonds, minimum] of PAIRES) {
        for (const fond of fonds) {
          const couleur = texte.startsWith('@') ? FIXES[mode][texte.slice(1)] : j[texte];
          const r = contraste(couleur, j[fond]);
          if (r < minimum) echecs.push(`${id} ${mode} : ${texte} sur ${fond} ${r.toFixed(2)} < ${minimum}`);
        }
      }
    }
  }
  assert.deepEqual(echecs, []);
});

test('palette « Farine » : mêmes couleurs que la base (css/systeme.css et css/sac.css)', () => {
  const baseClair = { ...jetons(SYSTEME_CSS, ':root {'), ...jetons(SAC_CSS, ':root {') };
  const baseSombre = {
    ...baseClair,
    ...jetons(SYSTEME_CSS, ':root[data-theme="sombre"] {'),
    ...jetons(SAC_CSS, ':root[data-theme="sombre"] {'),
  };
  for (const [nom, valeur] of Object.entries(clair(PALETTE_DEFAUT))) assert.equal(valeur, baseClair[nom], `clair --e-${nom}`);
  for (const [nom, valeur] of Object.entries(sombreManuel(PALETTE_DEFAUT))) assert.equal(valeur, baseSombre[nom], `sombre --e-${nom}`);
});

test('réglage des couleurs : « Farine » d’office, palette inconnue remplacée', () => {
  assert.equal(donneesVides().reglages.palette, PALETTE_DEFAUT);
  const lu = (reglages) => normaliserDonnees({ recettes: [], reglages }).reglages.palette;
  assert.equal(lu({}), PALETTE_DEFAUT); // données d'avant la 0.4.0
  assert.equal(lu({ palette: 'majolique' }), 'majolique');
  assert.equal(lu({ palette: 'turquoise' }), PALETTE_DEFAUT);
  assert.equal(lu({ palette: 42 }), PALETTE_DEFAUT);
  assert.equal(paletteValide('braise'), true);
  assert.equal(paletteValide('__proto__'), false);
});

test('bandeau des cartes : couleur du style de pizza, encre lisible dessus', () => {
  assert.equal(couleurStyle('Napolitaine'), '#e8775c');
  assert.equal(couleurStyle('Romaine'), '#9cb85c');
  assert.equal(couleurStyle('Pinsa romana'), '#9cb85c');
  assert.equal(couleurStyle('Teglia'), '#e2b45a');
  assert.equal(couleurStyle('New York'), '#d4843f');
  assert.equal(couleurStyle(''), '#e9a24c'); // style inconnu ou absent : croûte dorée
  const { encre } = jetons(SAC_CSS, ':root {'); // encre des bandeaux (css/sac.css)
  for (const style of ['Napolitaine', 'Romaine', 'Teglia', 'New York', '']) {
    assert.ok(contraste(encre, couleurStyle(style)) >= 4.5, style);
  }
});
