/* ============================================================
   THE MODE ICONS, IN THE COLOURS YOU PICKED.

   images/modes/ holds 14 neon glyphs Nicolas approved — EMOM, AMRAP, the
   stopwatch and the rest — as PNGs. Pixels cannot follow a CSS variable, so
   when the dashboard's colours changed, every one of them stayed the same
   green and magenta it was drawn in.

   THE ART IS NOT REDRAWN, ONLY ITS HUE IS MOVED. Surveyed pixel by pixel,
   all 14 use exactly two hue families and nothing else:

       green    OKLCH 120-135°     the figures and the numbers
       magenta  OKLCH 300-330°     the ring, the arrow, the label
       near-white                  1-16% of each glyph: the lit tube cores

   So each pixel keeps its lightness and its alpha exactly, and only its hue
   moves: green to whatever is in the accent slot, magenta to the neon slot.
   Every stroke, every glow falloff, every soft edge survives untouched,
   because none of them are being redrawn — the same pixel comes out at the
   same brightness in a different colour. That is why this holds up where a
   flat recolour or a CSS filter would not.

   THE NEAR-WHITE CORES ARE LEFT ALONE ON PURPOSE. A neon tube blows out to
   near-white at its centre and keeps its colour only in the halo. Those
   core pixels carry almost no chroma, so rotating their hue would do
   nothing visible but would risk tinting them; they are skipped outright.

   CHROMA IS RESCALED, NOT CARRIED OVER. sRGB holds far more chroma in
   green than in pink at the same lightness. Moving a hue and keeping the
   number would push half the pixels outside the gamut, where they clip and
   the glow goes flat. Each pixel's chroma is carried over as a FRACTION of
   what the gamut allows, so a pixel that was 60% of the way to the edge in
   green is 60% of the way to the edge in pink.

   IT RUNS ON A CANVAS, AND SHIPS NOTHING. Pre-rendering 14 glyphs in 6
   colours would be 168 more PNGs in the offline shell. Instead the browser
   redraws them when the theme changes, about 900k pixels in all, and keeps
   the results as blob URLs until the colours change again.
   ============================================================ */
import { toOklch, toHex, gamutC, colorway } from '../../logo/colorway.mjs';

export const MODE_IDS = ['amrap', 'deathby', 'emom', 'fortime', 'goal', 'igyg', 'ladder',
  'pushup', 'sets', 'stopwatch', 'tabata', 'test', 'timer', 'vo2'];

/* The two families the art is drawn in, as measured. Anything with chroma
   goes to whichever of these it is nearer; there is no third group. */
const SRC_GREEN = 127, SRC_MAGENTA = 310;
/* And how bright each family's tube is, the 75th percentile of its own
   chromatic pixels over all 14 glyphs: above the dim halo, at the stroke.
   A target darker than this darkens the glyph in proportion. */
const SRC_GREEN_L = 0.886, SRC_MAGENTA_L = 0.644;

/* HOW DARK A GLYPH IS ALLOWED TO GET. The icons sit on a #1D1B1B tile, so
   a tube drawn at the lightness of Electric black would be a hole rather
   than a drawing: the body vanishes and only the white cores survive, as
   a broken wireframe. Below this the glyph stops being legible, so a dark
   slot darkens it to here and no further. The colour still carries the
   slot's identity; the drawing stays a drawing. Every one of the other
   seven palettes is well above it and is untouched. */
const FLOOR_L = 0.50;
/* Below this a pixel is a tube core, not a coloured one. 0.04 sits above
   the near-white cores and below the faintest coloured halo pixel. */
const ACHROMATIC = 0.04;

/* gamutC() bisects, which is far too slow for a million pixels. One table
   per hue, 48 rungs of lightness, built once and read with a lerp. */
const RUNGS = 48;
const tables = new Map();
function table(H) {
  let t = tables.get(H);
  if (!t) {
    t = new Float32Array(RUNGS + 1);
    for (let i = 0; i <= RUNGS; i++) t[i] = gamutC(i / RUNGS, H);
    tables.set(H, t);
  }
  return t;
}
function edgeAt(H, L) {
  const t = table(H), x = Math.max(0, Math.min(1, L)) * RUNGS;
  const i = Math.floor(x), k = x - i;
  return i >= RUNGS ? t[RUNGS] : t[i] + (t[i + 1] - t[i]) * k;
}

const arc = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

/* in-flight and finished work, keyed by the colours it was done in */
let key = '';
const done = new Map();          /* id -> blob URL for the current key */
const urls = [];                 /* every blob URL made, so they can be freed */

function load(src) {
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i); i.onerror = no;
    i.src = src;
  });
}

async function recolorOne(id, accent, neon) {
  /* Three things move, not one. HUE says which colour it is. SATURATION
     says how much colour: without it a White glass target would come out
     fully saturated, because rotating a hue says nothing about how far to
     push it, and the six are all near their gamut edge so it changes them
     barely at all. LIGHTNESS says how dark: without it Electric black
     would come out a pale blue-grey, which is the one thing it is not. */
  const A = toOklch(accent), N = toOklch(neon);
  const accentH = A.H, neonH = N.H;
  const accentSat = colorway(accent).sat, neonSat = colorway(neon).sat;
  const accentK = Math.max(A.L, FLOOR_L) / SRC_GREEN_L;
  const neonK = Math.max(N.L, FLOOR_L) / SRC_MAGENTA_L;
  /* The 256 is used at both densities rather than recolouring the 128 as
     well: it halves the work, it is already in the cache, and a 256 drawn
     at 128 is sharper than the 128 was. */
  const im = await load(`images/modes/${id}-256.png`);
  const cv = document.createElement('canvas');
  cv.width = im.width; cv.height = im.height;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(im, 0, 0);
  const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;                       /* fully clear */
    const hex = '#' + ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).padStart(6, '0');
    const { L, C, H } = toOklch(hex);
    if (C < ACHROMATIC) continue;                     /* a tube core: leave it white */
    const toGreen = arc(H, SRC_GREEN) <= arc(H, SRC_MAGENTA);
    const H2 = toGreen ? accentH : neonH;
    const L2 = Math.min(1, L * (toGreen ? accentK : neonK));
    /* Chroma carries over as a FRACTION of the gamut, read at the pixel's
       NEW lightness, then scaled by how saturated the target itself is. */
    const was = edgeAt(toGreen ? SRC_GREEN : SRC_MAGENTA, L);
    const now = edgeAt(H2, L2);
    const C2 = was > 0 ? Math.min(C / was, 1) * now * (toGreen ? accentSat : neonSat) : 0;
    const out = toHex({ L: L2, C: C2, H: H2 });
    d[i] = parseInt(out.slice(1, 3), 16);
    d[i + 1] = parseInt(out.slice(3, 5), 16);
    d[i + 2] = parseInt(out.slice(5, 7), 16);
  }
  cx.putImageData(img, 0, 0);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urls.push(url);
  return url;
}

/* What an <img> should point at right now: the recoloured glyph once it is
   ready, the original until then. Never blocks a render. */
export function modeIconSrc(id) {
  return done.get(id) || `images/modes/${id}-256.png`;
}

/* Called from theme.js whenever the colours change. Fire and forget: it
   swaps the src of any icon already on screen as each one finishes, so a
   sheet that is open updates under the finger. */
export function recolorModeIcons(accent, neon) {
  const k = `${accent}|${neon}`;
  if (k === key) return;
  key = k;
  done.clear();
  while (urls.length) URL.revokeObjectURL(urls.pop());

  /* One at a time rather than all 14 at once: the whole set is under a
     second and this keeps the main thread free between glyphs, so opening
     the type sheet mid-recolour still feels immediate. */
  (async () => {
    for (const id of MODE_IDS) {
      if (key !== k) return;                          /* colours changed again */
      try {
        const url = await recolorOne(id, accent, neon);
        if (key !== k || !url) continue;
        done.set(id, url);
        document.querySelectorAll(`img[data-mode-icon="${id}"]`).forEach(el => {
          el.removeAttribute('srcset');
          el.src = url;
        });
      } catch (e) { /* one glyph failing leaves the original in place */ }
      await new Promise(r => setTimeout(r, 0));
    }
  })();
}
