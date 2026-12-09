/* ============================================================
   WHAT THE RIBBON SAYS A BLOCK DOES.

   Run:  node test/coach-ribbon.test.mjs

   WHY THIS EXISTS. The folded banner is the only view of a block, so the
   one line it prints is the whole answer to "what is this". It used to
   print "superset · 3 rounds" in the dimmest ink in the system and nothing
   at all about the rest, which is the number that decides whether a
   superset is strength or conditioning.

   Three chips now, and every one of them is derived - so every one of
   them can be wrong in a way nobody would notice by looking. The risks
   are exactly these:

     1. INVENTING A ROUND COUNT. nbParse defaults `sets` to 1 for a row
        that never stated one, and `told` is the flag that records the
        difference. A chip reading "1 set" over a block whose rows carry
        bare reps would be the console asserting something the coach
        never wrote - the same defect nbFmt was fixed for.

     2. ONE NUMBER OVER TWO DIFFERENT GROUPS. A Sets block holds one
        group per join. Printing the first group's rounds, or the largest,
        is a lie about the other one.

     3. CALLING A JOIN SOMETHING IT IS NOT. Two movements back to back is
        a superset, three is a circuit, none is straight sets, and the
        count comes off nbGroups rather than off the block's type - which
        is the whole reason Superset and Circuit stopped being modes.

     4. THE MOBILITY CHIP MISSING THE WARM-UP MOVEMENTS. The 8 whose job
        is warming something up are filed under the pattern they train,
        not under mobility, so nothing that reads only `pattern` finds
        them. The CORRECTION: a word search over the picker's haystack
        does find all of them, because NB_SYN.mobility carries
        'joint-prep' and nbHay includes `role`. Measured on the shipped
        catalog the two sets are identical. The predicate still earns its
        keep - it makes the chip independent of the synonym list, and it
        is what the chip actually calls - but it is not rescuing 8
        movements from invisibility, and this file said it was.

   These run the real functions, lifted out of coach.html by name, over
   the real shipped catalog.
   ============================================================ */
import fs from 'fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const h = fs.readFileSync(join(ROOT, 'coach.html'), 'utf8');

function fn(name){
  const at = h.indexOf(`function ${name}(`);
  if(at < 0) throw new Error(`no function ${name} in coach.html`);
  let i = h.indexOf('{', at), depth = 0;
  for(; i < h.length; i++){
    if(h[i] === '{') depth++;
    else if(h[i] === '}' && --depth === 0) return h.slice(at, i + 1);
  }
  throw new Error(`unbalanced ${name}`);
}
function take(startsWith){
  const at = h.indexOf(startsWith);
  if(at < 0) throw new Error(`not found: ${startsWith}`);
  return h.slice(at, h.indexOf('\n', at) + 1);
}
/* a run of consecutive source lines, from the first to the one that ends it */
function span(from, to){
  const a = h.indexOf(from);
  if(a < 0) throw new Error(`not found: ${from}`);
  const b = h.indexOf(to, a);
  if(b < 0) throw new Error(`not found: ${to}`);
  return h.slice(a, b);
}

const cat = JSON.parse(fs.readFileSync(join(ROOT, 'spine', 'catalog.json'), 'utf8')).movements;

const src = `
  ${take('const NB_SPR = 3')}
  ${take('const NB_REST = ')}
  ${span('const NB_DEF = {', '/* A MODE')}
  ${span('const NB_MDEF = {', 'const nbDef =')}
  ${take('const nbDef = ')}
  ${take('const nbCfg = ')}
  ${span('const NB_SPEC = {', 'const NB_FIELD = {')}
  ${take('const nbModeName = ')}
  ${take('const NB_AREAS = ')}
  ${span('const nbIsMobility = ', 'const NB_AREA_TIP')}
  ${span('const NB_ORDER = [', 'const NB_GROUPS')}
  ${fn('nbParse')}
  ${fn('nbGroups')}
  ${fn('nbRestFromNote')}
  ${fn('nbProseJoin')}
  ${fn('nbRestOf')}
  ${span('const nbFmt = p => {', '/* ---- time, derived')}
  ${fn('nbNormalise')}
  ${fn('nbSpread')}
  ${fn('nbRibbon')}
  ({ nbRibbon, nbSpread, nbParse, nbGroups, nbIsMobility, nbNormalise, nbProseJoin, NB_AREAS, NB_REST, NB_ORDER })
`;
const API = eval(src);
const { nbRibbon, nbSpread, nbIsMobility, nbNormalise, nbProseJoin, NB_AREAS, NB_REST, NB_ORDER } = API;

let pass = 0, fail = 0;
const ok = (c, m) => { if(c){ pass++; console.log('  ok  ' + m); }
                       else { fail++; console.log('  FAIL ' + m); } };
const head = t => console.log('\n--- ' + t);

/* The ribbon as a flat string, which is how it reads on screen. */
const rib = b => nbRibbon(b).map(c => c.txt).join(' | ');
const chip = (b, cls) => (nbRibbon(b).find(c => c.cls === cls) || {}).txt || null;

const row = (pres, extra) => Object.assign({ ex:'bodyweight_squat', pres }, extra || {});
const blk = (items, extra) => Object.assign({ role:'Work', type:'Sets', cfg:{}, items }, extra || {});

/* ------------------------------------------------------------------ */
head('a spread of one number is that number, and of two is a range');
ok(nbSpread([]) === null, 'nothing known prints nothing');
ok(nbSpread([null, null]) === null, 'all unknown prints nothing');
ok(nbSpread([3, null, 3]) === '3', 'the unknown is left out, not counted as zero');
ok(nbSpread([3, 4]) === '3-4', 'two different numbers print as a range');
ok(nbSpread([90, 45, 60]) === '45-90', 'the range is lowest to highest, in that order');

/* ------------------------------------------------------------------ */
head('the shape is read off the joins, never off the type');
ok(chip(blk([row('3 × 8')]), 'shape') === 'Straight sets',
   'one movement is straight sets');
ok(chip(blk([row('3 × 8'), row('3 × 8')]), 'shape') === 'Straight sets',
   'two movements NOT joined are still straight sets');
ok(chip(blk([row('3 × 8', {sg:1}), row('3 × 8', {sg:1})]), 'shape') === 'Superset',
   'two joined is a superset');
ok(chip(blk([row('3 × 8', {sg:1}), row('3 × 8', {sg:1}), row('3 × 8', {sg:1})]), 'shape') === 'Circuit',
   'three joined is a circuit');
ok(chip(blk([row('3 × 8', {sg:1}), row('3 × 8', {sg:1}), row('3 × 8')]), 'shape') === 'Superset',
   'a joined pair with a loose movement after it is still a superset');
ok(chip(blk([], {name:'empty'}), 'shape') === null,
   'an empty block claims no shape');
/* A block still CALLED Superset in a file that predates the merge is
   normalised to Sets on open; the ribbon must not read the old word. */
ok(chip(blk([row('3 × 8'), row('3 × 8')], {type:'Sets'}), 'shape') === 'Straight sets',
   'the word Superset nowhere on the block does not make one');

/* ------------------------------------------------------------------ */
head('rounds are never invented');
ok(chip(blk([row('8')]), 'rounds') === null,
   'a row carrying bare reps gets no rounds chip, because nobody said a count');
ok(chip(blk([row('8'), row('10')]), 'rounds') === null,
   'and neither does a block of them');
ok(chip(blk([row('3 × 8')]), 'rounds') === '3 sets',
   'a stated count on a lone movement reads as sets');
ok(chip(blk([row('3 × 8', {sg:1}), row('3 × 8', {sg:1})]), 'rounds') === '3 rounds',
   'and as rounds once they are joined, because that is what it is');
ok(chip(blk([row('1 × 8')]), 'rounds') === '1 set',
   'one stated set is singular');
/* A CIRCUIT THAT RUNS ONCE IS NOT "1 ROUND". Both of the warm-ups in the
   client program under review printed "Circuit · 1 round", which is two
   words fighting each other: a round is one pass of something that comes
   round again, and this never does. The rows were right - the template
   writes rounds: 1 on purpose and the warm-up really is one pass - so the
   data was never the bug. The chip was. It now says what it does. */
ok(chip(blk([row('1 × 20', {sg:1}), row('1 × 5', {sg:1}), row('1 × 8', {sg:1})]), 'rounds')
     === 'once through',
   'a joined run that goes round once says so in words, not as "1 round"');
ok(chip(blk([row('1 × 20', {sg:1}), row('1 × 5', {sg:1})]), 'rounds') === 'once through',
   'and a pair that goes once reads the same way');
ok(chip(blk([row('2 × 20', {sg:1}), row('2 × 5', {sg:1})]), 'rounds') === '2 rounds',
   'two is still two: only the count of one changes wording');
ok(chip(blk([row('1 × 20', {sg:1}), row('2 × 5', {sg:1})]), 'rounds') === '1-2 rounds',
   'and rows that disagree still print the range, which is the louder problem');
ok(chip(blk([row('3 × 8', {sg:1}), row('3 × 8', {sg:1}), row('4 × 6')]), 'rounds') === '3-4 rounds',
   'two groups running different counts print the range, not the first and not the biggest');
ok(chip(blk([row('8', {sg:1}), row('3 × 8', {sg:1})]), 'rounds') === '3 rounds',
   'inside one group, the stated count is the group count');

/* ------------------------------------------------------------------ */
head('the rest is the one the coach wrote, where they wrote it');
ok(chip(blk([row('3 × 8', {rest:90})]), 'rest') === '90s rest',
   'rest on the row is the rest');
ok(chip(blk([row('3 × 8')]), 'rest') === 'rest not set',
   'and nothing written says so rather than printing a default as a fact');
ok(/assumes 90s/.test((nbRibbon(blk([row('3 × 8')])).find(c => c.cls === 'rest') || {}).tip || ''),
   'the tooltip names the figure the clock is using instead');
ok(chip(blk([row('3 × 8', {sg:1, rest:30}), row('3 × 8', {sg:1, rest:120})]), 'rest') === '120s rest',
   'in a joined run the rest is the LAST row of the run, where it is taken');
ok(chip(blk([row('3 × 8', {sg:1}), row('3 × 8', {sg:1, rest:60}),
             row('3 × 8', {rest:120})]), 'rest') === '60-120s rest',
   'two groups resting differently print the range');
ok(chip(blk([row('3 × 30s', {note:'45s rest between'})]), 'rest') === '45s rest',
   'rest written into the note is still the rest');
ok(chip(blk([], {name:'empty'}), 'rest') === null,
   'an empty block has no rest to take');

/* ------------------------------------------------------------------ */
head('every other mode prints its clock, because the clock is the shape');
const mode = (type, cfg) => rib(blk([row('—')], { type, cfg: cfg || {} }));
ok(/^EMOM \| 10 min \| every 60s$/.test(mode('EMOM')), 'EMOM: ' + mode('EMOM'));
ok(/12 min cap/.test(mode('AMRAP')), 'AMRAP names its cap: ' + mode('AMRAP'));
ok(/8 rounds \| 20s on, 10s off/.test(mode('Tabata')),
   'a tabata is 8 rounds of 20/10 and nobody chose those: ' + mode('Tabata'));
ok(/10 rungs/.test(mode('Ladder')), 'a ladder counts rungs: ' + mode('Ladder'));
ok(/Until somebody fails/.test((nbRibbon(blk([row('—')], {type:'DeathBy', cfg:{}}))
     .find(c => c.cls === 'rounds') || {}).tip || ''),
   'death by says in its tooltip that the count is not knowable');
ok(/4 rounds \| 4 min hard, 3 easy/.test(mode('VO2')), 'VO2: ' + mode('VO2'));
ok(nbRibbon(blk([row('100')], {type:'Goal', cfg:{cap:0}})).length === 1,
   'a rep goal with no cap prints the mode and nothing else');
ok(/20 min cap/.test(mode('Goal', {cap:20})), 'and names the cap when there is one');
ok(mode('Tabata', {rounds:6, work:30, off:15}).includes('6 rounds | 30s on, 15s off'),
   'a tabata the coach changed prints what they changed it to');

/* ------------------------------------------------------------------ */
/* THEY ARE ESCAPED NOW. The first version of this header said "because
   they are printed unescaped", and that was the defect, not the design:
   every chip after the first interpolates a cfg value out of the program
   document, and a program document arrives by link. The markup escapes
   both the text and the class. This section stays, one layer in: a chip
   that NEEDS escaping is a chip that will read as mojibake even when it
   is safe, so none of them should contain such a character in the first
   place. */
head('no chip needs escaping, and the markup escapes them anyway');
const all = [];
for(const t of ['Sets','EMOM','AMRAP','Tabata','Goal','Ladder','DeathBy','Test','VO2'])
  all.push(...nbRibbon(blk([row('3 × 8', {sg:1}), row('3 × 8', {sg:1, rest:75})], {type:t})));
ok(all.length > 0 && all.every(c => !/[<>&"]/.test(c.txt)),
   'no chip text carries a character that would need escaping (' + all.length + ' chips)');
ok(all.every(c => typeof c.txt === 'string' && c.txt.length > 0 && c.txt.length < 30),
   'and none is empty or long enough to break the line');

/* ------------------------------------------------------------------ */
head('the mobility chip is beside the body parts, and it is a predicate');
ok(NB_AREAS.includes('mobility'), 'mobility is one of the chips');
/* NB_ORDER IS LIFTED, NOT RETYPED. A copy of the grouping table in here
   is a test that goes on passing after the real one changes, which is
   the opposite of what it is for. nbBuildLibrary walks it exactly this
   way, mobility-by-default included. */
const MOVES = Object.values(cat).map(m => {
  const ps = (m.patterns && m.patterns.length ? m.patterns : [m.pattern]).filter(Boolean);
  let g = 'mobility';
  for(const [k, keys] of NB_ORDER) if(ps.some(p => keys.includes(p))){ g = k; break; }
  return { id:m.id, n:m.name, g, p:ps, role:m.role || '' };
});
const mob = MOVES.filter(nbIsMobility);
/* NO HARDCODED COUNT. The catalog is being extended in another session
   and the number moved from 26 to 30 while this file was being written,
   so asserting it would only ever fail on somebody else's good work.
   What has to hold is the RELATIONSHIP: every movement in the mobility
   group, plus the named warm-ups, and nothing else. */
console.log(`  (${mob.length} of ${MOVES.length} movements are in the mobility chip)`);
ok(mob.length >= 20 && mob.length < MOVES.length / 3,
   `the chip holds a plausible slice of the catalog, not all of it or none (${mob.length} of ${MOVES.length})`);
/* DERIVED, NOT LISTED. This was a hardcoded list of 8 names, and that
   made the test RED on a clean checkout of what is committed: Hip Escape
   Taps exists only in another session's uncommitted catalog, so the
   committed tree has 7 of them and the test failed on somebody else's
   work in progress. The same mistake the hardcoded `mob.length === 30`
   was removed for, one line further down.

   What has to hold is the RULE, which is tree-independent: a movement in
   the chip but not in the mobility group is there because its `role`
   says it prepares a joint, and every such movement is in the chip. */
const got = new Set(mob.map(m => m.n));
const outside = mob.filter(m => m.g !== 'mobility');
console.log('  (' + outside.length + ' from outside the mobility group: '
  + outside.map(m => m.n).join(', ') + ')');
ok(outside.length > 0, 'the chip reaches past the mobility group at all');
ok(outside.every(m => /joint-prep|activation/.test(m.role)),
   'and every one it reaches is there because its role prepares a joint, not by luck');
ok(MOVES.filter(m => /joint-prep|activation/.test(m.role)).every(m => got.has(m.n)),
   'no movement whose role prepares a joint is left out of the chip');
/* the ones that were on the hardcoded list and are in BOTH trees */
for(const n of ['Banded Pull-Aparts','Scapular Push-Up','Scapular Pull-ups','Scorpion Reach',
                'Inchworm','Leg Swings','Face Pull'])
  ok(got.has(n), `${n} is in the mobility chip though its pattern is not mobility`);
ok(!got.has('Back Squat') && !got.has('Bench Press'),
   'a working lift is not warm-up, however many joints it prepares');
/* DELETED: `MOVES.filter(m => m.g === 'mobility').every(nbIsMobility)`.
   nbIsMobility's first clause IS `m.g === 'mobility'`, so that could not
   fail whatever either side did, and it was being counted as coverage.
   What it meant to check is below, against the catalog rather than
   against the derived group. */
ok(MOVES.filter(m => (m.p || []).includes('mobility')).every(m => nbIsMobility(m)),
   'every movement the catalog itself patterns as mobility is in the chip');

/* ------------------------------------------------------------------ */
head('a mode the console does not know is still read as sets');
/* two Tempo blocks and one Rest-pause block ship in the library, and
   NB_SPEC has an entry for neither */
const tempo = blk([row('4 \u00D7 6', {rest:120})], {type:'Tempo'});
ok(chip(tempo, 'shape') === 'Tempo',
   'a Tempo block says Tempo, not "Sets" and not "Straight sets"');
ok(chip(tempo, 'rounds') === '4 sets', 'and its rounds are read off its rows');
ok(chip(tempo, 'rest') === '120s rest', 'and so is its rest');
ok(chip(blk([row('3 \u00D7 8', {sg:1}), row('3 \u00D7 8', {sg:1})], {type:'Rest-pause'}), 'shape')
   === 'Rest-pause superset',
   'and its joins still count, behind its own word');
ok(chip(blk([row('3 \u00D7 8')], {type:'Sets'}), 'shape') === 'Straight sets',
   'a type the console DOES know is still read the way it always was');

/* ------------------------------------------------------------------ */
head('an empty block asserts nothing');
ok(nbRibbon(blk([], {type:'Sets'})).length === 0, 'an empty Sets block prints no chips');
ok(nbRibbon(blk([], {type:'EMOM', cfg:{}})).length === 0,
   'and an empty EMOM does not print the 12 minutes its defaults carry');
ok(nbRibbon(blk([row('3 \u00D7 8')], {type:'EMOM'})).length > 0,
   'but one movement is enough to describe it');

/* ------------------------------------------------------------------ */
head('a disagreement inside one run is printed, not flattened');
ok(chip(blk([row('3 \u00D7 8', {sg:1}), row('5 \u00D7 6', {sg:1, rest:90})]), 'rounds') === '3-5 rounds',
   '3x8 joined to 5x6 is a range, not the larger of the two');
ok(chip(blk([row('3 \u00D7 8', {sg:1}), row('3 \u00D7 8', {sg:1, rest:90})]), 'rounds') === '3 rounds',
   'and a run that agrees still prints one number');

/* ------------------------------------------------------------------ */
head('a superset written in the notes is joined on open');
ok(nbProseJoin({note:'superset B1 \u00B7 parallettes'}).tag === 'B', 'the letter is the run');
ok(nbProseJoin({note:'superset B2'}).n === 2, 'the number is the place in it');
ok(nbProseJoin({note:'tri-set A3'}).kind === 'triset', 'a tri-set counts');
ok(nbProseJoin({note:'superset 1'}).tag === '', 'the letter may be missing');
ok(nbProseJoin({note:'chest on the bench, superset B2'}) === null,
   'and the words have to START the note, so prose about a superset is not one');
ok(nbProseJoin({note:''}) === null && nbProseJoin({}) === null, 'no note, no join');

const prose = () => ({ d1: { blocks: [ { role:'Work', type:'Sets', cfg:{}, items: [
  { ex:'dip', pres:'3 \u00D7 8', note:'superset B1 \u00B7 parallettes' },
  { ex:'single_arm_row', pres:'3 \u00D7 10 each side', note:'superset B2 \u00B7 chest supported' },
] } ] } });
let N = nbNormalise(prose());
let it0 = N.d1.blocks[0].items;
ok(it0[0].sg != null && it0[0].sg === it0[1].sg, 'the two rows come out of normalise joined');
ok(chip(N.d1.blocks[0], 'shape') === 'Superset', 'so the ribbon calls it a superset');
ok(chip(N.d1.blocks[0], 'rounds') === '3 rounds', 'and 3 rounds of the pair, not 3 sets of each');
/* IDEMPOTENT, because progDirty normalises a clone of the original and
   compares the documents. */
ok(JSON.stringify(nbNormalise(prose())) === JSON.stringify(nbNormalise(nbNormalise(prose()))),
   'normalising twice gives the same document');

/* AN EXPLICIT JOIN WINS. A coach who broke a pair apart with the control
   must not have it put back by a note they never deleted. */
const broken = { d1: { blocks: [ { role:'Work', type:'Sets', cfg:{}, items: [
  { ex:'dip', pres:'3 \u00D7 8', note:'superset B1' },
  { ex:'single_arm_row', pres:'3 \u00D7 8', note:'superset B2' },
  { ex:'plank', pres:'3 \u00D7 30s', sg: 4 },
] } ] } };
const B = nbNormalise(broken).d1.blocks[0].items;
ok(B[0].sg == null && B[1].sg == null,
   'a block that already carries one join is left entirely alone');

/* NON-CONSECUTIVE NUMBERS ARE NOT A RUN. */
const gappy = { d1: { blocks: [ { role:'Work', type:'Sets', cfg:{}, items: [
  { ex:'dip', pres:'3 \u00D7 8', note:'superset B1' },
  { ex:'plank', pres:'3 \u00D7 30s', note:'on its own' },
  { ex:'single_arm_row', pres:'3 \u00D7 8', note:'superset B2' },
] } ] } };
const G = nbNormalise(gappy).d1.blocks[0].items;
ok(G.every(x => x.sg == null), 'B1 and B2 with something between them are not joined');

/* TWO RUNS IN ONE BLOCK STAY TWO RUNS. */
const two = { d1: { blocks: [ { role:'Work', type:'Sets', cfg:{}, items: [
  { ex:'dip', pres:'3 \u00D7 8', note:'superset A1' },
  { ex:'single_arm_row', pres:'3 \u00D7 8', note:'superset A2' },
  { ex:'bench_press', pres:'4 \u00D7 6', note:'superset B1' },
  { ex:'barbell_row', pres:'4 \u00D7 6', note:'superset B2' },
] } ] } };
const T = nbNormalise(two).d1.blocks[0].items;
ok(T[0].sg === T[1].sg && T[2].sg === T[3].sg && T[0].sg !== T[2].sg,
   'A1-A2 and B1-B2 are two groups, not one');
ok(chip(nbNormalise(two).d1.blocks[0], 'rounds') === '3-4 rounds',
   'and the ribbon prints both their counts');

/* ------------------------------------------------------------------ */
head('over the shipped programs, the ribbon holds up');
const LIB = join(ROOT, 'spine', 'programs');
let blocks = 0, withRounds = 0, withRest = 0, ranges = 0, shapes = {};
/* index.json IS A MANIFEST, NOT A PROGRAM. It holds `built`, `programs`
   and `movements` and no `days` at all, so it contributed 0 blocks while
   being counted in the "11 program files" this used to print. Ten
   programs, 154 blocks. */
const files = (fs.existsSync(LIB) ? fs.readdirSync(LIB).filter(f => f.endsWith('.json')) : [])
  .filter(f => f !== 'index.json');
for(const f of files){
  let p; try { p = JSON.parse(fs.readFileSync(join(LIB, f), 'utf8')); } catch { continue; }
  try { nbNormalise(p.days || {}); } catch(e){ console.log('  normalise threw on ' + f + ': ' + e.message); }
  for(const d of Object.values(p.days || {}))
    for(const b of (d.blocks || [])){
      let r;
      try { r = nbRibbon(b); } catch(e){ r = null; console.log('  THREW on ' + f + ': ' + e.message); }
      ok(Array.isArray(r), `${f} · ${(b.name || 'unnamed').slice(0, 34)} → ${r ? r.map(c=>c.txt).join(' | ') : 'THREW'}`);
      if(!r) continue;
      blocks++;
      const s = (r.find(c => c.cls === 'shape') || {}).txt;
      if(s) shapes[s] = (shapes[s] || 0) + 1;
      const ro = (r.find(c => c.cls === 'rounds') || {}).txt;
      const re = (r.find(c => c.cls === 'rest') || {}).txt;
      if(ro) withRounds++;
      if(re && re !== 'rest not set') withRest++;
      if(/\d+-\d+/.test(ro || '') || /\d+-\d+/.test(re || '')) ranges++;
    }
}
console.log(`\n  ${files.length} program files · ${blocks} blocks`);
console.log('  shapes: ' + JSON.stringify(shapes));
console.log(`  ${withRounds} print a round count · ${withRest} print a rest · ${ranges} print a range`);
ok(blocks > 0, `read ${blocks} real blocks out of the shipped library`);

/* WHAT THE NUMBER IS. Most of it is the sweep: one assertion per shipped
   block, which is a smoke test that the ribbon does not throw, not 154
   separate things being checked. The hand-written assertions are the
   ones that can catch a wrong answer, so they are counted apart. */
console.log(`\n${fail ? fail + ' FAILED, ' : ''}${pass - blocks} written assertions`
  + `, plus a sweep over all ${blocks} shipped blocks`);
console.log(fail ? 'RED' : 'all green');
process.exit(fail ? 1 : 0);
