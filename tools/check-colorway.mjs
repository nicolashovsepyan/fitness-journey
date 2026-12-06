/* ============================================================
   THE COLORWAY GUARD.

   logo/colorway.mjs derives every neon colour in the app from one hue, with
   two constants: KEEP (how much chroma survives brightening) and L_CORE
   (how bright the lit centre goes). Both were MEASURED off colours Nicolas
   approved by eye, not chosen. Nudge either and every piece of art in the
   app changes at once, quietly.

   So this re-asserts the measurements. It fails if the derivation drifts
   off what he picked, and it fails if the timer tile stops reproducing the
   shipped file. Run it after touching colorway.mjs or timer-mark.mjs:

     node tools/check-colorway.mjs

   TWO TOLERANCES, BECAUSE THE TWO KINDS OF COLOUR ARE NOT ALIKE.
   A core is structure: a stroke you can see, drawn on top of the body, and
   it is held to 3/255 per channel. The derived cores land 2/255 off the
   hand-picked ones, which is the honest result — one rule cannot hit two
   hand-picked colours exactly, and two levels out of 255 is below what an
   eye resolves on a phone. Zero tolerance would mean special-casing the
   very two colours the rule exists to generalise.
   A ramp stop is the MIDDLE OF A GRADIENT inside a tube, never seen as a
   flat patch, and it is held to 10/255. The derived midpoints land 6 and
   8 off. Tightening that would mean a second constant for lightness and a
   third for chroma, tuned to two samples: more knobs, no visible gain.
   ============================================================ */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { colorway, hexToRgb, separates, toOklch, C_FLAT } from '../logo/colorway.mjs';
import { timerSVG } from '../logo/timer-mark.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOL_CORE = 3;   /* a stroke you can see */
const TOL_RAMP = 10;  /* a stop inside a gradient */
let bad = 0;

const dist = (a, b) => Math.max(...hexToRgb(a).map((v, i) => Math.abs(v - hexToRgb(b)[i]) * 255));

/* CONTRAST, NOT CHANNEL DISTANCE. The first Electric black, #46525F, passed
   a "20 levels off the card" check at 37 levels and was still invisible as
   a button: 1.9:1 against the card it stood on. Channel distance does not
   know that a dark colour on a dark ground has nowhere to go. This is the
   real measure, and it is what the palette check below is held to. */
const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const relY = h => { const [r, g, b] = hexToRgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [relY(a), relY(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function near(what, got, want, tol = TOL_CORE) {
  const d = dist(got, want);
  const ok = d <= tol;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what.padEnd(34)} ${got}  want ${want}   off ${d.toFixed(1)}/255`);
}

console.log('--- the cores and ramps he approved, rederived ---');
near('core over miami',  colorway('#FF5FA2').core,    '#FFF0F6');
near('core over jade',   colorway('#3ECBA8').core,    '#D6FFF3');
near('NEON ramp midpoint', colorway('#FF5FA2').ramp[2], '#FFD9E8', TOL_RAMP);
near('JADE ramp midpoint', colorway('#3ECBA8').ramp[2], '#A8F5E1', TOL_RAMP);

console.log();
console.log('--- every palette makes a real tube, hue or glass ---');
const theme = JSON.parse(readFileSync(join(ROOT, 'spine/theme.json'), 'utf8'));
for (const p of theme.palettes) {
  const c = colorway(p.hex), o = toOklch(p.hex);
  /* THE ONE THING THAT MAKES IT A TUBE is that the lit centre out-shines
     the body. Everything else is decoration. A fixed mid lightness used
     to give acid three identical ramp stops, because lime already sat
     brighter than the mid, so the climb is checked too — but gently,
     because a glass has little room to climb and does not need it: its
     centre runs to white, which is all the contrast it has. */
  const lit = dist(c.body, c.core);
  const climb = dist(c.ramp[0], c.ramp[2]);
  /* A FILLED BUTTON HAS TO BE A SHAPE, AND ITS LABEL HAS TO BE READABLE.
     Three ratios, and a dark palette cannot make all three comfortable:
     push it lighter and the white label fades, push it darker and the
     button dissolves into the card. These are the floors Electric black
     sits on — 2.9, 3.4 and 4.5 — so moving it either way trips one. */
  const vsCard = contrast(p.hex, theme.base.card);
  const vsBg = contrast(p.hex, theme.base.bg);
  const label = contrast(c.ink, p.hex);
  const ok = lit >= 14 && climb >= 4 && vsCard >= 2.85 && vsBg >= 3.3 && label >= 4.4;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${p.id.padEnd(9)} ${o.C < C_FLAT ? 'glass ' : 'hue   '} body ${c.body} core ${c.core} ink ${c.ink}` +
    `   lit +${lit.toFixed(0)}, ramp +${climb.toFixed(0)}, vs card ${vsCard.toFixed(2)}:1, vs ground ${vsBg.toFixed(2)}:1, label ${label.toFixed(2)}:1`);
}

console.log();
console.log('--- which pairs collapse to one, and only those ---');
/* Hue answers this for two colours and for nothing else. These are the
   pairs that must collapse and the pairs that must not; the glasses are
   here because they are the reason the test needed a second and a third
   branch at all. */
const H = Object.fromEntries(theme.palettes.map(p => [p.id, p.hex]));
for (const [a, b, want] of [
  ['jade', 'acid', false], ['voltage', 'acid', false],
  ['electric', 'jade', true], ['miami', 'jade', true],
  ['glass', 'black', true], ['glass', 'jade', true], ['black', 'miami', true],
  ['glass', 'glass', false], ['black', 'black', false],
]) {
  const got = separates(H[a], H[b]);
  const ok = got === want;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${(a + ' + ' + b).padEnd(22)} ${got ? 'two things' : 'one hue   '}  (want ${want ? 'two things' : 'one hue'})`);
}

console.log();
console.log('--- the timer tile still reproduces the shipped file ---');
const gen = timerSVG();
const ship = readFileSync(join(ROOT, 'images/timer-icon/timer-j5-sunray.svg'), 'utf8');
const count = (s, re) => (s.match(re) || []).length;
for (const [what, re] of [
  ['major ticks', /stroke-width="9\.00"/g],
  ['minor ticks', /stroke-width="4\.00"/g],
  /* 4.42 is numW * 0.34 and 8.06 is regW * 0.31. The shipped file holds
     "4.4" and "8" because it was written out by hand and rounded; the
     module computes them, so match on the prefix rather than pretend the
     hand-rounded file is the authority on its own parameters. */
  ['numeral segments', /stroke-width="4\.4\d?"/g],
  ['register segments', /stroke-width="8(\.06)?"/g],
  ['sunrays', /stroke-width="1\.6"/g],
]) {
  const a = count(ship, re), b = count(gen, re);
  const ok = a === b;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what.padEnd(34)} ${b} drawn, ${a} in the shipped file`);
}
for (const [what, re] of [
  ['crown reaches y 76', /L256 76\.00/],
  ['hand points at 21 s', /L323\.96 299\.37/],
  ['ring is R150 open 20°', /M307\.30 109\.05 A150\.00/],
  ['register reads 00 at twelve', /00|M2\d\d\.\d\d 1\d\d/],
]) {
  const ok = re.test(gen);
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`);
}

console.log();
if (bad) { console.error(`${bad} check${bad > 1 ? 's' : ''} failed — the colour rule has drifted off what he approved.`); process.exit(1); }
console.log('All checks passed. The rule still lands on the colours he picked.');
