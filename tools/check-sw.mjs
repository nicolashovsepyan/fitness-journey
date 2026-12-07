#!/usr/bin/env node
/* ============================================================
   GUARD — is the committed sw.js current with the files it ships?

   The offline service worker (sw.js) carries a VERSION that is a hash
   of every shipped file (see build-sw.mjs). If a file is edited and
   committed WITHOUT re-running build-sw.mjs, the worker's hash no longer
   matches its own content. Browsers then see no new worker, the
   "Update ready" bar fires off whatsnew.json, Refresh installs nothing,
   and it loops forever. That exact bug shipped three times in a row
   before this check existed, because the rebuild was a step a human had
   to remember and nothing caught it when they did not.

   This recomputes the hash the builder would produce from the COMMITTED
   tree (HEAD) and compares it to the VERSION in the committed sw.js. It
   reads from git, never the working tree, so an unrelated uncommitted
   edit in a shared checkout can't make it cry wolf: it only ever judges
   what is actually committed and about to go live.

   Run:  node tools/check-sw.mjs       (also runs in check-all.mjs and CI)
   Exits non-zero on a mismatch, so it gates a build and fails CI.
   ============================================================ */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { inShell, hashFiles } from '../build-sw.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const git = (args, opts = {}) => execFileSync('git', args, { cwd: ROOT, ...opts });

// the files that would be in the shell, exactly as committed at HEAD
const list = git(['ls-tree', '-r', 'HEAD', '--name-only', '-z'], { encoding: 'buffer' })
  .toString('utf8').split('\0').filter(Boolean).filter(inShell).sort();

// read their committed bytes in one batch: "<oid> <type> <size>\n" + bytes + "\n"
const refs = Buffer.from(list.map(f => `HEAD:${f}`).join('\n') + '\n');
const batch = git(['cat-file', '--batch'], { input: refs, maxBuffer: 1 << 30 });

const blob = new Map();
let i = 0, n = 0;
while (i < batch.length && n < list.length) {
  const nl = batch.indexOf(0x0a, i);
  const size = parseInt(batch.toString('utf8', i, nl).split(' ')[2], 10);
  const start = nl + 1;
  blob.set(list[n++], batch.subarray(start, start + size));
  i = start + size + 1;                         // skip the trailing newline
}

// the same hash, computed the same way build-sw.mjs computes it
const expected = hashFiles(list, f => blob.get(f));

// the VERSION the committed sw.js actually carries
const swSrc = git(['show', 'HEAD:sw.js'], { encoding: 'utf8' });
const committed = (swSrc.match(/const VERSION = '([0-9a-f]+)'/) || [])[1];

if (committed === expected) {
  console.log(`  ok    sw.js is current with its files (${expected})`);
  process.exit(0);
}
console.log('  FAIL  sw.js is STALE — committed without re-running build-sw.mjs');
console.log(`        the committed sw.js says: ${committed || '(no VERSION found)'}`);
console.log(`        its files hash to:        ${expected}`);
console.log('        Users would see the Update bar loop. Fix: `node build-sw.mjs`, commit sw.js.');
process.exit(1);
