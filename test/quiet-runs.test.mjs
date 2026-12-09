/* ============================================================
   A TEST RUN NOBODY HAS TO LISTEN TO.

   Run:  node test/quiet-runs.test.mjs

   WHY THIS EXISTS. Nicolas tests with music playing, or with a client on
   the phone, and the coach voice talking over both is the kind of
   distraction that makes somebody stop testing altogether. The app has
   had a voice switch in Settings since the beginning, but that switch is
   saved: a test that turns it off leaves the app silent afterwards, and
   a silent app that nobody asked for is a worse bug than the noise was.

   So ?quiet is per page load and writes nothing. These check the real
   parser lifted out of js/timer.js, and that all three noisy paths - the
   voice, the beeps and the vibration - are actually gated on it, because
   a flag that silences two of the three is not a quiet run.
   ============================================================ */
import fs from 'fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(join(ROOT, 'js', 'timer.js'), 'utf8');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('  FAIL ' + m); } };
const head = t => console.log('\n' + t);

/* the shipped parser, lifted whole rather than retyped */
const at = src.indexOf('export function quietFromUrl(search) {');
if (at < 0) throw new Error('no quietFromUrl in js/timer.js');
const end = src.indexOf('\n}', at) + 2;
const quietFromUrl = new Function('return ' + src.slice(at, end).replace('export function', 'function') + '; return quietFromUrl;')();

head('the flag reads the way a flag should');
ok(quietFromUrl('?quiet') === true,        'a bare ?quiet is on, because that is how anybody would type it');
ok(quietFromUrl('?quiet=1') === true,      '?quiet=1 is on');
ok(quietFromUrl('?quiet=true') === true,   '?quiet=true is on');
ok(quietFromUrl('?nosw=4&quiet') === true, 'it still reads beside the cache-buster the tests already carry');
ok(quietFromUrl('?quiet&nosw=4') === true, 'in either order');

head('and the explicit no is honoured, so a link can turn it back off');
ok(quietFromUrl('?quiet=0') === false,     '?quiet=0 is off');
ok(quietFromUrl('?quiet=false') === false, '?quiet=false is off');
ok(quietFromUrl('?quiet=off') === false,   '?quiet=off is off');

head('and it never fires when nobody asked');
ok(quietFromUrl('') === false,             'no query string at all is off');
ok(quietFromUrl('?nosw=4') === false,      'an ordinary test URL is off');
ok(quietFromUrl(undefined) === false,      'undefined is off, not a crash');
ok(quietFromUrl('?disquiet=1') === false,  'a different parameter that merely contains the word is off');
ok(quietFromUrl('?quietly=1') === false,   'and so is one the word is a prefix of');

/* THE HASH IS SOMEBODY ELSE'S. A shared program rides in the hash as
   #fj=<payload>. A flag readable out of that payload is a flag that
   fires when nobody asked for it, so the parser never looks there. */
head('a shared program in the hash cannot switch it on');
ok(quietFromUrl('') === false, 'the parser takes the query string only and is never handed the hash');
ok(/location\.search/.test(src.slice(src.indexOf('const QUIET ='), src.indexOf('const QUIET =') + 160))
   && !/location\.hash/.test(src.slice(src.indexOf('const QUIET ='), src.indexOf('const QUIET =') + 160)),
   'and the one call site passes location.search, not the hash');

head('all three noisy paths are gated, not just the talking one');
const body = s => { const i = src.indexOf(s); return src.slice(i, i + 200); };
ok(/if \(QUIET \|\| !voiceOn \|\| muted\) return;/.test(body('function sayRaw(')),
   'the voice is gated');
ok(/if \(QUIET \|\| muted \|\| !beepsOn\) return;/.test(body('function beepRaw(')),
   'the beeps are gated');
ok(/export function buzz\([^)]*\) \{ if \(QUIET\) return;/.test(src),
   'the vibration is gated, because a buzzing desk is a distraction too');

head('and it saves nothing');
ok(!/QUIET[\s\S]{0,400}?storage\.set|storage\.set[\s\S]{0,200}?QUIET/.test(src),
   'the flag is never written to storage, so a quiet run leaves the settings alone');
ok((src.match(/const QUIET =/g) || []).length === 1,
   'it is read once, at load, and never reassigned');

console.log(`\n${fail ? fail + ' FAILED, ' : ''}${pass} assertions`);
console.log(fail ? 'RED' : 'all green');
process.exit(fail ? 1 : 0);
