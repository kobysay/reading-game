'use strict';
// The companion of each world, drawn at 8 levels (0-7) in a chunky cartoon style:
// thick dark outlines, two-tone shading and a shine. Every success brings it closer to
// the next level; each level adds parts, makes it bigger, and at levels 3 and 6 its
// colours step up (common, rare, legendary).
const Buddies = (() => {
  const LEVELS = [0, 2, 5, 9, 14, 20, 28, 38]; // successes needed for each level
  const levelOf = n => LEVELS.reduce((l, t, i) => (n >= t ? i : l), 0);
  const progress = n => {
    const l = levelOf(n);
    if (l >= LEVELS.length - 1) return { level: l, frac: 1, max: true };
    return { level: l, frac: (n - LEVELS[l]) / (LEVELS[l + 1] - LEVELS[l]), max: false };
  };
  const tier = lv => (lv >= 6 ? 2 : lv >= 3 ? 1 : 0);

  const K = '#1b1035'; // outline
  const OL = (w = 6) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  // A shape with a dark base, a lit face shifted up-left, an optional shine and a thick outline.
  // `shape` is an element without its brackets, e.g. 'rect x="1" y="2" width="3" height="4"'.
  function blob(id, shape, base, dark, shine, w = 6) {
    return `<clipPath id="${id}"><${shape}/></clipPath>
      <${shape} fill="${dark}"/>
      <g clip-path="url(#${id})"><${shape} fill="${base}" transform="translate(-7 -8)"/>
      ${shine ? `<ellipse cx="${shine[0]}" cy="${shine[1]}" rx="13" ry="7" fill="#fff" opacity=".55" transform="rotate(${shine[2] || -25} ${shine[0]} ${shine[1]})"/>` : ''}</g>
      <${shape} fill="none" ${OL(w)}/>`;
  }
  function eye(cx, cy, r, iris = K) {
    return `<g class="eye"><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 1.12}" fill="#fff" ${OL(4)}/>
      <circle cx="${cx + r * 0.2}" cy="${cy + r * 0.15}" r="${r * 0.58}" fill="${iris}"/>
      ${iris !== K ? `<circle cx="${cx + r * 0.2}" cy="${cy + r * 0.15}" r="${r * 0.3}" fill="${K}"/>` : ''}
      <circle cx="${cx + r * 0.42}" cy="${cy - r * 0.18}" r="${r * 0.24}" fill="#fff"/></g>`;
  }
  const brow = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" ${OL(7)} fill="none"/>`;
  const at = (lv, n, svg) => (lv >= n ? `<g class="part p${n}">${svg}</g>` : '');
  const crown = (x, y, w) => `<path d="M${x} ${y} l${w * 0.1} -${w * 0.45} l${w * 0.2} ${w * 0.22} l${w * 0.2} -${w * 0.36} l${w * 0.2} ${w * 0.36} l${w * 0.2} -${w * 0.22} l${w * 0.1} ${w * 0.45}z" fill="#ffd23f" ${OL(5)}/>
    <circle cx="${x + w * 0.5}" cy="${y - w * 0.12}" r="${w * 0.07}" fill="#ff4f8b" ${OL(3)}/>`;
  const aura = (id, c) => `<radialGradient id="${id}"><stop offset=".35" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="100" cy="112" r="96" fill="url(#${id})" class="aura"/>`;
  const ground = lv => `<ellipse cx="100" cy="190" rx="${40 + lv * 6}" ry="8" fill="${K}" opacity=".22"/>`;
  const grown = (lv, inner) => `<g transform="translate(100 190) scale(${(0.6 + lv * 0.057).toFixed(3)}) translate(-100 -190)"><g class="char">${inner}</g></g>`;

  function robot(lv) {
    const t = tier(lv), id = `rb${lv}`;
    const [base, dark] = [['#d5dde8', '#8f9db3'], ['#7fd0ff', '#3a86d8'], ['#ffd84d', '#e0960f']][t];
    const glow = ['#5ef0ff', '#5ef0ff', '#ff5bd1'][t];
    const er = lv >= 1 ? 12 : 9;
    return `
      ${at(lv, 7, aura(id + 'a', '#ffe14d'))}
      ${ground(lv)}
      ${grown(lv, `
        ${at(lv, 6, `<path class="wing" d="M64 112 L14 70 L22 104 L8 120 L60 140z M136 112 L186 70 L178 104 L192 120 L140 140z" fill="${glow}" ${OL(5)}/><path d="M60 122 L24 104 M140 122 L176 104" ${OL(4)}/>`)}
        ${at(lv, 4, `<rect x="44" y="118" width="18" height="30" rx="6" fill="#5b6478" ${OL(5)}/><rect x="138" y="118" width="18" height="30" rx="6" fill="#5b6478" ${OL(5)}/>
          <g class="flame"><path d="M46 150 Q53 186 60 150z M140 150 Q147 186 154 150z" fill="#ff8a1f" ${OL(4)}/><path d="M50 152 Q53 172 56 152z M144 152 Q147 172 150 152z" fill="#ffe14d"/></g>`)}
        <rect x="74" y="150" width="18" height="26" rx="6" fill="#5b6478" ${OL(5)}/><rect x="108" y="150" width="18" height="26" rx="6" fill="#5b6478" ${OL(5)}/>
        ${blob(id + 'f1', 'rect x="64" y="170" width="32" height="18" rx="9"', base, dark, null, 5)}${blob(id + 'f2', 'rect x="104" y="170" width="32" height="18" rx="9"', base, dark, null, 5)}
        ${at(lv, 2, `<rect x="36" y="112" width="24" height="34" rx="12" fill="${dark}" ${OL(5)}/><rect x="140" y="112" width="24" height="34" rx="12" fill="${dark}" ${OL(5)}/>
          <circle cx="48" cy="152" r="13" fill="${base}" ${OL(5)}/><circle cx="152" cy="152" r="13" fill="${base}" ${OL(5)}/>`)}
        ${blob(id + 'b', 'rect x="60" y="100" width="80" height="58" rx="20"', base, dark, [80, 112])}
        ${lv >= 3
          ? `<rect x="78" y="114" width="44" height="30" rx="9" fill="#10183a" ${OL(4)}/><path d="M83 131 l8 0 l5 -9 l7 16 l5 -7 l9 0" stroke="#4dff8f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<circle cx="100" cy="128" r="10" fill="#ff8a1f" ${OL(4)}/>`}
        ${at(lv, 5, `<path d="M52 104 Q60 90 80 98 L74 118 Q58 120 52 104z M148 104 Q140 90 120 98 L126 118 Q142 120 148 104z" fill="#ff4f8b" ${OL(5)}/>`)}
        <rect x="96" y="12" width="8" height="22" rx="4" fill="#5b6478" ${OL(4)}/>
        <circle cx="100" cy="12" r="${lv >= 1 ? 10 : 7}" fill="${lv >= 1 ? '#ffe14d' : '#9aa5b8'}" ${OL(5)}/>
        ${blob(id + 'h', 'rect x="44" y="28" width="112" height="80" rx="30"', base, dark, [66, 40])}
        <rect x="56" y="42" width="88" height="44" rx="18" fill="#10183a" ${OL(5)}/>
        <g class="eye"><ellipse cx="80" cy="66" rx="${er}" ry="${er + 1}" fill="${glow}"/><ellipse cx="120" cy="66" rx="${er}" ry="${er + 1}" fill="${glow}"/>
          <circle cx="84" cy="61" r="4" fill="#fff"/><circle cx="124" cy="61" r="4" fill="#fff"/></g>
        ${lv >= 1 ? `<path d="M66 50 L92 56 M134 50 L108 56" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>` : ''}
        <path d="M84 95 Q100 ${lv >= 1 ? 104 : 99} 116 95" ${OL(5)} fill="none"/>
        ${at(lv, 7, crown(70, 30, 60))}
      `)}`;
  }

  function dino(lv) {
    const t = tier(lv), id = `dn${lv}`;
    if (lv === 0) return `
      ${ground(0)}
      <g class="char">
        ${blob(id + 'e', 'path d="M56 124 Q56 46 100 42 Q144 46 144 124 Q144 186 100 186 Q56 186 56 124z"', '#fff6dc', '#e8cf96', [78, 74])}
        <circle cx="80" cy="150" r="9" fill="#7be36f" ${OL(3)}/><circle cx="122" cy="132" r="11" fill="#7be36f" ${OL(3)}/>
        <path d="M74 102 Q78 64 104 62 Q130 64 128 100z" fill="#7be36f" ${OL(5)}/>
        <path d="M58 104 l12 -10 l12 10 l12 -10 l12 10 l12 -10 l12 10 l10 -7" ${OL(5)} fill="none"/>
        ${eye(92, 84, 8)}${eye(114, 84, 8)}
      </g>`;
    const [base, dark] = [['#7be36f', '#33a23f'], ['#4fd6c8', '#1c8f8b'], ['#b98bff', '#7442d6']][t];
    return `
      ${at(lv, 7, aura(id + 'a', '#ff9b3d'))}
      ${ground(lv)}
      ${grown(lv, `
        ${at(lv, 5, `<g class="wing"><path d="M80 108 Q40 40 6 64 Q30 72 30 92 Q46 84 56 104 Q62 96 76 128z" fill="#ffb347" ${OL(5)}/><path d="M60 82 L72 112 M36 76 L58 106" ${OL(4)}/></g>`)}
        <g class="tail">${blob(id + 't', 'path d="M66 158 Q22 162 10 116 Q34 134 70 126z"', base, dark, null)}</g>
        ${at(lv, 2, `<path d="M58 116 l-14 -8 l10 -10 l-12 -10 l14 -6 l-6 -14 l16 2" fill="#ff8a1f" ${OL(4)}/>`)}
        ${blob(id + 'b', 'ellipse cx="94" cy="142" rx="46" ry="42"', base, dark, [74, 116])}
        <ellipse cx="106" cy="150" rx="25" ry="27" fill="#fff1b8" ${OL(4)}/>
        <path d="M96 140 h20 M94 152 h24 M98 164 h16" stroke="#e8c76a" stroke-width="3" stroke-linecap="round"/>
        ${at(lv, 4, `<circle cx="70" cy="150" r="7" fill="${dark}"/><circle cx="64" cy="128" r="5" fill="${dark}"/><circle cx="80" cy="168" r="5" fill="${dark}"/>`)}
        ${blob(id + 'l1', 'rect x="64" y="166" width="28" height="22" rx="9"', base, dark, null, 5)}${blob(id + 'l2', 'rect x="102" y="166" width="28" height="22" rx="9"', base, dark, null, 5)}
        <path d="M130 128 q14 -2 16 10" ${OL(10)} fill="none"/><path d="M130 128 q14 -2 16 10" stroke="${base}" stroke-width="4" fill="none" stroke-linecap="round"/>
        ${at(lv, 2, `<path d="M84 44 l-4 -18 l16 8 l4 -18 l12 14 l10 -14 l2 18" fill="#ff8a1f" ${OL(4)}/>`)}
        ${blob(id + 'h', 'rect x="70" y="36" width="108" height="80" rx="36"', base, dark, [94, 48])}
        ${eye(116, 70, 13)}${eye(150, 70, 13)}
        ${lv >= 1 ? brow(102, 52, 126, 58) + brow(164, 52, 140, 58) : ''}
        <circle cx="168" cy="88" r="2.5" fill="${K}"/><circle cx="158" cy="90" r="2.5" fill="${K}"/>
        <path d="M112 96 Q142 116 172 96z" ${OL(6)} fill="#7a1f3d"/>
        <path d="M128 103 Q142 110 156 103" stroke="#ff7aa8" stroke-width="4" fill="none" stroke-linecap="round"/>
        ${at(lv, 3, `<path d="M118 98 l4 7 l4 -5 l5 7 l5 -7 l4 5 l5 -7" fill="#fff" ${OL(3)}/>`)}
        ${at(lv, 6, crown(98, 40, 50))}
        ${at(lv, 7, `<g class="flame"><path d="M172 92 Q196 78 200 94 Q196 108 172 100z" fill="#ff8a1f" ${OL(4)}/><path d="M176 94 Q190 88 194 95 Q190 101 176 98z" fill="#ffe14d"/></g>`)}
      `)}`;
  }

  function fairy(lv) {
    const t = tier(lv), id = `fy${lv}`;
    const [dress, dressD] = [['#ff8fc8', '#d9468f'], ['#b28bff', '#7a4ee0'], ['#fff0a8', '#f0b429']][t];
    const [hair, hairD] = [['#a0522d', '#6b3116'], ['#ff6fb5', '#c2357c'], ['#ffd84d', '#d99a0b']][t];
    const wing = lv >= 5 ? 'url(#' + id + 'w)' : '#c9f1ff';
    return `
      ${at(lv, 7, aura(id + 'a', '#ff9ff3'))}
      ${at(lv, 6, `<path d="M10 182 Q100 40 190 182" stroke="#ff4f8b" stroke-width="8" fill="none" opacity=".75"/><path d="M22 182 Q100 58 178 182" stroke="#ffd23f" stroke-width="8" fill="none" opacity=".75"/><path d="M34 182 Q100 76 166 182" stroke="#4fc3ff" stroke-width="8" fill="none" opacity=".75"/>`)}
      ${ground(lv)}
      ${grown(lv, `
        <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc2e6"/><stop offset=".5" stop-color="#c8b4ff"/><stop offset="1" stop-color="#9ff3ff"/></linearGradient>
        ${at(lv, 1, `<g class="wing"><path d="M92 112 Q${lv >= 5 ? '18 40 22 92 Q14 140 90 132' : '40 66 44 104 Q42 136 90 128'}z" fill="${wing}" ${OL(5)}/><path d="M108 112 Q${lv >= 5 ? '182 40 178 92 Q186 140 110 132' : '160 66 156 104 Q158 136 110 128'}z" fill="${wing}" ${OL(5)}/></g>`)}
        <rect x="84" y="166" width="12" height="20" rx="5" fill="#ffd9c2" ${OL(4)}/><rect x="104" y="166" width="12" height="20" rx="5" fill="#ffd9c2" ${OL(4)}/>
        ${blob(id + 'd', 'path d="M100 104 Q78 104 74 130 L62 172 Q100 182 138 172 L126 130 Q122 104 100 104z"', dress, dressD, [86, 126, -15])}
        ${at(lv, 4, '<circle cx="86" cy="150" r="3.5" fill="#fff"/><circle cx="110" cy="162" r="3.5" fill="#fff"/><circle cx="100" cy="136" r="3" fill="#fff"/><circle cx="118" cy="146" r="3" fill="#fff"/>')}
        ${at(lv, 2, `<path d="M124 132 L156 92" ${OL(9)}/><path d="M124 132 L156 92" stroke="#c98a2b" stroke-width="4" stroke-linecap="round"/>
          <path class="twinkle" d="M158 64 l6 13 l14 2 l-10 10 l3 14 l-13 -7 l-13 7 l3 -14 l-10 -10 l14 -2z" fill="#ffe14d" ${OL(4)}/>`)}
        ${blob(id + 'hb', 'path d="M54 74 Q54 22 100 22 Q146 22 146 74 L150 112 Q128 104 124 84 L76 84 Q72 104 50 112z"', hair, hairD, null)}
        ${blob(id + 'f', 'circle cx="100" cy="70" r="38"', '#ffe0cc', '#f5b896', null, 5)}
        ${blob(id + 'hf', 'path d="M60 66 Q60 26 100 26 Q140 26 140 66 Q124 44 104 50 Q96 38 76 50 Q66 56 60 66z"', hair, hairD, [86, 36, -20])}
        ${eye(86, 72, 10, '#7a3df0')}${eye(114, 72, 10, '#7a3df0')}
        <path d="M76 60 l-6 -6 M124 60 l6 -6" ${OL(4)}/>
        <circle cx="76" cy="88" r="6" fill="#ff7aa8" opacity=".6"/><circle cx="124" cy="88" r="6" fill="#ff7aa8" opacity=".6"/>
        <path d="M90 90 Q100 ${lv >= 1 ? 100 : 96} 110 90" ${OL(5)} fill="${lv >= 1 ? '#fff' : 'none'}"/>
        ${at(lv, 3, crown(76, 32, 48))}
        ${lv >= 2 ? '<circle class="twinkle" cx="40" cy="40" r="4" fill="#ffe14d"/><circle class="twinkle" cx="166" cy="30" r="3" fill="#ffe14d"/><circle class="twinkle" cx="30" cy="150" r="3" fill="#ffe14d"/>' : ''}
      `)}`;
  }

  function kitten(lv) {
    const t = tier(lv), id = `kt${lv}`;
    const [base, dark] = [['#ffad3b', '#d9711c'], ['#a9b4c8', '#66738f'], ['#ffd84d', '#e0960f']][t];
    return `
      ${at(lv, 7, aura(id + 'a', '#ffcf3f'))}
      ${at(lv, 4, `<path d="M22 192 v-22 M178 192 v-26" ${OL(5)}/><path d="M22 192 v-22 M178 192 v-26" stroke="#3fbf4a" stroke-width="2"/>
        <circle cx="22" cy="166" r="11" fill="#ff6fb5" ${OL(4)}/><circle cx="22" cy="166" r="4" fill="#ffe14d"/><circle cx="178" cy="160" r="11" fill="#a78bfa" ${OL(4)}/><circle cx="178" cy="160" r="4" fill="#ffe14d"/>`)}
      ${ground(lv)}
      ${grown(lv, `
        ${lv >= 7 ? `<path d="M100 18 l12 14 l18 -6 l2 18 l18 4 l-6 18 l14 12 l-14 12 l6 18 l-18 4 l-2 18 l-18 -6 l-12 14 l-12 -14 l-18 6 l-2 -18 l-18 -4 l6 -18 l-14 -12 l14 -12 l-6 -18 l18 -4 l2 -18 l18 6z" fill="#e0620f" ${OL(5)}/>` : ''}
        <g class="tail"><path d="M136 160 Q192 156 176 104" ${OL(20)} fill="none"/><path d="M136 160 Q192 156 176 104" stroke="${base}" stroke-width="9" fill="none" stroke-linecap="round"/></g>
        ${blob(id + 'b', 'ellipse cx="100" cy="150" rx="44" ry="36"', base, dark, [80, 128])}
        <ellipse cx="100" cy="160" rx="24" ry="20" fill="#fff1d6" ${OL(4)}/>
        ${blob(id + 'p1', 'ellipse cx="80" cy="182" rx="16" ry="9"', base, dark, null, 5)}${blob(id + 'p2', 'ellipse cx="120" cy="182" rx="16" ry="9"', base, dark, null, 5)}
        <path d="M54 62 L60 14 L92 42z M146 62 L140 14 L108 42z" fill="${base}" ${OL(5)}/>
        <path d="M63 50 L66 28 L80 42z M137 50 L134 28 L120 42z" fill="#ff9fc0"/>
        ${blob(id + 'h', 'ellipse cx="100" cy="82" rx="50" ry="44"', base, dark, [72, 54])}
        <path d="M100 40 v14 M90 42 l3 12 M110 42 l-3 12" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>
        ${eye(80, 80, 12, '#3bd16f')}${eye(120, 80, 12, '#3bd16f')}
        ${lv >= 1 ? brow(66, 62, 90, 66) + brow(134, 62, 110, 66) : ''}
        <path d="M94 96 h12 l-6 7z" fill="#ff4f8b" ${OL(3)}/>
        <path d="M100 103 q-7 9 -15 4 M100 103 q7 9 15 4" ${OL(4)} fill="none"/>
        <path d="M56 94 h-22 M58 102 h-20 M144 94 h22 M142 102 h20" ${OL(3)}/>
        ${at(lv, 1, `<path d="M70 120 Q100 134 130 120 L130 130 Q100 144 70 130z" fill="#ff4f4f" ${OL(4)}/><circle cx="100" cy="138" r="7" fill="#ffd23f" ${OL(3)}/>`)}
        ${at(lv, 5, `<path d="M58 50 Q100 6 142 50 L138 58 Q100 30 62 58z" fill="#3fbf4a" ${OL(4)}/><circle cx="124" cy="32" r="7" fill="#ff6fb5" ${OL(3)}/>`)}
        ${at(lv, 6, crown(72, 40, 56))}
      `)}
      ${at(lv, 2, `<circle cx="170" cy="176" r="13" fill="#4fa8ff" ${OL(4)}/><path d="M159 170 q11 7 22 0" stroke="#fff" stroke-width="3" fill="none"/>`)}
      ${at(lv, 3, `<g transform="translate(152 36)"><g class="bird"><ellipse cx="0" cy="0" rx="13" ry="10" fill="#4fc3ff" ${OL(3)}/><path d="M-4 -2 l-12 -9 l4 12z" fill="#2a8fe0" ${OL(2)}/><circle cx="5" cy="-2" r="2.5" fill="${K}"/><path d="M12 0 l7 2 l-7 3z" fill="#ffb31a" ${OL(2)}/></g></g>`)}`;
  }

  const DRAW = { space: robot, dino, magic: fairy, nature: kitten };
  function svg(theme, successes, cls = 'buddy') {
    const lv = levelOf(successes || 0);
    return `<svg viewBox="0 0 200 200" class="${cls} lv${lv} tier${tier(lv)}" aria-hidden="true">${DRAW[theme](lv)}</svg>`;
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

  return { svg, levelOf, progress, act, cheer, MAX: LEVELS.length - 1 };
})();
