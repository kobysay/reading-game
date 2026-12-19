'use strict';
// The companion of each world, drawn at 8 levels (0-7) in a chunky cartoon style. It evolves
// through five forms, from its smallest, simplest baby form to its grown, strongest form:
// egg › baby › young › warrior › legendary (and the same idea for every world). Inside a form,
// levels add details and make it a little bigger.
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
  const rgb = c => c.slice(1).match(/../g).map(x => parseInt(x, 16));
  const mix = (c, to, t) => '#' + rgb(c).map((v, i) => Math.round(v + (rgb(to)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  // Shared pieces of every drawing: soft blurs, a shine, a ground shadow and surface textures.
  const SHARED = `<defs>
    <filter id="bSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="bSoft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
    <radialGradient id="bShine"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".6" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="bGround"><stop offset="0" stop-color="#1b1035" stop-opacity=".45"/><stop offset=".6" stop-color="#1b1035" stop-opacity=".18"/><stop offset="1" stop-color="#1b1035" stop-opacity="0"/></radialGradient>
    <radialGradient id="bEyeW" cx=".45" cy=".35" r=".75"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#cfd5ea"/></radialGradient>
    <linearGradient id="gOrange" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset=".5" stop-color="#ff8a1f"/><stop offset="1" stop-color="#c24e05"/></linearGradient>
    <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#d08a00"/></linearGradient>
    <linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a94aa"/><stop offset=".35" stop-color="#5b6478"/><stop offset="1" stop-color="#2e3446"/></linearGradient>
    <linearGradient id="gVisor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3770"/><stop offset="1" stop-color="#070b1f"/></linearGradient>
    <linearGradient id="gWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c9f1ff"/><stop offset="1" stop-color="#8fd6ff"/></linearGradient>
    <linearGradient id="gRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".5" stop-color="#ff4f4f"/><stop offset="1" stop-color="#b81d2c"/></linearGradient>
    <radialGradient id="gGlow" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bff9ff"/><stop offset="1" stop-color="#22c3e6"/></radialGradient>
    <radialGradient id="gPink" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#ffc2ee"/><stop offset="1" stop-color="#e02fa8"/></radialGradient>
    <pattern id="pScale" width="14" height="12" patternUnits="userSpaceOnUse"><path d="M0 12 Q7 2 14 12 M-7 6 Q0 -4 7 6 M7 6 Q14 -4 21 6" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.8"/></pattern>
    <pattern id="pPanel" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 0 H26 M0 0 V26" fill="none" stroke="#000" stroke-opacity=".13" stroke-width="1.6"/><circle cx="4" cy="4" r="1.5" fill="#000" fill-opacity=".22"/><circle cx="22" cy="4" r="1.5" fill="#000" fill-opacity=".22"/></pattern>
    <pattern id="pTabby" width="26" height="16" patternUnits="userSpaceOnUse"><path d="M3 10 Q13 2 23 10" fill="none" stroke="#7a3a08" stroke-opacity=".28" stroke-width="3.2" stroke-linecap="round"/></pattern>
    <pattern id="pDots" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M5 2 l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2z" fill="#fff" fill-opacity=".7"/><circle cx="13" cy="13" r="1.3" fill="#fff" fill-opacity=".6"/></pattern>
    <pattern id="pHair" width="9" height="40" patternUnits="userSpaceOnUse"><path d="M4 0 Q8 10 4 20 Q0 30 4 40" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="1.6"/></pattern>
  </defs>`;
  // Textures by part, set by each companion before it draws (keys are the end of a part's id).
  let TEX = {};
  // A rounded, lit shape: a light-to-shadow gradient, a texture, a soft inner shadow on the
  // lower right, a rim of light on the upper left, a shine with a sparkle, and a thick outline.
  // `shape` is an element without its brackets, e.g. 'rect x="1" y="2" width="3" height="4"'.
  function blob(id, shape, base, dark, shine, w = 5.5) {
    const tex = TEX[id.replace(/^[a-z]{2}\d+/, '')];
    return `<radialGradient id="${id}g" cx=".34" cy=".26" r=".9"><stop offset="0" stop-color="${mix(base, '#ffffff', 0.42)}"/><stop offset=".42" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
      <clipPath id="${id}"><${shape}/></clipPath>
      <${shape} fill="url(#${id}g)"/>
      <g clip-path="url(#${id})">
        ${tex ? `<${shape} fill="url(#${tex})"/>` : ''}
        <${shape} fill="none" stroke="${mix(dark, '#000000', 0.3)}" stroke-width="14" opacity=".5" filter="url(#bSoft)" transform="translate(-6 -8)"/>
        <${shape} fill="none" stroke="#fff" stroke-width="5" opacity=".45" filter="url(#bSoft2)" transform="translate(3 4)"/>
        ${shine ? `<ellipse cx="${shine[0]}" cy="${shine[1]}" rx="16" ry="9" fill="url(#bShine)" transform="rotate(${shine[2] || -25} ${shine[0]} ${shine[1]})"/><circle cx="${shine[0] - 5}" cy="${shine[1] - 1}" r="2.6" fill="#fff"/>` : ''}
      </g>
      <${shape} fill="none" ${OL(w)}/>`;
  }
  function eye(cx, cy, r, iris = K) {
    const ig = 'ir' + iris.slice(1);
    const irisFill = iris === K ? K : `url(#${ig})`;
    return `<g class="eye">${iris !== K ? `<radialGradient id="${ig}" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="${mix(iris, '#ffffff', 0.55)}"/><stop offset=".55" stop-color="${iris}"/><stop offset="1" stop-color="${mix(iris, '#000000', 0.45)}"/></radialGradient>` : ''}
      <ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 1.12}" fill="url(#bEyeW)" ${OL(4)}/>
      <circle cx="${cx + r * 0.2}" cy="${cy + r * 0.15}" r="${r * 0.6}" fill="${irisFill}"/>
      <circle cx="${cx + r * 0.2}" cy="${cy + r * 0.15}" r="${r * (iris === K ? 0.6 : 0.3)}" fill="${K}"/>
      <path d="M${cx - r * 0.9} ${cy - r * 0.55} Q${cx} ${cy - r * 1.25} ${cx + r * 0.9} ${cy - r * 0.55}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="${r * 0.35}"/>
      <circle cx="${cx + r * 0.45}" cy="${cy - r * 0.15}" r="${r * 0.26}" fill="#fff"/>
      <circle cx="${cx - r * 0.05}" cy="${cy + r * 0.45}" r="${r * 0.12}" fill="#fff" opacity=".85"/></g>`;
  }
  const brow = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" ${OL(7)} fill="none"/>`;
  const at = (lv, n, svg) => (lv >= n ? `<g class="part p${n}">${svg}</g>` : '');
  const crown = (x, y, w) => `<path d="M${x} ${y} l${w * 0.1} -${w * 0.45} l${w * 0.2} ${w * 0.22} l${w * 0.2} -${w * 0.36} l${w * 0.2} ${w * 0.36} l${w * 0.2} -${w * 0.22} l${w * 0.1} ${w * 0.45}z" fill="url(#gGold)" ${OL(5)}/>
    <circle cx="${x + w * 0.5}" cy="${y - w * 0.12}" r="${w * 0.07}" fill="#ff4f8b" ${OL(3)}/>`;
  const aura = (id, c) => `<radialGradient id="${id}"><stop offset=".35" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="100" cy="112" r="96" fill="url(#${id})" class="aura"/>`;
  const ground = lv => `<ellipse cx="100" cy="190" rx="${46 + lv * 6}" ry="10" fill="url(#bGround)"/>`;
  const grown = (lv, inner) => `<g transform="translate(100 190) scale(${(0.8 + lv * 0.0286).toFixed(3)}) translate(-100 -190)"><g class="char">${inner}</g></g>`;
  // Five forms: 0 the start (egg, bud, ...), 1 baby (levels 1-2), 2 young (3-4), 3 grown and strong (5-6), 4 legendary (7).
  const formOf = lv => (lv === 0 ? 0 : lv <= 2 ? 1 : lv <= 4 ? 2 : lv <= 6 ? 3 : 4);
  const twinkles = `<circle class="twinkle" cx="34" cy="44" r="4" fill="#ffe14d"/><circle class="twinkle" cx="170" cy="30" r="3" fill="#ffe14d"/><circle class="twinkle" cx="26" cy="140" r="3" fill="#ffe14d"/><circle class="twinkle" cx="180" cy="120" r="3.5" fill="#ffe14d"/>`;
  // A limb: a thick outlined stroke with a coloured core.
  // The core has a shadow line below and a light line above, so it looks round.
  const limb = (d, c, w = 12) => `<path d="${d}" ${OL(w)} fill="none"/><path d="${d}" stroke="${c}" stroke-width="${w - 7}" fill="none" stroke-linecap="round"/>
    <path d="${d}" stroke="${mix(c, '#000000', 0.3)}" stroke-width="${Math.max(1.5, (w - 7) * 0.35)}" fill="none" stroke-linecap="round" opacity=".55" transform="translate(1.2 1.6)"/>
    <path d="${d}" stroke="${mix(c, '#ffffff', 0.55)}" stroke-width="${Math.max(1.2, (w - 7) * 0.28)}" fill="none" stroke-linecap="round" opacity=".8" transform="translate(-1 -1.4)"/>`;

  // ---------------- Dinosaur: egg, baby, young, warrior, dragon king ----------------
  function dino(lv) {
    const f = formOf(lv), id = `dn${lv}`;
    if (f === 0) return `
      ${ground(0)}
      <g class="char">
        ${blob(id + 'e', 'path d="M56 124 Q56 46 100 42 Q144 46 144 124 Q144 186 100 186 Q56 186 56 124z"', '#fff6dc', '#e8cf96', [78, 74])}
        <circle cx="80" cy="150" r="9" fill="#7be36f" ${OL(3)}/><circle cx="122" cy="132" r="11" fill="#7be36f" ${OL(3)}/>
        <path d="M74 102 Q78 64 104 62 Q130 64 128 100z" fill="#9be88a" ${OL(5)}/>
        <path d="M58 104 l12 -10 l12 10 l12 -10 l12 10 l12 -10 l12 10 l10 -7" ${OL(5)} fill="none"/>
        ${eye(92, 84, 8)}${eye(114, 84, 8)}
      </g>`;
    if (f === 1) {
      const [b, d] = ['#9be88a', '#4fb84a'];
      return `${ground(lv)}${grown(lv, `
        <g class="tail">${blob(id + 't', 'path d="M74 168 Q40 172 32 148 Q52 158 76 152z"', b, d, null)}</g>
        ${blob(id + 'f1', 'ellipse cx="84" cy="184" rx="13" ry="7"', b, d, null, 5)}${blob(id + 'f2', 'ellipse cx="118" cy="184" rx="13" ry="7"', b, d, null, 5)}
        ${blob(id + 'b', 'ellipse cx="100" cy="160" rx="34" ry="26"', b, d, [86, 146])}
        <ellipse cx="104" cy="166" rx="18" ry="15" fill="#fff1b8" ${OL(4)}/>
        ${limb('M130 150 q8 2 8 10', b, 11)}
        ${at(lv, 2, `<path d="M80 66 l4 -16 l10 12z M98 60 l8 -16 l8 14z M118 64 l10 -12 l2 16z" fill="url(#gOrange)" ${OL(4)}/>`)}
        ${blob(id + 'h', 'ellipse cx="104" cy="104" rx="48" ry="44"', b, d, [80, 80])}
        <circle cx="78" cy="124" r="7" fill="#ff7aa8" opacity=".6"/><circle cx="134" cy="122" r="7" fill="#ff7aa8" opacity=".6"/>
        ${eye(88, 102, 15)}${eye(122, 102, 15)}
        <path d="M98 126 Q106 134 114 126" ${OL(4)} fill="none"/>
        ${lv === 1 ? `<path d="M60 90 Q64 50 104 48 Q144 50 148 90 l-9 -9 l-9 9 l-9 -9 l-9 9 l-9 -9 l-9 9 l-9 -9 l-9 9 l-9 -9 l-9 9z" fill="#fff6dc" ${OL(5)}/><circle cx="84" cy="70" r="5" fill="#9be88a" ${OL(2)}/><circle cx="122" cy="64" r="6" fill="#9be88a" ${OL(2)}/>` : ''}
      `)}`;
    }
    if (f === 2) {
      const [b, d] = ['#6fd66a', '#2f9e44'];
      return `${ground(lv)}${grown(lv, `
        <g class="tail">${blob(id + 't', 'path d="M62 160 Q18 162 8 120 Q32 140 66 134z"', b, d, null)}</g>
        <path d="M66 124 l-12 -4 l8 -10 l-12 -8 l12 -6 l-6 -12 l14 2" fill="url(#gOrange)" ${OL(4)}/>
        ${blob(id + 'l1', 'rect x="68" y="164" width="24" height="24" rx="9"', b, d, null, 5)}${blob(id + 'l2', 'rect x="104" y="164" width="24" height="24" rx="9"', b, d, null, 5)}
        ${blob(id + 'b', 'ellipse cx="94" cy="144" rx="40" ry="38"', b, d, [76, 120])}
        <ellipse cx="104" cy="152" rx="22" ry="24" fill="#fff1b8" ${OL(4)}/>
        <path d="M96 142 h18 M94 154 h22 M98 166 h14" stroke="#e8c76a" stroke-width="3" stroke-linecap="round"/>
        ${at(lv, 4, `<circle cx="70" cy="150" r="6" fill="${d}"/><circle cx="66" cy="128" r="4" fill="${d}"/><circle cx="82" cy="170" r="4" fill="${d}"/>`)}
        ${limb('M126 132 q14 -2 16 10', b, 11)}
        <path d="M88 50 l-4 -14 l12 8 l4 -14 l10 12 l8 -12 l2 14" fill="url(#gOrange)" ${OL(4)}/>
        ${blob(id + 'h', 'rect x="76" y="40" width="96" height="72" rx="32"', b, d, [98, 52])}
        ${eye(112, 70, 12)}${eye(144, 70, 12)}
        ${brow(100, 54, 120, 58)}${brow(156, 54, 136, 58)}
        <circle cx="162" cy="86" r="2.5" fill="${K}"/><circle cx="154" cy="88" r="2.5" fill="${K}"/>
        <path d="M110 94 Q138 108 166 92z" fill="#7a1f3d" ${OL(5)}/>
        <path d="M118 96 l4 6 l4 -5 l4 6 l4 -6 l4 5 l4 -6 l4 5" fill="#fff" ${OL(2)}/>
      `)}`;
    }
    // f 3 and 4: a big, strong T-rex; at level 7 a dragon king
    const king = f === 4;
    const [b, d] = king ? ['#b98bff', '#7442d6'] : ['#4fc98a', '#1f8a5a'];
    const plate = king ? '#ffd84d' : '#ffe9a8';
    return `
      ${king ? aura(id + 'a', '#ff9b3d') : ''}
      ${ground(lv)}${grown(lv, `
        ${king ? `<g class="wing"><path d="M96 96 Q70 14 4 26 Q28 44 18 66 Q40 60 42 82 Q60 72 64 98 Q78 88 90 112z" fill="#ff8a3d" ${OL(5)}/><path d="M92 100 L22 40 M84 104 L40 78 M80 108 L62 96" ${OL(4)}/></g>` : ''}
        <g class="tail">${blob(id + 't', 'path d="M66 152 Q14 164 2 102 Q26 138 70 120z"', b, d, null)}</g>
        <path d="M100 40 l-2 -24 l16 14z M84 50 l-14 -20 l22 8z M70 68 l-22 -12 l24 -4z M58 90 l-24 -2 l20 -14z M52 114 l-22 6 l16 -20z" fill="url(#gOrange)" ${OL(4)}/>
        ${blob(id + 'l2', 'ellipse cx="122" cy="160" rx="18" ry="22"', d, d, null, 5)}
        ${blob(id + 'f2', 'rect x="108" y="174" width="36" height="14" rx="7"', d, d, null, 5)}
        ${blob(id + 'b', 'path d="M60 150 Q44 96 96 76 Q146 64 152 116 Q156 160 110 172 Q74 176 60 150z"', b, d, [80, 96])}
        <path d="M112 84 Q146 94 142 140 Q136 166 108 170 Q96 130 112 84z" fill="${plate}" ${OL(4)}/>
        <path d="M118 100 h20 M116 116 h24 M114 132 h24 M112 148 h20" stroke="${king ? '#d99a0b' : '#e0b85a'}" stroke-width="3" stroke-linecap="round"/>
        ${at(lv, 6, `<path d="M64 86 Q92 62 120 78 L112 98 Q90 88 72 104z" fill="#a9b4c8" ${OL(5)}/><circle cx="84" cy="88" r="3" fill="${K}"/><circle cx="104" cy="82" r="3" fill="${K}"/>`)}
        ${blob(id + 'l1', 'ellipse cx="80" cy="156" rx="24" ry="26"', b, d, [70, 142])}
        ${blob(id + 'f1', 'rect x="56" y="174" width="44" height="14" rx="7"', b, d, null, 5)}
        <path d="M96 176 l8 -4 l-2 8z M96 184 l8 0 l-6 5z" fill="#fff" ${OL(2)}/>
        ${limb('M138 118 Q162 116 166 134', b, 13)}
        <path d="M164 132 l9 -3 M166 138 l9 2" ${OL(4)}/>
        ${blob(id + 'h', 'path d="M96 62 Q90 22 128 20 Q172 18 190 40 Q198 56 188 66 L126 74 Q104 78 96 62z"', b, d, [118, 30])}
        <path d="M118 66 L188 62 Q180 88 134 88 Q118 86 118 66z" fill="#7a1f3d" ${OL(5)}/>
        <path d="M132 80 Q156 76 170 80" stroke="#ff7aa8" stroke-width="5" stroke-linecap="round" fill="none"/>
        <path d="M124 66 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8" fill="#fff" ${OL(2)}/>
        <path d="M140 88 l4 -7 l4 7z M160 86 l4 -7 l4 7z" fill="#fff" ${OL(2)}/>
        ${eye(130, 40, 9)}${eye(156, 38, 9)}
        ${brow(116, 26, 140, 32)}${brow(170, 24, 148, 30)}
        <circle cx="186" cy="46" r="2.5" fill="${K}"/>
        ${at(lv, 6, `<path d="M176 26 l6 -20 l8 22z" fill="#fff3c4" ${OL(4)}/>`)}
        ${king ? crown(106, 22, 44) + `<g class="flame"><path d="M186 70 Q206 54 202 74 Q208 90 186 82z" fill="url(#gOrange)" ${OL(4)}/><path d="M188 72 Q200 64 198 75 Q200 82 188 79z" fill="#ffe14d"/></g>` : ''}
      `)}`;
  }

  // ---------------- Robot: ball bot, box bot, kid robot, battle mech, golden mech ----------------
  function robot(lv) {
    const f = formOf(lv), id = `rb${lv}`;
    if (f === 0) {
      const [b, d] = ['#d5dde8', '#8f9db3'];
      return `${ground(0)}<g class="char">
        <ellipse cx="100" cy="186" rx="22" ry="4" fill="url(#gGlow)" opacity=".6"/>
        <path d="M100 112 V98" ${OL(5)}/><circle cx="100" cy="96" r="6" fill="#9aa5b8" ${OL(4)}/>
        ${blob(id + 'b', 'circle cx="100" cy="146" r="36"', b, d, [84, 124])}
        <circle cx="100" cy="142" r="20" fill="url(#gVisor)" ${OL(5)}/>
        <g class="eye"><circle cx="100" cy="142" r="11" fill="url(#gGlow)"/><circle cx="104" cy="138" r="4" fill="#fff"/></g>
        <path d="M92 168 q8 5 16 0" ${OL(4)} fill="none"/>
      </g>`;
    }
    if (f === 1) {
      const [b, d] = ['#d5dde8', '#8f9db3'];
      return `${ground(lv)}${grown(lv, `
        ${lv === 1
          ? `<circle cx="76" cy="178" r="11" fill="url(#gMetal)" ${OL(5)}/><circle cx="124" cy="178" r="11" fill="url(#gMetal)" ${OL(5)}/><circle cx="76" cy="178" r="4" fill="#cbd5e1"/><circle cx="124" cy="178" r="4" fill="#cbd5e1"/>`
          : `<rect x="76" y="168" width="14" height="14" rx="4" fill="url(#gMetal)" ${OL(4)}/><rect x="110" y="168" width="14" height="14" rx="4" fill="url(#gMetal)" ${OL(4)}/>${blob(id + 'f1', 'rect x="66" y="178" width="30" height="12" rx="6"', b, d, null, 4)}${blob(id + 'f2', 'rect x="104" y="178" width="30" height="12" rx="6"', b, d, null, 4)}`}
        <rect x="38" y="126" width="18" height="26" rx="9" fill="${d}" ${OL(5)}/><rect x="144" y="126" width="18" height="26" rx="9" fill="${d}" ${OL(5)}/>
        <path d="M100 92 V70" ${OL(5)}/><circle cx="100" cy="66" r="${lv >= 2 ? 9 : 7}" fill="${lv >= 2 ? '#ffe14d' : '#9aa5b8'}" ${OL(4)}/>
        ${blob(id + 'b', 'rect x="54" y="90" width="92" height="84" rx="28"', b, d, [76, 104])}
        <rect x="66" y="104" width="68" height="40" rx="16" fill="url(#gVisor)" ${OL(5)}/><path d="M74 110 L92 110 L80 138 L70 138z" fill="#fff" opacity=".12"/>
        <g class="eye"><circle cx="86" cy="124" r="10" fill="url(#gGlow)"/><circle cx="114" cy="124" r="10" fill="url(#gGlow)"/><circle cx="89" cy="120" r="3.5" fill="#fff"/><circle cx="117" cy="120" r="3.5" fill="#fff"/></g>
        <path d="M90 156 q10 6 20 0" ${OL(4)} fill="none"/>
        <circle cx="70" cy="160" r="5" fill="url(#gOrange)" ${OL(3)}/>
      `)}`;
    }
    if (f === 2) {
      const [b, d] = ['#7fd0ff', '#3a86d8'];
      return `${ground(lv)}${grown(lv, `
        ${at(lv, 4, `<rect x="44" y="118" width="18" height="30" rx="6" fill="url(#gMetal)" ${OL(5)}/><rect x="138" y="118" width="18" height="30" rx="6" fill="url(#gMetal)" ${OL(5)}/>
          <g class="flame"><path d="M46 150 Q53 184 60 150z M140 150 Q147 184 154 150z" fill="url(#gOrange)" ${OL(4)}/><path d="M50 152 Q53 170 56 152z M144 152 Q147 170 150 152z" fill="#ffe14d"/></g>`)}
        <rect x="74" y="150" width="18" height="26" rx="6" fill="url(#gMetal)" ${OL(5)}/><rect x="108" y="150" width="18" height="26" rx="6" fill="url(#gMetal)" ${OL(5)}/>
        ${blob(id + 'f1', 'rect x="64" y="172" width="32" height="16" rx="8"', b, d, null, 5)}${blob(id + 'f2', 'rect x="104" y="172" width="32" height="16" rx="8"', b, d, null, 5)}
        <rect x="38" y="108" width="22" height="34" rx="11" fill="${d}" ${OL(5)}/><rect x="140" y="108" width="22" height="34" rx="11" fill="${d}" ${OL(5)}/>
        <circle cx="49" cy="148" r="12" fill="${b}" ${OL(5)}/><circle cx="151" cy="148" r="12" fill="${b}" ${OL(5)}/>
        ${blob(id + 'b', 'rect x="60" y="100" width="80" height="56" rx="20"', b, d, [80, 112])}
        <rect x="78" y="112" width="44" height="30" rx="9" fill="url(#gVisor)" ${OL(4)}/><path d="M83 129 l8 0 l5 -9 l7 16 l5 -7 l9 0" stroke="#4dff8f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="96" y="14" width="8" height="20" rx="4" fill="url(#gMetal)" ${OL(4)}/><circle cx="100" cy="12" r="10" fill="#ffe14d" ${OL(5)}/>
        ${blob(id + 'h', 'rect x="48" y="28" width="104" height="76" rx="28"', b, d, [68, 40])}
        <rect x="58" y="42" width="84" height="42" rx="17" fill="url(#gVisor)" ${OL(5)}/><path d="M66 48 L86 48 L72 80 L62 80z" fill="#fff" opacity=".12"/>
        <circle cx="56" cy="40" r="3" fill="#2e3446"/><circle cx="144" cy="40" r="3" fill="#2e3446"/><circle cx="56" cy="92" r="3" fill="#2e3446"/><circle cx="144" cy="92" r="3" fill="#2e3446"/>
        <path d="M48 66 h-8 M152 66 h8" ${OL(6)}/><circle cx="38" cy="66" r="6" fill="url(#gOrange)" ${OL(4)}/><circle cx="162" cy="66" r="6" fill="url(#gOrange)" ${OL(4)}/>
        <g class="eye"><ellipse cx="81" cy="64" rx="12" ry="13" fill="url(#gGlow)"/><ellipse cx="119" cy="64" rx="12" ry="13" fill="url(#gGlow)"/><circle cx="85" cy="59" r="4" fill="#fff"/><circle cx="123" cy="59" r="4" fill="#fff"/></g>
        <path d="M68 49 L92 54 M132 49 L108 54" stroke="#5ef0ff" stroke-width="5" stroke-linecap="round"/>
        <path d="M86 93 Q100 102 114 93" ${OL(5)} fill="none"/>
      `)}`;
    }
    const king = f === 4;
    const [b, d] = king ? ['#ffd84d', '#e0960f'] : ['#7fa8ff', '#3a5fd8'];
    const glow = king ? 'url(#gPink)' : 'url(#gGlow)', acc = king ? '#ff4f8b' : '#ff6a3d';
    return `
      ${king ? aura(id + 'a', '#ffe14d') : ''}
      ${ground(lv)}${grown(lv, `
        ${at(lv, 6, `<g class="wing"><path d="M70 96 L8 50 L18 92 L2 112 L64 126z M130 96 L192 50 L182 92 L198 112 L136 126z" fill="${glow}" ${OL(5)}/><path d="M64 110 L20 88 M136 110 L180 88" ${OL(4)}/></g>`)}
        ${blob(id + 'l1', 'rect x="64" y="140" width="28" height="38" rx="10"', d, d, null, 5)}${blob(id + 'l2', 'rect x="108" y="140" width="28" height="38" rx="10"', d, d, null, 5)}
        ${blob(id + 'f1', 'rect x="52" y="172" width="46" height="17" rx="8"', b, d, null, 5)}${blob(id + 'f2', 'rect x="102" y="172" width="46" height="17" rx="8"', b, d, null, 5)}
        <rect x="18" y="96" width="26" height="46" rx="12" fill="${d}" ${OL(5)}/>
        ${blob(id + 'fist', 'circle cx="31" cy="152" r="17"', b, d, [26, 144])}
        <rect x="156" y="96" width="26" height="46" rx="12" fill="${d}" ${OL(5)}/>
        <rect x="150" y="136" width="42" height="24" rx="7" fill="url(#gMetal)" ${OL(5)}/><circle cx="192" cy="148" r="7" fill="${glow}" ${OL(4)}/>
        ${blob(id + 'b', 'path d="M40 78 L160 78 Q168 82 160 94 L140 150 L60 150 L40 94 Q32 82 40 78z"', b, d, [66, 92])}
        <circle cx="100" cy="108" r="15" fill="${glow}" ${OL(5)}/><circle cx="100" cy="108" r="6" fill="#fff"/>
        <path d="M74 132 h52 M80 142 h40" ${OL(4)}/>
        ${blob(id + 'p1', 'ellipse cx="40" cy="84" rx="26" ry="20"', acc, acc, [32, 74])}${blob(id + 'p2', 'ellipse cx="160" cy="84" rx="26" ry="20"', acc, acc, [152, 74])}
        <path d="M74 44 l-12 -16 l16 6z M126 44 l12 -16 l-16 6z" fill="${acc}" ${OL(4)}/>
        ${blob(id + 'h', 'rect x="72" y="30" width="56" height="48" rx="16"', b, d, [84, 38])}
        <path d="M80 50 L120 50 L116 64 L84 64z" fill="url(#gVisor)" ${OL(4)}/>
        <g class="eye"><path d="M86 53 L98 58 L86 61z M114 53 L102 58 L114 61z" fill="${glow}"/></g>
        <path d="M88 71 h24" ${OL(4)}/>
        ${king ? crown(74, 28, 52) : ''}
      `)}`;
  }

  // ---------------- Fairy: flower bud, baby fairy, young fairy, grown fairy, fairy queen ----------------
  function fairy(lv) {
    const f = formOf(lv), id = `fy${lv}`;
    const skin = ['#ffe0cc', '#f5b896'];
    if (f === 0) return `${ground(0)}<g class="char">
      ${limb('M100 190 Q96 164 100 134', '#3fbf4a', 10)}
      ${blob(id + 'l1', 'path d="M98 172 Q70 152 60 166 Q76 184 98 176z"', '#5fd46a', '#2f9e44', null, 5)}
      ${blob(id + 'l2', 'path d="M102 166 Q130 146 140 160 Q124 178 102 170z"', '#5fd46a', '#2f9e44', null, 5)}
      ${blob(id + 'bud', 'path d="M100 66 Q70 90 72 124 Q84 146 100 142 Q116 146 128 124 Q130 90 100 66z"', '#ffa3d1', '#e0559c', [86, 90])}
      <path d="M100 72 Q90 104 100 140 M88 86 Q82 112 92 138 M112 86 Q118 112 108 138" stroke="#d9468f" stroke-width="3" fill="none"/>
      <path d="M86 112 q5 4 10 0 M104 112 q5 4 10 0" ${OL(3)} fill="none"/>
      <path d="M95 122 q5 4 10 0" ${OL(3)} fill="none"/>
      <circle cx="84" cy="120" r="4" fill="#ff7aa8" opacity=".7"/><circle cx="116" cy="120" r="4" fill="#ff7aa8" opacity=".7"/>
      ${twinkles}
    </g>`;
    if (f === 1) {
      return `${ground(lv)}${grown(lv, `
        <g class="wing"><ellipse cx="70" cy="128" rx="22" ry="15" transform="rotate(-25 70 128)" fill="url(#gWing)" ${OL(4)}/><ellipse cx="130" cy="128" rx="22" ry="15" transform="rotate(25 130 128)" fill="url(#gWing)" ${OL(4)}/></g>
        <rect x="88" y="170" width="9" height="16" rx="4" fill="${skin[0]}" ${OL(4)}/><rect x="103" y="170" width="9" height="16" rx="4" fill="${skin[0]}" ${OL(4)}/>
        ${blob(id + 'd', 'path d="M100 132 Q80 134 76 160 Q72 178 84 180 Q90 172 100 180 Q110 172 116 180 Q128 178 124 160 Q120 134 100 132z"', '#ff8fc8', '#d9468f', [88, 146])}
        ${blob(id + 'f', 'circle cx="100" cy="96" r="40"', skin[0], skin[1], [80, 72])}
        <path d="M92 58 Q98 38 114 50 Q104 48 102 60z" fill="#a0522d" ${OL(4)}/>
        ${eye(86, 98, 12, '#7a3df0')}${eye(114, 98, 12, '#7a3df0')}
        <circle cx="74" cy="114" r="6" fill="#ff7aa8" opacity=".6"/><circle cx="126" cy="114" r="6" fill="#ff7aa8" opacity=".6"/>
        <path d="M94 118 Q100 124 106 118" ${OL(4)} fill="none"/>
        ${at(lv, 2, `<circle cx="74" cy="64" r="7" fill="#ff6fb5" ${OL(3)}/><circle cx="92" cy="56" r="7" fill="#ffe14d" ${OL(3)}/><circle cx="110" cy="56" r="7" fill="#8fd3ff" ${OL(3)}/><circle cx="128" cy="64" r="7" fill="#b28bff" ${OL(3)}/>
          <path d="M122 156 L140 136" ${OL(6)}/><path class="twinkle" d="M142 122 l4 8 l9 1 l-7 6 l2 9 l-8 -4 l-8 4 l2 -9 l-7 -6 l9 -1z" fill="#ffe14d" ${OL(3)}/>`)}
      `)}`;
    }
    if (f === 2) {
      const [dress, dressD] = ['#b28bff', '#7a4ee0'], [hair, hairD] = ['#ff6fb5', '#c2357c'];
      return `${ground(lv)}${grown(lv, `
        <g class="wing"><path d="M92 112 Q40 66 44 104 Q42 136 90 128z" fill="url(#gWing)" ${OL(5)}/><path d="M108 112 Q160 66 156 104 Q158 136 110 128z" fill="url(#gWing)" ${OL(5)}/></g>
        <rect x="84" y="166" width="12" height="20" rx="5" fill="${skin[0]}" ${OL(4)}/><rect x="104" y="166" width="12" height="20" rx="5" fill="${skin[0]}" ${OL(4)}/>
        ${blob(id + 'd', 'path d="M100 104 Q78 104 74 130 L62 172 Q100 182 138 172 L126 130 Q122 104 100 104z"', dress, dressD, [86, 126, -15])}
        ${at(lv, 4, '<circle cx="86" cy="150" r="3.5" fill="#fff"/><circle cx="110" cy="162" r="3.5" fill="#fff"/><circle cx="100" cy="136" r="3" fill="#fff"/><circle cx="118" cy="146" r="3" fill="#fff"/>')}
        <path d="M124 132 L156 92" ${OL(9)}/><path d="M124 132 L156 92" stroke="#c98a2b" stroke-width="4" stroke-linecap="round"/>
        <path class="twinkle" d="M158 64 l6 13 l14 2 l-10 10 l3 14 l-13 -7 l-13 7 l3 -14 l-10 -10 l14 -2z" fill="#ffe14d" ${OL(4)}/>
        ${blob(id + 'hb', 'path d="M54 74 Q54 22 100 22 Q146 22 146 74 L150 112 Q128 104 124 84 L76 84 Q72 104 50 112z"', hair, hairD, null)}
        ${blob(id + 'f', 'circle cx="100" cy="70" r="38"', skin[0], skin[1], null, 5)}
        ${blob(id + 'hf', 'path d="M60 66 Q60 26 100 26 Q140 26 140 66 Q124 44 104 50 Q96 38 76 50 Q66 56 60 66z"', hair, hairD, [86, 36, -20])}
        ${eye(86, 72, 10, '#7a3df0')}${eye(114, 72, 10, '#7a3df0')}
        <circle cx="76" cy="88" r="6" fill="#ff7aa8" opacity=".6"/><circle cx="124" cy="88" r="6" fill="#ff7aa8" opacity=".6"/>
        <path d="M90 90 Q100 100 110 90" ${OL(5)} fill="#fff"/>
        <path d="M82 34 l4 -12 l8 8 l6 -12 l6 12 l8 -8 l4 12z" fill="url(#gGold)" ${OL(4)}/>
        ${twinkles}
      `)}`;
    }
    const queen = f === 4;
    const [dress, dressD] = queen ? ['#fff0a8', '#f0b429'] : ['#8fd3ff', '#3f8fd8'];
    const [hair, hairD] = queen ? ['#ffd84d', '#d99a0b'] : ['#7a4ee0', '#4b2a9e'];
    return `
      ${queen ? aura(id + 'a', '#ff9ff3') + '<path d="M24 190 V128 h16 v-18 h16 v30 h16 v-44 h16 v-20 l14 -20 l14 20 v20 h16 v44 h16 v-30 h16 v18 h16 v62z" fill="#c4b5fd" opacity=".55"/>' : ''}
      ${at(lv, 6, `<path d="M8 186 Q100 30 192 186" stroke="#ff4f8b" stroke-width="8" fill="none" opacity=".75"/><path d="M20 186 Q100 48 180 186" stroke="#ffd23f" stroke-width="8" fill="none" opacity=".75"/><path d="M32 186 Q100 66 168 186" stroke="#4fc3ff" stroke-width="8" fill="none" opacity=".75"/>`)}
      ${ground(lv)}${grown(lv, `
        <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc2e6"/><stop offset=".5" stop-color="#c8b4ff"/><stop offset="1" stop-color="#9ff3ff"/></linearGradient>
        <g class="wing"><path d="M96 96 Q36 14 14 66 Q10 106 92 112z M104 96 Q164 14 186 66 Q190 106 108 112z" fill="url(#${id}w)" ${OL(5)}/>
          <path d="M96 118 Q40 116 40 158 Q66 176 98 128z M104 118 Q160 116 160 158 Q134 176 102 128z" fill="url(#${id}w)" ${OL(5)}/>
          <path d="M94 104 Q60 70 30 62 M92 108 Q56 92 22 92 M104 104 Q140 70 170 62 M108 108 Q144 92 178 92 M96 124 Q66 134 50 156 M104 124 Q134 134 150 156" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7"/>
          <circle cx="40" cy="70" r="6" fill="#fff" opacity=".5"/><circle cx="160" cy="70" r="6" fill="#fff" opacity=".5"/></g>
        ${blob(id + 'hb', 'path d="M72 48 Q66 18 100 16 Q134 18 128 48 L138 132 Q118 126 114 100 L86 100 Q82 126 62 132z"', hair, hairD, null)}
        ${queen ? `<path d="M74 84 Q50 140 46 186 L154 186 Q150 140 126 84z" fill="#b23a8f" ${OL(5)}/>` : ''}
        ${blob(id + 'd', 'path d="M100 78 Q84 80 82 104 L60 184 Q100 194 140 184 L118 104 Q116 80 100 78z"', dress, dressD, [88, 100, -15])}
        <path d="M84 108 Q100 114 116 108" stroke="#ffd23f" stroke-width="5" fill="none" stroke-linecap="round"/>
        ${at(lv, 6, '<circle cx="84" cy="150" r="3.5" fill="#fff"/><circle cx="112" cy="166" r="3.5" fill="#fff"/><circle cx="98" cy="134" r="3" fill="#fff"/><circle cx="120" cy="146" r="3" fill="#fff"/><circle cx="76" cy="176" r="3" fill="#fff"/>')}
        ${limb('M86 92 Q70 112 74 128', skin[0], 10)}
        ${limb('M146 186 L150 58', '#c98a2b', 10)}
        ${limb('M114 92 Q132 106 146 100', skin[0], 10)}
        ${queen
          ? `<circle class="twinkle" cx="150" cy="48" r="14" fill="#ff7ad9" ${OL(5)}/><circle cx="146" cy="44" r="5" fill="#fff"/>`
          : `<path class="twinkle" d="M150 30 l6 13 l14 2 l-10 10 l3 14 l-13 -7 l-13 7 l3 -14 l-10 -10 l14 -2z" fill="#ffe14d" ${OL(4)}/>`}
        ${blob(id + 'f', 'circle cx="100" cy="52" r="26"', skin[0], skin[1], null, 5)}
        ${blob(id + 'hf', 'path d="M74 52 Q72 22 100 22 Q128 22 126 52 Q114 36 100 40 Q90 32 74 52z"', hair, hairD, [88, 28, -20])}
        ${eye(91, 54, 7, '#7a3df0')}${eye(109, 54, 7, '#7a3df0')}
        <path d="M84 47 l-4 -4 M116 47 l4 -4" ${OL(3)}/>
        <circle cx="84" cy="64" r="4" fill="#ff7aa8" opacity=".6"/><circle cx="116" cy="64" r="4" fill="#ff7aa8" opacity=".6"/>
        <path d="M94 66 Q100 71 106 66" ${OL(4)} fill="none"/>
        ${queen ? crown(76, 26, 48) : `<path d="M86 26 l3 -9 l6 6 l5 -10 l5 10 l6 -6 l3 9z" fill="url(#gGold)" ${OL(4)}/>`}
        ${twinkles}
      `)}`;
  }

  // ---------------- Cat: sleeping newborn, kitten, young cat, adventurer, lion king ----------------
  function kitten(lv) {
    const f = formOf(lv), id = `kt${lv}`;
    const [b, d] = ['#ffad3b', '#d9711c'];
    if (f === 0) return `${ground(0)}<g class="char">
      ${blob(id + 'k', 'ellipse cx="96" cy="140" rx="42" ry="24"', b, d, [80, 126])}
      <path d="M100 110 L104 92 L116 106z M126 108 L134 92 L138 112z" fill="${b}" ${OL(4)}/>
      ${blob(id + 'h', 'circle cx="120" cy="124" r="22"', b, d, [112, 112])}
      <path d="M108 124 q5 4 10 0 M124 124 q5 4 10 0" ${OL(3)} fill="none"/>
      <path d="M119 132 h4 l-2 3z" fill="#ff4f8b"/>
      ${blob(id + 'bk', 'path d="M40 150 L160 150 L148 188 L52 188z"', '#d9954a', '#a8652a', null)}
      <path d="M50 162 H150 M54 176 H146 M70 150 V188 M90 150 V188 M110 150 V188 M130 150 V188" stroke="#8a4f1c" stroke-width="3"/>
      ${blob(id + 'rim', 'rect x="34" y="142" width="132" height="14" rx="7"', '#e8ad62', '#b8752f', null, 5)}
      <path class="twinkle" d="M150 84 h12 l-12 14 h12 M168 62 h9 l-9 10 h9" ${OL(3)} fill="none"/>
    </g>`;
    if (f === 1) return `${ground(lv)}${grown(lv, `
      <g class="tail">${limb('M124 172 Q152 168 148 140', b, 14)}</g>
      ${blob(id + 'b', 'ellipse cx="100" cy="166" rx="30" ry="22"', b, d, [88, 154])}
      ${blob(id + 'p1', 'ellipse cx="86" cy="186" rx="11" ry="6"', b, d, null, 4)}${blob(id + 'p2', 'ellipse cx="114" cy="186" rx="11" ry="6"', b, d, null, 4)}
      ${blob(id + 'e', 'path d="M58 96 L60 48 L94 74z M142 96 L140 48 L106 74z"', b, d, null, 5)}
      <path d="M66 82 L67 60 L84 74z M134 82 L133 60 L116 74z" fill="#ff9fc0"/>
      ${blob(id + 'h', 'circle cx="100" cy="110" r="46"', b, d, [74, 84])}
      ${eye(82, 110, 15, '#3bd16f')}${eye(118, 110, 15, '#3bd16f')}
      <path d="M95 128 h10 l-5 6z" fill="#ff4f8b" ${OL(3)}/>
      <path d="M100 134 q-5 6 -10 3 M100 134 q5 6 10 3" ${OL(3)} fill="none"/>
      <path d="M58 122 h-14 M60 130 h-12 M142 122 h14 M140 130 h12" ${OL(3)}/>
      ${at(lv, 1, `<path d="M78 150 Q100 160 122 150 L122 157 Q100 167 78 157z" fill="url(#gRed)" ${OL(3)}/><circle cx="100" cy="163" r="6" fill="url(#gGold)" ${OL(3)}/>`)}
      ${at(lv, 2, `<circle cx="158" cy="176" r="13" fill="#ff6fb5" ${OL(4)}/><path d="M148 170 Q158 180 168 170 M150 182 Q160 174 168 182" stroke="#c2357c" stroke-width="2" fill="none"/>`)}
    `)}`;
    if (f === 2) return `${ground(lv)}${grown(lv, `
      ${at(lv, 4, `<path d="M22 192 v-22 M178 192 v-26" ${OL(5)}/><path d="M22 192 v-22 M178 192 v-26" stroke="#3fbf4a" stroke-width="2"/><circle cx="22" cy="166" r="11" fill="#ff6fb5" ${OL(4)}/><circle cx="22" cy="166" r="4" fill="#ffe14d"/><circle cx="178" cy="160" r="11" fill="#a78bfa" ${OL(4)}/><circle cx="178" cy="160" r="4" fill="#ffe14d"/>`)}
      <g class="tail">${limb('M136 160 Q192 156 176 104', b, 20)}</g>
      ${blob(id + 'b', 'ellipse cx="100" cy="150" rx="40" ry="34"', b, d, [80, 130])}
      <ellipse cx="100" cy="160" rx="22" ry="18" fill="#fff1d6" ${OL(4)}/>
      ${blob(id + 'p1', 'ellipse cx="80" cy="182" rx="15" ry="8"', b, d, null, 5)}${blob(id + 'p2', 'ellipse cx="120" cy="182" rx="15" ry="8"', b, d, null, 5)}
      <path d="M76 178 v6 M84 178 v6 M116 178 v6 M124 178 v6" ${OL(2.5)}/>
      ${blob(id + 'e', 'path d="M58 64 L62 22 L92 46z M142 64 L138 22 L108 46z"', b, d, null, 5)}
      <path d="M66 54 L68 34 L80 46z M134 54 L132 34 L120 46z" fill="#ff9fc0"/>
      ${blob(id + 'h', 'ellipse cx="100" cy="84" rx="44" ry="40"', b, d, [74, 60])}
      <path d="M100 46 v12 M90 48 l3 10 M110 48 l-3 10" stroke="${d}" stroke-width="4" stroke-linecap="round"/>
      ${eye(82, 84, 11, '#3bd16f')}${eye(118, 84, 11, '#3bd16f')}
      ${brow(70, 68, 90, 72)}${brow(130, 68, 110, 72)}
      <path d="M95 98 h10 l-5 6z" fill="#ff4f8b" ${OL(3)}/>
      <path d="M100 104 q-6 8 -13 4 M100 104 q6 8 13 4" ${OL(3)} fill="none"/>
      <path d="M58 96 h-18 M60 104 h-16 M142 96 h18 M140 104 h16" ${OL(3)}/>
      <path d="M74 122 Q100 134 126 122 L126 130 Q100 142 74 130z" fill="url(#gRed)" ${OL(3)}/><circle cx="100" cy="137" r="6" fill="url(#gGold)" ${OL(3)}/>
      <g transform="translate(152 36)"><g class="bird"><ellipse cx="0" cy="0" rx="13" ry="10" fill="#4fc3ff" ${OL(3)}/><path d="M-4 -2 l-12 -9 l4 12z" fill="#2a8fe0" ${OL(2)}/><circle cx="5" cy="-2" r="2.5" fill="${K}"/><path d="M12 0 l7 2 l-7 3z" fill="#ffb31a" ${OL(2)}/></g></g>
    `)}`;
    const king = f === 4;
    const [cb, cd] = king ? ['#ffc93d', '#d98b0f'] : [b, d];
    return `
      ${king ? aura(id + 'a', '#ffcf3f') : ''}
      ${ground(lv)}${grown(lv, `
        ${at(lv, 6, `<path d="M70 92 Q58 150 48 184 L152 184 Q142 150 130 92z" fill="${king ? '#7a3df0' : '#e23b4a'}" ${OL(5)}/>${king ? `<path d="M48 184 L152 184 L150 174 L50 174z" fill="#fff" ${OL(4)}/>` : ''}`)}
        <g class="tail">${limb('M126 160 Q170 162 168 122 Q166 98 184 90', cb, 16)}</g>
        ${blob(id + 'l1', 'rect x="76" y="148" width="20" height="32" rx="9"', cb, cd, null, 5)}${blob(id + 'l2', 'rect x="104" y="148" width="20" height="32" rx="9"', cb, cd, null, 5)}
        ${blob(id + 'p1', 'ellipse cx="84" cy="183" rx="14" ry="7"', cb, cd, null, 5)}${blob(id + 'p2', 'ellipse cx="116" cy="183" rx="14" ry="7"', cb, cd, null, 5)}
        ${blob(id + 'b', 'path d="M100 86 Q70 88 68 122 Q68 156 100 158 Q132 156 132 122 Q130 88 100 86z"', cb, cd, [80, 102])}
        <ellipse cx="100" cy="124" rx="16" ry="24" fill="#fff1d6" ${OL(4)}/>
        <path d="M70 140 Q100 148 130 140" stroke="#8a4f1c" stroke-width="7" fill="none"/><rect x="93" y="137" width="14" height="10" rx="2" fill="url(#gGold)" ${OL(3)}/>
        ${limb('M74 102 Q52 120 72 136', cb, 13)}
        ${limb('M126 100 Q150 94 152 74', cb, 13)}
        ${blob(id + 'fist', 'circle cx="152" cy="68" r="10"', cb, cd, null, 5)}
        ${king ? `<path d="M100 2 l10 14 l16 -6 l2 16 l16 2 l-6 16 l14 10 l-14 10 l6 16 l-16 2 l-2 16 l-16 -6 l-10 14 l-10 -14 l-16 6 l-2 -16 l-16 -2 l6 -16 l-14 -10 l14 -10 l-6 -16 l16 -2 l2 -16 l16 6z" fill="#e0620f" ${OL(5)}/>` : ''}
        ${blob(id + 'e', 'path d="M70 46 L72 14 L94 34z M130 46 L128 14 L106 34z"', cb, cd, null, 5)}
        <path d="M76 38 L77 24 L88 34z M124 38 L123 24 L112 34z" fill="#ff9fc0"/>
        ${blob(id + 'h', 'ellipse cx="100" cy="58" rx="34" ry="30"', cb, cd, [80, 40])}
        ${eye(88, 58, 8, '#3bd16f')}${eye(112, 58, 8, '#3bd16f')}
        ${brow(78, 46, 94, 50)}${brow(122, 46, 106, 50)}
        <path d="M96 68 h8 l-4 5z" fill="#ff4f8b" ${OL(3)}/>
        <path d="M100 73 q-5 6 -10 3 M100 73 q6 7 12 1" ${OL(3)} fill="none"/>
        <path d="M68 66 h-14 M70 72 h-12 M132 66 h14 M130 72 h12" ${OL(3)}/>
        ${king ? crown(76, 30, 48) : at(lv, 5, `<ellipse cx="100" cy="34" rx="42" ry="8" fill="#a8652a" ${OL(4)}/><path d="M76 34 Q78 10 100 10 Q122 10 124 34z" fill="#c98a4b" ${OL(4)}/><path d="M77 28 Q100 32 123 28" stroke="#e23b4a" stroke-width="5" fill="none"/>`)}
      `)}`;
  }

  const DRAW = { space: robot, dino, magic: fairy, nature: kitten };
  const TEXTURES = {
    dino: { b: 'pScale', h: 'pScale', t: 'pScale', l1: 'pScale', l2: 'pScale' },
    space: { b: 'pPanel', h: 'pPanel' },
    nature: { b: 'pTabby', h: 'pTabby', k: 'pTabby' },
    magic: { d: 'pDots', hb: 'pHair', hf: 'pHair', bud: 'pDots' }
  };
  function svg(theme, successes, cls = 'buddy') {
    const lv = levelOf(successes || 0);
    TEX = TEXTURES[theme] || {};
    return `<svg viewBox="0 0 200 200" class="${cls} lv${lv} tier${tier(lv)}" aria-hidden="true">${SHARED}${DRAW[theme](lv)}</svg>`;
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

  return { svg, levelOf, formOf, progress, act, cheer, MAX: LEVELS.length - 1 };
})();
