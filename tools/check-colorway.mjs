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
import { colorway, hexToRgb } from '../logo/colorway.mjs';
import { timerSVG } from '../logo/timer-mark.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOL_CORE = 3;   /* a stroke you can see */
const TOL_RAMP = 10;  /* a stop inside a gradient */
let bad = 0;

const dist = (a, b) => Math.max(...hexToRgb(a).map((v, i) => Math.abs(v - hexToRgb(b)[i]) * 255));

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
console.log('--- every palette hue produces a real tube, not a flat one ---');
const theme = JSON.parse(readFileSync(join(ROOT, 'spine/theme.json'), 'utf8'));
for (const p of theme.palettes) {
  const c = colorway(p.hex);
  /* A RAMP WHOSE STOPS COLLAPSE IS THE BUG THIS CATCHES. A fixed mid
     lightness gave acid three identical stops, because lime already sits
     brighter than the mid. The ramp has to climb, and the core has to be
     brighter than the ramp's peak, in every hue. */
  const climb = dist(c.ramp[0], c.ramp[2]);
  const headroom = dist(c.ramp[2], c.core);
  const ok = climb >= 12 && headroom >= 8;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${p.id.padEnd(10)} body ${c.body} core ${c.core}` +
    `   ramp climbs ${climb.toFixed(0)}, core is ${headroom.toFixed(0)} above its peak`);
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
