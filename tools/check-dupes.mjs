/* A SECOND FUNCTION OF THE SAME NAME DOES NOT ERROR. IT WINS.
   dashboard.html is one 7,000-line classic script, so every top-level
   `function x(){}` shares one namespace. Writing a new one whose name is
   already taken replaces the old silently - no warning in the console,
   no syntax error, nothing to see in a diff. It cost an hour: a new
   session picker called sheetPick, which is also the name of the
   builder's "Add a movement" picker, so the button opened a list of
   exercises and the function looked like it was doing nothing at all.
   Cheap to check, invisible without the check. */
import fs from 'node:fs';
const files = ['dashboard.html', 'coach.html'];
let bad = 0;
for(const f of files){
  if(!fs.existsSync(f)) continue;
  const seen = new Map();
  for(const m of fs.readFileSync(f, 'utf8').matchAll(/^function ([A-Za-z0-9_$]+)\s*\(/gm))
    seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  const dup = [...seen].filter(([, n]) => n > 1).map(([k, n]) => `${k} (x${n})`);
  if(dup.length){ bad = 1; console.error(`${f}: duplicate top-level functions, the later one wins:\n  ${dup.join('\n  ')}`); }
  else console.log(`${f}: no duplicate top-level functions`);
}
process.exit(bad);
