/* ============================================================
   THE TIMER MARK — the Quick Timer's chronograph, as a function.

   WHAT THIS CLOSES. The timer tile shipped as a flat hand-dropped SVG in
   images/timer-icon/timer-j5-sunray.svg with nothing behind it: 17 KB of
   literal paths and literal hex. tools/build-timer-icon.mjs only rasterised
   it. So the tile could not follow the app's colour, and nothing could
   regenerate it if it were lost. This is the module it never had.

   The geometry is the J5 Sunray face, read back OUT of the shipped SVG
   rather than remembered: hand at 21 s (126°, r 84), register "00" at
   12 o'clock in the crown's gap, ring R 150 open 20°, 8 majors, 28 minors,
   numerals 15/30/45 replacing two ticks a side, 60 sunrays. Nicolas picked
   every one of those over the T, C, D, E, F, G, H, J and K rounds.

   WHAT IS NEW IS ONLY THE COLOUR. Every hex it used to hold is now derived
   by logo/colorway.mjs from the two palette colours in the dashboard's
   slots: neon drives the ring, the ticks, the numerals and the pusher;
   accent drives the crown, the hand and the register. Called with the two
   defaults it reproduces the shipped tile; called with any of the other
   six palette colours it produces the same tile in that colour, with the
   core and the halo derived rather than left pink.

   TWO SLOTS, NOT ONE, AND THEY KEEP THEIR JOBS. The house rule from the
   dashboard holds here: the ring and its graduation are structure and glow,
   the things you read and the thing that points are the accent. Swapping
   which slot drives which would make the tile legible but wrong.
   ============================================================ */
import { colorway, pair } from './colorway.mjs';

const S = 512, C = 256, CY = 250;

/* The J5 Sunray numbers. Geometry only: colour comes from the colorways. */
export const TIMER = {
  tile: '#1D1B1B',
  face: 'sun', faceAmt: 100,
  ringR: 150, ringW: 17, ringCore: 42, ringGlow: 26, openDeg: 20,
  majLen: 18, majW: 9, minLen: 9, minW: 4, clear: 2,
  nums: 1, numW: 13, numR: 118,
  regTxt: '00', regW: 26, regR: 60,
  hand: 1, handSec: 21, handLen: 56, handW: 13,
  crown: 1, crownLen: 20,
  push: 1, pushDeg: 42,
  radius: 112,            /* the tile's corner, matching logo/mark.mjs TILE.r */
};

const f = n => Number(n).toFixed(2);
const rad = d => (d - 90) * Math.PI / 180;
const pt = (cx, cy, r, d) => [cx + r * Math.cos(rad(d)), cy + r * Math.sin(rad(d))];
const delta = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const sec = s => s * 6;

function arc(cx, cy, r, a, b) {
  const p1 = pt(cx, cy, r, a), p2 = pt(cx, cy, r, b);
  const large = ((b - a + 360) % 360) > 180 ? 1 : 0;
  return `M${f(p1[0])} ${f(p1[1])} A${f(r)} ${f(r)} 0 ${large} 1 ${f(p2[0])} ${f(p2[1])}`;
}

/* The seven-segment cell. A FONT WOULD NOT SURVIVE THE BUILD: the icon is
   rasterised by qlmanage, which has no script face and would silently fall
   back to Helvetica. Strokes always come out the same everywhere. */
const SEG = { a: [0,0,1,0], b: [1,0,1,1], c: [1,1,1,2], d: [0,2,1,2], e: [0,1,0,2], f: [0,0,0,1], g: [0,1,1,1] };
const DIG = { 0:'abcdef', 1:'bc', 2:'abdeg', 3:'abcdg', 4:'bcfg', 5:'acdfg',
              6:'acdefg', 7:'abc', 8:'abcdefg', 9:'abcdfg' };

function seven(txt, x, y, w, h, gap, col, sw) {
  let out = '', cx = x;
  for (const ch of String(txt)) {
    if (ch === ':') {
      out += `<circle cx="${f(cx + w * .18)}" cy="${f(y + h * .34)}" r="${f(w * .13)}" fill="${col}"/>`
           + `<circle cx="${f(cx + w * .18)}" cy="${f(y + h * .70)}" r="${f(w * .13)}" fill="${col}"/>`;
      cx += w * .42 + gap; continue;
    }
    for (const s of (DIG[ch] || '')) {
      const cell = SEG[s];
      out += `<path d="M${f(cx + cell[0] * w)} ${f(y + cell[1] * h / 2)}`
           + ` L${f(cx + cell[2] * w)} ${f(y + cell[3] * h / 2)}" stroke="${col}"`
           + ` stroke-width="${f(sw)}" stroke-linecap="round" fill="none"/>`;
    }
    cx += w + gap;
  }
  return out;
}
const textWidth = (txt, w, gap) => String(txt).length * w + (String(txt).length - 1) * gap;

/* A TUBE IS TWO STROKES, NEVER ONE. The body in the colour, then a thinner
   core on top in the colorway's near-white. Draw one flat stroke and you
   have a picture OF neon; the core is the thing that makes it neon. */
const tube = (d, w, col, core, frac) =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"/>`
  + (frac > 0 ? `<path d="${d}" fill="none" stroke="${core}" stroke-width="${f(w * frac)}" stroke-linecap="round" stroke-linejoin="round"/>` : '');

const QUARTERS = [15, 30, 45].map(sec);

export function timerSVG(opts = {}) {
  const st = { ...TIMER, ...opts };
  const id = st.id || 'tm';
  const px = st.px || S;
  /* The two slots. Defaults are the dashboard's own, so calling this with
     nothing gives the tile that already shipped. pair() drops to one hue
     when the two chosen ones are too close to tell apart — see
     MIN_HUE_GAP in colorway.mjs for why 45° and which pairs it catches. */
  const { neon: N, accent: A } = pair(st.neon || '#FF5FA2', st.accent || '#3ECBA8');

  const inCrown = d => delta(d, 0) < st.openDeg + 6;
  const clearDeg = st.clear * 6 + 0.5;

  /* How wide a numeral is measured ALONG the dial, not across the page: at
     3 and 9 o'clock that is its height, at 6 o'clock its width. That is why
     the 30 needs about three times the angular room of the 15 and the 45,
     and why clearance is counted in ticks removed, not in degrees. */
  const ticks = (r0, len, w, majors) => {
    if (len <= 0) return '';
    const n = majors ? 12 : 60, step = 360 / n;
    let s = '';
    for (let i = 0; i < n; i++) {
      const d = i * step;
      if (inCrown(d)) continue;
      if (!majors && i % 5 === 0) continue;
      if (st.nums && QUARTERS.some(q => delta(d, q) <= clearDeg)) continue;
      const a = pt(C, CY, r0, d), b = pt(C, CY, r0 - len, d);
      s += `<path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}" stroke="${N.body}" stroke-width="${f(w)}" stroke-linecap="round" fill="none"/>`;
    }
    return s;
  };

  const band = () => {
    if (!st.nums) return '';
    const w = st.numW, h = w * 1.7, gap = w * .45;
    let s = '';
    for (const n of [15, 30, 45]) {
      const txt = String(n), wide = textWidth(txt, w, gap);
      const p = pt(C, CY, st.numR, sec(n));
      s += seven(txt, p[0] - wide / 2, p[1] - h / 2, w, h, gap, N.body, w * .34);
    }
    return s;
  };

  const register = () => {
    const txt = st.regTxt || '';
    if (!txt) return '';
    const w = st.regW, h = w * 1.46, gap = w * .46;
    return seven(txt, C - textWidth(txt, w, gap) / 2, CY - st.regR - h / 2, w, h, gap, A.body, w * .31);
  };

  const hand = () => {
    if (!st.hand) return '';
    const p = pt(C, CY, st.ringR * st.handLen / 100, sec(st.handSec));
    const d = `M${C} ${CY} L${f(p[0])} ${f(p[1])}`;
    return tube(d, st.handW, A.body, A.core, .38)
      + `<circle cx="${C}" cy="${CY}" r="${f(st.handW * .77)}" fill="${A.core}"/>`;
  };

  const crown = () => {
    if (!st.crown) return '';
    const top = CY - st.ringR - 4;
    const d = `M${C} ${f(top)} L${C} ${f(top - st.crownLen)}`;
    /* the crown is case hardware and takes the accent, like the hand */
    return `<path d="${d}" fill="none" stroke="${A.body}" stroke-width="22" stroke-linecap="round"/>`
         + `<path d="${d}" fill="none" stroke="${A.core}" stroke-width="9" stroke-linecap="round"/>`;
  };

  const pusher = () => {
    if (!st.push) return '';
    const a = pt(C, CY, st.ringR + 2, st.pushDeg), b = pt(C, CY, st.ringR + 26, st.pushDeg);
    return tube(`M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}`, 15, N.body, N.core, .42);
  };

  /* ---- the dial face, deliberately quiet ---------------------------- */
  const faceParts = () => {
    const FACE = st.ringR - st.ringW / 2, k = st.faceAmt / 100;
    const o = v => (v * k).toFixed(3);
    if (st.face === 'sun') {
      let rays = '';
      for (let i = 0; i < 60; i++) {
        const p = pt(C, CY, FACE, i * 6);
        rays += `<path d="M${C} ${CY} L${f(p[0])} ${f(p[1])}" stroke="#FFFFFF" stroke-width="1.6" stroke-opacity="${o(i % 2 ? .038 : .018)}"/>`;
      }
      return {
        defs: `<radialGradient id="fs${id}" gradientUnits="userSpaceOnUse" cx="${C}" cy="${CY}" r="${f(FACE)}">`
            + `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>`
            + `<stop offset="72%" stop-color="#FFFFFF" stop-opacity="1"/>`
            + `<stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.25"/></radialGradient>`
            + `<mask id="ms${id}"><circle cx="${C}" cy="${CY}" r="${f(FACE)}" fill="url(#fs${id})"/></mask>`,
        body: `<circle cx="${C}" cy="${CY}" r="${f(FACE)}" fill="#000000" opacity="${o(.26)}"/>`
            + `<g mask="url(#ms${id})">${rays}</g>`,
      };
    }
    const RAMP = {
      dish:  ['0%','#000000',.42, '52%','#000000',.10, '100%','#FFFFFF',.045],
      dome:  ['0%','#FFFFFF',.055,'48%','#000000',.10, '100%','#000000',.40],
      glass: ['0%','#FFFFFF',.085,'38%','#FFFFFF',.012,'100%','#000000',.34],
    }[st.face];
    if (st.face === 'rim') return {
      defs: `<radialGradient id="d${id}" gradientUnits="userSpaceOnUse" cx="${C}" cy="${CY}" r="${f(FACE)}">`
          + `<stop offset="62%" stop-color="#000000" stop-opacity="0"/>`
          + `<stop offset="100%" stop-color="#000000" stop-opacity="${o(.55)}"/></radialGradient>`,
      body: `<circle cx="${C}" cy="${CY}" r="${f(FACE)}" fill="url(#d${id})"/>`,
    };
    if (!RAMP) return { defs: '', body: '' };
    let stops = '';
    for (let i = 0; i < 9; i += 3) stops += `<stop offset="${RAMP[i]}" stop-color="${RAMP[i+1]}" stop-opacity="${o(RAMP[i+2])}"/>`;
    return {
      defs: `<linearGradient id="d${id}" x1="${st.face === 'glass' ? '0.08' : '0'}" y1="0" x2="${st.face === 'glass' ? '0.72' : '0.75'}" y2="1">${stops}</linearGradient>`,
      body: `<circle cx="${C}" cy="${CY}" r="${f(FACE)}" fill="url(#d${id})"/>`,
    };
  };

  const fp = faceParts();
  const A0 = st.openDeg, A1 = 360 - st.openDeg;
  const ringBody = tube(arc(C, CY, st.ringR, A0, A1), st.ringW, N.body, N.core, st.ringCore / 100)
    + pusher()
    + ticks(st.ringR - st.ringW + 1, st.majLen, st.majW, 1)
    + ticks(st.ringR - st.ringW + 1, st.minLen, st.minW, 0)
    + band();
  const inner = crown() + hand() + register();

  /* THE HALO IS TWO SHADOWS, THE COLOUR THEN THE CORE. One alone reads as
     a drop shadow; the pair is what a tube does to the air around it. */
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${px}" height="${px}"><defs>`
    + `<radialGradient id="gh${id}" gradientUnits="userSpaceOnUse" cx="${C}" cy="${S * 0.41}" r="${S * 0.62}">`
      + `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.07"/>`
      + `<stop offset="60%" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="gv${id}" gradientUnits="userSpaceOnUse" cx="${C}" cy="${C}" r="${S * 0.72}">`
      + `<stop offset="55%" stop-color="#000000" stop-opacity="0"/>`
      + `<stop offset="100%" stop-color="#000000" stop-opacity="0.45"/></radialGradient>`
    + `<filter id="ng${id}" x="-60%" y="-60%" width="220%" height="220%">`
      + `<feDropShadow dx="0" dy="0" stdDeviation="${st.ringGlow}" flood-color="${N.body}" flood-opacity=".62"/>`
      + `<feDropShadow dx="0" dy="0" stdDeviation="27" flood-color="${N.core}" flood-opacity=".50"/></filter>`
    + `<filter id="jg${id}" x="-60%" y="-60%" width="220%" height="220%">`
      + `<feDropShadow dx="0" dy="0" stdDeviation="14" flood-color="${A.body}" flood-opacity=".55"/>`
      + `<feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="${A.core}" flood-opacity=".45"/></filter>`
    + `<clipPath id="t${id}"><rect width="${S}" height="${S}" rx="${st.radius}"/></clipPath>${fp.defs}</defs>`
    + `<g clip-path="url(#t${id})">`
      + `<rect width="${S}" height="${S}" fill="${st.tile}"/>`
      + `<rect width="${S}" height="${S}" fill="url(#gh${id})"/>${fp.body}`
      + `<rect width="${S}" height="${S}" fill="url(#gv${id})"/>`
      + `<g filter="url(#ng${id})">${ringBody}</g>`
      + `<g filter="url(#jg${id})">${inner}</g>`
    + `</g></svg>`;
}
