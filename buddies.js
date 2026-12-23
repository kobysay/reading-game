'use strict';
// The companion of each world. It has 8 levels (0-7) and evolves through five forms, from its
// smallest, simplest baby form to its grown, strongest form. The forms are 3D models made with
// tools/companions (Blender); each one is a sheet of poses in companions/ that is played there
// and back, so arms, wings, tail and chest move, with a blink drawn on top now and then.
const Buddies = (() => {
  const LEVELS = [0, 2, 5, 9, 14, 20, 28, 38]; // successes needed for each level
  const levelOf = n => LEVELS.reduce((l, t, i) => (n >= t ? i : l), 0);
  const progress = n => {
    const l = levelOf(n);
    if (l >= LEVELS.length - 1) return { level: l, frac: 1, max: true };
    return { level: l, frac: (n - LEVELS[l]) / (LEVELS[l + 1] - LEVELS[l]), max: false };
  };
  const formOf = lv => (lv === 0 ? 0 : lv <= 2 ? 1 : lv <= 4 ? 2 : lv <= 6 ? 3 : 4);

  const ART = 1; // raise when the pictures change, so devices fetch them again
  const FILES = { space: 'robot', dino: 'dino', magic: 'fairy', nature: 'cat' };
  const CELL = 448, COLS = 4, POSES = 16, LOOP = 3600; // sheet layout; one breath, there and back, in ms
  const NO_BLINK = new Set(['robot1', 'robot4', 'robot5', 'cat1', 'fairy1']);
  const cache = new Map();
  // An image that loads once and is decoded before it is drawn; a failed load can be tried again.
  function image(file) {
    let e = cache.get(file);
    if (!e) {
      const img = new Image();
      e = { img, ready: false };
      e.done = new Promise(res => {
        img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => { e.ready = true; res(true); });
        img.onerror = () => { cache.delete(file); res(false); };
      });
      img.src = `companions/${file}.webp?v=${ART}`;
      cache.set(file, e);
    }
    return e;
  }
  const sheet = name => image(name);
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  class BuddyView extends HTMLElement {
    connectedCallback() {
      this.name = this.dataset.art;
      this.innerHTML = '<canvas></canvas>';
      this.cv = this.firstChild;
      this.poster = image(this.name + '-still');
      this.sheet = sheet(this.name);
      this.nextBlink = performance.now() + 1200 + Math.random() * 2500;
      this.clock = performance.now(); this.last = this.clock;
      const tick = now => {
        if (!this.isConnected) return;
        this.raf = requestAnimationFrame(tick);
        this.draw(now);
      };
      cancelAnimationFrame(this.raf);
      this.draw(this.clock);
      this.raf = requestAnimationFrame(tick);
    }
    disconnectedCallback() { cancelAnimationFrame(this.raf); }
    draw(now) {
      const w = this.clientWidth, px = Math.min(640, Math.round(w * (window.devicePixelRatio || 1)));
      if (!px) return;
      const cv = this.cv, c = this.ctx || (this.ctx = cv.getContext('2d'));
      const ready = this.sheet.ready;
      const frozen = still.matches;
      if (cv.width !== px || cv.height !== px) { cv.width = cv.height = px; this.shown = ''; }
      if (!ready || frozen) {
        const src = this.poster.ready ? 'poster' : '';
        if (src && this.shown !== src) { c.clearRect(0, 0, px, px); c.drawImage(this.poster.img, 0, 0, px, px); this.shown = src; }
        return;
      }
      // while it jumps or dances it also moves its arms, wings and tail faster
      const busy = /\bmv-/.test(this.className + ' ' + (this.parentNode.className || ''));
      this.clock += Math.max(0, Math.min(100, now - this.last)) * (busy ? 2.4 : 1);
      this.last = now;
      const s = (0.5 - 0.5 * Math.cos(this.clock / LOOP * 2 * Math.PI)) * (POSES - 1);
      const a = Math.min(POSES - 2, Math.floor(s));
      let f = Math.max(0, Math.min(1, (s - a - 0.2) / 0.6));
      f = f * f * (3 - 2 * f); // a short blend: long ones leave a ghost at the wing tips
      const cell = (i, alpha) => {
        if (alpha <= 0.004) return;
        c.globalAlpha = alpha;
        c.drawImage(this.sheet.img, (i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL, 0, 0, px, px);
      };
      c.clearRect(0, 0, px, px);
      // two neighbouring poses, blended, for smooth motion between them
      c.globalCompositeOperation = 'lighter';
      cell(a, 1 - f); cell(a + 1, f);
      c.globalCompositeOperation = 'source-over';
      if (now > this.nextBlink && !NO_BLINK.has(this.name)) {
        cell(POSES, 1);
        if (now > this.nextBlink + 130) this.nextBlink = now + 2200 + Math.random() * 3200;
      }
      c.globalAlpha = 1;
      this.shown = 'sheet';
    }
  }
  customElements.define('buddy-view', BuddyView);

  function svg(theme, successes, cls = 'buddy') {
    const lv = levelOf(successes || 0), form = formOf(lv);
    // the next form is fetched ahead, so evolving never waits for a download
    if (form < 4 && formOf(lv + 1) > form) sheet(FILES[theme] + (form + 2));
    const young = lv > 0 && formOf(lv - 1) < form && formOf(Math.min(7, lv + 1)) === form && lv < 7;
    return `<buddy-view class="${cls} lv${lv}${young ? ' young' : ''}" data-art="${FILES[theme]}${form + 1}" aria-hidden="true"></buddy-view>`;
  }

  // Moves: a short animation of the whole companion. Resolves when it ends.
  const MOVES = { jump: 800, dance: 1000, spin: 900, hop: 900, flip: 1100, pose: 1200 };
  const CHEER = ['jump', 'dance', 'spin', 'hop'];
  function act(el, move) {
    return new Promise(res => {
      if (!el) return res();
      Object.keys(MOVES).forEach(m => el.classList.remove('mv-' + m));
      void el.getBoundingClientRect();
      el.classList.add('mv-' + move);
      setTimeout(() => { el.classList.remove('mv-' + move); res(); }, MOVES[move]);
    });
  }
  const cheer = el => act(el, CHEER[Math.floor(Math.random() * CHEER.length)]);

  return { svg, sheet, levelOf, formOf, progress, act, cheer, MAX: LEVELS.length - 1 };
})();
