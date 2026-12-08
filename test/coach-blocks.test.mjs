/* ============================================================
   TAKING A BLOCK APART WITHOUT LOSING THE DAY.

   Run:  node test/coach-blocks.test.mjs

   WHY THIS EXISTS. The derived-title work shipped and a QA pass found six
   defects, four of them in the plumbing underneath the titles rather than
   in the titles themselves. All four were about a block that empties out:

     1. A block made with "+ Add a block" was pushed with the placeholder
        name "New block", which the classifier read as somebody's words.
        The block was locked out of automatic titling on its first edit,
        before the coach had typed anything, so for the main way a coach
        adds work the feature never fired at all.

     2. Deleting the last movement of block A removed the block but left
        the day reading B, C. "Delete this block" relettered; taking the
        same block apart one movement at a time did not.

     3. Dragging the last movement out of "C · Bench Press" left C on
        screen with nothing in it, still called Bench Press, and still
        adding its stored minutes to the day and the week. Measured at
        the time: a 35-minute day read 46.

     4. A name field holding three spaces stored three spaces, which is
        truthy, so the block got no title at all and was locked out of
        automatic titling as well.

   These run the real functions out of coach.html, lifted by name, over a
   real program shape. The stubs stand in only for the browser: saving,
   toasts and drag bookkeeping.
   ============================================================ */
import fs from 'fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const h = fs.readFileSync(join(ROOT, 'coach.html'), 'utf8');

/* Lift one function's source by name, matching braces. */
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
function line(startsWith){
  const at = h.indexOf(startsWith);
  if(at < 0) throw new Error(`no line starting ${startsWith}`);
  return h.slice(at, h.indexOf('\n', at) + 1);
}
/* The titling block, whole, as coach-titles.test.mjs takes it. */
const titleSrc = h.slice(h.indexOf('const NB_NAME_MAX'), h.indexOf('function nbRetitleAt(bi){'));

const cat = JSON.parse(fs.readFileSync(join(ROOT, 'spine', 'catalog.json'), 'utf8')).movements;
const MOVES = Object.entries(cat).map(([id, m]) => ({ id, n: m.name }));
const byId = new Map(MOVES.map(m => [m.id, m]));
const MV = id => byId.get(id) || { id, n: id };

const src = `
  let PROG = { days: {} }, PDAY = 'd1', nbAnchorBi = null;
  let nbSel = null, nbOpen = null, nbSwap = null, nbDrag = null,
      nbDragBlock = null, nbDropAfter = false, nbPeek = new Set();
  let saves = 0, toasts = [];
  const nbSave = () => { saves++; };
  const toast = m => { toasts.push(m); };
  const nbAt = bi => { nbAnchorBi = bi; };
  const nbClearMark = () => {};
  const nbBlockDrop = () => {};
  const nbForbidden = () => null;
  const nbJoinTail = () => {};
  const nbFreshSg = () => 9;
  const nbParse = s => ({ raw:s, sets:3, val:8, told:true });
  const nbFmt = p => \`\${p.sets} x \${p.val}\`;
  const NB_SPEC = { Sets: { item: ['sets','rest'] }, Superset: { item: ['rest'] } };
  const document = { body: { classList: { remove(){}, add(){} } } };
  ${titleSrc}
  ${line('const NB_LET =')}
  ${fn('nbReletter')}
  ${fn('nbNewBlock')}
  ${fn('nbSetBlock')}
  /* nbDel and nbDrop now keep a run's rest on the row that ends it, so
     the two helpers that do it have to come along. */
  /* nbDrop and nbSheetDrop both regroup now - the rule is "a movement
     joins the group it lands in", in either direction. */
  ${fn('nbRegroup')}
  ${fn('nbGroups')}
  let nbSheet = null, nbSheetDragIi = null;
  const drawProgram = () => {};
  ${fn('nbRunOf')}
  ${fn('nbRunRestOut')}
  ${fn('nbRunRestIn')}
  ${fn('nbRestFromNote')}
  ${fn('nbRestOf')}
  ${fn('nbDel')}
  ${fn('nbDrop')}
  ${fn('nbSheetDrop')}
  return {
    set: p => { PROG = p; },
    get: () => PROG,
    day: () => PROG.days[PDAY].blocks,
    names: () => PROG.days[PDAY].blocks.map(b => b.name),
    sel: v => { if(v !== undefined) nbSel = v; return nbSel; },
    anchor: () => nbAnchorBi,
    toasts: () => { const t = toasts.slice(); toasts.length = 0; return t; },
    drag: (v, after) => { nbDrag = v; nbDropAfter = !!after; },
    nbReletter, nbNewBlock, nbSetBlock, nbDel, nbDrop, nbRetitle,
    nbRunOf, nbRunRestOut, nbRunRestIn, nbRestOf, nbRegroup, nbGroups,
    sheetDrop: (bi, from, ii, after) => {
      nbSheet = { bi, ii: from }; nbSheetDragIi = from; nbDropAfter = !!after;
      nbSheetDrop({ preventDefault(){}, stopPropagation(){} }, ii);
    }
  };
`;
const api = new Function('MOVES', 'MV', src)(MOVES, MV);

let fails = 0;
const t = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if(!ok) fails++;
  console.log((ok ? ' ok  ' : 'FAIL ') + label +
    (ok ? '' : `\n        got  ${JSON.stringify(got)}\n        want ${JSON.stringify(want)}`));
};
const items = ids => ids.map(ex => ({ ex, pres: '3 x 8' }));
const day = blocks => ({ days: { d1: { blocks } } });
const evt = () => ({ preventDefault(){}, stopPropagation(){} });
/* nbDrop(e, bi, ii) - ii null means the block's empty floor. */

console.log('\n--- a new block has no name, so its first movement names it');
{
  api.set(day([]));
  api.nbNewBlock();
  const b = api.day()[0];
  t('nothing is typed into it', [b.name, b.nm || null], ['', null]);
  b.items.push({ ex: 'bench_press', pres: '3 x 8' });
  api.nbRetitle(b);
  t('and it titles itself on the first movement',
    [b.name, b.nm || null], ['Bench Press', null]);
}

console.log('\n--- a field holding spaces is an empty field');
{
  api.set(day([{ name: 'A · Back Squat', items: items(['back_squat']) }]));
  api.nbSetBlock(0, 'name', '   ');
  const b = api.day()[0];
  t('three spaces is an empty field, so the automatic title comes back',
    b.name, 'A · Back Squat');
  t('and the block is not locked', b.nm || null, null);
  t('no block is left wearing nothing',
    api.day().every(x => String(x.name || '').trim()), true);
}
{
  api.set(day([{ name: '', items: items(['back_squat', 'pushup']) }]));
  api.nbSetBlock(0, 'name', 'Knee armour');
  t('a real name still locks', [api.day()[0].name, api.day()[0].nm], ['Knee armour', 1]);
  api.nbSetBlock(0, 'name', '  Knee armour  ');
  t('and is stored without the slack', api.day()[0].name, 'Knee armour');
}

console.log('\n--- deleting the last movement of A reletters the day');
{
  api.set(day([
    { name: 'A · Pull-Up', items: items(['pullup']) },
    { name: 'B · Bench Press', items: items(['bench_press']) },
    { name: 'C · Back Squat', items: items(['back_squat']) },
  ]));
  api.nbDel(0, 0);
  t('the empty block goes', api.day().length, 2);
  t('and the day reads A, B', api.names(), ['A · Bench Press', 'B · Back Squat']);
}
{
  api.set(day([
    { name: 'Knee armour', items: items(['pushup']) },
    { name: 'A · Bench Press', items: items(['bench_press']) },
  ]));
  api.nbDel(1, 0);
  t('a block with no letter is not given one', api.names(), ['Knee armour']);
}
{
  api.set(day([{ name: 'A · Bench Press + Back Squat', items: items(['bench_press', 'back_squat']) }]));
  api.nbDel(0, 1);
  t('deleting one of two retitles instead of removing',
    api.names(), ['A · Bench Press']);
}

console.log('\n--- dragging the last movement out takes the empty block with it');
{
  api.set(day([
    { name: 'A · Pull-Up', mins: 10, items: items(['pullup']) },
    { name: 'B · Dip', mins: 11, items: items(['dip']) },
    { name: 'C · Bench Press', mins: 11, items: items(['bench_press']) },
  ]));
  api.drag({ bi: 2, ii: 0 });
  api.nbDrop(evt(), 1, 0);
  t('the block it landed in names both', api.day()[1].name, 'B · Bench Press + Dip');
  t('the husk is gone', api.day().length, 2);
  t('and the day reads A, B', api.names(), ['A · Pull-Up', 'B · Bench Press + Dip']);
  t('no block is left billing minutes for nothing',
    api.day().every(b => (b.items || []).length > 0), true);
}
{
  api.set(day([
    { name: 'A · Pull-Up + Dip', items: items(['pullup', 'dip']) },
    { name: 'B · Bench Press', items: items(['bench_press']) },
  ]));
  api.drag({ bi: 0, ii: 1 });
  api.nbDrop(evt(), 1, 0);
  t('a block that still holds something stays, retitled',
    api.names(), ['A · Pull-Up', 'B · Dip + Bench Press']);
}
{
  api.set(day([{ name: 'A · Pull-Up + Dip', items: items(['pullup', 'dip']) }]));
  api.drag({ bi: 0, ii: 0 });
  api.drag({ bi: 0, ii: 0 });
  api.nbDrop(evt(), 0, 1);
  t('dropping a row just above the row below it changes nothing, and loses nothing',
    [api.day().length, api.day()[0].items.map(i => i.ex)], [1, ['pullup', 'dip']]);
}
{
  api.set(day([{ name: 'A · Pull-Up + Dip', items: items(['pullup', 'dip']) }]));
  api.drag({ bi: 0, ii: 0 }, true);
  api.nbDrop(evt(), 0, 1);
  t('and dropping below the row below it does move it',
    api.day()[0].items.map(i => i.ex), ['dip', 'pullup']);
}
{
  /* A drop on the block's empty floor, not on a row. dst.length is read
     after the row was spliced out, so the same-block correction must not
     be applied to it - it used to be, and the row came back to where it
     started. */
  api.set(day([{ name: 'A · Pull-Up + Dip', items: items(['pullup', 'dip']) }]));
  api.drag({ bi: 0, ii: 0 });
  api.nbDrop(evt(), 0, null);
  t('dragging the top row to the floor of its own block moves it to the end',
    api.day()[0].items.map(i => i.ex), ['dip', 'pullup']);
}
{
  api.set(day([{ name: 'A · Pull-Up + Dip + Bench Press',
                 items: items(['pullup', 'dip', 'bench_press']) }]));
  api.drag({ bi: 0, ii: 2 });
  api.nbDrop(evt(), 0, 0);
  t('and the bottom row to the top',
    api.day()[0].items.map(i => i.ex), ['bench_press', 'pullup', 'dip']);
}
{
  api.set(day([
    { name: 'A · Pull-Up', items: items(['pullup']) },
    { name: 'B · Dip', items: items(['dip']) },
  ]));
  api.sel(0);
  api.drag({ bi: 0, ii: 0 });
  api.nbDrop(evt(), 1, 0);
  t('the selection follows the blocks that are left', api.sel(), null);
}

console.log('\n--- a letter needs a space after it, or it is a word');
{
  api.set(day([
    { name: 'A-Skip drills', nm: 1, items: items(['pushup']) },
    { name: 'A · Bench Press', items: items(['bench_press']) },
    { name: 'B · Back Squat', items: items(['back_squat']) },
  ]));
  api.nbReletter();
  t('the coach\'s "A-Skip drills" is left alone',
    api.names(), ['A-Skip drills', 'A · Bench Press', 'B · Back Squat']);
}
{
  api.set(day([
    { name: 'C · Back Squat', items: items(['back_squat']) },
    { name: 'A · Bench Press', items: items(['bench_press']) },
  ]));
  api.nbReletter();
  t('and real letters are still put in order',
    api.names(), ['A · Back Squat', 'B · Bench Press']);
}

console.log('\n--- a letter needs a space on both sides of its separator');
for(const name of ['A-Skip drills', 'A- Skip drills', 'A -Skip drills']){
  api.set(day([
    { name, nm: 1, items: items(['pushup']) },
    { name: 'A \u00b7 Bench Press', items: items(['bench_press']) },
    { name: 'B \u00b7 Back Squat', items: items(['back_squat']) },
  ]));
  api.nbReletter();
  /* nbTitleSplit refuses all three of these as prefixes, so nbReletter
     has to refuse them too or the two disagree about what a letter is. */
  t(`${name} is a movement the coach named, not block A`,
    api.names(), [name, 'A \u00b7 Bench Press', 'B \u00b7 Back Squat']);
}

console.log('\n--- the one rewrite nobody can undo says so');
{
  api.set(day([{ name: 'A \u00b7 Pull-Up', items: items(['pullup', 'dip']) }]));
  api.toasts();
  api.nbRetitle(api.day()[0]);
  const said = api.toasts();
  t('a title stored before the flag existed announces its rewrite',
    [said.length, /renamed/.test(said[0] || '')], [1, true]);
  api.nbRetitle(api.day()[0]);
  t('and says it once, not on every edit after', api.toasts(), []);
}
{
  api.set(day([{ name: '', items: items(['pullup']) }]));
  api.toasts();
  api.nbRetitle(api.day()[0]);
  t('a block that never had a title is titled quietly', api.toasts(), []);
}

console.log('\n--- the redraw anchor follows the block it was on');
{
  api.set(day([
    { name: 'A \u00b7 Pull-Up', items: items(['pullup']) },
    { name: 'B \u00b7 Dip', items: items(['dip']) },
    { name: 'C \u00b7 Bench Press', items: items(['bench_press']) },
  ]));
  api.drag({ bi: 0, ii: 0 });
  api.nbDrop(evt(), 2, 0);
  /* The destination was block 2 and block 0 went with the drag, so the
     thing the scroll holds still has to be block 1 now. */
  t('removing a block in front of the destination moves the anchor down',
    [api.anchor(), api.day().map(b => b.name)],
    [1, ['A \u00b7 Dip', 'B \u00b7 Pull-Up + Bench Press']]);
}

/* ------------------------------------------------------------------
   THE REST BELONGS TO THE RUN. This is the behaviour the 8 Dec round
   was about and it had no assertion anywhere: the suite was green
   while a rest was being copied instead of moved, and while two drags
   in a row lost it altogether. Measured: 4 of the 9 assertions below go
   red against the copy-not-move version, the second-drag case and the
   overwrite case among them. The other 5 are the behaviour that already
   held and that these edits must not break.
   ------------------------------------------------------------------ */
console.log('\n--- a run keeps its rest on the row that ends it');
{
  const run = (...rests) => rests.map((rest, i) => {
    const it = { ex: ['pushup','dip','burpee'][i] || 'pushup', pres: '3 x 8', sg: 1 };
    if(rest != null) it.rest = rest;
    return it;
  });
  const restOf = b => api.nbRestOf(b.items[b.items.length - 1], b);

  /* 1. the rest MOVES. A copy leaves two rows holding it, which is the
        one case nbRunRestIn will not resolve. */
  {
    const b = { role:'Work', type:'Sets', cfg:{}, items: run(null, null, 45) };
    api.nbRunRestOut(b, 2);
    t('taking the last row out hands its rest back, and does not keep a copy',
      b.items.map(i => i.rest ?? null), [null, 45, null]);
  }

  /* 2. two reorders of the same block. This is the case that read
        "rest not set" over two rows that both said 45. */
  {
    const b = { role:'Work', type:'Sets', cfg:{}, items: run(null, null, 45) };
    const move = (from, to) => { api.nbRunRestOut(b, from);
      const [m] = b.items.splice(from, 1); b.items.splice(to, 0, m); api.nbRunRestIn(b); };
    move(2, 0);
    t('after one drag the run still knows its rest', restOf(b), 45);
    move(2, 0);
    t('and after a second one too, which is where it used to vanish', restOf(b), 45);
    t('and exactly one row carries it', b.items.filter(i => i.rest != null).length, 1);
  }

  /* 3. a rest the coach wrote on the row that will end the run wins. */
  {
    const b = { role:'Work', type:'Sets', cfg:{}, items: run(30, 45, 60) };
    api.nbRunRestOut(b, 2); b.items.splice(2, 1); api.nbRunRestIn(b);
    t('deleting the last row does not overwrite a rest already written',
      b.items.map(i => i.rest ?? null), [30, 45]);
  }

  /* 4. nbDel is wired to both helpers. */
  {
    api.set(day([{ role:'Work', name:'Circuit', type:'Sets', cfg:{}, items: run(null, null, 45) }]));
    api.nbDel(0, 2);
    const b = api.day()[0];
    t('nbDel keeps the run its rest', [b.items.length, restOf(b)], [2, 45]);
  }

  /* 5. a row dragged OUT of a run leaves the rest behind and arrives
        without one, so the destination does not inherit a number it
        never had. */
  {
    api.set(day([
      { role:'Work', name:'A', type:'Sets', cfg:{}, items: run(null, 45) },
      { role:'Work', name:'B', type:'Sets', cfg:{}, items: [{ ex:'back_squat', pres:'3 x 8' }] },
    ]));
    api.drag({ bi: 0, ii: 1 });
    api.nbDrop(evt(), 1, 0);
    const [a, b] = api.day();
    t('the run it left keeps the rest', api.nbRestOf(a.items[a.items.length-1], a), 45);
    t('and the block it landed in inherits nothing',
      b.items.map(i => i.rest ?? null).filter(x => x !== null), []);
  }

  /* 6. a solo row's rest is its own and travels with it. */
  {
    api.set(day([
      { role:'Work', name:'A', type:'Sets', cfg:{}, items:
        [{ ex:'pushup', pres:'3 x 8' }, { ex:'dip', pres:'3 x 8', rest:75 }] },
      { role:'Work', name:'B', type:'Sets', cfg:{}, items: [{ ex:'back_squat', pres:'3 x 8' }] },
    ]));
    api.drag({ bi: 0, ii: 1 });
    api.nbDrop(evt(), 1, 0);
    /* dropped at index 0, so it lands in front of back_squat */
    t('an unjoined row takes its own rest with it',
      api.day()[1].items.map(i => i.rest ?? null), [75, null]);
  }
}

/* ------------------------------------------------------------------
   A MOVEMENT JOINS THE GROUP IT LANDS IN - IN EITHER DIRECTION. The
   repair was guarded on `from.bi !== bi`, so a drag inside one block
   left every row carrying a group id that no longer described the
   order it was sitting in: two joined pairs in the document, four
   groups of one on the clock, 11 min reading as 17. And nbSheetDrop,
   which is the other way to reorder, never regrouped at all. Both of
   those were reachable and neither had a test.
   ------------------------------------------------------------------ */
console.log('\n--- a movement joins the group it lands in, inside one block too');
{
  const two = () => day([{ role:'Work', name:'A', type:'Sets', cfg:{}, items: [
    { ex:'pushup',   pres:'3 x 8', sg:1 },
    { ex:'dip',      pres:'3 x 8', sg:1, rest:45 },
    { ex:'burpee',   pres:'3 x 8', sg:2 },
    { ex:'kb_swing', pres:'3 x 8', sg:2, rest:60 },
  ] }]);
  const shape = b => api.nbGroups(b).map(g => g.idx.length);

  /* drag kb_swing (3) to the top of the first pair */
  api.set(two());
  api.drag({ bi: 0, ii: 3 });
  api.nbDrop(evt(), 0, 0);
  {
    const b = api.day()[0];
    t('the row that moved takes the group it landed in, not the one it left',
      b.items.map(i => i.sg ?? null), [1, 1, 1, 2]);
    t('so the block is still joined rather than four straight sets',
      shape(b), [3, 1]);
  }

  /* the same move through the sheet, which never regrouped at all */
  api.set(two());
  api.sheetDrop(0, 3, 0, false);
  {
    const b = api.day()[0];
    t('and reordering in the sheet regroups the same way',
      b.items.map(i => i.sg ?? null), [1, 1, 1, 2]);
    t('with the run keeping its rest', api.nbRestOf(b.items[2], b), 45);
  }

  /* a solo row dropped between two rows of a run joins the run */
  api.set(day([{ role:'Work', name:'A', type:'Sets', cfg:{}, items: [
    { ex:'pushup', pres:'3 x 8', sg:1 },
    { ex:'dip',    pres:'3 x 8', sg:1, rest:45 },
    { ex:'burpee', pres:'3 x 8' },
  ] }]));
  api.sheetDrop(0, 2, 0, true);
  t('a row with no group joins the run it is dropped inside',
    api.day()[0].items.map(i => i.sg ?? null), [1, 1, 1]);

  /* a row moved out of a run to the end of the block leaves it */
  api.set(day([{ role:'Work', name:'A', type:'Sets', cfg:{}, items: [
    { ex:'pushup', pres:'3 x 8', sg:1 },
    { ex:'dip',    pres:'3 x 8', sg:1, rest:45 },
    { ex:'burpee', pres:'3 x 8' },
  ] }]));
  api.sheetDrop(0, 0, 2, true);
  t('and a row dropped past the end of every run carries no group',
    api.day()[0].items.map(i => i.sg ?? null), [1, null, null]);

  /* a run of 4 reordered through the sheet keeps one rest carrier */
  api.set(day([{ role:'Work', name:'A', type:'Sets', cfg:{}, items: [
    { ex:'pushup',   pres:'3 x 8', sg:1 },
    { ex:'dip',      pres:'3 x 8', sg:1 },
    { ex:'burpee',   pres:'3 x 8', sg:1 },
    { ex:'kb_swing', pres:'3 x 8', sg:1, rest:45 },
  ] }]));
  api.sheetDrop(0, 3, 0, false);
  {
    const b = api.day()[0];
    t('a run of 4 reordered through the sheet still knows its rest',
      [api.nbRestOf(b.items[3], b), b.items.filter(i => i.rest != null).length], [45, 1]);
  }
}

/* ------------------------------------------------------------------
   AND THE SAME REORDER THROUGH THE TWO DOORS HAS TO GIVE ONE ANSWER.
   nbDrop hands a departing row's rest back before it lifts it; the sheet
   lifted the row and then asked nbRunRestIn to sort it out, and
   nbRunRestIn gives up when the run it is repairing already carries a
   rest on its last row - which is the case every time the row lands in
   a run that has one. Measured on the live build: [-, -, 45, 60] and 10
   min through nbDrop, [60, -, 45, -] and 11 min through the sheet, with
   that 60 in the MIDDLE of a run where nothing reads it.
   ------------------------------------------------------------------ */
console.log('\n--- one reorder, one answer, whichever door it came through');
{
  const two = () => day([{ role:'Work', name:'A', type:'Sets', cfg:{}, items: [
    { ex:'pushup',   pres:'3 x 8', sg:1 },
    { ex:'dip',      pres:'3 x 8', sg:1, rest:45 },
    { ex:'burpee',   pres:'3 x 8', sg:2 },
    { ex:'kb_swing', pres:'3 x 8', sg:2, rest:60 },
  ] }]);
  const rests = b => b.items.map(i => i.rest ?? null);

  api.set(two());
  api.drag({ bi: 0, ii: 3 });
  api.nbDrop(evt(), 0, 0);
  const viaDrop = { sg: api.day()[0].items.map(i => i.sg ?? null), rest: rests(api.day()[0]) };

  api.set(two());
  api.sheetDrop(0, 3, 0, false);
  const viaSheet = { sg: api.day()[0].items.map(i => i.sg ?? null), rest: rests(api.day()[0]) };

  t('the sheet groups the rows the way the day list does', viaSheet.sg, viaDrop.sg);
  t('and places the rest the way the day list does',       viaSheet.rest, viaDrop.rest);
  t('the row that moved carries no rest of its own any more', viaSheet.rest[0], null);
  t('the run it joined keeps the rest already written on it',
    api.nbRestOf(api.day()[0].items[2], api.day()[0]), 45);
  t('and the run it left did not lose the number it was given',
    viaSheet.rest.filter(r => r != null).sort((a,b)=>a-b), [45, 60]);

  /* a row leaving a run of two, through the sheet, hands its rest back */
  api.set(day([{ role:'Work', name:'A', type:'Sets', cfg:{}, items: [
    { ex:'pushup', pres:'3 x 8', sg:1 },
    { ex:'dip',    pres:'3 x 8', sg:1, rest:45 },
    { ex:'burpee', pres:'3 x 8' },
  ] }]));
  api.sheetDrop(0, 1, 2, true);
  t('a row dragged out of a pair in the sheet leaves its rest behind',
    api.day()[0].items.map(i => [i.ex, i.rest ?? null]),
    [['pushup', 45], ['burpee', null], ['dip', null]]);
}

console.log(fails ? `\n${fails} FAILING` : '\nall green');
process.exit(fails ? 1 : 0);
