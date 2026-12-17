/**
 * Couleurs de l'appli au choix (Réglages › Apparence › Couleurs), depuis la 0.4.0.
 * Palettes toutes faites, chacune en clair et en sombre : leurs couleurs sont dans
 * css/palettes.css. Les bandeaux des styles de pizza gardent les leurs.
 * fond : couleur du fond en clair et en sombre, pour la barre de Safari (theme-color) ;
 * les tests vérifient qu'elle est la même que dans css/palettes.css.
 */

export const PALETTE_DEFAUT = 'farine';

export const PALETTES = [
  { id: 'farine', nom: 'Farine', description: 'Papier blanc, encre rouge', fond: { clair: '#f5f5f2', sombre: '#121110' } },
  { id: 'basilic', nom: 'Basilic', description: 'Vert basilic et tomate', fond: { clair: '#eef2e9', sombre: '#10150d' } },
  { id: 'majolique', nom: 'Majolique', description: 'Bleu cobalt et citron', fond: { clair: '#eef2f7', sombre: '#0d1220' } },
  { id: 'aubergine', nom: 'Aubergine', description: 'Violet et orange', fond: { clair: '#f2eef5', sombre: '#151018' } },
  { id: 'braise', nom: 'Braise', description: 'Graphite et braise', fond: { clair: '#eeeff0', sombre: '#0f1012' } },
];

export const paletteValide = (id) => PALETTES.some((p) => p.id === id);
