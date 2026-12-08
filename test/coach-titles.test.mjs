/* ============================================================
   THE BLOCK TITLE THAT CANNOT GO STALE.

   Run:  node test/coach-titles.test.mjs

   WHY THIS EXISTS. Partner's Day 1 shipped with four of its five station
   titles naming a movement that was no longer in the station. "A - Push-
   Ups + Lat Pulldown" held an overhead press. The titles were written
   once and the movements were swapped afterwards, and the title is the
   line the client reads before he starts.

   The fix made the title a derived field: a block nobody has named is
   titled from what is in it, after every edit. The risk the fix carries
   is the opposite one - overwriting a title a coach wrote on purpose -
   so the half of this file that matters most is the classifier, which
   decides which of the two a title is.

   It runs the real functions out of coach.html against the real
   catalog, so it fails if the shipped code moves.
   ============================================================ */
import fs from 'fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const h = fs.readFileSync(join(ROOT, 'coach.html'), 'utf8');

const start = h.indexOf('const NB_NAME_MAX');
const endMark = 'function nbRetitleAt(bi){';
const end = h.indexOf(endMark);
if (start < 0 || end < 0) throw new Error('could not find the title block');
const src = h.slice(start, end);

const cat = JSON.parse(fs.readFileSync(join(ROOT, 'spine', 'catalog.json'), 'utf8')).movements;
const MOVES = Object.entries(cat).map(([id, m]) => ({ id, n: m.name }));
const byId = new Map(MOVES.map(m => [m.id, m]));
const MV = id => byId.get(id) || { id, n: id };

const api = new Function('MOVES', 'MV', src + `
  return { nbAutoName, nbTitleSplit, nbPieceNames, nbNameIsList, nbRetitle, nbShortName };
`)(MOVES, MV);

let fails = 0;
const t = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log((ok ? ' ok  ' : 'FAIL ') + label + (ok ? '' : `\n        got  ${JSON.stringify(got)}\n        want ${JSON.stringify(want)}`));
};

console.log('\n--- nbAutoName wording');
const items = ids => ids.map(ex => ({ ex }));
t('one', api.nbAutoName(items(['overhead_press'])), 'Overhead Press');
t('the bracket the database needs and a title does not',
  api.nbAutoName(items(['assisted_dip', 'reverse_fly'])), 'Assisted Dip + Reverse Fly');
t('two', api.nbAutoName(items(['overhead_press', 'lat_pulldown'])), 'Overhead Press + Lat Pulldown');
t('three short', api.nbAutoName(items(['pushup', 'dead_hang', 'superman'])), 'Push-ups + Dead Hang + Superman');
t('three long names still fit once the brackets go',
  api.nbAutoName(items(['box_squat', 'reverse_fly', 'back_extension_45'])),
  'Bench Squat + Reverse Fly + 45-Degree Back Extension');
t('past the line it falls back to a count',
  api.nbAutoName(items(['back_extension_45', 'reverse_fly', 'seated_cable_row'])),
  '45-Degree Back Extension + Reverse Fly + 1 more');
t('five', api.nbAutoName(items(['pushup', 'dead_hang', 'prone_ytw', 'mountain_climber', 'glute_bridge'])),
  'Push-ups + Dead Hang + Prone Y-T-W Raise + 2 more');
t('none', api.nbAutoName([]), '');

console.log('\n--- prefix split');
t('letter', api.nbTitleSplit('A · Push-Ups + Lat Pulldown'), ['A · ', 'Push-Ups + Lat Pulldown']);
t('role + letter', api.nbTitleSplit('Warm-up A · Loosen up'), ['Warm-up A · ', 'Loosen up']);
t('word prefix', api.nbTitleSplit('Finisher · Kettlebell Swings'), ['Finisher · ', 'Kettlebell Swings']);
t('no prefix', api.nbTitleSplit('Full Body Circuit'), ['', 'Full Body Circuit']);
t('hyphen inside a word is not a separator', api.nbTitleSplit('Warm-up B'), ['', 'Warm-up B']);

console.log('\n--- which titles are machine lists (must be true) and which are a coach\'s (false)');
const list = [
  ['A · Push-Ups + Lat Pulldown', true],
  ['B · Bench Squat + Cable Row', true],
  ['C · Dip + RDL + Lateral Raise', true],
  ['D · Reverse Fly + Curl', true],
  ['Finisher · Kettlebell Swings', true],
  ['A · Overhead Press + Lat Pulldown', true],
  ['Warm-up A · Loosen up', false],
  ['Warm-up A · Circuit', false],
  ['Warm-up B · Sequence 1', false],
  ['Full Body Circuit', false],
  ['Core', false],
  ['Hips and Lower Back Flow', false],
  ['Shoulders and Back Flow', false],
  ['Finisher · Core Circuit', false],
  ['Knee armour', false],
  ['Iso Burner', false],
  ['B · Weighted Dip + Weighted Chin', true],
];
for (const [name, want] of list) t(`${want ? 'list  ' : 'coach '} ${name}`, api.nbNameIsList(name), want);

console.log('\n--- nbRetitle on Partner\'s real blocks');
const blocks = [
  { name: 'A · Push-Ups + Lat Pulldown', items: items(['overhead_press', 'lat_pulldown']),
    want: 'A · Overhead Press + Lat Pulldown' },
  { name: 'B · Bench Squat + Cable Row', items: items(['box_squat', 'back_extension_45']),
    want: 'B · Bench Squat + 45-Degree Back Extension' },
  { name: 'C · Dip + RDL + Lateral Raise', items: items(['assisted_dip', 'seated_cable_row', 'lateral_raise']),
    want: 'C · Assisted Dip + Seated Cable Row + Lateral Raise' },
  { name: 'D · Reverse Fly + Curl', items: items(['bench_press', 'reverse_fly']),
    want: 'D · Bench Press + Reverse Fly' },
  { name: 'Finisher · Kettlebell Swings', items: items(['kb_swing', 'goblet_squat']),
    want: 'Finisher · Kettlebell Swing + Goblet Squat' },
  { name: 'Warm-up A · Loosen up', items: items(['arm_circles', 'down_dog_up_dog', 'hip_90_90']),
    want: 'Warm-up A · Loosen up' },
  { name: 'Full Body Circuit', items: items(['db_rdl', 'db_shoulder_press']),
    want: 'Full Body Circuit' },
  { name: 'Core', items: items(['dead_bug', 'side_plank']), want: 'Core' },
];
for (const b of blocks) {
  const want = b.want;
  api.nbRetitle(b);
  t(`retitle -> ${want}`, b.name, want);
}

console.log('\n--- the flag');
{
  const b = { name: 'Knee armour', items: items(['pushup']) };
  api.nbRetitle(b);
  t('a coach title is locked after the first look', [b.name, b.nm], ['Knee armour', 1]);
  b.items.push({ ex: 'dead_hang' });
  api.nbRetitle(b);
  t('and stays locked on the next edit', b.name, 'Knee armour');
}
{
  const b = { name: '', items: items(['pushup', 'dead_hang']) };
  api.nbRetitle(b);
  t('an unnamed block gets a name, and no lock', [b.name, b.nm || null], ['Push-ups + Dead Hang', null]);
}
{
  const b = { name: 'A · Push-Up', items: [] };
  api.nbRetitle(b);
  t('an empty block keeps its name rather than losing it', b.name, 'A · Push-Up');
}
{
  const b = { name: 'A · Push-ups', items: items(['pushup']) };
  t('no change reports false', api.nbRetitle(b), false);
}

/* ============================================================
   WHAT THE QA RUN FOUND, AND MUST NOT FIND AGAIN.

   Six of these were graded major. All six were at the edges of the rules
   rather than in the middle of them, which is the only reason the feature
   shipped looking sound: the common path works, and the uncommon paths
   were where a coach's words got overwritten or a block went missing.
   ============================================================ */

console.log('\n--- a lone gym word is a heading, not a list of one');
for(const name of ['Hold', 'Hang', 'Carry', 'Hollow', 'Grip', 'Front Lever',
                   'B · Row', 'Push', 'Pull', 'Legs', 'Squat', 'Press', 'Abs',
                   'Plank', 'Rows', 'Curls', 'Holds', 'Bench', 'Chest'])
  t(`coach  ${name}`, api.nbNameIsList(name), false);
t('and the abbreviated list it was protecting is still a list',
  api.nbNameIsList('C · Dip + RDL + Lateral Raise'), true);
t('a lone piece that IS the whole name is still a list',
  api.nbNameIsList('A · Back Squat'), true);
t('plurals and the bracket do not save it',
  api.nbNameIsList('Push-Ups'), true);

console.log('\n--- a name that is only its letter belongs to nobody');
t('the split hands back the whole prefix', api.nbTitleSplit('A · '), ['A · ', '']);
t('and a prefix with words after it still splits the same',
  api.nbTitleSplit('Warm-up A · Loosen up'), ['Warm-up A · ', 'Loosen up']);
{
  const b = { name: 'A · ', items: items(['bulgarian_split', 'romanian_deadlift', 'goblet_squat']) };
  api.nbRetitle(b);
  t('"A · " fills in instead of freezing as a bare letter',
    [b.name, b.nm || null],
    ['A · Bulgarian Split Squat + Romanian Deadlift + 1 more', null]);
}
{
  const b = { name: 'Finisher · ', items: items(['kb_swing']) };
  api.nbRetitle(b);
  t('so does "Finisher · "', b.name, 'Finisher · Kettlebell Swing');
}
{
  const b = { name: '   ', items: items(['pushup']) };
  api.nbRetitle(b);
  t('and so does a field holding nothing but spaces',
    [b.name, b.nm || null], ['Push-ups', null]);
}

console.log('\n--- the same movement twice is named once');
t('two suitcase carries',
  api.nbAutoName(items(['suitcase_carry', 'suitcase_carry'])), 'Suitcase Carry');
t('and the duplicate does not inflate the count',
  api.nbAutoName(items(['horse_stance', 'side_plank', 'side_plank'])),
  'Horse Stance + Side Plank');

console.log('\n--- the library, measured');
{
  const fs2 = fs, p2 = join(ROOT, 'spine', 'programs');
  let lists = 0, kept = 0, protectedOnes = [];
  for(const f of fs2.readdirSync(p2).filter(x => x.endsWith('.json'))){
    const p = JSON.parse(fs2.readFileSync(join(p2, f), 'utf8'));
    for(const d of Object.values(p.days || {}))
      for(const b of (d.blocks || [])){
        if(!b.name) continue;
        if(api.nbNameIsList(b.name)) lists++;
        else { kept++; if(!b.name.includes('+') && !/\s[·–—-]\s/.test(b.name)) protectedOnes.push(b.name); }
      }
  }
  t('no one-word title in the shipped library is read as a list',
    protectedOnes.filter(n => api.nbNameIsList(n)), []);
  console.log(`      (${lists} titles read as generated, ${kept} left to the coach)`);
}

console.log(fails ? `\n${fails} FAILING` : '\nall green');
process.exit(fails ? 1 : 0);
