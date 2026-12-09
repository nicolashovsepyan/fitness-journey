/* ============================================================
   BUILD — regenerate sw.js from what is actually on disk.

   The old service worker deliberately cached nothing (it was a dev
   escape hatch that purged itself). This replaces it with a real
   offline shell: every app file is precached, so once the app has
   been opened one time it works with no connection at all — which
   is the whole point at a gym with bad signal.

   The precache list and the version hash are BOTH derived from the
   files, so the cache can never silently drift out of date. Change
   any file, re-run this, and every device picks the change up.

   Run:  node build-sw.mjs
   ============================================================ */
import { statSync, readFileSync, writeFileSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// fileURLToPath, not .pathname — the folder name has spaces and parentheses
const ROOT = fileURLToPath(new URL('.', import.meta.url));
/* dashboard-lab.html is the coach's sandbox: the real dashboard plus
   whatever is being tried this week. It is 400 KB, no client will ever
   open it, and precaching it would download an experiment onto every
   phone. lab/ goes with it for the same reason.

   icon-lab.html is here on the same grounds and then some: 157 KB, of which
   95 KB is the fj signature carried as a data URI. Nothing on a client's
   phone will ever draw it. timer-icon-lab.html is only 36 KB but is just as
   useless to a client, and a lab that is cheap today is a lab that grows.

   NOT ALL THE LABS ARE EXCLUDED YET. ring-lab.html, voice-lab.html,
   labs.html and logo/DUMBBELL.html are still in the shell, and DUMBBELL
   alone is 130 KB. That predates this list and is left alone deliberately —
   taking them out is a decision about whether Nico wants the labs to work
   in a gym with no signal, not a cleanup. */
const SKIP_FILE = new Set(['sw.js', 'build-sw.mjs', 'VIDEO-TODO.md', 'MEMORY.md',
  'Yates_HIT_Hybrid_Protocol.md', 'dashboard-lab.html',
  'icon-lab.html', 'timer-icon-lab.html']);
// mp3: the coach voice (audio/voice), ~10 KB a piece, needed offline in a gym
const KEEP_EXT = /\.(html|css|js|mjs|png|svg|webmanifest|json|woff2?|mp3)$/i;

/* Committed, published, but NOT part of the app. Tests are .mjs and would
   otherwise match KEEP_EXT and be downloaded onto every user's phone as part
   of the offline shell. The shell is what the app needs to run without a
   connection; nothing else belongs in it.

   ARCHIVE/ is finished work kept for reference — see ARCHIVE/README.md.
   It once held the separate Netlify copy of the app too, in site/, which
   alone was 111 of the 217 files a phone had to download before the app
   would open — every one of them a stale duplicate of a file at the root.
   That folder was archived on 25 Aug 2026 and both addresses now serve the
   top level, so 'site/' is gone from this list: ARCHIVE/ covers it. */
const SKIP_PREFIX = ['test/', 'docs/', 'ARCHIVE/', 'lab/', 'native-ios/',   /* the iPhone app's project, not the site */
  /* the studio coach voices: about 6 MB each, so a phone loads only the one
     picked (voice.js warms it in the background, the service worker keeps it) */
  'audio/voices/',
  /* The exercise database is an AUTHORING surface, not part of the app: the
     workbook, the derived JSON and the build tools. dist/ is what gets
     uploaded, so shipping half a megabyte of internal data to a public URL
     is both a waste and a leak. The app reads spine/*.json, never this. */
  'EXERCISE DATABASE/', ' EXERCISE DATABASE/',

  /* SAME RULE, THREE MORE FOLDERS THAT WERE SLIPPING THROUGH.
     KEEP_EXT matches .mjs, .html and .json, so every one of these was
     being downloaded onto every client's phone:

       tools/                19 build scripts. They run on a laptop with
                             node and could not run on a phone if they
                             tried. Nothing in the app references them -
                             checked, not assumed.
       FOR NICOLAS/          the coach's own surface. EXERCISE CLASSIFIER
                             .html alone is 143 KB of internal working
                             material, on a client's phone.
       .claude/              launch.json. Editor configuration.

     Found because a new file in tools/ turned up in the shell. It is the
     same mistake site/ was, and the same answer: the shell is what the
     app needs to RUN offline, and nothing else belongs in it. */
  'tools/', 'FOR NICOLAS/', ' FOR NICOLAS/', '.claude/',
  /* _drafts/ is working material: mockups, specs, notes written for us and
     not for a client's phone. Same rule as the three above, added when a
     22 KB design mockup was about to be precached onto every device. */
  '_drafts/'];

/* The file list comes from GIT, not from the disk.

   This used to walk the working directory with a hardcoded skip-list, which
   meant anything sitting in the folder — an unzipped download, a scratch
   folder of artwork — was swept into the precache manifest. Those paths do
   not exist on the live site, and a precache manifest is all-or-nothing: one
   404 rejects the install event, the service worker never activates, and
   offline mode silently stops working. On an app whose whole promise is that
   a workout survives anything, that is the worst possible failure.

   Asking git removes the question. If a file is not committed, it is not on
   the live site, so it must not be in the shell. */
export function inShell(rel) {
  return KEEP_EXT.test(rel) && !SKIP_FILE.has(rel) && !SKIP_PREFIX.some(p => rel.startsWith(p));
}
export function listFiles() {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'buffer' });
  return out.toString('utf8').split('\0')
    .filter(Boolean)
    .filter(inShell)
    // deleted-but-still-tracked files would 404 exactly like an untracked one
    .filter(rel => { try { return statSync(join(ROOT, rel)).isFile(); } catch { return false; } });
}
/* The version hash, factored out so the guard (tools/check-sw.mjs) computes it
   the exact same way this builder does — one source of truth, so the two can
   never drift and re-open the "stale sw.js" update loop. */
export function hashFiles(files, read) {
  const h = createHash('sha1');
  for (const f of [...files].sort()) h.update(f).update(read(f));
  return h.digest('hex').slice(0, 10);
}

/* Build only when invoked directly (node build-sw.mjs). Imported for the
   exports above, this module reads and writes nothing. */
const isMain = import.meta.url === pathToFileURL(process.argv[1] || '').href;
if (isMain) build();

function build() {
const files = listFiles().sort();

/* Precache the app SHELL only. The hero images are 2–3 MB each; downloading
   ~37 MB before the app is usable would be miserable on gym wifi, and it is
   not needed — the fetch handler caches them on first view anyway, and the
   screens that matter offline (the beginner UI) do not use them at all.

   The size cap applies to MEDIA ONLY. Code is the shell: an HTML, CSS or JS
   file is precached whatever it weighs. onboarding.html quietly fell out of
   the shell when the exercise artwork went inline and pushed it past 150 KB,
   which meant the one page we are about to hand to a real user was the one
   page that did not work offline. */
const PRECACHE_MAX = 150 * 1024;
const IS_CODE = /\.(html|css|js|mjs|webmanifest|json)$/i;

/* Exercise artwork is deferred whatever it weighs. Each picture is small —
   15 to 45 KB — so the size cap alone would sweep every one of them into the
   shell. There are 19 today and there will be one per exercise eventually,
   which is a several-megabyte download before the app opens, to show
   thumbnails on a browsing screen. The fetch handler still caches each one
   the first time it is seen, so they work offline after that; they are just
   not part of what you wait for on install. */
const DEFER_PREFIX = ['images/exercises/', 'images/avatars/'];

const sizeOf = f => statSync(join(ROOT, f)).size;
const keep = f => !DEFER_PREFIX.some(p => f.startsWith(p))
              && (IS_CODE.test(f) || sizeOf(f) <= PRECACHE_MAX);
const precache = files.filter(keep);
const deferred = files.filter(f => !keep(f));

// version = hash of every file's content, so a byte change anywhere busts the cache
const VERSION = hashFiles(files, f => readFileSync(join(ROOT, f)));

const sw = `/* ============================================================
   SERVICE WORKER — offline app shell.
   GENERATED by build-sw.mjs. Do not hand-edit: re-run the script.

   Strategy
     · precache the app shell on install (big images are left to
       cache on first view — see build-sw.mjs)
     · cache-first for those files — instant, and works with no signal
     · navigations fall back to the cached index.html, so opening the
       app from the home screen works offline every time
     · anything else falls back to the network
     · activating a new version deletes the old cache and tells open
       pages, which show a small "update ready" bar

   Training data lives in localStorage, not here, so an update never
   touches a logged session.
   ============================================================ */
const VERSION = '${VERSION}';
const CACHE = 'fj-' + VERSION;
const ASSETS = ${JSON.stringify(precache.map(f => './' + f.split('\\').join('/')), null, 2)};

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // addAll is all-or-nothing; add one at a time so a single bad path
    // can't leave the app with no offline cache at all
    await Promise.all(ASSETS.map(async (url) => {
      try { await cache.add(new Request(url, { cache: 'reload' })); }
      catch (err) { console.warn('[sw] could not precache', url, err); }
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE && k.startsWith('fj-')).map(k => caches.delete(k)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(c => c.postMessage({ type: 'sw-updated', version: VERSION }));
  })());
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'skip-waiting') self.skipWaiting();
  // The app tells the worker what the badge should say when it opens or
  // closes, because the count lives in the database, not in here.
  if (e.data && e.data.type === 'badge') setBadge(e.data.count);
});

/* ============================================================
   PUSH. What arrives when the app is closed.

   iOS delivers this only to an app that has been added to the home
   screen and has been granted permission. Everywhere else it is the
   ordinary Web Push contract.

   TWO THINGS HAPPEN, AND THE ORDER MATTERS. The notification is shown
   first, because iOS terminates a push handler that resolves without
   showing one, and repeated offences stop delivery to the app
   altogether. The badge is second, and is allowed to fail.
   ============================================================ */
function setBadge(n) {
  try {
    if (!('setAppBadge' in self.navigator)) return;
    if (n > 0) self.navigator.setAppBadge(n); else self.navigator.clearAppBadge();
  } catch (err) { /* unsupported, or denied. Never worth failing over. */ }
}

self.addEventListener('push', (e) => {
  /* A push with no readable payload is still a push, and still has to
     show something. Silent failure here is the one thing iOS punishes. */
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {
    try { d = { body: e.data ? e.data.text() : '' }; } catch (err2) { d = {}; }
  }
  const title = d.title || 'Fitness Journey';
  const body  = d.body  || 'Something new from your coach.';
  const url   = d.url   || './index.html';

  e.waitUntil((async () => {
    await self.registration.showNotification(title, {
      body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      // Same tag replaces rather than stacks, so a coach saving twice
      // does not leave two identical notifications on the lock screen.
      tag: d.tag || 'fj',
      renotify: true,
      data: { url },
    });
    setBadge(typeof d.count === 'number' ? d.count : 1);
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './index.html';
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    /* Focus the app if it is already open rather than opening a second
       copy of it. A person who taps a notification expects to land in
       the app they already have, not a new one beside it. */
    for (const c of all) {
      if (c.url.includes(self.location.origin)) {
        await c.focus();
        if ('navigate' in c) { try { await c.navigate(url); } catch (err) { /* same page */ } }
        return;
      }
    }
    await clients.openWindow(url);
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      // never touch third-party requests
  // ?live = "what is on the site right now" (the update check, js/update-banner.js): never from cache
  if (url.searchParams.has('live')) return;

  // a navigation (opening the app, or a refresh) must always resolve,
  // connection or not — that is what makes it feel like an installed app
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      // WHICH PAGE IS THIS, ACTUALLY. Every page in this app is a navigation:
      // dashboard.html, coach.html, onboarding.html. This used to write the
      // response into './index.html' whatever had been asked for, so opening
      // the console once left the console's HTML cached as the app's start
      // page - and the next offline open of the home-screen icon served it.
      // Cache each page under its own name, and only the real start page
      // under index.html.
      const path = url.pathname.split('/').pop() || 'index.html';
      const key = './' + path;
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE);
        // Only cache pages the shell actually ships; a navigation to
        // anything else is not ours to keep.
        if (ASSETS.includes(key)) cache.put(key, fresh.clone());
        return fresh;
      } catch (err) {
        const cache = await caches.open(CACHE);
        // Offline: the page asked for, then the start page. A workout must
        // open from the home screen with no signal, which is the fallback -
        // but not at the cost of serving the wrong page when we have it.
        return (await cache.match(key))
            || (await cache.match('./index.html'))
            || Response.error();
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok && fresh.type === 'basic') cache.put(req, fresh.clone());
      return fresh;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
`;

writeFileSync(join(ROOT, 'sw.js'), sw);
const kb = n => Math.round(n / 1024);
const shellKB = kb(precache.reduce((t, f) => t + sizeOf(f), 0));
console.log(`sw.js written — version ${VERSION}`);
console.log(`  precached: ${precache.length} files, ${shellKB} KB (the offline shell)`);
if (deferred.length) {
  // never let a coverage decision be silent
  console.log(`  NOT precached (over ${kb(PRECACHE_MAX)} KB — cached on first view instead):`);
  for (const f of deferred) console.log(`    ${String(kb(sizeOf(f))).padStart(5)} KB  ${f}`);
}

/* ---- dist/ : exactly what gets uploaded, and nothing else ----
   The project folder also holds MEMORY.md, the Yates protocol notes and
   .claude/ — none of which belong on a public URL. dist/ is built from the
   same file list the service worker precaches, so the two can't disagree. */
const DIST = join(ROOT, 'dist');
rmSync(DIST, { recursive: true, force: true });
for (const f of [...files, 'sw.js']) {
  const dest = join(DIST, f);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join(ROOT, f), dest);
}
console.log(`dist/ built — ${files.length + 1} files, ready to upload`);
}
