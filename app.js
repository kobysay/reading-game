'use strict';
{
// ===================== Storage (IndexedDB) =====================
const DB = (() => {
  let dbp;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('reading-game', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        ['kv', 'sheets', 'audio', 'players', 'scores'].forEach(s => d.createObjectStore(s));
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const s = t.objectStore(store);
      const out = fn(s);
      t.oncomplete = () => res(out && 'result' in out ? out.result : out);
      t.onerror = () => rej(t.error);
    });
  }
  return {
    get: (s, k) => tx(s, 'readonly', st => st.get(k)),
    put: (s, k, v) => tx(s, 'readwrite', st => { st.put(v, k); }),
    del: (s, k) => tx(s, 'readwrite', st => { st.delete(k); }),
    clear: s => tx(s, 'readwrite', st => { st.clear(); }),
    all: async s => {
      const d = await open();
      return new Promise((res, rej) => {
        const t = d.transaction(s, 'readonly'), st = t.objectStore(s), out = [];
        const c = st.openCursor();
        c.onsuccess = () => { const cur = c.result; if (cur) { out.push({ key: cur.key, value: cur.value }); cur.continue(); } else res(out); };
        c.onerror = () => rej(c.error);
      });
    }
  };
})();

// ===================== The first sheet (from the school's weekly page) =====================
const FIRST_SHEET = {
  id: 'w1',
  title: 'דף קריאה שבועי 1',
  sounds: ['בַ', 'לְ', 'קִי', 'שְׁ', 'מִי', 'בִּי', 'פָּ', 'ת', 'ף', 'חִ', 'נַ', 'אֱ', 'רִי', 'ו', 'יְ', 'ח', 'פִּי', 'ה', 'רְ', 'שׁ'],
  words: ['אַרְנָב', 'חֶבֶל', 'קִיר', 'פִּיל', 'שִׁיר', 'חָלִיל', 'תַּנִּין', 'שִׁמְשִׁיָּה', 'מִשְׁפָּחָה', 'תַּלְמִיד', 'רְשִׁימָה', 'נַקְנִיק'],
  story: [
    'אִמָּא קָנְתָה דְּבָרִים לְשַׁבָּת.',
    'תָּמָר שָׁאֲלָה אֶת אִמָּא: מָה קָנִית?',
    'אִמָּא אָמְרָה: רָשַׁמְתִּי רְשִׁימָה.',
    'דְּבַשׁ, חָלָב, נַקְנִיק, יַיִן וְלַחְמָנִיָּה.',
    'בָּר שָׁאַל: אִמָּא, לֹא קָנִיתָ מַמְתַּקִּים?',
    'אִמָּא אָמְרָה: לֹא, מַמְתַּקִּים לֹא בְּרִיאִים!'
  ],
  created: Date.now()
};

// ===================== Hebrew text helpers =====================
const NIQQUD = /[\u0591-\u05C7]/g;
const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const LOOSE = { 'ק': 'כ', 'ט': 'ת', 'ס': 'ש', 'ע': 'א', 'ח': 'כ' };
const bare = s => s.replace(NIQQUD, '').replace(/[^\u05D0-\u05EA\s]/g, ' ').replace(/\s+/g, ' ').trim();
const loose = s => bare(s).replace(/[ךםןףץ]/g, c => FINALS[c]).replace(/[קטסעח]/g, c => LOOSE[c]);
function lev(a, b) {
  const m = a.length, n = b.length; let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const c = [i];
    for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[n];
}
function wordMatch(heard, want) {
  const h = loose(heard), w = loose(want);
  if (!h || !w) return false;
  if (h === w) return true;
  return w.length >= 4 && lev(h, w) <= 1;
}
// Split a pointed word into letter clusters, then into syllables for the help view.
function clusters(word) {
  const out = [];
  for (const ch of word) {
    if (/[\u0591-\u05C7]/.test(ch) && out.length) out[out.length - 1] += ch;
    else if (/[\u05D0-\u05EA]/.test(ch)) out.push(ch);
  }
  return out;
}
const VOWELS = /[\u05B1-\u05B9\u05BB\u05C7]/; // not shva (05B0), not dagesh
function syllables(word) {
  const cl = clusters(word);
  const parts = [];
  let carry = '';
  cl.forEach((c, i) => {
    const prev = parts[parts.length - 1];
    if (prev && ((c[0] === 'ו' && /[\u05BC\u05B9]/.test(c) && !VOWELS.test(prev.slice(-4)) && !carry)
      || (c === 'י' && /[\u05B4\u05B5\u05B6]/.test(prev.slice(-3))))) { parts[parts.length - 1] += c; return; }
    const hasV = VOWELS.test(c);
    const shvaNa = c.includes('\u05B0') && (i === 0 || (prev && prev.slice(-3).includes('\u05B0') && !carry));
    if (shvaNa) { carry += c; return; }
    if (hasV) { parts.push(carry + c); carry = ''; }
    else if (prev) { parts[parts.length - 1] += carry + c; carry = ''; }
    else carry += c;
  });
  if (carry) { if (parts.length) parts[parts.length - 1] += carry; else parts.push(carry); }
  return parts;
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ===================== Speech: reading aloud and listening =====================
// Must match tools/phrases.mjs: FNV-1a over UTF-16 code units, as 8 hex digits.
function clipHash(t) {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
const Speech = window.Speech = (() => {
  let voice = null;
  function pickVoice() {
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v => /^he|^iw/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  // Ready-made voice clips (voice/<hash>.mp3, numbers voice/n<k>.mp3), made by tools/make_voice.py.
  const clips = new Set();
  const ready = fetch('voice/manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(a => a.forEach(x => clips.add(x))).catch(() => {});
  const clipName = p => typeof p === 'number' ? 'n' + p : clipHash(p);
  let token = 0;
  // One audio element for all clips. iPad only lets a page play sound on its own after the
  // element has played once inside a tap, so the first tap anywhere plays a silent sound on it.
  const player = new Audio();
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const unlock = () => {
    document.removeEventListener('pointerdown', unlock, true);
    if (!player.src || player.src === SILENT) { player.src = SILENT; player.play().catch(() => {}); }
  };
  document.addEventListener('pointerdown', unlock, true);
  // Resolves 'done' when the clip played to its end, 'cut' when it was stopped or failed after
  // it began, and 'failed' when it never started (then the device voice may stand in).
  function playClip(name) {
    return new Promise(res => {
      let started = false;
      player.onplaying = () => { started = true; };
      player.onended = () => res('done');
      player.onerror = () => res(started ? 'cut' : 'failed');
      player.onpause = () => { if (!player.ended) res(started ? 'cut' : 'failed'); };
      player.src = 'voice/' + name + '.mp3';
      player.play().catch(() => res(started ? 'cut' : 'failed'));
    });
  }
  // Stop whatever is being said: a clip or the device voice.
  let lastCancel = 0;
  function stop() {
    token++;
    lastCancel = Date.now();
    try { player.pause(); } catch (e) {}
    if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
  }
  // Say a phrase, or a list of parts (strings and numbers). Each part with a ready-made clip
  // plays the clip; only a part without one (such as a child's name) uses the device voice.
  async function speak(parts) {
    parts = (Array.isArray(parts) ? parts : [parts]).filter(x => x !== '' && x != null);
    if (!parts.length) return;
    stop();
    const my = token;
    await Promise.race([ready, new Promise(r => setTimeout(r, 2500))]);
    if (my !== token) return;
    if (!clips.size) return say(parts.join(' '));
    for (const p of parts) {
      if (my !== token) return;
      const r = clips.has(clipName(p)) ? await playClip(clipName(p)) : 'failed';
      if (my !== token) return;
      if (r === 'failed') await say(String(p));
    }
  }
  let failedWay = 0; // remembers which way failed, so later lines start with one that works
  let current = null; // keep a reference: Chrome drops utterances that are garbage-collected
  function say(text) {
    return new Promise(res => {
      if (!('speechSynthesis' in window) || !text) return res();
      const ss = speechSynthesis;
      if (!voice) pickVoice();
      // Some Android engines fail with an explicit voice; fall back to the language alone.
      const ways = [{ voice, lang: 'he-IL' }, { voice: null, lang: 'he-IL' }, { voice: null, lang: 'iw-IL' }];
      if (failedWay) ways.splice(0, failedWay);
      const go = (w = 0) => {
        const way = ways[w];
        const u = new SpeechSynthesisUtterance(text);
        current = u;
        u.lang = way.lang; if (way.voice) u.voice = way.voice; u.rate = 0.95;
        Speech.log = Speech.log || [];
        const t0 = Date.now(), lg = { text: text.slice(0, 30), events: [way.lang + (way.voice ? ' + קול' : '')] };
        Speech.log.unshift(lg); Speech.log.length = Math.min(Speech.log.length, 5);
        u.onstart = () => lg.events.push('start ' + (Date.now() - t0) + 'ms');
        u.onend = () => { lg.events.push('end'); res(); };
        u.onerror = e => {
          lg.events.push('error: ' + e.error);
          if (e.error === 'interrupted' || e.error === 'canceled') return res();
          if (w + 1 < ways.length) { failedWay++; setTimeout(() => go(w + 1), 120); return; }
          if (!Speech.warned) { Speech.warned = true; toast('ההקראה נכשלה (' + e.error + '). פתחו כניסת הורים › בדיקת הקראה.'); } res();
        };
        try { ss.resume(); } catch (e) {}
        ss.speak(u);
      };
      // Chrome on Android silently drops an utterance spoken right after cancel()
      if (ss.speaking || ss.pending) { ss.cancel(); setTimeout(go, 150); }
      else if (Date.now() - lastCancel < 150) setTimeout(go, 150); else go();
      setTimeout(res, 4000 + text.length * 150);
    });
  }
  const voiceInfo = () => {
    if (!('speechSynthesis' in window)) return { ok: false, why: 'none' };
    if (!voice) pickVoice();
    const n = speechSynthesis.getVoices().length;
    return voice ? { ok: true, name: voice.name } : { ok: false, why: n ? 'nohebrew' : 'novoices' };
  };
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  // Listen to the child. Phones end recognition at the first short pause, so it is started again
  // until the child has been quiet for `quietMs` after speaking, nothing was heard for `waitMs`,
  // `maxMs` passed, or stop() is called (the mic button).
  function listen({ quietMs = 2500, waitMs = 8000, maxMs = 20000, onInterim } = {}) {
    let finish = () => {};
    const done = new Promise((resolve, reject) => {
      if (!Rec) return reject(new Error('unsupported'));
      stop();
      const finals = [], t0 = Date.now();
      let alts = [], interim = '', over = false, timer, maxTimer, r, starts = 0, lastStart = 0;
      const text = () => (finals.join(' ') + ' ' + interim).trim();
      const end = () => { if (over) return; over = true; clearTimeout(timer); clearTimeout(maxTimer); try { r && r.stop(); } catch (e) {} setTimeout(() => resolve({ text: text(), alts }), 350); };
      const wait = ms => { clearTimeout(timer); timer = setTimeout(end, ms); };
      finish = end;
      function begin() {
        if (over) return;
        r = new Rec();
        r.lang = 'he-IL'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
        r.onresult = e => {
          interim = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const res = e.results[i];
            if (res.isFinal) { finals.push(res[0].transcript); alts = alts.concat(Array.from(res).map(a => a.transcript)); }
            else interim += res[0].transcript;
          }
          if (onInterim) onInterim(text());
          wait(quietMs);
        };
        const firstRun = !lastStart;
        r.onerror = e => {
          if (e.error !== 'not-allowed' && e.error !== 'service-not-allowed') return;
          // iPhone may refuse a restart that was not started by a tap: keep what was heard
          if (!firstRun) return end();
          over = true; clearTimeout(timer); clearTimeout(maxTimer); reject(new Error(e.error));
        };
        r.onend = () => {
          if (interim) { finals.push(interim); interim = ''; }
          if (over) return;
          // start again, unless it keeps ending at once (then give up)
          if (Date.now() - lastStart < 400 && ++starts > 5) return end();
          setTimeout(begin, 80);
        };
        lastStart = Date.now();
        try { r.start(); } catch (e) { setTimeout(begin, 200); }
      }
      wait(waitMs);
      maxTimer = setTimeout(end, maxMs);
      begin();
    });
    return { done, stop: () => finish() };
  }
  // iPhone and iPad have no speech recognition in a Home Screen web app or inside another app's browser,
  // and some devices refuse it (Siri or Dictation off). Then the game checks against the parent's recordings.
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Chrome, Firefox and Edge on iPhone/iPad run on Apple's engine without speech recognition.
  const iosOther = ios && /CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
  let recBroken = iosOther ? 'ios-browser'
    : ios && (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) ? 'standalone' : '';
  return {
    say: speak, tts: say, stop, listen, voiceInfo, hasClips: () => clips.size > 0,
    get canListen() { return !!Rec && !recBroken; },
    get recError() { return recBroken; },
    markBroken(code) { recBroken = code || 'failed'; }
  };
})();

// ===================== Themes =====================
// Any child can pick any world; boy/girl only changes how instructions are phrased.
const THEMES = {
  // levelUp: a new level in the same form; evolve: a new form; forms: the five forms' names
  space: { name: 'חלל ורובוטים', levelUp: 'הרובוט שלך השתדרג!', evolve: 'הרובוט שלך התפתח!', forms: ['רובוט כדור', 'רובוט קטן', 'רובוט חוקר', 'רובוט לוחם', 'רובוט הזהב האגדי'] },
  dino: { name: 'דינוזאורים', levelUp: 'הדינוזאור שלך גדל!', evolve: 'הדינוזאור שלך התפתח!', forms: ['ביצה', 'דינוזאור תינוק', 'דינוזאור צעיר', 'דינוזאור לוחם', 'מלך הדרקונים'] },
  magic: { name: 'ממלכת קסמים', levelUp: 'הפיה שלך קיבלה כוח קסם חדש!', evolve: 'הפיה שלך התפתחה!', forms: ['ניצן קסום', 'פיה תינוקת', 'פיה קטנה', 'פיה גדולה', 'מלכת הפיות'] },
  nature: { name: 'חיות וטבע', levelUp: 'החתול שלך גדל!', evolve: 'החתול שלך התפתח!', forms: ['גור ישן', 'גור חתולים', 'חתול צעיר', 'חתול הרפתקן', 'מלך החתולים'] }
};
// Successes in each world, per player: they make the world's companion grow.
const buddyKey = (t, pid) => 'buddy|' + (pid || S.player.id) + '|' + t;
async function buddyCount(t) { return (await DB.get('kv', buddyKey(t))) || 0; }
async function buddyBump(t) { const n = (await buddyCount(t)) + 1; await DB.put('kv', buddyKey(t), n); return n; }
function buddyBar(n) {
  const p = Buddies.progress(n);
  return `<div class="lvbar"><b>רמה ${p.level + 1}</b><span><i style="width:${Math.round(p.frac * 100)}%"></i></span></div>`;
}
const MIC = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const SPK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const GEM = `<svg viewBox="0 0 24 24" class="gem" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="#5ad1ff"/><path d="M6 3l4 6h4l4-6M2 9h20M10 9l2 12 2-12" stroke="#1b6e9c" stroke-width="1" fill="none"/><path d="M6 3l4 6L2 9z" fill="#9fe6ff"/></svg>`;

// A speaker button that reads an instruction aloud. `text` is read as given;
// el: read the current text of the element with that id instead.
const SAY = (text, el) => `<span role="button" tabindex="0" class="say" ${el ? `data-say-el="${el}"` : `data-say="${esc(JSON.stringify(text))}"`} aria-label="הקראה">${SPK}</span>`;
document.addEventListener('click', e => {
  const b = e.target.closest('.say');
  if (!b) return;
  e.stopPropagation(); e.preventDefault();
  let t;
  if (b.dataset.sayEl) { const el = document.getElementById(b.dataset.sayEl); t = el && (el.dataset.parts ? JSON.parse(el.dataset.parts) : el.textContent); }
  else t = JSON.parse(b.dataset.say);
  if (t) Speech.say(t);
  const v = Speech.voiceInfo();
  if (!v.ok && !Speech.hasClips()) toast(VOICE_HELP);
}, true);
const VOICE_HELP = 'לא נמצא במכשיר קול שמקריא עברית. באנדרואיד: הגדרות › מערכת › שפות וקלט › פלט של טקסט לדיבור › מנוע Google › התקנת נתוני קול › עברית. באייפד: הגדרות › נגישות › תוכן מוקרא › קולות › עברית.';
// ===================== Microphone permission =====================
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Ask for the microphone (this shows the browser's own "allow" popup when it has not been answered yet).
async function ensureMic() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'unsupported';
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach(t => t.stop());
    Audio16.releaseMic(); // iPhone mutes the older stream now: let the next recording open a fresh one
    return 'ok';
  } catch (e) { return e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'denied' : 'error'; }
}
// A window that asks for the microphone again and, if the browser blocks it, says how to allow it.
function micHelp(why) {
  return new Promise(done => {
    const d = document.createElement('div');
    d.className = 'levelup mic-help';
    if (why === 'rec') {
      // the microphone works, but this browser cannot turn speech into text
      d.innerHTML = `<div class="lucard mic-card">
        <h2 class="ask">זיהוי הדיבור לא זמין כאן ${SAY('המיקרופון מאושר, אבל בדפדפן הזה אי אפשר לבדוק קריאה. בקשו עזרה מאבא או מאמא.')}</h2>
        <p>המיקרופון מאושר, אבל הדפדפן הזה לא מתרגם דיבור לטקסט${Speech.recError ? ` <bdi dir="ltr">(${esc(Speech.recError)})</bdi>` : ''}.</p>
        <ol>${IS_IOS
          ? '<li>פתחו את הקישור ישירות ב-<b>Safari</b>: לא מתוך אפליקציה אחרת (כמו Claude או וואטסאפ) ולא מסמל באפליקציות של המסך הראשי.</li><li>בהגדרות המכשיר: <b>Siri</b> פעיל, ו-כללי › מקלדת › <b>הפעלת הכתבה</b> פעיל.</li>'
          : '<li>פתחו את הקישור ב-<b>Chrome</b>, לא מתוך אפליקציה אחרת.</li><li>ודאו שאפליקציית Google מותקנת ומעודכנת.</li>'}</ol>
        <p>בינתיים: אם ההורה מקליט את המילים והסיפור בכניסת הורים, המשחק בודק את הקריאה לפי ההקלטות גם בלי זיהוי דיבור.</p>
        <div class="row"><button class="go" id="micclose">הבנתי</button></div></div>`;
      document.body.appendChild(d);
      d.querySelector('#micclose').onclick = () => { d.remove(); done(false); };
      Speech.say('המיקרופון מאושר, אבל בדפדפן הזה אי אפשר לבדוק קריאה. בקשו עזרה מאבא או מאמא.');
      return;
    }
    const steps = why === 'service-not-allowed' && IS_IOS
      ? '<li>בהגדרות של המכשיר: כללי › מקלדת › להפעיל את <b>הכתבה</b>.</li><li>ואז לחזור למשחק ולנסות שוב.</li>'
      : IS_IOS
        ? '<li>ב-Safari: ללחוץ על <b>aA</b> (או על סמל ההגדרות) בשורת הכתובת › <b>הגדרות אתר</b> › <b>מיקרופון</b> › לאפשר.</li><li>אם זה לא עוזר: הגדרות המכשיר › Safari › מיקרופון › לשאול או לאפשר.</li><li>ואז לרענן את הדף.</li>'
        : '<li>ב-Chrome: ללחוץ על הסמל שליד כתובת האתר › <b>הרשאות</b> › <b>מיקרופון</b> › לאפשר.</li><li>ואז לרענן את הדף.</li>';
    d.innerHTML = `<div class="lucard mic-card">
      <div class="mic big-mic">${MIC}</div>
      <h2 class="ask">צריך לאשר את המיקרופון ${SAY('כדי שאשמע אותך קורא, צריך לאשר את המיקרופון. לחצו על הכפתור הצהוב, ואז על אישור.')}</h2>
      <p>כדי שהמשחק ישמע את הקריאה, לחצו על הכפתור ואז על <b>אישור</b> או <b>לאפשר</b> בחלון שנפתח.</p>
      <button class="go" id="micallow">לאשר מיקרופון</button>
      <div id="micsteps" hidden><p><b>החלון לא נפתח? הדפדפן חוסם את המיקרופון. כך פותחים אותו:</b></p><ol>${steps}</ol>
      <p class="hint">אם פתחתם את הקישור מתוך אפליקציה אחרת (למשל וואטסאפ), פתחו אותו ב-${IS_IOS ? 'Safari' : 'Chrome'}.</p></div>
      <div class="row"><button class="ghost" id="micclose">סגירה</button></div></div>`;
    document.body.appendChild(d);
    const close = ok => { d.remove(); done(ok); };
    if (why === 'service-not-allowed' || why === 'rec') d.querySelector('#micsteps').hidden = false;
    d.querySelector('#micallow').onclick = async () => {
      const m = await ensureMic();
      if (m === 'ok' && why !== 'service-not-allowed') return close(true);
      d.querySelector('#micsteps').hidden = false;
    };
    d.querySelector('#micclose').onclick = () => close(false);
    Speech.say('כדי שאשמע אותך קורא, צריך לאשר את המיקרופון. לחצו על הכפתור הצהוב, ואז על אישור.');
  });
}

function toast(text) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = text; el.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 9000);
}

const VERSION = '24';

// ===================== App state =====================
const S = { player: null, sheet: null, theme: 'space', stage: null };
const app = document.getElementById('app');
const g = (m, f) => (S.player && S.player.gender === 'f' ? f : m);
const STAGES = [
  { id: 'sounds', name: 'צלילים', field: 'sounds' },
  { id: 'words', name: 'מילים', field: 'words' },
  { id: 'story', name: 'סיפור', field: 'story' }
];
const audioKey = (sheetId, field, i) => `${sheetId}|${field}|${i}`;

function setTheme(t) { S.theme = t; document.documentElement.dataset.world = t; }
function show(html) { app.innerHTML = html; window.scrollTo(0, 0); }
function on(sel, ev, fn) { app.querySelectorAll(sel).forEach(el => el.addEventListener(ev, fn)); }
const uid = () => Math.random().toString(36).slice(2, 10);

async function sheets() { return (await DB.all('sheets')).map(r => r.value).sort((a, b) => a.created - b.created); }
async function players() { return (await DB.all('players')).map(r => r.value).sort((a, b) => a.created - b.created); }
async function score(pid, sid) { return (await DB.get('scores', pid + '|' + sid)) || { stages: {} }; }
const sheetTotal = sc => STAGES.reduce((a, s) => a + ((sc.stages[s.id] || {}).best || 0), 0);

// ===================== Home: who is playing =====================
async function home() {
  setTheme('home');
  const ps = await players();
  const totals = {};
  for (const r of await DB.all('scores')) {
    const pid = r.key.split('|')[0];
    totals[pid] = (totals[pid] || 0) + sheetTotal(r.value);
  }
  show(`
    <header class="top"><h1>קוראים עם יהלומים</h1><button class="link" id="admin">כניסת הורים</button></header>
    <section class="who">
      <h2 class="ask">מי משחק היום? ${SAY('מי משחק היום? לחצו על השם שלכם. אם אתם משחקים בפעם הראשונה, לחצו על הפלוס, שחקן חדש.')}</h2>
      <div class="players">
        ${ps.map(p => `<button class="player" data-id="${esc(p.id)}"><span class="avatar">${esc(p.name.slice(0, 1))}</span><b>${esc(p.name)}</b><small>${GEM}${totals[p.id] || 0}</small></button>`).join('')}
        <button class="player add" id="newp"><span class="avatar">+</span><b>שחקן חדש</b></button>
      </div>
    </section>`);
  on('.player[data-id]', 'click', async e => {
    S.player = ps.find(p => p.id === e.currentTarget.dataset.id);
    sheetList(true);
  });
  on('#newp', 'click', newPlayer);
  on('#admin', 'click', adminGate);
  Speech.say(ps.length ? 'מי משחק היום? לחצו על השם שלכם' : 'שלום! לחצו על הפלוס, שחקן חדש, כדי להתחיל');
}

function newPlayer() {
  show(`
    <header class="top"><button class="back" id="back">חזרה</button><h1>שחקן חדש</h1></header>
    <section class="card form">
      <p class="big ask">מה השם שלך? ${SAY(Speech.canListen ? 'מה השם שלך? לחצו על המיקרופון הכתום ותגידו את השם בקול. אפשר גם לבקש מאבא או מאמא להקליד אותו.' : 'מה השם שלך? בקשו מאבא או מאמא להקליד את השם.')}</p>
      <div class="row"><input id="pname" autocomplete="off" placeholder="השם הפרטי שלי" maxlength="20">
      ${Speech.canListen ? `<button class="mic small" id="saymic" aria-label="אמור את שמך">${MIC}</button>` : ''}</div>
      <p class="hint">להורים: מספיק שם פרטי, בלי שם משפחה. <a href="privacy.html">פרטיות</a></p>
      <p class="hint ask" id="namehint">${Speech.canListen ? 'אפשר ללחוץ על המיקרופון ולהגיד את השם' : ''}</p>
      <p class="big ask">אני ${SAY('אתה בן או את בת? לחצו על הכפתור הנכון: בן, או בת.')}</p>
      <div class="row gender"><button class="choice" data-g="m">בן</button><button class="choice" data-g="f">בת</button></div>
      <div class="row"><button class="go" id="save" disabled>יאללה, מתחילים</button>${SAY('כשהשם כתוב ובחרתם בן או בת, לחצו על הכפתור הכחול, יאללה מתחילים.')}</div>
    </section>`);
  let gender = null;
  const name = app.querySelector('#pname'), save = app.querySelector('#save');
  const check = () => { save.disabled = !(name.value.trim() && gender); };
  name.addEventListener('input', check);
  on('.choice', 'click', e => {
    gender = e.currentTarget.dataset.g;
    app.querySelectorAll('.choice').forEach(b => b.classList.toggle('on', b === e.currentTarget));
    check();
  });
  on('#saymic', 'click', async e => {
    const btn = e.currentTarget; btn.classList.add('live');
    app.querySelector('#namehint').textContent = 'מקשיב...';
    try {
      const r = await Speech.listen().done;
      if (r.text) { name.value = bare(r.text).split(' ').slice(0, 2).join(' '); check(); }
      app.querySelector('#namehint').textContent = r.text ? 'אם השם לא נכון, אפשר לתקן אותו' : 'לא שמעתי, נסו שוב';
    } catch (err) {
      app.querySelector('#namehint').textContent = 'המיקרופון לא זמין, אפשר להקליד';
      if (/not-allowed/.test(err.message)) micHelp(err.message);
    }
    btn.classList.remove('live');
  });
  on('#back', 'click', home);
  on('#save', 'click', async () => {
    const p = { id: uid(), name: name.value.trim(), gender, created: Date.now() };
    await DB.put('players', p.id, p);
    S.player = p; sheetList(true);
  });
  Speech.say('מה השם שלך? אפשר ללחוץ על המיקרופון ולהגיד אותו');
}

// ===================== Sheets for a player =====================
async function sheetList(greet) {
  setTheme('home');
  const ss = await sheets();
  const scs = await Promise.all(ss.map(s => score(S.player.id, s.id)));
  const total = scs.reduce((a, s) => a + sheetTotal(s), 0);
  show(`
    <header class="top"><button class="back" id="back">חזרה</button><h1>שלום ${esc(S.player.name)}</h1><span class="gems">${GEM}<b>${total}</b></span></header>
    <section><h2 class="ask">${g('בחר', 'בחרי')} דף קריאה ${SAY(g('בחר דף קריאה. כל דף הוא שבוע של קריאה. לחץ על המספר של הדף.', 'בחרי דף קריאה. כל דף הוא שבוע של קריאה. לחצי על המספר של הדף.'))}</h2>
      <div class="sheets">${ss.map((s, i) => {
        const t = sheetTotal(scs[i]);
        return `<button class="sheet" data-id="${esc(s.id)}"><span class="num">${i + 1}</span><b>${esc(s.title)} ${SAY(['דף מספר', i + 1, 'יש לך', t, 'יהלומים בדף הזה.'])}</b>
          <span class="stars">${STAGES.map(st => `<i class="${(scs[i].stages[st.id] || {}).best ? 'done' : ''}"></i>`).join('')}</span>
          <small>${GEM}${t} מתוך 300</small></button>`;
      }).join('') || `<p class="hint ask">עוד אין דפים. ההורה צריך להוסיף דף בכניסת הורים. ${SAY('עוד אין דפים. בקשו מאבא או מאמא להוסיף דף.')}</p>`}</div>
    </section>`);
  on('#back', 'click', home);
  on('.sheet', 'click', e => { S.sheet = ss.find(s => s.id === e.currentTarget.dataset.id); pickTheme(); });
  // Greet the player by name when they pick themselves on the home screen.
  Speech.say(greet ? ['שלום', S.player.name, g('בחר דף קריאה', 'בחרי דף קריאה')] : g('בחר דף קריאה', 'בחרי דף קריאה'));
}

async function pickTheme() {
  setTheme('home');
  const keys = Object.keys(THEMES);
  const counts = {};
  for (const k of keys) counts[k] = await buddyCount(k);
  show(`
    <header class="top"><button class="back" id="back">חזרה</button><h1 class="ask">${g('בחר', 'בחרי')} עולם ${SAY(g('באיזה עולם תרצה לשחק? יש ארבעה עולמות: חלל ורובוטים, דינוזאורים, ממלכת קסמים, וחיות וטבע. לחץ על התמונה שאתה אוהב.', 'באיזה עולם תרצי לשחק? יש ארבעה עולמות: חלל ורובוטים, דינוזאורים, ממלכת קסמים, וחיות וטבע. לחצי על התמונה שאת אוהבת.'))}</h1></header>
    <div class="themes">${keys.map(k => `<button class="theme t-${k}" data-t="${k}">${Buddies.svg(k, counts[k])}<b>${THEMES[k].name}</b>${buddyBar(counts[k])}</button>`).join('')}</div>`);
  on('#back', 'click', sheetList);
  on('.theme', 'click', e => { setTheme(e.currentTarget.dataset.t); stageMap(); });
  Speech.say(g('באיזה עולם תרצה לשחק היום?', 'באיזה עולם תרצי לשחק היום?'));
}

async function stageMap() {
  const sc = await score(S.player.id, S.sheet.id);
  const bc = await buddyCount(S.theme);
  show(`
    <header class="top"><button class="back" id="back">חזרה</button><h1>${esc(S.sheet.title)}</h1><span class="gems">${GEM}<b>${sheetTotal(sc)}</b></span></header>
    <section class="map">
      <div class="guide"><div class="buddywrap">${Buddies.svg(S.theme, bc)}${buddyBar(bc)}</div><p class="bubble" id="mapbubble">${g('בחר שלב. בכל שלב אפשר לזכות עד 100 יהלומים!', 'בחרי שלב. בכל שלב אפשר לזכות עד 100 יהלומים!')}</p>${SAY(g('בחר שלב. שלב אחד: צלילים. שלב שתיים: מילים. שלב שלוש: סיפור. בכל שלב אפשר לזכות עד מאה יהלומים.', 'בחרי שלב. שלב אחד: צלילים. שלב שתיים: מילים. שלב שלוש: סיפור. בכל שלב אפשר לזכות עד מאה יהלומים.'))}</div>
      <div class="path">${STAGES.map((st, i) => {
        const b = (sc.stages[st.id] || {}).best;
        return `<button class="stage" data-i="${i}"><span class="step">${i + 1}</span><b>${st.name}</b><small>${b != null ? GEM + b : 'עוד לא שיחקת'}</small></button>`;
      }).join('')}</div>
    </section>`);
  on('#back', 'click', pickTheme);
  on('.stage', 'click', async e => {
    const st = STAGES[+e.currentTarget.dataset.i];
    // ask for the microphone now, inside the tap, so the browser shows its popup
    const m = await ensureMic();
    if (m === 'denied' && !(await micHelp('denied'))) return;
    play(st);
  });
  Speech.say(g('בחר שלב', 'בחרי שלב'));
}

// ===================== Playing a stage =====================
async function loadRefs(field) {
  const items = S.sheet[field];
  const refs = [];
  for (let i = 0; i < items.length; i++) {
    const a = await DB.get('audio', audioKey(S.sheet.id, field, i));
    refs.push(a ? a.pcm : null);
  }
  return refs;
}

async function play(stage) {
  S.stage = stage;
  const items = S.sheet[stage.field];
  const refs = await loadRefs(stage.field);
  const missing = refs.filter(r => !r).length;
  // The sound stage can only be checked against the parent's recordings.
  if (stage.id === 'sounds' && missing) {
    show(`<header class="top"><button class="back" id="back">חזרה</button><h1>${stage.name}</h1></header>
      <section class="card"><p class="big ask">הצלילים של הדף הזה עוד לא הוקלטו. ${SAY('השלב הזה עוד לא מוכן. בקשו מאבא או מאמא להקליט את הצלילים, ובינתיים אפשר לשחק בשלב אחר.')}</p><p>ההורה צריך להיכנס לכניסת הורים ולהקליט אותם.</p></section>`);
    on('#back', 'click', stageMap); return;
  }
  if (stage.id !== 'sounds' && !Speech.canListen && missing) {
    show(`<header class="top"><button class="back" id="back">חזרה</button><h1>${stage.name}</h1></header>
      <section class="card"><p class="big ask">השלב הזה עוד לא מוכן בדפדפן הזה. ${SAY('השלב הזה עוד לא מוכן. בקשו מאבא או מאמא להקליט אותו, ובינתיים אפשר לשחק בשלב אחר.')}</p>
        <p>בדפדפן הזה אין זיהוי דיבור, ולכן המשחק בודק את הקריאה לפי ההקלטות של ההורה. חסרות ${missing} הקלטות של ${stage.id === 'story' ? 'הסיפור' : 'המילים'} בדף הזה: ההורה צריך להיכנס לכניסת הורים › הקלטה ולהקליט אותן.</p>
        <p class="hint">${IS_IOS ? 'אפשר גם לפתוח את הקישור ישירות ב-Safari, שם יש זיהוי דיבור.' : 'אפשר גם לשחק ב-Chrome, שם יש זיהוי דיבור.'}</p></section>`);
    on('#back', 'click', stageMap); return;
  }
  // Prepare features of the sounds for comparison.
  let feats = null;
  if (refs.every(Boolean) && (stage.id === 'sounds' || !Speech.canListen)) {
    feats = refs.map(p => Audio16.mfcc(Audio16.trim(p) || p, 1));
  }
  const results = new Array(items.length).fill(null); // 0..1 per item
  let idx = 0, tries = 0;
  // Sounds and words: 4 tries before the parent's recording is played. Each failed try lowers the item's value.
  const WORD_TRIES = 4;
  // Story: up to 10 tries per sentence. A word earns less the more tries it took.
  const STORY_TRIES = 10;
  const wordValue = t => (WORD_TRIES - t) / WORD_TRIES;      // 1, 0.75, 0.5, 0.25
  const storyValue = t => Math.max(0.1, 1 - t * 0.1);        // 1, 0.9 ... 0.1

  const intro = {
    sounds: g('קרא את הצליל. לחץ על המיקרופון ואמור אותו בקול.', 'קראי את הצליל. לחצי על המיקרופון ואמרי אותו בקול.'),
    words: g('קרא את המילה. לחץ על המיקרופון ואמור אותה בקול.', 'קראי את המילה. לחצי על המיקרופון ואמרי אותה בקול.'),
    story: g('קרא את המשפט בקול, מילה אחרי מילה.', 'קראי את המשפט בקול, מילה אחרי מילה.')
  }[stage.id];

  let bc = await buddyCount(S.theme);
  function frame(inner) {
    const pct = Math.round(idx / items.length * 100);
    show(`
      <header class="top"><button class="back" id="back">יציאה</button><h1>${stage.name}</h1><span class="count">${idx + 1} מתוך ${items.length}</span></header>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <section class="stagebox">
        <div class="guide small"><div class="buddywrap" id="buddy">${Buddies.svg(S.theme, bc)}${buddyBar(bc)}</div><p class="bubble" id="bubble"></p>${SAY('', 'bubble')}</div>
        ${inner}
        <div class="controls">
          <button class="tool" id="hear" aria-label="שמע">${SPK}<span>${g('שמע', 'שמעי')}</span></button>
          <button class="mic" id="mic" aria-label="מיקרופון">${MIC}</button>
          <button class="tool" id="again" aria-label="הוראות"><b class="q">?</b><span>הוראות</span></button>
        </div>
        <div class="meter"><i id="lvl"></i></div>
      </section>`);
    on('#back', 'click', () => { Audio16.releaseMic(); stageMap(); });
    on('#again', 'click', () => Speech.say(intro));
    on('#hear', 'click', hearModel);
  }
  const bubble = (...parts) => { const b = app.querySelector('#bubble'); if (b) { b.textContent = parts.join(' '); b.dataset.parts = JSON.stringify(parts); } };
  async function hearModel() {
    if (refs[idx]) await Audio16.play(refs[idx]);
    else await Speech.tts(bare(items[idx]));
  }

  function render() {
    const it = items[idx];
    if (stage.id === 'sounds') frame(`<div class="target sound">${esc(it)}</div>`);
    else if (stage.id === 'words') {
      frame(`<div class="target word">${esc(it)}</div>
        <button class="split" id="split">${g('חלק', 'חלקי')} להברות</button><div class="syl" id="syl" hidden>${syllables(it).map(s => `<span>${esc(s)}</span>`).join('')}</div>`);
      on('#split', 'click', () => { app.querySelector('#syl').hidden = false; });
    } else {
      const ws = it.split(/\s+/);
      frame(`<div class="target story">${ws.map((w, i) => `<span data-w="${i}">${esc(w)}</span>`).join(' ')}</div>`);
    }
    bubble(intro, g('כדי לשמוע איך קוראים, לחץ על שמע.', 'כדי לשמוע איך קוראים, לחצי על שמעי.'));
    app.querySelector('#mic').onclick = attempt;
    if (idx === 0 && tries === 0) Speech.say(intro);
  }

  let busy = false;
  async function attempt() {
    if (busy) return; busy = true;
    Speech.stop();
    const mic = app.querySelector('#mic'); mic.classList.add('live');
    const lvl = app.querySelector('#lvl');
    let verdict;
    try {
      if (stage.id === 'story' && !feats) verdict = await checkSentence();
      else if (feats) {
        bubble(g('אני מקשיב...', 'אני מקשיבה...'));
        const rec = Audio16.record({ maxMs: stage.id === 'story' ? 40000 : 8000, silenceMs: stage.id === 'story' ? 3000 : 1600, onLevel: v => { if (lvl) lvl.style.width = (v * 100) + '%'; } });
        mic.onclick = () => rec.stop();
        const pcm = await rec.done;
        mic.onclick = attempt;
        const refsF = feats.map((f, i) => ({ feat: f, same: bare(items[i]) === bare(items[idx]) && items[i] === items[idx] }));
        const j = Audio16.judge(pcm, refsF);
        verdict = j.heard ? (j.ok ? 1 : 0) : null;
      } else {
        bubble(g('אני מקשיב...', 'אני מקשיבה...'));
        // stop as soon as the word is heard; otherwise wait for a pause after speaking
        const hit = h => wordMatch(h, items[idx]) || bare(h).split(' ').some(x => wordMatch(x, items[idx]));
        const l = Speech.listen({ quietMs: 2500, waitMs: 8000, maxMs: 15000, onInterim: h => { if (hit(h)) setTimeout(() => l.stop(), 300); } });
        mic.onclick = () => l.stop();
        const r = await l.done;
        mic.onclick = attempt;
        const heard = [r.text].concat(r.alts).filter(Boolean);
        if (!heard.length) verdict = null;
        else verdict = heard.some(hit) ? 1 : 0;
      }
    } catch (err) {
      mic.onclick = attempt;
      mic.classList.remove('live'); busy = false;
      const denied = /not-allowed/.test(err.message) || err.name === 'NotAllowedError';
      if (!denied) { bubble('המיקרופון לא עבד, נסו שוב'); return; }
      if (err.name !== 'NotAllowedError' && await ensureMic() === 'ok') {
        // the microphone is allowed but speech recognition is not: check against the parent's recordings
        Speech.markBroken(err.message);
        if (refs.every(Boolean)) {
          feats = refs.map(p => Audio16.mfcc(Audio16.trim(p) || p, 1));
          bubble(g('לחץ שוב על המיקרופון וקרא.', 'לחצי שוב על המיקרופון וקראי.'));
        } else {
          bubble('בדפדפן הזה אי אפשר לבדוק קריאה');
          micHelp('rec');
        }
        return;
      }
      bubble('צריך לאשר גישה למיקרופון');
      micHelp(err.message);
      return;
    }
    mic.classList.remove('live'); if (lvl) lvl.style.width = '0';
    busy = false;
    if (verdict === null) { bubble(g('לא שמעתי. נסה שוב, קצת יותר חזק.', 'לא שמעתי. נסי שוב, קצת יותר חזק.')); Speech.say(g('לא שמעתי. נסה שוב', 'לא שמעתי. נסי שוב')); return; }
    if (stage.id === 'story' && !feats) return; // the sentence check moves on by itself
    await settle(verdict);
  }

  async function settle(ok) {
    if (ok) {
      results[idx] = wordValue(tries);
      await Promise.all([celebrate(), grow()]);
      bubble(['כל הכבוד!', 'מצוין!', 'יפה מאוד!', 'נהדר!'][Math.floor(Math.random() * 4)]);
      await Speech.say('כל הכבוד');
      next();
    } else if (tries < WORD_TRIES - 1) {
      tries++;
      bubble(g('כמעט! נסה שוב.', 'כמעט! נסי שוב.'), 'ניסיון', tries + 1, 'מתוך', WORD_TRIES);
      await Speech.say(g('כמעט. נסה שוב', 'כמעט. נסי שוב'));
    } else {
      results[idx] = 0;
      bubble(g('בוא נשמע יחד, ואז תגיד אחריי.', 'בואי נשמע יחד, ואז תגידי אחריי.'));
      await Speech.say(g('בוא נשמע יחד', 'בואי נשמע יחד'));
      await hearModel();
      bubble(g('עכשיו אתה. לחץ על המיקרופון.', 'עכשיו את. לחצי על המיקרופון.'));
      tries = WORD_TRIES;
      // a repeat after the model earns nothing but lets the child finish the item
      app.querySelector('#mic').onclick = async () => {
        if (busy) return; busy = true;
        app.querySelector('#mic').classList.add('live');
        try {
          if (feats) await Audio16.record({}).done; else await Speech.listen().done;
        } catch (e) {}
        busy = false;
        bubble('יופי!'); await Speech.say('יופי'); next();
      };
    }
  }

  // Story: mark words as they are heard. Words read on the first go earn full value,
  // each later try earns a little less, up to STORY_TRIES tries per sentence.
  const storyWords = [];
  async function checkSentence() {
    const ws = items[idx].split(/\s+/);
    const marks = ws.map((_, i) => (storyWords[idx] || [])[i] || null);
    const pass = storyValue(tries);
    bubble(g('אני מקשיב... כשתסיים, לחץ שוב על המיקרופון.', 'אני מקשיבה... כשתסיימי, לחצי שוב על המיקרופון.'));
    const paint = heardText => {
      const hw = bare(heardText).split(' ').filter(Boolean);
      let from = 0;
      ws.forEach((w, i) => {
        if (!bare(w)) { marks[i] = marks[i] || 1; return; }
        if (marks[i]) return;
        for (let k = from; k < Math.min(hw.length, from + 4); k++) {
          if (wordMatch(hw[k], w)) { marks[i] = pass; from = k + 1; break; }
        }
      });
      ws.forEach((_, i) => { const el = app.querySelector(`[data-w="${i}"]`); if (el) el.className = marks[i] ? 'ok' : ''; });
    };
    // a long, patient listen: stops after 4 seconds of quiet, when every word was read, or on the mic button
    const l = Speech.listen({ quietMs: 4000, waitMs: 9000, maxMs: 60000, onInterim: h => { paint(h); if (marks.every(Boolean)) setTimeout(() => l.stop(), 300); } });
    app.querySelector('#mic').onclick = () => l.stop();
    const r = await l.done;
    app.querySelector('#mic').onclick = attempt;
    if (!r.text) return null;
    paint(r.text); r.alts.forEach(paint);
    storyWords[idx] = marks;
    const missed = marks.filter(m => !m).length;
    if (!missed || tries >= STORY_TRIES - 1) {
      ws.forEach((_, i) => { const el = app.querySelector(`[data-w="${i}"]`); if (el && !marks[i]) el.className = 'miss'; });
      results[idx] = marks.reduce((a, m) => a + (m || 0), 0) / ws.length;
      if (results[idx] >= 0.5) await grow();
      if (!missed) { await celebrate(); bubble('כל הכבוד!'); await Speech.say('כל הכבוד'); }
      else { bubble(g('בוא נשמע את המשפט.', 'בואי נשמע את המשפט.')); await hearModel(); }
      setTimeout(next, 900);
    } else {
      tries++;
      ws.forEach((_, i) => { const el = app.querySelector(`[data-w="${i}"]`); if (el && !marks[i]) el.className = 'miss'; });
      bubble(g('יפה! נסה שוב את המילים האדומות.', 'יפה! נסי שוב את המילים האדומות.'), 'ניסיון', tries + 1, 'מתוך', STORY_TRIES);
      await Speech.say(g('יפה. נסה שוב את המילים האדומות', 'יפה. נסי שוב את המילים האדומות'));
    }
    return 1;
  }

  // The companion grows a little with every success; at a new level it shows off.
  async function grow() {
    const before = Buddies.levelOf(bc);
    bc = await buddyBump(S.theme);
    const after = Buddies.levelOf(bc);
    const wrap = app.querySelector('#buddy');
    if (wrap) {
      wrap.innerHTML = Buddies.svg(S.theme, bc) + buddyBar(bc);
      // a cheer move: jump, dance, spin or hop
      if (after === before) await Buddies.cheer(wrap.querySelector('.buddy'));
    }
    if (after > before) await levelUp(after);
  }
  async function levelUp(level) {
    const d = document.createElement('div');
    d.className = 'levelup';
    const T = THEMES[S.theme], form = Buddies.formOf(level), evolved = form !== Buddies.formOf(level - 1);
    const title = evolved ? T.evolve : T.levelUp;
    // on a new form, the old form flips and comes down as the new one
    d.innerHTML = `<div class="lucard"><div class="buddy evo">${Buddies.svg(S.theme, evolved ? bc - 1 : bc, 'buddy big')}</div><h2>${esc(title)}</h2><p>${evolved ? esc(T.forms[form]) + ' · ' : ''}רמה ${level + 1}</p></div>`;
    document.body.appendChild(d);
    const card = d.querySelector('.lucard');
    for (let i = 0; i < 14; i++) {
      const b = document.createElement('i');
      const a = Math.PI * 2 * i / 14;
      b.className = 'burst';
      b.style.setProperty('--x', Math.round(Math.cos(a) * 190) + 'px');
      b.style.setProperty('--y', Math.round(Math.sin(a) * 190) + 'px');
      b.style.animationDelay = '.45s';
      card.appendChild(b);
    }
    celebrate(true);
    const buddy = d.querySelector('.evo');
    if (evolved) setTimeout(() => { buddy.innerHTML = Buddies.svg(S.theme, bc, 'buddy big'); }, 520);
    // a backflip, then a power pose
    await Promise.all([
      Speech.say(evolved ? [title, T.forms[form]] : title),
      Buddies.act(buddy, 'flip').then(() => Buddies.act(buddy, 'pose'))
    ]);
    await new Promise(r => setTimeout(r, 700));
    d.classList.add('out');
    setTimeout(() => d.remove(), 400);
  }

  function next() {
    idx++; tries = 0;
    if (idx >= items.length) return finish();
    render();
  }

  async function finish() {
    Audio16.releaseMic();
    const gems = Math.round(results.reduce((a, r) => a + (r || 0), 0) / items.length * 100);
    const key = S.player.id + '|' + S.sheet.id;
    const sc = await score(S.player.id, S.sheet.id);
    const prev = sc.stages[stage.id] || { best: 0, plays: 0 };
    sc.stages[stage.id] = { best: Math.max(prev.best || 0, gems), last: gems, plays: (prev.plays || 0) + 1, at: Date.now() };
    sc.theme = S.theme; sc.at = Date.now();
    await DB.put('scores', key, sc);
    show(`
      <section class="result">
        ${Buddies.svg(S.theme, bc)}
        <h1 class="ask" id="restitle">${gems === 100 ? 'קריאה מושלמת!' : 'סיימת את השלב!'} ${SAY([gems === 100 ? 'קריאה מושלמת!' : 'סיימת את השלב!', 'קיבלת', gems, 'יהלומים!', g('לחץ על לשלבים כדי לבחור שלב אחר, או על לשחק שוב.', 'לחצי על לשלבים כדי לבחור שלב אחר, או על לשחק שוב.')])}</h1>
        <p class="won">${GEM}<b id="count">0</b></p>
        <p>${prev.best && prev.best > gems ? `השיא שלך בשלב הזה: ${prev.best}` : ''}</p>
        <div class="row"><button class="go" id="map">לשלבים</button><button class="ghost" id="replay">לשחק שוב</button></div>
      </section>`);
    let c = 0; const el = app.querySelector('#count');
    const tick = () => { c = Math.min(gems, c + Math.max(1, Math.round(gems / 30))); el.textContent = c; if (c < gems) requestAnimationFrame(tick); };
    tick(); celebrate(true);
    const rb = app.querySelector('.result .buddy');
    setTimeout(() => Buddies.act(rb, gems >= 70 ? 'flip' : 'jump').then(() => gems >= 70 && Buddies.act(rb, 'dance')), 600);
    Speech.say([gems === 100 ? 'קריאה מושלמת!' : 'סיימת את השלב!', 'קיבלת', gems, 'יהלומים!']);
    on('#map', 'click', stageMap);
    on('#replay', 'click', () => play(stage));
  }

  render();
}

function celebrate(big) {
  const done = Audio16.chime(big);
  const n = big ? 24 : 8;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.className = 'spark'; d.innerHTML = GEM;
    d.style.left = (10 + Math.random() * 80) + 'vw';
    d.style.animationDelay = (Math.random() * 0.3) + 's';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1600);
  }
  return done;
}

// ===================== Parents' area =====================
async function adminGate() {
  const pin = await DB.get('kv', 'pin');
  show(`
    <header class="top"><button class="back" id="back">חזרה</button><h1>כניסת הורים</h1></header>
    <section class="card form">
      <p>${pin ? 'הקלידו את הקוד' : 'בחרו קוד של 4 ספרות לכניסת הורים'}</p>
      <input id="pin" inputmode="numeric" maxlength="4" autocomplete="off" type="password">
      <p class="hint" id="err"></p>
      <button class="go" id="ok">כניסה</button>
    </section>`);
  on('#back', 'click', home);
  on('#ok', 'click', async () => {
    const v = app.querySelector('#pin').value.trim();
    if (!/^\d{4}$/.test(v)) { app.querySelector('#err').textContent = 'צריך 4 ספרות'; return; }
    if (!pin) { await DB.put('kv', 'pin', v); admin(); }
    else if (v === pin) admin();
    else app.querySelector('#err').textContent = 'הקוד לא נכון';
  });
}

async function admin() {
  setTheme('home');
  const ss = await sheets();
  const ps = await players();
  const counts = {};
  for (const r of await DB.all('audio')) { const sid = r.key.split('|')[0]; counts[sid] = (counts[sid] || 0) + 1; }
  const scores = {};
  for (const r of await DB.all('scores')) scores[r.key] = r.value;
  const need = s => s.sounds.length + s.words.length + s.story.length;
  show(`
    <header class="top"><button class="back" id="back">יציאה</button><h1>כניסת הורים</h1></header>
    <section class="card">
      <h2>הקראה בקול</h2>
      <p id="voicestat"></p>
      <button class="ghost" id="testvoice">בדיקת הקראה</button>
    </section>
    <section class="card">
      <h2>דפי קריאה</h2>
      <table class="list"><thead><tr><th>דף</th><th>הקלטות</th><th></th></tr></thead><tbody>
      ${ss.map(s => `<tr><td>${esc(s.title)}</td><td>${counts[s.id] || 0} / ${need(s)}</td>
        <td class="acts"><button data-rec="${esc(s.id)}">הקלטה</button><button data-edit="${esc(s.id)}" class="ghost">עריכה</button></td></tr>`).join('')}
      </tbody></table>
      <button class="go" id="new">דף חדש</button>
    </section>
    <section class="card">
      <h2>לוח יהלומים</h2>
      <div class="scroll"><table class="board"><thead><tr><th>ילד</th>${ss.map(s => `<th>${esc(s.title)}</th>`).join('')}<th>סך הכל</th></tr></thead><tbody>
      ${ps.map(p => {
        let tot = 0;
        const cells = ss.map(s => {
          const sc = scores[p.id + '|' + s.id];
          if (!sc) return '<td class="dim">לא שיחק</td>';
          const t = sheetTotal(sc); tot += t;
          return `<td><b>${t}</b><small>${STAGES.map(st => `${st.name} ${(sc.stages[st.id] || {}).best ?? '-'}`).join(' · ')}</small></td>`;
        }).join('');
        return `<tr><td>${esc(p.name)} <button class="ghost del" data-delp="${esc(p.id)}" aria-label="מחיקת ${esc(p.name)}">מחיקה</button></td>${cells}<td><b>${tot}</b></td></tr>`;
      }).join('') || `<tr><td colspan="${ss.length + 2}" class="dim">עוד אין שחקנים</td></tr>`}
      </tbody></table></div>
      <p class="hint">באב-טיפוס הלוח מראה את מי ששיחק בטאבלט הזה. בגרסה לכיתה הוא יאסוף את כל הילדים.</p>
    </section>
    <section class="card">
      <h2>פרטיות</h2>
      <p>הכל נשמר רק במכשיר הזה. הקול של הילד לא נשמר. <a href="privacy.html">מה נשמר ואיך</a></p>
      <button class="ghost" id="wipe">מחיקת כל הנתונים במכשיר</button>
    </section>`);
  on('[data-delp]', 'click', async e => {
    const p = ps.find(x => x.id === e.currentTarget.dataset.delp);
    if (!p || !confirm(`למחוק את ${p.name} ואת כל היהלומים שלו?`)) return;
    await DB.del('players', p.id);
    for (const r of await DB.all('scores')) if (r.key.startsWith(p.id + '|')) await DB.del('scores', r.key);
    for (const r of await DB.all('kv')) if (String(r.key).startsWith('buddy|' + p.id + '|')) await DB.del('kv', r.key);
    admin();
  });
  on('#wipe', 'click', async () => {
    if (!confirm('למחוק את כל הילדים, היהלומים, הקלטות ההורה, דפי הקריאה וקוד ההורים מהמכשיר הזה?')) return;
    for (const st of ['players', 'scores', 'audio', 'sheets', 'kv']) await DB.clear(st);
    location.reload();
  });
  const vs = () => {
    const v = Speech.voiceInfo(), el = app.querySelector('#voicestat');
    if (!el) return;
    el.textContent = Speech.hasClips() ? 'ההוראות לילד מושמעות מקבצי שמע מוכנים. הקול של הטאבלט משמש רק למילים שלא הוקלטו.' : (v.ok ? `נמצא קול עברי: ${v.name}` : VOICE_HELP);
  };
  vs(); setTimeout(vs, 1500);
  on('#testvoice', 'click', () => {
    Speech.tts('שלום! אני מקריא את ההוראות בעברית.');
    const report = () => {
      const all = 'speechSynthesis' in window ? speechSynthesis.getVoices() : [];
      const he = all.filter(v => /^(he|iw)/i.test(v.lang));
      const v = Speech.voiceInfo();
      app.querySelector('#voicestat').textContent = [
        `גרסה: ${VERSION}`,
        `קבצי שמע מוכנים: ${Speech.hasClips() ? 'כן' : 'לא נטענו'}`,
        `קולות במכשיר: ${all.length}`,
        `קולות עבריים: ${he.map(x => x.name + ' (' + x.lang + (x.localService ? ', מקומי' : ', ברשת') + ')').join(', ') || 'אין'}`,
        `קול שנבחר: ${v.ok ? v.name : 'אין'}`,
        `אירועים: ${(Speech.log || []).slice(0, 3).reverse().map(l => l.events.join(' › ')).join(' | ') || 'לא התקבל שום אירוע'}`
      ].join('\n');
    };
    setTimeout(report, 4000); report();
  });
  on('#back', 'click', home);
  on('#new', 'click', () => editSheet(null));
  on('[data-edit]', 'click', e => editSheet(ss.find(s => s.id === e.currentTarget.dataset.edit)));
  on('[data-rec]', 'click', e => recordSheet(ss.find(s => s.id === e.currentTarget.dataset.rec)));
}

function editSheet(sheet) {
  const s = sheet || { id: 'w' + uid(), title: 'דף קריאה שבועי', sounds: [], words: [], story: [], created: Date.now() };
  show(`
    <header class="top"><button class="back" id="back">ביטול</button><h1>${sheet ? 'עריכת דף' : 'דף חדש'}</h1></header>
    <section class="card form wide">
      <label>שם הדף<input id="title" value="${esc(s.title)}"></label>
      <label>צלילים (רווח בין צליל לצליל)<textarea id="sounds" rows="3">${esc(s.sounds.join(' '))}</textarea></label>
      <label>מילים (רווח בין מילה למילה)<textarea id="words" rows="3">${esc(s.words.join(' '))}</textarea></label>
      <label>סיפור (משפט בכל שורה)<textarea id="story" rows="7">${esc(s.story.join('\n'))}</textarea></label>
      <p class="hint">כדאי להעתיק את הטקסט עם הניקוד. מקלדת עברית בטאבלט מאפשרת ניקוד בלחיצה ארוכה על אות. אם משנים פריט, צריך להקליט אותו מחדש.</p>
      <button class="go" id="save">שמירה והמשך להקלטה</button>
    </section>`);
  on('#back', 'click', admin);
  on('#save', 'click', async () => {
    const val = id => app.querySelector('#' + id).value;
    const old = JSON.stringify([s.sounds, s.words, s.story]);
    s.title = val('title').trim() || 'דף קריאה';
    s.sounds = val('sounds').split(/\s+/).filter(Boolean);
    s.words = val('words').split(/\s+/).filter(Boolean);
    s.story = val('story').split('\n').map(x => x.trim()).filter(Boolean);
    if (sheet && old !== JSON.stringify([s.sounds, s.words, s.story])) {
      // drop recordings whose text changed position or content
      const prev = JSON.parse(old);
      for (const [fi, f] of ['sounds', 'words', 'story'].entries()) {
        for (let i = 0; i < Math.max(prev[fi].length, s[f].length); i++) {
          if (prev[fi][i] !== s[f][i]) await DB.del('audio', audioKey(s.id, f, i));
        }
      }
    }
    await DB.put('sheets', s.id, s);
    recordSheet(s);
  });
}

async function recordSheet(s) {
  Speech.stop();
  Audio16.reset(); // start the recording page with a clean audio engine (iPhone can leave it stuck after a game)
  const rows = [];
  for (const st of STAGES) for (let i = 0; i < s[st.field].length; i++) {
    const a = await DB.get('audio', audioKey(s.id, st.field, i));
    rows.push({ st, i, text: s[st.field][i], has: !!a });
  }
  show(`
    <header class="top"><button class="back" id="back">סיום</button><h1>הקלטה: ${esc(s.title)}</h1></header>
    <section class="card wide">
      <p>לחצו על "הקלטה" ואמרו את הפריט בקול ברור, כמו שהילד צריך לקרוא אותו. ההקלטה נעצרת לבד כשמפסיקים לדבר. לצלילים בלי ניקוד (כמו ת או ף) אמרו את הצליל כמו שלימדו בכיתה.</p>
      <button class="go" id="all">להקליט את כל מה שחסר ברצף</button>
      ${STAGES.map(st => `<h3>${st.name}</h3><div class="reclist">${rows.filter(r => r.st === st).map(r => `
        <div class="recrow ${r.has ? 'has' : ''}" data-k="${st.field}|${r.i}">
          <span class="txt ${st.id}">${esc(r.text)}</span>
          <button class="rec">הקלטה</button><button class="ply ghost" ${r.has ? '' : 'disabled'}>השמעה</button>
        </div>`).join('')}</div>`).join('')}
    </section>`);
  on('#back', 'click', () => { Audio16.releaseMic(); admin(); });
  const recFail = row => err => {
    const btn = row.querySelector('.rec');
    if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) { btn.textContent = 'אין הרשאה'; micHelp('denied'); }
    else if (err && err.message === 'no-audio') { btn.textContent = 'לא הגיע קול, שוב'; toast('המיקרופון לא שלח קול. סגרו אפליקציות אחרות שמשתמשות במיקרופון (שיחה, הקלטה) ונסו שוב.'); }
    else { btn.textContent = 'שגיאה, שוב'; toast('ההקלטה נכשלה: ' + ((err && (err.name + ' ' + err.message)) || '')); }
  };
  async function recOne(row) {
    const [field, i] = row.dataset.k.split('|');
    const btn = row.querySelector('.rec');
    btn.textContent = 'מקליט...'; row.classList.add('live');
    const rec = Audio16.record({ maxMs: field === 'story' ? 15000 : 5000, silenceMs: field === 'story' ? 1500 : 900 });
    btn.onclick = () => rec.stop();
    let pcm;
    try { pcm = await rec.done; }
    catch (e) { row.classList.remove('live'); btn.onclick = () => recOne(row).catch(recFail(row)); throw e; }
    // on iPhone, sound plays quietly from the earpiece while the microphone is on
    if (IS_IOS) Audio16.releaseMic();
    const t = Audio16.trim(pcm);
    row.classList.remove('live'); btn.textContent = 'הקלטה'; btn.onclick = () => recOne(row).catch(recFail(row));
    if (!t) { btn.textContent = 'לא נשמע, שוב'; return false; }
    await DB.put('audio', audioKey(s.id, field, +i), { pcm: t, at: Date.now() });
    row.classList.add('has'); row.querySelector('.ply').disabled = false;
    return true;
  }
  app.querySelectorAll('.recrow').forEach(row => {
    row.querySelector('.rec').onclick = () => recOne(row).catch(recFail(row));
    row.querySelector('.ply').onclick = async () => {
      const [field, i] = row.dataset.k.split('|');
      const a = await DB.get('audio', audioKey(s.id, field, +i));
      if (a) Audio16.play(a.pcm);
    };
  });
  on('#all', 'click', async () => {
    for (const row of app.querySelectorAll('.recrow:not(.has)')) {
      row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      await new Promise(r => setTimeout(r, 500));
      try { await recOne(row); } catch (e) { recFail(row)(e); break; }
      await new Promise(r => setTimeout(r, 400));
    }
  });
}

// ===================== Parent consent (once per device) =====================
function consent() {
  setTheme('home');
  show(`
    <header class="top"><h1>קוראים עם יהלומים</h1></header>
    <section class="card form">
      <h2>לפני שמתחילים: להורים</h2>
      <p>המשחק מאמן קריאה בעברית עם ניקוד. כדי לשחק הוא שומר במכשיר הזה בלבד את השם הפרטי של הילד, את היהלומים שלו ואת ההקלטות של ההורה. הקול של הילד לא נשמר.</p>
      <p>הקריאה נבדקת במיקרופון. בדפדפן Chrome הקול נשלח ל-Google לזיהוי, ובספארי ל-Apple. <a href="privacy.html">כל הפרטים בדף הפרטיות</a></p>
      <label class="row"><input type="checkbox" id="agree" style="width:28px;height:28px;flex:none"> <span>אני ההורה (או האפוטרופוס), קראתי ואני מסכים או מסכימה שהילד ישחק</span></label>
      <div class="row"><button class="go" id="ok" disabled>אישור, אפשר לשחק</button></div>
    </section>`);
  const agree = app.querySelector('#agree'), ok = app.querySelector('#ok');
  agree.addEventListener('change', () => { ok.disabled = !agree.checked; });
  ok.addEventListener('click', async () => { await DB.put('kv', 'consent', { at: Date.now(), v: 1 }); home(); });
}

// ===================== Start =====================
(async () => {
  try {
    if (!(await DB.get('kv', 'seeded'))) {
      await DB.put('sheets', FIRST_SHEET.id, FIRST_SHEET);
      await DB.put('kv', 'seeded', true);
    }
  } catch (e) {
    app.innerHTML = '<section class="card"><p class="big">הדפדפן לא מאפשר שמירה. נסו לפתוח את המשחק ב-Chrome או ב-Safari, לא בחלון פרטי.</p></section>';
    return;
  }
  if (!(await DB.get('kv', 'consent'))) return consent();
  home();
})();
window.__test = { syllables, wordMatch, bare };
}
