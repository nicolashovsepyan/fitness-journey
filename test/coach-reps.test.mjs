/* ============================================================
   THE REP TARGET: ITS RANGE, ITS MAX, AND WHAT THE CLOCK PAYS.

   Run:  node test/coach-reps.test.mjs

   WHY THIS EXISTS. A single rep number is a lie a coach does not mean -
   eight reps is eight to ten - and the span is not constant: two reps of
   room on a set of eight is the same decision as five on a set of twenty.
   Nicolas asked for the ladder in those words: "2,4,6,8,10 should add a
   spread of 2 so 8 becomes 8-10. at 12 you should go 12 to 15 and then we
   jump to 20-25."

   The half of this file that matters most is the part that proves a range
   the COACH typed is left alone. Rebuilding every range on every nudge
   would throw away his judgement, which is the whole reason the field is
   a range in the first place.

   It runs the real functions out of coach.html, so it fails if the
   shipped code moves.
   ============================================================ */
import fs from 'fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const h = fs.readFileSync(join(ROOT, 'coach.html'), 'utf8');

/* ---- lift the functions under test straight out of the page ---- */
const grab = (from, to, what) => {
  const a = h.indexOf(from), b = h.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('could not find ' + what);
  return h.slice(a, b);
};
const src = [
  grab('const NB_SPREAD =', 'function nbWork(it){', 'the parser and the spread'),
  grab('function nbApplyVal(p, v){', 'function nbSetExact(', 'the appliers'),
  grab('function nbWork(it){', 'function nbGroups(b){', 'nbWork and the join helpers'),
  grab('function nbGroups(b){', 'const NB_DEF =', 'nbGroups'),
].join('\n');

const cat = JSON.parse(fs.readFileSync(join(ROOT, 'spine', 'catalog.json'), 'utf8')).movements;
const MV = id => {
  const m = cat[id] || {};
  return { id, n: m.name || id, spr: m.secPerRep || null, meas: m.measure || 'reps' };
};
const api = new Function('MV', src + `
  return { nbParse, nbFmt, nbApplyVal, nbExactVal, nbMaxVal, nbWork, nbGroups,
           nbJoinTail, NB_SPREAD, NB_REP_RUNGS, NB_MAX_REPS };
`)(MV);

let fails = 0;
const t = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log((ok ? ' ok  ' : 'FAIL ') + label +
    (ok ? '' : `\n        got  ${JSON.stringify(got)}\n        want ${JSON.stringify(want)}`));
};
const group = g => console.log('\n' + g);

/* set the reps on a prescription, the way both the box and the sheet do */
const setReps = (pres, v) => api.nbFmt(api.nbApplyVal(api.nbParse(pres), v));

group('the ladder Nicolas asked for');
for (const [n, want] of [[2, '2-4'], [4, '4-6'], [6, '6-8'], [8, '8-10'], [10, '10-12'],
                         [12, '12-15'], [15, '15-20'], [20, '20-25'], [25, '25-30']])
  t(`${n} reps reads ${want}`, setReps('3 × 8', n), `3 × ${want}`);

group('the odd numbers he did not name follow the same rule');
t('5', setReps('3 × 8', 5), '3 × 5-7');
t('9', setReps('3 × 8', 9), '3 × 9-11');
t('13', setReps('3 × 8', 13), '3 × 13-16');
t('18', setReps('3 × 8', 18), '3 × 18-23');

group('a bare number on a row that never stated a set count stays bare');
t('8 on "6"', setReps('6', 8), '8-10');
t('12 on "10-12"', setReps('10-12', 12), '12-15');

group('a range the coach typed is his, and only moves');
t('8-20 nudged to 9 keeps its span', setReps('3 × 8-20', 9), '3 × 9-21');
t('10-11 nudged to 12 keeps its span', setReps('3 × 10-11', 12), '3 × 12-13');
t('but a span this code wrote is rebuilt', setReps('3 × 10-12', 20), '3 × 20-25');

group('seconds are not reps');
t('a 30s hold does not grow a range', setReps('3 × 30s', 40), '3 × 40s');
t('a span on a hold still moves', setReps('3 × 30-40s', 40), '3 × 40-50s');

group('the side words and the cue survive');
t('each side', setReps('2 × 5 each side', 8), '2 × 8-10 each side');
t('a cue', setReps('3 × 6 · tempo 3-1-1', 8), '3 × 8-10 · tempo 3-1-1');

group('exactly this many, the way out');
t('clears the range', api.nbFmt(api.nbExactVal(api.nbParse('3 × 8-10'))), '3 × 8');

group('max');
t('reads "3 × max"', api.nbParse('3 × max').sets, 3);
t('and knows it is one', api.nbParse('3 × max').max, true);
t('a bare "max" is one set', [api.nbParse('max').sets, api.nbParse('max').told], [1, false]);
t('writes back unchanged', api.nbFmt(api.nbParse('3 × max')), '3 × max');
t('a bare one writes back bare', api.nbFmt(api.nbParse('max')), 'max');
t('turning a target into max', api.nbFmt(api.nbMaxVal(api.nbParse('3 × 8-10'))), '3 × max');
t('and back again', setReps('3 × max', 8), '3 × 8-10');
t('"maximum" is not max', api.nbParse('3 × maximum').max, undefined);

group('what the clock pays for a max set');
t('ten reps worth, not nothing', api.nbWork({ ex: 'pushup', pres: '3 × max' }),
  api.NB_MAX_REPS * (MV('pushup').spr || 3));
t('and it is a number, not NaN', Number.isFinite(api.nbWork({ ex: 'pushup', pres: 'max' })), true);
t('a range costs its low end', api.nbWork({ ex: 'pushup', pres: '3 × 8-10' }),
  8 * (MV('pushup').spr || 3));

group('a movement added to a joined block joins it');
{
  const b = { items: [{ ex: 'kb_swing', sg: 6 }, { ex: 'goblet_squat', sg: 6 }, { ex: 'suitcase_carry' }] };
  api.nbJoinTail(b);
  t('the new row takes the group', b.items[2].sg, 6);
  t('and the block is one run', api.nbGroups(b).map(g => g.idx), [[0, 1, 2]]);
}
{
  const b = { items: [{ ex: 'bench_press' }, { ex: 'pushup' }] };
  api.nbJoinTail(b);
  t('a block of straight sets stays straight', b.items[1].sg, undefined);
}
{
  const b = { items: [{ ex: 'bench_press' }] };
  api.nbJoinTail(b);
  t('one movement alone is untouched', b.items[0].sg, undefined);
}
{
  /* the shape Partner's station A was left in: a foreign group id */
  const b = { items: [{ ex: 'overhead_press', sg: 3 }, { ex: 'lat_pulldown', sg: 3 },
                      { ex: 'reverse_fly', sg: 4 }] };
  t('a foreign id reads as a group of one', api.nbGroups(b).map(g => g.idx), [[0, 1], [2]]);
}

group('the rungs');
t('are the ones he writes', api.NB_REP_RUNGS, [2, 4, 6, 8, 10, 12, 15, 20, 25, 30]);
t('and every one of them spreads', api.NB_REP_RUNGS.map(r => `${r}-${r + api.NB_SPREAD(r)}`),
  ['2-4', '4-6', '6-8', '8-10', '10-12', '12-15', '15-20', '20-25', '25-30', '30-35']);

console.log(fails ? `\n${fails} FAILING` : '\nall green');
process.exit(fails ? 1 : 0);
