/* ============================================================
   COLORWAY — a whole neon tube from one hue.

   WHY THIS EXISTS. Every piece of art in the app had jade and miami baked
   into it as hex: logo/mark.mjs, logo/equipment.mjs, the timer tile in
   images/timer-icon/. So the dashboard could change the app's colour and
   the artwork stayed pink and green. This derives the rest of the tube from
   whichever of the six palette colours is in the slot, so the art follows.

   WHY NOT JUST SWAP THE HEX. A neon tube is not one colour. It is a body
   that blows out to near-white at the lit centre and keeps its colour only
   in the halo, plus a gradient along its length. Recolour only the body and
   it stops reading as neon: the core stays pink while the tube turns cyan.
   The core and the ramp have to come with it.

   HOW THE RULE WAS FOUND, NOT INVENTED. Nicolas approved two cores by eye
   over months of rounds — #FFF0F6 over miami, #D6FFF3 over jade — and two
   five-stop ramps (NEON and JADE in mark.mjs). Measured in OKLCH, both
   cores sit at the SAME lightness, L 0.968, with the hue kept. They differ
   in chroma only because sRGB cannot hold as much chroma in pink at that
   lightness as it can in green. So:

     tint(L) = OKLCH( L,  min(bodyC * 0.75,  0.95 * gamut edge at L,H),  H )

   One rule, one knob. Read it as physics: brightening the tube keeps three
   quarters of its colour, or as much as the screen can carry, whichever is
   less. Checked against what he approved:

     core  miami  #FFF0F4  vs approved #FFF0F6     2/255 on one channel
     core  jade   #D6FFF1  vs approved #D6FFF3     2/255 on one channel
     ramp  miami  within 3% of NEON's chroma at every stop
     ramp  jade   within 9% of JADE's

   That is the quality argument. The engine is not a new look; it rederives
   the look already signed off, and the other four hues come out of the same
   rule rather than out of guesswork.

   CHANGING THE 0.75 OR THE 0.968 CHANGES EVERY PIECE OF ART AT ONCE.
   Run tools/check-colorway.mjs after touching either: it re-asserts the
   four lines above and fails if the derivation drifts off what he picked.

   Runs in the browser and in node: no imports, plain ESM.
   ============================================================ */

/* ---- sRGB <-> OKLCH ------------------------------------------------- */
const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const srgb = v => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));

export function hexToRgb(h) {
  h = String(h).replace('#', '');
  if (h.length === 3) h = h.replace(/./g, c => c + c);
  const n = parseInt(h, 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}
export const rgbToHex = c => '#' + c.map(v => byte(v).toString(16).padStart(2, '0')).join('').toUpperCase();

export function toOklch(hex) {
  const [r, g, b] = hexToRgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return { L, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}

export function toHex({ L, C, H }) {
  const h = H * Math.PI / 180, A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
  return rgbToHex([
    srgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    srgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    srgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
  ]);
}

/* The most chroma sRGB can still hold at this lightness and hue. Found by
   bisection on the round trip, because toHex() clamps silently: a colour
   that fell outside comes back with its chroma cut, and that cut is the
   only signal there is. */
export function gamutC(L, H) {
  const fits = C => {
    const b = toOklch(toHex({ L, C, H }));
    return Math.abs(b.C - C) < 0.0015 && Math.abs(b.L - L) < 0.0015;
  };
  let lo = 0, hi = 0.45;
  for (let i = 0; i < 36; i++) { const m = (lo + hi) / 2; fits(m) ? lo = m : hi = m; }
  return lo;
}

/* ---- the one rule --------------------------------------------------- */
export const KEEP = 0.75;    /* chroma kept when the tube brightens */
export const EDGE = 0.95;    /* how close to the gamut edge it is allowed */
export const L_CORE = 0.968; /* the lit centre, measured off both approved cores */
export const LIFT = 0.70;    /* how much of the headroom above the body the ramp climbs */

/* THE RAMP'S BRIGHTEST POINT IS RELATIVE, NOT A FIXED LIGHTNESS. The first
   cut pinned it at L 0.918, which is the figure both approved ramps happen
   to peak at; but miami sits at L 0.711 and acid at 0.931. A fixed 0.918
   left voltage barely brightening and gave acid three identical stops,
   because the "bright" end was darker than the tube. So the ramp climbs a
   fraction of whatever headroom the body has, and never past the core:
   a lime tube is already nearly white and has little room to blow out,
   which is true of real lime neon too. LIFT 0.70 lands miami's peak on
   L 0.913 and jade's on 0.928, against the 0.921 and 0.914 he approved. */
export const midL = L => Math.min(L + (1 - L) * LIFT, L_CORE - 0.02);

/* A brighter version of one colour, at lightness L, with the hue kept. */
export function tint(hex, L) {
  const { C, H } = toOklch(hex);
  return toHex({ L, C: Math.min(C * KEEP, EDGE * gamutC(L, H)), H });
}

/* A darker version: for the dial's shade and the under-glow. Chroma comes
   down with the lightness, or a dark tube reads as a dirty smear. */
export function shade(hex, mul = 0.42) {
  const { L, C, H } = toOklch(hex);
  return toHex({ L: L * mul, C: C * 0.55, H });
}

export const rgba = (hex, a) => {
  const c = hexToRgb(hex).map(byte);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};

/* ---- what the art asks for ------------------------------------------ */
/* ONE HUE IN, EVERY PART OF A TUBE OUT. Every generator takes this object
   instead of reaching for a hex, so there is one place the look lives.

     body   the tube itself
     core   the lit centre, drawn as a thinner stroke on top of the body
     ramp   five stops along the tube's length, for the gradient
     glow   the halo, the body colour at low alpha
     deep   the shade under it, and the dial's own gradient
     ink    what to put ON the colour and still read: these six are all
            light enough that the dark ground wins every time, but a
            seventh one day might not, so it is derived, not assumed. */
export function colorway(hex) {
  const { L } = toOklch(hex);
  return {
    body: hex,
    core: tint(hex, L_CORE),
    ramp: (m => [hex, tint(hex, (L + m) / 2), tint(hex, m), tint(hex, (L + m) / 2), hex])(midL(L)),
    glow: a => rgba(hex, a),
    deep: shade(hex),
    ink: L > 0.62 ? '#0B0F14' : '#ECEFF3',
  };
}

/* The six the dashboard offers, by palette id, straight out of
   spine/theme.json so there is not a second list to keep in step. */
export function colorways(palettes) {
  const out = {};
  for (const p of palettes) out[p.id] = colorway(p.hex);
  return out;
}

/* ---- two slots at once ---------------------------------------------- */
/* HOW FAR APART TWO HUES HAVE TO BE TO READ AS TWO THINGS. Measured across
   the six palette colours: 13 of the 15 pairs sit 48° or more apart in
   OKLCH and separate cleanly. Two do not — jade with acid at 44° and
   voltage with acid at 31° — and in those the hand and the ring turn into
   one green smear, because hue is the only thing telling them apart.
   45° is the line that falls between the two groups. */
export const MIN_HUE_GAP = 45;

export function hueGap(a, b) {
  const d = Math.abs(toOklch(a).H - toOklch(b).H) % 360;
  return Math.min(d, 360 - d);
}

/* THE COLLIDING CASE GOES MONOCHROME RATHER THAN GETTING CORRECTED.
   Nudging one of the two hues apart would mean showing Nicolas a colour he
   did not choose, which is worse than showing him one colour twice. Drawn
   in a single hue the tile still reads: the hand is thicker than the ring
   and carries a near-white core, so brightness and weight separate them
   where hue no longer can. It is quieter, not broken.

   Returns the two colorways the art should use, and says which it did. */
export function pair(neon, accent) {
  const together = hueGap(neon, accent) < MIN_HUE_GAP;
  return {
    neon: colorway(neon),
    accent: colorway(together ? neon : accent),
    mono: together,
  };
}
