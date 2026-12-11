// Génère le système de logos Apex : pour chaque concept, toutes les variantes
// (symbole, symbole + nom, nom seul, noir, blanc, simplifié, icônes, A seul)
// en SVG, plus une planche index.html.  Usage : node logos/systeme/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NAVY = '#0F172A';
const DARK = '#0B1020';

const CONCEPTS = [
  { id: '1-reseau', kind: 'reseau', name: 'Réseau', box: [12, 0, 228, 0],
    stops: [[0, '#2563EB'], [1, '#22D3EE']] },
  { id: '2-dag', kind: 'dag', name: 'DAG', box: [18, 0, 222, 0],
    stops: [[0, '#7C3AED'], [0.5, '#4F46E5'], [1, '#14B8A6']] },
  { id: '3-pinacle', kind: 'pinacle', name: 'Pinacle', box: [12, 20, 228, 168],
    stops: [[0, '#FB923C'], [0.45, '#F43F5E'], [1, '#7C3AED']] },
  { id: '4-vertex', kind: 'vertex', name: 'Vertex', box: [12, 0, 228, 0],
    stops: [[0, '#6366F1'], [0.35, '#22D3EE'], [1, '#34D399']], body: ['#1E3A8A', '#172554'] },
];

// ---------- helpers ----------
const r = n => Math.round(n * 100) / 100;
const seg = (a, b) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
const segs = pairs => pairs.map(([a, b]) => seg(a, b)).join('');
const dots = (pts, rad) => pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${rad}"/>`).join('');
const grad = (id, stops, [x1, y1, x2, y2]) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">` +
  stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('') + '</linearGradient>';
const mask = (id, w, h, inner) =>
  `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">` +
  `<rect width="${w}" height="${h}" fill="#fff"/>${inner}</mask>`;
// ink 'grad' -> dégradé du concept, sinon couleur unie
function paintOf(c, ink, id, box) {
  return ink === 'grad' ? { paint: `url(#${id})`, defs: grad(id, c.stops, box) } : { paint: ink, defs: '' };
}

// ---------- symboles ----------
const marks = {
  // Concept 1 : un A-sommet relié à un réseau de noeuds
  reseau(c, t, simple, uid) {
    const { paint, defs } = paintOf(c, t.ink, `${uid}g`, c.box);
    const AP = [120, 22], FL = [12, 168], FR = [228, 168], LU = [56, 84], RU = [184, 84];
    const C = [120, 104], LM = [62, 138], RM = [178, 138], BC = [120, 168];
    const thin = simple
      ? [[FL, LM], [FR, RM], [LM, C], [RM, C], [LM, BC], [RM, BC], [AP, C]]
      : [[AP, C], [FL, LU], [FL, LM], [LU, C], [RU, C], [LM, C], [RM, C], [LM, BC], [RM, BC], [FR, RU], [FR, RM]];
    const body =
      `<g fill="none" stroke="${paint}" stroke-linecap="round" stroke-miterlimit="4">` +
      `<path d="${segs(thin)}" stroke-width="${simple ? 6.5 : 4.5}"/>` +
      `<path d="M62 138L120 22L178 138" stroke-width="${simple ? 14 : 11}"/></g>` +
      `<g fill="${paint}">${dots([C, LM, RM], simple ? 12.5 : 10)}${dots([FL, FR, BC], simple ? 10.5 : 8.5)}` +
      (simple ? '' : dots([LU, RU], 8)) + '</g>';
    return { w: 240, h: 180, defs, body };
  },

  // Concept 2 : un A plein traversé par un ruban (le graphe d'exécution)
  dag(c, t, simple, uid) {
    const { paint, defs: gdefs } = paintOf(c, t.ink, `${uid}g`, c.box);
    const A = 'M120 8L222 172H170L120 91.6L70 172H18Z';
    const TRI = 'M120 8L222 172H18Z';
    const P0 = [0, 156], P1 = [80, 156], P2 = [96, 96], P3 = [206, 86];
    const R = `M${P0.join(' ')}C${P1.join(' ')} ${P2.join(' ')} ${P3.join(' ')}`;
    const at = u => {
      const v = 1 - u, k = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
      return [0, 1].map(i => r(k[0] * P0[i] + k[1] * P1[i] + k[2] * P2[i] + k[3] * P3[i]));
    };
    // sous le ruban, le pied gauche disparaît : le ruban devient le pied
    const under = [];
    for (let u = 0; u <= 0.551; u += 0.05) under.push(at(u));
    const foot = 'M' + under.map(p => p.join(' ')).join('L') + `V180H0Z`;
    let defs = gdefs + `<clipPath id="${uid}c"><path d="${TRI}"/></clipPath>` +
      mask(`${uid}r`, 240, 180, `<path d="${R}" fill="none" stroke="#000" stroke-width="40"/><path d="${foot}" fill="#000"/>`);
    let inner = `<g clip-path="url(#${uid}c)"><path d="${A}" fill="${paint}" mask="url(#${uid}r)"/>` +
      `<path d="${R}" fill="none" stroke="${paint}" stroke-width="26"/></g>`;
    if (simple) return { w: 240, h: 180, defs, body: inner };
    const curve = [];
    for (let u = 0.2; u <= 0.801; u += 0.05) curve.push(at(u));
    const trace = 'M' + curve.map(p => p.join(' ')).join('L');
    defs += mask(`${uid}t`, 240, 180,
      `<g fill="none" stroke="#000" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="${seg([120, 38], [97, 84])}${trace}${seg([166, 124], [186, 156])}"/></g>` +
      `<g fill="#000">${dots([[120, 38], [97, 84], at(0.2), at(0.5), at(0.8), [186, 156]], 7.5)}</g>`);
    return { w: 240, h: 180, defs, body: `<g mask="url(#${uid}t)">${inner}</g>` };
  },

  // Concept 3 : un A filaire parcouru par des marches aléatoires (Monte Carlo)
  pinacle(c, t, simple, uid) {
    const { paint, defs } = paintOf(c, t.ink, `${uid}g`, c.box);
    const U1 = [54, 98], U2 = [120, 90], U3 = [186, 86], M1 = [58, 140], M2 = [120, 130], M3 = [182, 138];
    const IL = [84, 168], IR = [156, 168];
    const walks = simple
      ? [[M1, U2], [U2, M3]]
      : [[U1, M2], [M2, U3], [M1, U2], [U2, M3], [U2, M2], [M1, IL], [M3, IR]];
    const body =
      `<g fill="none" stroke="${paint}" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="M12 168L120 20L84 168ZM228 168L120 20L156 168Z" stroke-width="${simple ? 11 : 8}"/>` +
      `<path d="${segs(walks)}" stroke-width="${simple ? 7 : 5}"/></g>` +
      `<g fill="${paint}">` + (simple ? dots([M1, U2, M3], 11.5) : dots([U1, U2, U3, M1, M2, M3], 8.5) + dots([IL, IR], 7)) + '</g>';
    return { w: 240, h: 180, defs, body };
  },

  // Concept 4 : une pyramide pleine dont les arêtes portent le réseau
  vertex(c, t, simple, uid) {
    const W = 240, H = 200;
    const AP = [120, 10], BL = [12, 166], BR = [228, 166], BC = [120, 192];
    const A1 = [65, 90], A2 = [120, 92], A3 = [175, 90], S1 = [92, 100], S2 = [148, 100], S3 = [120, 138];
    const L1 = [72, 150], L2 = [168, 150];
    const OUT = 'M120 10L12 166L120 192L228 166Z';
    const thin = simple
      ? [[AP, A2], [A2, L1], [A2, L2], [A1, L1], [A3, L2]]
      : [[AP, BC], [A1, S1], [S1, A2], [A2, S2], [S2, A3], [A2, L1], [A2, L2], [A1, L1], [A3, L2], [L1, BL], [L2, BR], [L1, S3], [S3, L2]];
    const big = simple ? 11.5 : 9;
    const inner = stroke =>
      `<g fill="none" stroke="${stroke}" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="${segs(thin)}" stroke-width="${simple ? 6 : 4}"/></g>` +
      `<g fill="${stroke}">${dots([A1, A2, A3, L1, L2], big)}${simple ? '' : dots([S1, S2, S3], 5.5)}</g>`;
    const ow = simple ? 8 : 5;
    if (t.ink === 'grad') {
      const { paint, defs } = paintOf(c, 'grad', `${uid}g`, c.box);
      const body =
        `<path d="M120 10L12 166L120 192Z" fill="${c.body[0]}"/><path d="M120 10L228 166L120 192Z" fill="${c.body[1]}"/>` +
        `<path d="${OUT}" fill="none" stroke="${paint}" stroke-width="${ow}" stroke-linejoin="round"/>` + inner(paint);
      return { w: W, h: H, defs, body };
    }
    const defs = mask(`${uid}t`, W, H, inner('#000'));
    const body = `<g mask="url(#${uid}t)"><path d="${OUT}" fill="${t.ink}" stroke="${t.ink}" stroke-width="${ow}" stroke-linejoin="round"/></g>`;
    return { w: W, h: H, defs, body };
  },
};

// ---------- nom « APEX », lettres dessinées en tracés ----------
const LETTERS = [
  ['A', 0, 'M0 100L50 0L100 100H74L50 52L26 100Z'],
  ['P', 108, 'M0 0H58a32 32 0 0 1 0 64H24V100H0ZM24 22V42H56a10 10 0 0 0 0-20Z'],
  ['E', 216, 'M0 0H80V22H24V39H70V61H24V78H80V100H0Z'],
  ['X', 312, 'M0 0H28L100 100H72ZM72 0H100L28 100H0Z'],
];
// Le sommet : un petit pic logé entre les jambes du A, parallèle à ses pentes.
// Les lettres restent pleines, sans aucune coupe.
const PEAK = 'M38 100L50 76L62 100Z';

function wordmark(c, t, uid, only) {
  const ls = LETTERS.filter(l => !only || only.includes(l[0]));
  const W = only ? 100 : 412;
  const glyphs = ls.map(l => `<path transform="translate(${l[1] - ls[0][1]} 0)" d="${l[2]}"/>`).join('');
  // le pic prend le dégradé du concept en couleur, la teinte des lettres en noir ou blanc
  const { paint, defs } = paintOf(c, t.mtn || t.letter, `${uid}g`, [38, 76, 62, 100]);
  const body = `<g fill="${t.letter}">${glyphs}</g><path d="${PEAK}" fill="${paint}"/>`;
  return { w: W, h: 100, defs, body };
}

// ---------- composition ----------
const place = (p, x, y, s) => `<g transform="translate(${r(x)} ${r(y)}) scale(${r(s)})">${p.body}</g>`;
const svg = (w, h, defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" role="img" aria-label="Apex">` +
  (defs ? `<defs>${defs}</defs>` : '') + body + '</svg>\n';

function solo(part, pad = 12) {
  return svg(part.w + pad * 2, part.h + pad * 2, part.defs, place(part, pad, pad, 1));
}
function lockupH(c, th) {
  const m = marks[c.kind](c, th.mark, false, 'm'), wm = wordmark(c, th.word, 'w');
  const mh = 120, s = mh / m.h, mw = m.w * s, ws = 0.62, pad = 20, gap = 30;
  return svg(pad + mw + gap + wm.w * ws + pad, mh + pad * 2, m.defs + wm.defs,
    place(m, pad, pad, s) + place(wm, pad + mw + gap, pad + (mh - 100 * ws) / 2 + 6, ws));
}
function lockupV(c, th) {
  const m = marks[c.kind](c, th.mark, false, 'm'), wm = wordmark(c, th.word, 'w');
  const mh = 150, s = mh / m.h, mw = m.w * s, ws = 0.56, pad = 20, gap = 26;
  const W = Math.max(mw, wm.w * ws) + pad * 2;
  return svg(W, pad + mh + gap + 100 * ws + pad, m.defs + wm.defs,
    place(m, (W - mw) / 2, pad, s) + place(wm, (W - wm.w * ws) / 2, pad + mh + gap, ws));
}
function tile(c, bg, part, box) {
  const S = 256, s = Math.min(box / part.w, box / part.h);
  let defs = part.defs, fill = bg;
  if (bg === 'grad') { defs += grad('bg', c.stops, [0, 0, S, S]); fill = 'url(#bg)'; }
  return svg(S, S, defs, `<rect width="${S}" height="${S}" rx="56" fill="${fill}"/>` +
    place(part, (S - part.w * s) / 2, (S - part.h * s) / 2 - 4, s));
}

const TH = {
  light: { mark: { ink: 'grad' }, word: { letter: NAVY, mtn: 'grad' } },
  dark: { mark: { ink: 'grad' }, word: { letter: '#FFFFFF', mtn: 'grad' } },
  black: { mark: { ink: '#000000' }, word: { letter: '#000000' } },
  white: { mark: { ink: '#FFFFFF' }, word: { letter: '#FFFFFF' } },
};

function variants(c) {
  const mk = (ink, simple) => marks[c.kind](c, { ink }, simple, 'm');
  return {
    'symbole': solo(mk('grad', false)),
    'symbole-simplifie': solo(mk('grad', true)),
    'logo-horizontal': lockupH(c, TH.light),
    'logo-vertical': lockupV(c, TH.light),
    'nom': solo(wordmark(c, TH.light.word, 'w'), 16),
    'logo-sombre': lockupH(c, TH.dark),
    'logo-noir': lockupH(c, TH.black),
    'logo-blanc': lockupH(c, TH.white),
    'nom-noir': solo(wordmark(c, TH.black.word, 'w'), 16),
    'nom-blanc': solo(wordmark(c, TH.white.word, 'w'), 16),
    'a': tile(c, DARK, wordmark(c, TH.dark.word, 'w', 'A'), 136),
    'a-couleur': tile(c, 'grad', wordmark(c, TH.white.word, 'w', 'A'), 136),
    'icone': tile(c, DARK, mk('grad', true), 164),
    'icone-couleur': tile(c, 'grad', mk('#FFFFFF', true), 164),
    'icone-noir': tile(c, '#000000', mk('#FFFFFF', true), 164),
    'icone-blanc': tile(c, '#FFFFFF', mk('#000000', true), 164),
  };
}

// ---------- planche ----------
const TILES = [
  ['Symbole', 'symbole', 'light', 1], ['Version simplifiée', 'symbole-simplifie', 'light', 1],
  ['Symbole + nom', 'logo-horizontal', 'light', 2],
  ['Vertical', 'logo-vertical', 'light', 1], ['Nom seul', 'nom', 'light', 1],
  ['Sur fond sombre', 'logo-sombre', 'dark', 2],
  ['Noir sur blanc', 'logo-noir', 'light', 2], ['Blanc sur noir', 'logo-blanc', 'black', 2],
  ['Nom noir', 'nom-noir', 'light', 1], ['Nom blanc', 'nom-blanc', 'black', 1],
  ['A seul', 'a', 'plain', 1], ['A couleur', 'a-couleur', 'plain', 1],
  ['Icône', 'icone', 'plain', 1], ['Icône couleur', 'icone-couleur', 'plain', 1],
  ['Icône noire', 'icone-noir', 'plain', 1], ['Icône blanche', 'icone-blanc', 'plain', 1],
];

let sections = '';
for (const c of CONCEPTS) {
  const dir = path.join(ROOT, c.id);
  fs.mkdirSync(dir, { recursive: true });
  const files = variants(c);
  for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, `${name}.svg`), content);
  const uri = name => 'data:image/svg+xml;base64,' + Buffer.from(files[name]).toString('base64');
  sections += `<section><h2><span>${c.id[0]}</span>${c.name}</h2><div class="grid">` +
    TILES.map(([label, name, bg, span]) =>
      `<figure class="${bg} s${span}"><div><img alt="${label}" src="${uri(name)}"></div><figcaption>${label}</figcaption></figure>`).join('') +
    '</div></section>';
}

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Apex — système de logos</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #F4F5F7; color: #0F172A; font-family: "Segoe UI", system-ui, sans-serif; }
  main { max-width: 1240px; margin: 0 auto; padding: 32px 24px 64px; }
  section + section { margin-top: 48px; }
  h2 { font-size: 20px; margin: 0 0 14px; letter-spacing: -.01em; }
  h2 span { display: inline-block; width: 28px; height: 28px; line-height: 28px; text-align: center; border-radius: 8px; background: #0F172A; color: #fff; font-size: 14px; margin-right: 10px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
  figure { margin: 0; }
  figure.s2 { grid-column: span 2; }
  figure > div { height: 190px; border-radius: 14px; border: 1px solid #E2E8F0; display: flex; align-items: center; justify-content: center; padding: 22px; }
  figure.light > div, figure.plain > div { background: #fff; }
  figure.dark > div { background: ${DARK}; border-color: ${DARK}; }
  figure.black > div { background: #000; border-color: #000; }
  figure img { max-width: 100%; max-height: 100%; }
  figure.plain img { height: 124px; filter: drop-shadow(0 4px 10px rgba(15, 23, 42, .18)); }
  figcaption { font-size: 12px; color: #64748B; margin-top: 6px; }
  @media (max-width: 800px) { .grid { grid-template-columns: repeat(2, 1fr); } }
</style>
</head>
<body><main>${sections}</main></body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'index.html'), html);
console.log(`${CONCEPTS.length} concepts x ${TILES.length} variantes -> ${ROOT}`);
