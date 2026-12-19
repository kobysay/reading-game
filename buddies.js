'use strict';
// The companion of each world, drawn at 8 levels (0-7) in a chunky cartoon style. It evolves
// through five forms, from its smallest, simplest baby form to its grown, strongest form:
// e.g. toy car › car-bot › young robot › hero truck-robot › legendary. Inside a form,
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

  // Claws: small white triangles along a line, for feet and hands.
  const claws = (pts) => pts.map(([x, y, a]) => `<path d="M${x} ${y} l4 -7 l4 7z" fill="#fffbe8" ${OL(2.5)} transform="rotate(${a || 0} ${x + 4} ${y})"/>`).join('');
  const glass = 'url(#gGlass)';
  const GLASS = `<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7f4ff"/><stop offset=".45" stop-color="#5cc2ff"/><stop offset="1" stop-color="#1a5fb4"/></linearGradient>`;

  // ---------------- Robot: toy car, car-bot, young robot, hero truck-robot, legendary ----------------
  function robot(lv) {
    const f = formOf(lv), id = `rb${lv}`;
    const [b, d] = f === 4 ? ['#ffd84d', '#d0890b'] : ['#2ec4b6', '#137a72'];
    const [s, sd] = ['#dfe6ef', '#8f9db3'];
    const acc = f === 4 ? '#ff4f8b' : '#ff8a1f';
    const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#262b3a" ${OL(5)}/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="url(#gMetal)" ${OL(3)}/><circle cx="${x}" cy="${y}" r="${r * 0.18}" fill="#dfe6ef"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.12}" fill="#fff" opacity=".6"/>`;
    const grille = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="url(#gMetal)" ${OL(4)}/>${[1, 2, 3].map(i => `<path d="M${x + 5} ${y + h * i / 4} H${x + w - 5}" stroke="#dfe6ef" stroke-width="2.5" stroke-linecap="round"/>`).join('')}`;
    const lamp = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gGold)" ${OL(3.5)}/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}" fill="#fff"/>`;
    // the head: a helmet with a crest, side fins and a glowing visor
    const head = (x, y, w, h, fins) => `
      ${fins ? `<path d="M${x + 2} ${y + h * 0.55} l-12 -${h * 0.38} l14 2z M${x + w - 2} ${y + h * 0.55} l12 -${h * 0.38} l-14 2z" fill="url(#gMetal)" ${OL(4)}/>` : ''}
      ${blob(id + 'h', `rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * 0.3}"`, b, d, [x + w * 0.25, y + h * 0.18])}
      <path d="M${x + w / 2} ${y - 2} l-7 ${h * 0.35} h14z" fill="${s}" ${OL(4)}/>
      <rect x="${x + w * 0.14}" y="${y + h * 0.3}" width="${w * 0.72}" height="${h * 0.3}" rx="${h * 0.12}" fill="url(#gVisor)" ${OL(4)}/>
      <g class="eye"><rect x="${x + w * 0.22}" y="${y + h * 0.38}" width="${w * 0.2}" height="${h * 0.12}" rx="3" fill="url(#gGlow)"/><rect x="${x + w * 0.58}" y="${y + h * 0.38}" width="${w * 0.2}" height="${h * 0.12}" rx="3" fill="url(#gGlow)"/></g>
      <rect x="${x + w * 0.3}" y="${y + h * 0.68}" width="${w * 0.4}" height="${h * 0.2}" rx="4" fill="${s}" ${OL(3.5)}/><path d="M${x + w * 0.38} ${y + h * 0.72} v${h * 0.12} M${x + w * 0.5} ${y + h * 0.72} v${h * 0.12} M${x + w * 0.62} ${y + h * 0.72} v${h * 0.12}" stroke="${sd}" stroke-width="2"/>`;
    if (f === 0) return `${GLASS}${ground(0)}<g class="char">
      ${blob(id + 'b', 'path d="M28 160 Q30 132 58 128 L76 104 Q82 96 96 96 L128 96 Q140 96 148 108 L160 128 Q176 130 178 150 L178 164 Q178 172 170 172 L36 172 Q28 172 28 160z"', b, d, [60, 136])}
      <path d="M82 108 Q88 101 96 101 L108 101 L108 126 L74 126z" fill="${glass}" ${OL(4)}/>
      <path d="M114 101 L128 101 Q138 102 143 110 L151 126 L114 126z" fill="${glass}" ${OL(4)}/>
      ${eye(123, 115, 7)}${eye(139, 116, 6)}
      <path d="M150 156 Q162 162 172 154" ${OL(4)} fill="none"/>
      ${lamp(172, 140, 6)}
      <path d="M34 148 h10" stroke="#ff4f4f" stroke-width="6" stroke-linecap="round"/>
      <path d="M50 140 H150" stroke="#fff" stroke-width="3" opacity=".35"/>
      ${wheel(62, 170, 17)}${wheel(146, 170, 17)}
    </g>`;
    if (f === 1) return `${GLASS}${ground(lv)}${grown(lv, `
      ${lv === 1 ? wheel(72, 176, 13) + wheel(128, 176, 13) : `
        <rect x="72" y="150" width="18" height="26" rx="6" fill="url(#gMetal)" ${OL(4)}/><rect x="110" y="150" width="18" height="26" rx="6" fill="url(#gMetal)" ${OL(4)}/>
        ${blob(id + 'f1', 'rect x="62" y="174" width="34" height="14" rx="7"', s, sd, null, 4.5)}${blob(id + 'f2', 'rect x="104" y="174" width="34" height="14" rx="7"', s, sd, null, 4.5)}`}
      ${limb('M54 118 Q40 130 44 148', s, 12)}${limb('M146 118 Q160 130 156 148', s, 12)}
      <circle cx="44" cy="152" r="9" fill="${b}" ${OL(4)}/><circle cx="156" cy="152" r="9" fill="${b}" ${OL(4)}/>
      ${blob(id + 'b', 'rect x="52" y="100" width="96" height="62" rx="18"', b, d, [70, 110])}
      ${grille(80, 118, 40, 30)}${lamp(66, 132, 7)}${lamp(134, 132, 7)}
      ${wheel(52, 108, 11)}${wheel(148, 108, 11)}
      ${head(66, 46, 68, 56, false)}
    `)}`;
    if (f === 2) return `${GLASS}${ground(lv)}${grown(lv, `
      ${at(lv, 4, `<rect x="74" y="96" width="52" height="40" rx="8" fill="url(#gMetal)" ${OL(4)}/><g class="flame"><path d="M80 134 Q88 170 96 134z M104 134 Q112 170 120 134z" fill="url(#gOrange)" ${OL(3.5)}/></g>`)}
      ${blob(id + 'l1', 'rect x="68" y="140" width="26" height="36" rx="9"', s, sd, null, 5)}${blob(id + 'l2', 'rect x="106" y="140" width="26" height="36" rx="9"', s, sd, null, 5)}
      ${wheel(62, 160, 10)}${wheel(138, 160, 10)}
      ${blob(id + 'f1', 'rect x="58" y="174" width="40" height="14" rx="7"', b, d, null, 5)}${blob(id + 'f2', 'rect x="102" y="174" width="40" height="14" rx="7"', b, d, null, 5)}
      ${limb('M50 100 Q34 120 38 140', s, 14)}${limb('M150 100 Q166 120 162 140', s, 14)}
      ${blob(id + 'hand1', 'circle cx="38" cy="146" r="11"', b, d, null, 5)}${blob(id + 'hand2', 'circle cx="162" cy="146" r="11"', b, d, null, 5)}
      ${blob(id + 'b', 'path d="M54 88 L146 88 Q152 90 150 98 L138 146 L62 146 L50 98 Q48 90 54 88z"', b, d, [72, 98])}
      ${grille(84, 112, 32, 26)}${lamp(70, 104, 7)}${lamp(130, 104, 7)}
      ${blob(id + 'p1', 'rect x="34" y="82" width="32" height="24" rx="10"', s, sd, null, 5)}${blob(id + 'p2', 'rect x="134" y="82" width="32" height="24" rx="10"', s, sd, null, 5)}
      ${head(72, 30, 56, 52, true)}
    `)}`;
    const king = f === 4;
    return `${GLASS}
      ${king ? aura(id + 'a', '#ffe14d') + `<g class="wing"><path d="M72 92 L8 40 L22 84 L2 104 L66 124z M128 92 L192 40 L178 84 L198 104 L134 124z" fill="url(#gPink)" opacity=".9" ${OL(4)}/></g>` : ''}
      ${ground(lv)}${grown(lv, `
        ${blob(id + 'l1', 'path d="M62 136 L94 136 L92 176 L60 176z"', s, sd, null, 5)}${blob(id + 'l2', 'path d="M106 136 L138 136 L140 176 L108 176z"', s, sd, null, 5)}
        ${wheel(58, 158, 12)}${wheel(142, 158, 12)}
        ${blob(id + 'f1', 'rect x="50" y="172" width="48" height="17" rx="7"', b, d, null, 5)}${blob(id + 'f2', 'rect x="102" y="172" width="48" height="17" rx="7"', b, d, null, 5)}
        <path d="M56 182 h38 M106 182 h38" stroke="#262b3a" stroke-width="3" stroke-dasharray="4 4"/>
        ${limb('M40 96 Q22 116 26 138', s, 17)}
        ${blob(id + 'hand1', 'rect x="12" y="134" width="30" height="26" rx="10"', b, d, null, 5)}
        ${limb('M160 96 Q178 116 174 136', s, 17)}
        ${at(lv, 6, `<path class="twinkle" d="M180 140 L196 34 L202 38 L188 142z" fill="url(#${king ? 'gPink' : 'gGlow'})" ${OL(3.5)}/><rect x="170" y="136" width="26" height="8" rx="3" fill="url(#gGold)" ${OL(3.5)}/>`)}
        ${blob(id + 'hand2', 'rect x="160" y="132" width="30" height="26" rx="10"', b, d, null, 5)}
        ${blob(id + 'b', 'path d="M38 76 L162 76 Q172 80 166 94 L146 140 L54 140 L34 94 Q28 80 38 76z"', b, d, [62, 88])}
        ${grille(80, 96, 40, 34)}${lamp(62, 92, 9)}${lamp(138, 92, 9)}
        <path d="M58 118 L76 118 M124 118 L142 118" stroke="${acc}" stroke-width="6" stroke-linecap="round"/>
        <path d="M84 134 h32" ${OL(4)}/>
        ${blob(id + 'p1', 'path d="M14 74 Q22 58 56 62 L60 98 Q30 104 14 90z"', s, sd, [26, 70])}${blob(id + 'p2', 'path d="M186 74 Q178 58 144 62 L140 98 Q170 104 186 90z"', s, sd, [154, 70])}
        <path d="M24 72 L50 70 M22 82 L52 80" stroke="${acc}" stroke-width="4" stroke-linecap="round"/><path d="M176 72 L150 70 M178 82 L148 80" stroke="${acc}" stroke-width="4" stroke-linecap="round"/>
        ${head(76, 20, 48, 50, true)}
        ${king ? crown(78, 18, 44) : ''}
      `)}`;
  }

  // ---------------- Dragon: egg, baby dragon, young dragon, great winged dragon, legendary ----------------
  function dino(lv) {
    const f = formOf(lv), id = `dn${lv}`;
    const [b, d] = f === 4 ? ['#e8493a', '#8f1d1d'] : ['#ff9a3c', '#cc5a0c'];
    const belly = f === 4 ? '#ffd84d' : '#ffe7a8', wingM = f === 4 ? '#ffb03a' : '#b84a8f';
    const horn = '#fff3d1';
    // a jet of fire from the mouth, going right and a little down
    const fire = (x, y, len) => `<g class="flame"><path d="M${x} ${y - 3} Q${x + len * 0.3} ${y - len * 0.12} ${x + len * 0.55} ${y - len * 0.08} L${x + len * 0.62} ${y - len * 0.22} L${x + len * 0.75} ${y - len * 0.06} L${x + len} ${y - len * 0.1} L${x + len * 0.86} ${y + len * 0.1} L${x + len * 1.02} ${y + len * 0.26} L${x + len * 0.72} ${y + len * 0.24} L${x + len * 0.6} ${y + len * 0.36} L${x + len * 0.48} ${y + len * 0.2} Q${x + len * 0.25} ${y + len * 0.18} ${x} ${y + 5}z" fill="url(#gOrange)" ${OL(4)}/>
      <path d="M${x + 3} ${y - 1} Q${x + len * 0.3} ${y - len * 0.04} ${x + len * 0.7} ${y + len * 0.04} Q${x + len * 0.3} ${y + len * 0.12} ${x + 3} ${y + 3}z" fill="#ffe14d"/></g>`;
    if (f === 0) return `${ground(0)}<g class="char">
      ${blob(id + 'e', 'path d="M56 124 Q56 46 100 42 Q144 46 144 124 Q144 186 100 186 Q56 186 56 124z"', '#fff1d6', '#e0b98a', [78, 74])}
      <path d="M62 150 Q80 138 76 120 Q92 132 100 116 Q108 134 124 122 Q120 140 138 150" fill="none" stroke="#ff9a3c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>
      <path d="M74 102 Q78 64 104 62 Q130 64 128 100z" fill="url(#${id}hg)" ${OL(5)}/>
      <radialGradient id="${id}hg" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffd09a"/><stop offset=".5" stop-color="#ff9a3c"/><stop offset="1" stop-color="#cc5a0c"/></radialGradient>
      <path d="M84 70 l-4 -12 l10 6z M120 70 l4 -12 l-10 6z" fill="${horn}" ${OL(3)}/>
      <path d="M58 104 l12 -10 l12 10 l12 -10 l12 10 l12 -10 l12 10 l10 -7" ${OL(5)} fill="none"/>
      ${eye(92, 84, 8, '#ffb31a')}${eye(114, 84, 8, '#ffb31a')}
    </g>`;
    if (f === 1) return `${ground(lv)}${grown(lv, `
      <g class="tail"><path d="M74 170 Q36 178 30 150" ${OL(16)} fill="none"/><path d="M74 170 Q36 178 30 150" stroke="${b}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M30 150 l-10 -6 l12 -12 l6 14z" fill="${wingM}" ${OL(4)}/></g>
      <g class="wing"><path d="M70 132 Q48 112 52 98 Q62 110 74 112z M130 132 Q152 112 148 98 Q138 110 126 112z" fill="${wingM}" ${OL(4)}/></g>
      ${blob(id + 'f1', 'ellipse cx="82" cy="184" rx="14" ry="7"', b, d, null, 4.5)}${blob(id + 'f2', 'ellipse cx="118" cy="184" rx="14" ry="7"', b, d, null, 4.5)}
      ${claws([[74, 186], [82, 186], [110, 186], [118, 186]])}
      ${blob(id + 'b', 'ellipse cx="100" cy="158" rx="34" ry="28"', b, d, [86, 142])}
      <path d="M100 136 Q86 142 86 160 Q88 178 100 180 Q112 178 114 160 Q114 142 100 136z" fill="${belly}" ${OL(4)}/>
      <path d="M90 150 h20 M88 162 h24 M92 172 h16" stroke="#e8b85a" stroke-width="2.5" stroke-linecap="round"/>
      ${limb('M72 150 q-6 8 0 14', b, 11)}${limb('M128 150 q6 8 0 14', b, 11)}
      <path d="M74 70 l-6 -18 l16 10z M126 70 l6 -18 l-16 10z" fill="${horn}" ${OL(4)}/>
      ${blob(id + 'h', 'ellipse cx="100" cy="100" rx="44" ry="40"', b, d, [78, 76])}
      ${blob(id + 'sn', 'ellipse cx="100" cy="118" rx="24" ry="15"', '#ffc37a', d, null, 4)}
      <circle cx="92" cy="114" r="2.5" fill="${K}"/><circle cx="108" cy="114" r="2.5" fill="${K}"/>
      ${eye(82, 94, 13, '#ffb31a')}${eye(118, 94, 13, '#ffb31a')}
      <path d="M88 126 Q100 134 112 126" ${OL(4)} fill="none"/><path d="M92 127 l3 5 l3 -4z" fill="#fff" ${OL(2)}/>
      ${lv === 1 ? `<path d="M64 76 Q68 50 100 50 Q132 50 136 76 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8z" fill="#fff1d6" ${OL(4.5)}/>` : `<g class="twinkle"><circle cx="128" cy="104" r="6" fill="#d8dbe6" ${OL(2.5)}/><circle cx="138" cy="96" r="4.5" fill="#d8dbe6" ${OL(2.5)}/></g>`}
    `)}`;
    if (f === 2) return `${ground(lv)}${grown(lv, `
      <g class="wing"><path d="M80 100 L40 54 Q44 76 30 86 Q48 92 46 110 Q62 104 70 120z M120 100 L160 54 Q156 76 170 86 Q152 92 154 110 Q138 104 130 120z" fill="${wingM}" ${OL(4.5)}/><path d="M76 104 L44 62 M124 104 L156 62" ${OL(3.5)}/></g>
      <g class="tail"><path d="M80 166 Q30 180 22 136" ${OL(18)} fill="none"/><path d="M80 166 Q30 180 22 136" stroke="${b}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M22 136 l-12 -6 l14 -14 l8 16z" fill="${wingM}" ${OL(4)}/></g>
      ${blob(id + 'l1', 'ellipse cx="80" cy="162" rx="16" ry="18"', b, d, null, 5)}${blob(id + 'l2', 'ellipse cx="120" cy="162" rx="16" ry="18"', b, d, null, 5)}
      ${blob(id + 'f1', 'ellipse cx="78" cy="184" rx="16" ry="6"', b, d, null, 4.5)}${blob(id + 'f2', 'ellipse cx="122" cy="184" rx="16" ry="6"', b, d, null, 4.5)}
      ${claws([[66, 186], [74, 186], [82, 186], [114, 186], [122, 186], [130, 186]])}
      ${blob(id + 'b', 'path d="M100 88 Q72 90 70 124 Q68 162 100 166 Q132 162 130 124 Q128 90 100 88z"', b, d, [82, 102])}
      <path d="M100 96 Q86 102 86 126 Q88 154 100 158 Q112 154 114 126 Q114 102 100 96z" fill="${belly}" ${OL(4)}/>
      <path d="M90 110 h20 M88 124 h24 M88 138 h24 M92 150 h16" stroke="#e8b85a" stroke-width="2.5" stroke-linecap="round"/>
      ${limb('M72 106 Q58 120 64 136', b, 12)}${limb('M128 106 Q142 120 136 136', b, 12)}
      ${claws([[58, 140, 20], [66, 142], [130, 142], [138, 140, -20]])}
      ${at(lv, 4, `<path d="M100 84 l-6 -10 l12 0z" fill="${wingM}" ${OL(3)}/>`)}
      <path d="M80 30 Q70 12 74 -2 Q82 14 92 24z M120 30 Q130 12 126 -2 Q118 14 108 24z" fill="${horn}" ${OL(4)}/>
      ${blob(id + 'h', 'path d="M66 54 Q66 24 100 22 Q134 24 134 54 Q134 74 116 80 L84 80 Q66 74 66 54z"', b, d, [82, 34])}
      ${blob(id + 'sn', 'path d="M84 56 Q100 50 116 56 L114 74 Q100 82 86 74z"', b, d, null, 4)}
      <path d="M93 62 q-2 3 0 5 M107 62 q2 3 0 5" ${OL(3)} fill="none"/>
      ${eye(84, 48, 10, '#ffb31a')}${eye(116, 48, 10, '#ffb31a')}
      ${brow(74, 36, 92, 40)}${brow(126, 36, 108, 40)}
      <path d="M86 78 Q100 86 114 78" ${OL(4)} fill="none"/><path d="M90 79 l3 6 l3 -5z M104 80 l3 5 l3 -6z" fill="#fff" ${OL(2)}/>
      ${at(lv, 3, `<path d="M70 50 l-10 -4 l8 -6z M130 50 l10 -4 l-8 -6z" fill="${wingM}" ${OL(3)}/>`)}
      ${at(lv, 4, fire(112, 76, 54))}
    `)}`;
    const king = f === 4;
    return `
      ${king ? aura(id + 'a', '#ff7a2a') : ''}
      ${ground(lv)}${grown(lv, `
        <g class="wing"><path d="M82 88 L20 8 Q26 40 6 54 Q32 58 24 86 Q48 86 46 112 Q64 102 76 120z M118 88 L180 8 Q174 40 194 54 Q168 58 176 86 Q152 86 154 112 Q136 102 124 120z" fill="${wingM}" ${OL(5)}/>
          <path d="M78 94 L22 14 M72 104 L26 78 M74 112 L48 104 M122 94 L178 14 M128 104 L174 78 M126 112 L152 104" ${OL(4)}/>
          <path d="M82 88 L20 8 M118 88 L180 8" stroke="${b}" stroke-width="3" stroke-linecap="round"/></g>
        <g class="tail"><path d="M78 164 Q20 186 12 128" ${OL(22)} fill="none"/><path d="M78 164 Q20 186 12 128" stroke="${b}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M12 128 l-12 -10 l20 -16 l8 20z" fill="${wingM}" ${OL(4.5)}/></g>
        ${blob(id + 'l1', 'ellipse cx="76" cy="156" rx="22" ry="24"', b, d, [68, 142])}${blob(id + 'l2', 'ellipse cx="124" cy="156" rx="22" ry="24"', b, d, [116, 142])}
        ${blob(id + 'f1', 'ellipse cx="72" cy="184" rx="20" ry="7"', b, d, null, 5)}${blob(id + 'f2', 'ellipse cx="128" cy="184" rx="20" ry="7"', b, d, null, 5)}
        ${claws([[56, 186], [65, 187], [74, 187], [118, 187], [127, 187], [136, 186]])}
        ${blob(id + 'b', 'path d="M100 70 Q62 72 60 118 Q58 162 100 168 Q142 162 140 118 Q138 72 100 70z"', b, d, [76, 88])}
        <path d="M100 78 Q80 86 80 116 Q82 154 100 160 Q118 154 120 116 Q120 86 100 78z" fill="${belly}" ${OL(4)}/>
        <path d="M86 94 h28 M84 108 h32 M84 122 h32 M86 136 h28 M90 148 h20" stroke="${king ? '#d99a0b' : '#e8b85a'}" stroke-width="3" stroke-linecap="round"/>
        ${at(lv, 6, `<path d="M70 82 Q100 66 130 82 L126 96 Q100 84 74 96z" fill="url(#gMetal)" ${OL(4)}/><circle cx="100" cy="82" r="6" fill="url(#gGold)" ${OL(3)}/>`)}
        ${limb('M64 92 Q40 112 48 136', b, 16)}${limb('M136 92 Q160 112 152 136', b, 16)}
        ${claws([[38, 140, 25], [46, 143], [54, 142, -15], [146, 142, 15], [154, 143], [162, 140, -25]])}
        <path d="M82 22 Q70 0 76 -16 Q86 4 94 16z M118 22 Q130 0 124 -16 Q114 4 106 16z" fill="${horn}" ${OL(4.5)}/>
        ${blob(id + 'h', 'path d="M70 42 Q70 14 100 12 Q130 14 130 42 Q130 60 116 66 L84 66 Q70 60 70 42z"', b, d, [84, 22])}
        <path d="M72 30 l-12 -2 l10 -8z M128 30 l12 -2 l-10 -8z" fill="${wingM}" ${OL(3)}/>
        ${blob(id + 'sn', 'path d="M82 40 Q100 34 118 40 L116 64 Q100 74 84 64z"', b, d, [92, 44])}
        <path d="M86 60 Q100 74 114 60 L112 66 Q100 78 88 66z" fill="#7a1f3d" ${OL(3.5)}/><path d="M89 61 l2.5 6 l2.5 -5z M106 61 l2.5 5 l2.5 -6z" fill="#fff" ${OL(2)}/>
        <path d="M93 46 q-2 3 0 5 M107 46 q2 3 0 5" ${OL(3)} fill="none"/>
        ${eye(86, 32, 8, '#ffb31a')}${eye(114, 32, 8, '#ffb31a')}
        ${brow(76, 22, 94, 27)}${brow(124, 22, 106, 27)}
        ${fire(112, 66, king ? 78 : 62)}
        ${king ? crown(80, 12, 40) : ''}
      `)}`;
  }

  // ---------------- Fairy: flower bud, tiny fairy in a light bubble, flying fairy, grown fairy, queen ----------------
  function fairy(lv) {
    const f = formOf(lv), id = `fy${lv}`;
    const skin = ['#ffe0cc', '#f0ab8a'];
    const [dr, drd] = f === 4 ? ['#fff0a8', '#e8a41c'] : f === 3 ? ['#c58bff', '#7a3fd1'] : ['#ff8fc8', '#cf3f8a'];
    const [hr, hrd] = f === 4 ? ['#ffe9a8', '#d9a01a'] : ['#a35bd6', '#5b2a8f'];
    const glow = `<radialGradient id="${id}gl"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset=".5" stop-color="#ffe14d" stop-opacity=".35"/><stop offset="1" stop-color="#ffe14d" stop-opacity="0"/></radialGradient>`;
    const dust = (pts) => pts.map(([x, y, r], i) => `<circle class="twinkle" cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#fff6b0' : '#ffe14d'}" style="animation-delay:${(i * 0.17).toFixed(2)}s"/>`).join('');
    // long, thin wings like a dragonfly's: two on each side, with veins
    const wings = (cx, cy, sz) => `<g class="wing" opacity=".92">
      <ellipse cx="${cx - sz * 0.95}" cy="${cy - sz * 0.35}" rx="${sz}" ry="${sz * 0.36}" transform="rotate(-28 ${cx - sz * 0.95} ${cy - sz * 0.35})" fill="url(#gWing)" ${OL(4)}/>
      <ellipse cx="${cx + sz * 0.95}" cy="${cy - sz * 0.35}" rx="${sz}" ry="${sz * 0.36}" transform="rotate(28 ${cx + sz * 0.95} ${cy - sz * 0.35})" fill="url(#gWing)" ${OL(4)}/>
      <ellipse cx="${cx - sz * 0.75}" cy="${cy + sz * 0.3}" rx="${sz * 0.75}" ry="${sz * 0.28}" transform="rotate(22 ${cx - sz * 0.75} ${cy + sz * 0.3})" fill="url(#gWing)" ${OL(4)}/>
      <ellipse cx="${cx + sz * 0.75}" cy="${cy + sz * 0.3}" rx="${sz * 0.75}" ry="${sz * 0.28}" transform="rotate(-22 ${cx + sz * 0.75} ${cy + sz * 0.3})" fill="url(#gWing)" ${OL(4)}/>
      <path d="M${cx} ${cy} L${cx - sz * 1.7} ${cy - sz * 0.8} M${cx} ${cy} L${cx + sz * 1.7} ${cy - sz * 0.8} M${cx} ${cy} L${cx - sz * 1.3} ${cy + sz * 0.55} M${cx} ${cy} L${cx + sz * 1.3} ${cy + sz * 0.55}" stroke="#fff" stroke-width="2" opacity=".8"/></g>`;
    // a petal skirt with a pointed hem
    const skirt = (x, y, w, h) => blob(id + 'd', `path d="M${x} ${y} Q${x - w * 0.35} ${y} ${x - w * 0.42} ${y + h * 0.35} L${x - w * 0.62} ${y + h * 0.9} L${x - w * 0.4} ${y + h * 0.78} L${x - w * 0.3} ${y + h} L${x - w * 0.14} ${y + h * 0.82} L${x} ${y + h * 1.04} L${x + w * 0.14} ${y + h * 0.82} L${x + w * 0.3} ${y + h} L${x + w * 0.4} ${y + h * 0.78} L${x + w * 0.62} ${y + h * 0.9} L${x + w * 0.42} ${y + h * 0.35} Q${x + w * 0.35} ${y} ${x} ${y}z"`, dr, drd, [x - w * 0.2, y + h * 0.3, -15]);
    const ears = (cx, cy, r) => `<path d="M${cx - r * 0.92} ${cy} L${cx - r * 1.45} ${cy - r * 0.55} L${cx - r * 0.85} ${cy - r * 0.3}z M${cx + r * 0.92} ${cy} L${cx + r * 1.45} ${cy - r * 0.55} L${cx + r * 0.85} ${cy - r * 0.3}z" fill="${skin[0]}" ${OL(3.5)}/>`;
    const face = (cx, cy, r, er) => `${ears(cx, cy + r * 0.05, r)}${blob(id + 'f', `circle cx="${cx}" cy="${cy}" r="${r}"`, skin[0], skin[1], null, 5)}
      ${eye(cx - r * 0.36, cy + r * 0.08, er, '#18a3a3')}${eye(cx + r * 0.36, cy + r * 0.08, er, '#18a3a3')}
      <path d="M${cx - r * 0.62} ${cy - r * 0.18} l-${r * 0.12} -${r * 0.14} M${cx + r * 0.62} ${cy - r * 0.18} l${r * 0.12} -${r * 0.14}" ${OL(3)}/>
      <circle cx="${cx - r * 0.6}" cy="${cy + r * 0.45}" r="${r * 0.15}" fill="#ff7aa8" opacity=".55"/><circle cx="${cx + r * 0.6}" cy="${cy + r * 0.45}" r="${r * 0.15}" fill="#ff7aa8" opacity=".55"/>
      <path d="M${cx - r * 0.2} ${cy + r * 0.5} Q${cx + r * 0.05} ${cy + r * 0.68} ${cx + r * 0.25} ${cy + r * 0.44}" ${OL(3.5)} fill="none"/>`;
    // short pixie hair with side-swept bangs
    const hair = (cx, cy, r) => blob(id + 'hf', `path d="M${cx - r * 1.05} ${cy + r * 0.1} Q${cx - r * 1.1} ${cy - r * 1.15} ${cx} ${cy - r * 1.12} Q${cx + r * 1.15} ${cy - r * 1.1} ${cx + r * 1.05} ${cy + r * 0.15} Q${cx + r * 0.8} ${cy - r * 0.35} ${cx + r * 0.3} ${cy - r * 0.45} Q${cx - r * 0.2} ${cy - r * 0.2} ${cx - r * 0.75} ${cy - r * 0.38} Q${cx - r * 0.95} ${cy - r * 0.15} ${cx - r * 1.05} ${cy + r * 0.1}z"`, hr, hrd, [cx - r * 0.35, cy - r * 0.85, -15]);
    if (f === 0) return `${glow}${ground(0)}<g class="char">
      <circle cx="100" cy="104" r="62" fill="url(#${id}gl)" class="aura"/>
      ${limb('M100 190 Q96 164 100 134', '#3fbf4a', 10)}
      ${blob(id + 'l1', 'path d="M98 172 Q70 152 60 166 Q76 184 98 176z"', '#5fd46a', '#2f9e44', null, 5)}
      ${blob(id + 'l2', 'path d="M102 166 Q130 146 140 160 Q124 178 102 170z"', '#5fd46a', '#2f9e44', null, 5)}
      ${blob(id + 'bud', 'path d="M100 66 Q70 90 72 124 Q84 146 100 142 Q116 146 128 124 Q130 90 100 66z"', '#ffa3d1', '#d9468f', [86, 90])}
      <path d="M100 72 Q90 104 100 140 M88 86 Q82 112 92 138 M112 86 Q118 112 108 138" stroke="#c2357c" stroke-width="2.5" fill="none" opacity=".7"/>
      <path d="M86 112 q5 4 10 0 M104 112 q5 4 10 0" ${OL(3)} fill="none"/><path d="M95 122 q5 4 10 0" ${OL(3)} fill="none"/>
      ${dust([[40, 60, 3], [52, 40, 2.2], [150, 50, 3], [164, 76, 2], [34, 110, 2.5], [170, 120, 3]])}
    </g>`;
    if (f === 1) return `${glow}${ground(lv)}${grown(lv, `
      <circle cx="100" cy="122" r="66" fill="url(#${id}gl)" class="aura"/>
      <circle cx="100" cy="122" r="58" fill="#ffffff" fill-opacity=".14" stroke="#fff" stroke-width="3" stroke-opacity=".7"/>
      <path d="M62 92 Q72 72 96 66" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
      ${wings(100, 128, 20)}
      ${limb('M92 160 L90 176', skin[0], 9)}${limb('M108 160 L110 176', skin[0], 9)}
      ${skirt(100, 128, 44, 36)}
      ${face(100, 104, 30, 10)}${hair(100, 104, 30)}
      ${at(lv, 2, `<circle cx="78" cy="78" r="6" fill="#ff6fb5" ${OL(2.5)}/><circle cx="92" cy="72" r="6" fill="#ffe14d" ${OL(2.5)}/><circle cx="108" cy="72" r="6" fill="#8fd3ff" ${OL(2.5)}/><circle cx="122" cy="78" r="6" fill="#b28bff" ${OL(2.5)}/>`)}
      ${dust([[40, 70, 3], [160, 60, 2.6], [30, 150, 2.4], [170, 160, 3]])}
    `)}`;
    if (f === 2) return `${glow}${ground(lv)}${grown(lv, `
      <circle cx="100" cy="100" r="70" fill="url(#${id}gl)" class="aura"/>
      ${dust([[150, 170, 2], [162, 156, 2.6], [172, 140, 3], [176, 120, 3.4], [172, 98, 2.6], [30, 60, 2.4], [42, 40, 3]])}
      ${wings(100, 104, 28)}
      ${limb('M92 150 Q88 168 94 178', skin[0], 9)}${limb('M108 150 Q120 160 128 154', skin[0], 9)}
      <ellipse cx="96" cy="180" rx="7" ry="4" fill="${dr}" ${OL(3)}/><ellipse cx="132" cy="152" rx="7" ry="4" fill="${dr}" ${OL(3)}/>
      ${skirt(100, 110, 52, 44)}
      ${limb('M86 116 Q72 126 70 138', skin[0], 8)}${limb('M114 116 Q130 108 140 96', skin[0], 8)}
      ${at(lv, 3, `<path d="M140 96 L152 76" ${OL(6)}/><path class="twinkle" d="M154 60 l4 9 l10 1 l-7 7 l2 10 l-9 -5 l-9 5 l2 -10 l-7 -7 l10 -1z" fill="url(#gGold)" ${OL(3)}/>`)}
      ${face(100, 72, 30, 9.5)}${hair(100, 72, 30)}
      ${at(lv, 4, `<circle cx="78" cy="48" r="6" fill="#ff6fb5" ${OL(2.5)}/><circle cx="92" cy="41" r="6" fill="#ffe14d" ${OL(2.5)}/><circle cx="108" cy="41" r="6" fill="#8fd3ff" ${OL(2.5)}/><circle cx="122" cy="48" r="6" fill="#b28bff" ${OL(2.5)}/>`)}
    `)}`;
    const queen = f === 4;
    return `${glow}
      ${queen ? aura(id + 'a', '#ff9ff3') : ''}
      ${ground(lv)}${grown(lv, `
        <circle cx="100" cy="96" r="80" fill="url(#${id}gl)" class="aura"/>
        ${dust([[20, 150, 2.4], [30, 130, 3], [44, 112, 2.4], [160, 40, 3], [176, 60, 2.4], [186, 84, 3]])}
        ${wings(100, 92, 40)}
        ${queen ? `<path d="M80 84 Q52 140 48 186 L152 186 Q148 140 120 84z" fill="#9b3fd1" ${OL(5)}/><path d="M48 186 L152 186 L150 176 L50 176z" fill="#fff" ${OL(4)}/>` : ''}
        ${limb('M92 160 L90 182', skin[0], 9)}${limb('M108 160 L110 182', skin[0], 9)}
        ${blob(id + 'tor', 'path d="M88 84 Q100 80 112 84 L116 112 L84 112z"', dr, drd, null, 4.5)}
        ${skirt(100, 108, 70, 62)}
        ${limb('M88 90 Q72 108 74 124', skin[0], 9)}
        ${limb('M150 186 L154 52', '#c98a2b', 9)}
        ${limb('M112 90 Q130 100 150 96', skin[0], 9)}
        ${queen
          ? `<circle class="twinkle" cx="154" cy="42" r="13" fill="url(#gPink)" ${OL(4.5)}/>`
          : `<path class="twinkle" d="M154 24 l6 12 l13 2 l-9 9 l2 13 l-12 -6 l-12 6 l2 -13 l-9 -9 l13 -2z" fill="url(#gGold)" ${OL(3.5)}/>`}
        ${blob(id + 'hb', 'path d="M70 52 Q66 20 100 18 Q134 20 130 52 L134 96 Q120 92 116 72 L84 72 Q80 92 66 96z"', hr, hrd, null)}
        ${face(100, 52, 26, 8)}${hair(100, 52, 26)}
        ${queen ? crown(78, 24, 44) : `<path d="M80 30 Q100 18 120 30" stroke="#3fbf4a" stroke-width="5" fill="none"/><circle cx="84" cy="28" r="5" fill="#ff6fb5" ${OL(2.5)}/><circle cx="100" cy="22" r="5" fill="#ffe14d" ${OL(2.5)}/><circle cx="116" cy="28" r="5" fill="#8fd3ff" ${OL(2.5)}/>`}
      `)}`;
  }

  // ---------------- Lion: sleeping cub, cub, young lion, lion with a full mane, king ----------------
  function kitten(lv) {
    const f = formOf(lv), id = `kt${lv}`;
    const [b, d] = f === 4 ? ['#ffc94d', '#c98414'] : ['#f2b24c', '#b8741e'];
    const cream = '#fde7b0';
    const [m, md] = f === 4 ? ['#c2410c', '#7a2004'] : ['#a8541c', '#5e2a0a'];
    const spots = (pts) => pts.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3" fill="${d}" opacity=".45"/>`).join('');
    // a lion face seen from the front: round ears, muzzle, nose and whiskers
    const lionFace = (cx, cy, r, er, fierce) => `
      ${blob(id + 'e', `path d="M${cx - r * 0.95} ${cy - r * 0.55} a${r * 0.32} ${r * 0.32} 0 1 1 ${r * 0.5} -${r * 0.42}z M${cx + r * 0.95} ${cy - r * 0.55} a${r * 0.32} ${r * 0.32} 0 1 0 -${r * 0.5} -${r * 0.42}z"`, b, d, null, 4.5)}
      <circle cx="${cx - r * 0.82}" cy="${cy - r * 0.78}" r="${r * 0.14}" fill="#e88f6a"/><circle cx="${cx + r * 0.82}" cy="${cy - r * 0.78}" r="${r * 0.14}" fill="#e88f6a"/>
      ${blob(id + 'h', `ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.92}"`, b, d, [cx - r * 0.45, cy - r * 0.5])}
      <ellipse cx="${cx}" cy="${cy + r * 0.45}" rx="${r * 0.5}" ry="${r * 0.36}" fill="${cream}" ${OL(3.5)}/>
      ${eye(cx - r * 0.38, cy - r * 0.08, er, '#d9900b')}${eye(cx + r * 0.38, cy - r * 0.08, er, '#d9900b')}
      ${fierce ? brow(cx - r * 0.62, cy - r * 0.38, cx - r * 0.18, cy - r * 0.28) + brow(cx + r * 0.62, cy - r * 0.38, cx + r * 0.18, cy - r * 0.28) : ''}
      <path d="M${cx - r * 0.16} ${cy + r * 0.26} h${r * 0.32} l-${r * 0.16} ${r * 0.16}z" fill="#5e2a0a" ${OL(3)}/>
      <path d="M${cx} ${cy + r * 0.42} q-${r * 0.14} ${r * 0.2} -${r * 0.3} ${r * 0.08} M${cx} ${cy + r * 0.42} q${r * 0.14} ${r * 0.2} ${r * 0.3} ${r * 0.08}" ${OL(3)} fill="none"/>
      <circle cx="${cx - r * 0.28}" cy="${cy + r * 0.5}" r="1.6" fill="${K}"/><circle cx="${cx - r * 0.2}" cy="${cy + r * 0.58}" r="1.6" fill="${K}"/><circle cx="${cx + r * 0.28}" cy="${cy + r * 0.5}" r="1.6" fill="${K}"/><circle cx="${cx + r * 0.2}" cy="${cy + r * 0.58}" r="1.6" fill="${K}"/>`;
    // a mane: a spiky ring of tufts behind the face
    const mane = (cx, cy, r, n) => {
      let p = '';
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2;
        const pt = (a, rr) => `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
        p += (i ? ' Q' : 'M' + pt(a0, r * 0.82) + ' Q') + pt(a1, r * 1.12) + ' ' + pt(a2, r * 0.82);
      }
      return blob(id + 'm', `path d="${p}z"`, m, md, [cx - r * 0.45, cy - r * 0.55]) + `<circle cx="${cx}" cy="${cy}" r="${r * 0.7}" fill="${md}" opacity=".35"/>`;
    };
    if (f === 0) return `${ground(0)}<g class="char">
      <path d="M30 186 Q40 160 52 184 Q58 156 70 184 Q80 158 90 184 Q100 154 110 184 Q120 158 130 184 Q142 156 148 184 Q160 160 170 186z" fill="#7ccf5a" ${OL(4)}/>
      ${blob(id + 'k', 'ellipse cx="96" cy="160" rx="44" ry="24"', b, d, [80, 146])}
      ${spots([[72, 156], [88, 150], [104, 160], [80, 168]])}
      <path d="M56 160 Q52 180 80 178 Q100 176 112 170" ${OL(10)} fill="none"/><path d="M56 160 Q52 180 80 178 Q100 176 112 170" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${blob(id + 'e', 'path d="M110 126 a9 9 0 1 1 14 -8z M136 120 a9 9 0 1 1 14 6z"', b, d, null, 4)}
      ${blob(id + 'h', 'ellipse cx="128" cy="144" rx="24" ry="21"', b, d, [118, 132])}
      <ellipse cx="130" cy="154" rx="11" ry="7" fill="${cream}" ${OL(3)}/><path d="M127 150 h6 l-3 3z" fill="#5e2a0a"/>
      <path d="M114 142 q5 4 10 0 M132 142 q5 4 10 0" ${OL(3)} fill="none"/>
      <path class="twinkle" d="M156 100 h11 l-11 13 h11 M172 78 h8 l-8 10 h8" ${OL(3)} fill="none"/>
    </g>`;
    if (f === 1) return `${ground(lv)}${grown(lv, `
      <g class="tail"><path d="M124 176 Q158 174 160 146" ${OL(12)} fill="none"/><path d="M124 176 Q158 174 160 146" stroke="${b}" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="160" cy="142" rx="6" ry="8" fill="${m}" ${OL(3)}/></g>
      ${blob(id + 'b', 'ellipse cx="100" cy="160" rx="32" ry="26"', b, d, [86, 146])}
      <ellipse cx="100" cy="166" rx="18" ry="16" fill="${cream}" ${OL(3.5)}/>
      ${spots([[78, 152], [122, 150], [80, 170], [120, 172]])}
      ${blob(id + 'p1', 'ellipse cx="84" cy="184" rx="14" ry="8"', b, d, null, 4.5)}${blob(id + 'p2', 'ellipse cx="116" cy="184" rx="14" ry="8"', b, d, null, 4.5)}
      <path d="M79 180 v6 M85 180 v6 M111 180 v6 M117 180 v6" ${OL(2.2)}/>
      ${lionFace(100, 104, 44, 14, false)}
      ${at(lv, 2, `<path d="M92 60 Q96 48 102 58 Q104 46 110 58" ${OL(4)} fill="${m}"/>
        <g class="bird" transform="translate(152 70)"><path d="M0 0 Q-12 -12 -14 0 Q-12 10 0 0 Q12 -12 14 0 Q12 10 0 0z" fill="#8fd3ff" ${OL(2.5)}/><path d="M0 -4 v10" ${OL(2.5)}/></g>`)}
    `)}`;
    // side view, four legs: young lion and grown lion
    const king = f === 4, young = f === 2;
    const headX = 150, headY = young ? 92 : 80;
    return `
      ${king ? aura(id + 'a', '#ffcf3f') : ''}
      ${ground(lv)}${grown(lv, `
        <g class="tail"><path d="M38 108 Q14 120 18 150 Q22 168 10 176" ${OL(12)} fill="none"/><path d="M38 108 Q14 120 18 150 Q22 168 10 176" stroke="${b}" stroke-width="6" fill="none" stroke-linecap="round"/>${blob(id + 'tt', 'ellipse cx="10" cy="178" rx="8" ry="10"', m, md, null, 4)}</g>
        ${blob(id + 'l3', 'path d="M46 120 Q62 118 66 136 L62 182 L48 182 Q50 150 46 120z"', d, mix(d, '#000000', 0.3), null, 5)}
        ${blob(id + 'l4', 'path d="M114 118 L132 118 L130 182 L116 182z"', d, mix(d, '#000000', 0.3), null, 5)}
        ${blob(id + 'p3', 'ellipse cx="54" cy="184" rx="11" ry="5"', d, d, null, 4)}${blob(id + 'p4', 'ellipse cx="124" cy="184" rx="11" ry="5"', d, d, null, 4)}
        ${blob(id + 'b', young
          ? 'path d="M36 112 Q40 94 74 94 Q112 90 132 100 Q144 110 142 126 Q136 140 118 140 L64 140 Q40 138 36 124z"'
          : 'path d="M34 106 Q38 84 76 84 Q120 78 140 92 Q154 106 150 128 Q144 146 120 146 L66 146 Q38 144 34 126z"', b, d, [64, young ? 100 : 90])}
        <path d="M58 ${young ? 136 : 142} Q92 ${young ? 146 : 154} 128 ${young ? 136 : 142}" stroke="${cream}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".8"/>
        ${young ? spots([[64, 112], [84, 104], [104, 112], [76, 126]]) : ''}
        ${blob(id + 'l1', `path d="M40 110 Q74 104 80 132 Q80 150 74 160 L76 182 L60 182 L58 160 Q40 140 40 110z"`, b, d, [56, 120])}
        ${blob(id + 'l2', `path d="M124 108 Q146 108 148 130 L146 182 L128 182 L128 140 Q118 126 124 108z"`, b, d, [134, 118])}
        ${blob(id + 'p1', 'ellipse cx="70" cy="184" rx="14" ry="6"', b, d, null, 4.5)}${blob(id + 'p2', 'ellipse cx="140" cy="184" rx="14" ry="6"', b, d, null, 4.5)}
        <path d="M66 180 v6 M73 180 v6 M136 180 v6 M143 180 v6" ${OL(2.2)}/>
        ${young
          ? `${at(lv, 4, `<path d="M124 76 Q118 96 126 116 Q140 104 136 84z" fill="${m}" ${OL(4)}/>`)}`
          : mane(headX, headY, at(lv, 6, 'x') ? 46 : 40, 14)}
        ${lionFace(headX, headY, young ? 28 : 30, young ? 9 : 8, !young)}
        ${at(lv, 6, `<path d="M${headX - 10} ${headY + 18} Q${headX} ${headY + 30} ${headX + 10} ${headY + 18}" fill="#7a1f3d" ${OL(3)}/>`)}
        ${king ? crown(headX - 22, headY - 30, 44) : ''}
      `)}`;
  }

  const DRAW = { space: robot, dino, magic: fairy, nature: kitten };
  const TEXTURES = {
    dino: { b: 'pScale', h: 'pScale', l1: 'pScale', l2: 'pScale' },
    space: { b: 'pPanel', h: 'pPanel' },
    nature: {},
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
