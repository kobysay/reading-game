// Lists every phrase the child hears, as JSON [{name, text}], for tools/make_voice.py.
// Phrases are the single-quoted Hebrew strings of app.js before the parents' area,
// leaving out the first sheet's reading content. Numbers 0-300 are added for scores.
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
let kid = src.split("// ===================== Parents' area")[0];
const a = kid.indexOf('const FIRST_SHEET'), b = kid.indexOf('};', a);
kid = kid.slice(0, a) + kid.slice(b);

// Must match clipHash in app.js.
function clipHash(t) {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

// How each phrase is spoken (with niqqud), and a girl's version where the words differ.
const NIQQUD = new Map();
for (const line of readFileSync(new URL('./niqqud.tsv', import.meta.url), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [plain, say, sayF] = line.split('\t');
  NIQQUD.set(plain, { say, sayF });
}

const seen = new Set(), out = [];
for (const m of kid.matchAll(/'([^'\n\\]*[\u05D0-\u05EA][^'\n\\]*)'/g)) {
  const t = m[1];
  if (t.length < 2 || /[<>|$+]/.test(t) || seen.has(t)) continue;
  seen.add(t);
  const n = NIQQUD.get(t);
  out.push({ name: clipHash(t), text: t, say: n && n.say });
  // A girl's version is found by the app under the hash of the text plus U+200F.
  if (n && n.sayF) out.push({ name: clipHash(t + '\u200f'), text: t, say: n.sayF });
}
for (let n = 0; n <= 300; n++) out.push({ name: 'n' + n, text: String(n) });
process.stdout.write(JSON.stringify(out, null, 1));
