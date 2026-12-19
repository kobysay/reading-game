'use strict';
// The companion of each world, drawn at 8 levels (0-7). Every success brings it closer
// to the next level; each level adds parts and makes it a little bigger.
const Buddies = (() => {
  const LEVELS = [0, 2, 5, 9, 14, 20, 28, 38]; // successes needed for each level
  const levelOf = n => LEVELS.reduce((l, t, i) => (n >= t ? i : l), 0);
  const progress = n => {
    const l = levelOf(n);
    if (l >= LEVELS.length - 1) return { level: l, frac: 1, max: true };
    return { level: l, frac: (n - LEVELS[l]) / (LEVELS[l + 1] - LEVELS[l]), max: false };
  };
  const at = (lv, n, svg) => (lv >= n ? `<g class="part p${n}">${svg}</g>` : '');

  function robot(lv) {
    const big = lv >= 3;
    return `
      ${at(lv, 7, '<circle cx="100" cy="112" r="92" fill="url(#rGlow)"/>')}
      ${at(lv, 4, '<path d="M70 150 q-6 30 4 44 q6-14 10-44z M130 150 q6 30 -4 44 q-6-14 -10-44z" fill="#ff9a3c"/><path d="M73 150 q-3 20 3 30 q4-10 6-30z M127 150 q3 20 -3 30 q-4-10 -6-30z" fill="#ffe14d"/>')}
      ${at(lv, 6, '<path d="M60 92 L18 70 L28 118 L60 124z M140 92 L182 70 L172 118 L140 124z" fill="#7dd3fc" stroke="#0369a1" stroke-width="3" stroke-linejoin="round"/>')}
      <rect x="${big ? 56 : 66}" y="92" width="${big ? 88 : 68}" height="${big ? 66 : 54}" rx="18" fill="url(#rBody)" stroke="#334155" stroke-width="4"/>
      ${at(lv, 3, '<rect x="78" y="106" width="44" height="30" rx="8" fill="#0f172a"/><path d="M84 124 l8-8 l8 6 l10-12 l6 6" stroke="#4ade80" stroke-width="3" fill="none" stroke-linecap="round"/>')}
      ${lv < 3 ? '<circle cx="100" cy="120" r="8" fill="var(--accent)" stroke="#334155" stroke-width="3"/>' : ''}
      ${at(lv, 2, `<rect x="${big ? 34 : 46}" y="100" width="${big ? 22 : 20}" height="12" rx="6" fill="#94a3b8" stroke="#334155" stroke-width="3"/><rect x="${big ? 144 : 134}" y="100" width="${big ? 22 : 20}" height="12" rx="6" fill="#94a3b8" stroke="#334155" stroke-width="3"/><circle cx="${big ? 32 : 44}" cy="106" r="8" fill="#cbd5e1" stroke="#334155" stroke-width="3"/><circle cx="${big ? 168 : 156}" cy="106" r="8" fill="#cbd5e1" stroke="#334155" stroke-width="3"/>`)}
      <rect x="${big ? 80 : 82}" y="${big ? 156 : 144}" width="14" height="${big ? 22 : 18}" rx="5" fill="#64748b" stroke="#334155" stroke-width="3"/>
      <rect x="${big ? 106 : 104}" y="${big ? 156 : 144}" width="14" height="${big ? 22 : 18}" rx="5" fill="#64748b" stroke="#334155" stroke-width="3"/>
      <rect x="60" y="30" width="80" height="62" rx="22" fill="url(#rBody)" stroke="#334155" stroke-width="4"/>
      <rect x="70" y="44" width="60" height="34" rx="14" fill="#0f172a"/>
      <ellipse cx="86" cy="61" rx="8" ry="${lv >= 1 ? 9 : 7}" fill="#67e8f9"/><ellipse cx="114" cy="61" rx="8" ry="${lv >= 1 ? 9 : 7}" fill="#67e8f9"/>
      <circle cx="89" cy="57" r="3" fill="#fff"/><circle cx="117" cy="57" r="3" fill="#fff"/>
      <rect x="97" y="14" width="6" height="18" rx="3" fill="#64748b"/>
      <circle cx="100" cy="12" r="${lv >= 1 ? 9 : 6}" fill="${lv >= 1 ? '#facc15' : '#94a3b8'}" stroke="#334155" stroke-width="3"/>
      ${at(lv, 1, '<circle cx="100" cy="12" r="15" fill="#facc15" opacity=".35"/>')}
      ${at(lv, 5, '<rect x="50" y="86" width="22" height="14" rx="7" fill="#f472b6" stroke="#334155" stroke-width="3"/><rect x="128" y="86" width="22" height="14" rx="7" fill="#f472b6" stroke="#334155" stroke-width="3"/><circle cx="58" cy="93" r="3" fill="#fff"/><circle cx="142" cy="93" r="3" fill="#fff"/>')}
      ${at(lv, 7, '<path d="M72 30 l6 -20 l12 12 l10 -18 l10 18 l12 -12 l6 20z" fill="#facc15" stroke="#a16207" stroke-width="3" stroke-linejoin="round"/>')}
      <defs><linearGradient id="rBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
      <radialGradient id="rGlow"><stop offset="0" stop-color="#fde047" stop-opacity=".55"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></radialGradient></defs>`;
  }

  function dino(lv) {
    if (lv === 0) return `
      <ellipse cx="100" cy="176" rx="50" ry="10" fill="#000" opacity=".12"/>
      <path d="M58 120 Q58 50 100 46 Q142 50 142 120 Q142 176 100 176 Q58 176 58 120z" fill="#fef3c7" stroke="#92400e" stroke-width="4"/>
      <circle cx="82" cy="140" r="8" fill="#86efac"/><circle cx="118" cy="120" r="10" fill="#86efac"/><circle cx="96" cy="96" r="6" fill="#86efac"/>
      <path d="M60 106 l12 -10 l12 10 l12 -10 l12 10 l12 -10 l12 10 l8 -6" stroke="#92400e" stroke-width="4" fill="none" stroke-linejoin="round"/>
      <path d="M78 104 Q80 66 104 64 Q128 66 124 100" fill="#4ade80" stroke="#166534" stroke-width="4"/>
      <circle cx="94" cy="84" r="6" fill="#fff"/><circle cx="95" cy="85" r="3" fill="#111"/><circle cx="112" cy="84" r="6" fill="#fff"/><circle cx="113" cy="85" r="3" fill="#111"/>`;
    const s = 0.62 + lv * 0.055;
    return `
      ${at(lv, 7, '<circle cx="100" cy="110" r="92" fill="url(#dGlow)"/>')}
      <ellipse cx="100" cy="182" rx="${46 + lv * 5}" ry="9" fill="#000" opacity=".12"/>
      <g transform="translate(100 182) scale(${s}) translate(-100 -182)">
        ${at(lv, 5, '<path d="M84 84 Q50 30 20 54 Q46 62 54 92z" fill="#a7f3d0" stroke="#065f46" stroke-width="4" stroke-linejoin="round"/>')}
        <path d="M30 150 Q20 120 46 112 L60 120 Q40 130 44 150z" fill="#22c55e" stroke="#166534" stroke-width="4" stroke-linejoin="round"/>
        <path d="M44 172 Q36 116 78 104 L84 70 Q88 30 124 30 Q164 30 164 66 Q164 92 136 96 L120 98 L126 172z" fill="#4ade80" stroke="#166534" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="92" cy="140" rx="26" ry="24" fill="#bbf7d0"/>
        ${at(lv, 2, '<path d="M86 66 l-14 -12 l18 2z M92 48 l-10 -16 l18 6z M106 34 l-2 -18 l12 12z M124 28 l6 -16 l6 16z" fill="#f97316" stroke="#9a3412" stroke-width="3" stroke-linejoin="round"/>')}
        ${at(lv, 4, '<circle cx="66" cy="150" r="6" fill="#16a34a"/><circle cx="110" cy="116" r="5" fill="#16a34a"/><circle cx="58" cy="128" r="4" fill="#16a34a"/>')}
        <circle cx="138" cy="56" r="11" fill="#fff" stroke="#166534" stroke-width="3"/><circle cx="141" cy="57" r="5" fill="#111"/><circle cx="143" cy="54" r="2" fill="#fff"/>
        <path d="M132 80 q14 10 28 -2" stroke="#166534" stroke-width="4" fill="none" stroke-linecap="round"/>
        ${at(lv, 3, '<path d="M140 82 l4 6 l4 -5 l4 6 l4 -7" stroke="#fff" stroke-width="3" fill="none"/>')}
        <rect x="56" y="164" width="22" height="18" rx="7" fill="#22c55e" stroke="#166534" stroke-width="4"/>
        <rect x="100" y="164" width="22" height="18" rx="7" fill="#22c55e" stroke="#166534" stroke-width="4"/>
        <path d="M110 112 q10 10 4 20" stroke="#166534" stroke-width="5" fill="none" stroke-linecap="round"/>
        ${at(lv, 6, '<path d="M108 24 l6 -18 l10 12 l8 -16 l8 16 l10 -12 l6 18z" fill="#facc15" stroke="#a16207" stroke-width="3" stroke-linejoin="round"/>')}
        ${at(lv, 7, '<path d="M166 72 q20 -6 30 -2 q-10 4 -28 12z" fill="#fb923c"/><path d="M168 74 q14 -2 22 0 q-8 2 -20 6z" fill="#fde047"/>')}
      </g>
      <defs><radialGradient id="dGlow"><stop offset="0" stop-color="#fde047" stop-opacity=".5"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></radialGradient></defs>`;
  }

  function fairy(lv) {
    const s = 0.66 + lv * 0.05;
    return `
      ${at(lv, 7, '<path d="M30 190 L30 120 L50 120 L50 100 L70 100 L70 130 L90 130 L90 80 L110 80 L110 130 L130 130 L130 100 L150 100 L150 120 L170 120 L170 190z" fill="#c4b5fd" opacity=".55"/>')}
      ${at(lv, 6, '<path d="M14 176 Q100 60 186 176" stroke="#f472b6" stroke-width="7" fill="none" opacity=".6"/><path d="M24 176 Q100 74 176 176" stroke="#facc15" stroke-width="7" fill="none" opacity=".6"/><path d="M34 176 Q100 88 166 176" stroke="#60a5fa" stroke-width="7" fill="none" opacity=".6"/>')}
      <g transform="translate(100 180) scale(${s}) translate(-100 -180)">
        ${at(lv, 1, `<ellipse cx="62" cy="96" rx="${lv >= 5 ? 40 : 28}" ry="${lv >= 5 ? 50 : 36}" fill="${lv >= 5 ? 'url(#fWing)' : '#e9d5ff'}" stroke="#a855f7" stroke-width="3" opacity=".95"/><ellipse cx="138" cy="96" rx="${lv >= 5 ? 40 : 28}" ry="${lv >= 5 ? 50 : 36}" fill="${lv >= 5 ? 'url(#fWing)' : '#e9d5ff'}" stroke="#a855f7" stroke-width="3" opacity=".95"/>`)}
        <path d="M100 86 L66 176 L134 176z" fill="#f472b6" stroke="#9d174d" stroke-width="4" stroke-linejoin="round"/>
        ${at(lv, 4, '<circle cx="88" cy="140" r="4" fill="#fff"/><circle cx="110" cy="156" r="4" fill="#fff"/><circle cx="100" cy="120" r="3" fill="#fff"/><circle cx="118" cy="132" r="3" fill="#fff"/><circle cx="82" cy="162" r="3" fill="#fff"/>')}
        <circle cx="100" cy="64" r="28" fill="#fde0c8" stroke="#9a3412" stroke-width="3"/>
        <path d="M70 64 Q70 28 100 30 Q132 28 130 64 Q122 46 100 48 Q80 46 70 64" fill="#92400e"/>
        <circle cx="90" cy="68" r="4" fill="#3b0764"/><circle cx="110" cy="68" r="4" fill="#3b0764"/>
        <circle cx="84" cy="78" r="5" fill="#fda4af" opacity=".7"/><circle cx="116" cy="78" r="5" fill="#fda4af" opacity=".7"/>
        <path d="M92 80 q8 7 16 0" stroke="#3b0764" stroke-width="3" fill="none" stroke-linecap="round"/>
        ${at(lv, 3, '<path d="M80 34 l4 -18 l10 10 l6 -14 l6 14 l10 -10 l4 18z" fill="#facc15" stroke="#a16207" stroke-width="3" stroke-linejoin="round"/>')}
        ${at(lv, 2, '<line x1="130" y1="120" x2="160" y2="84" stroke="#a16207" stroke-width="5" stroke-linecap="round"/><path d="M162 66 l5 11 l12 2 l-9 8 l2 12 l-10 -6 l-10 6 l2 -12 l-9 -8 l12 -2z" fill="#facc15" stroke="#a16207" stroke-width="2"/>')}
      </g>
      ${lv >= 2 ? '<circle cx="176" cy="50" r="3" fill="#fde047"/><circle cx="160" cy="36" r="2" fill="#fde047"/><circle cx="186" cy="74" r="2" fill="#fde047"/>' : ''}
      <defs><linearGradient id="fWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbcfe8"/><stop offset=".5" stop-color="#c4b5fd"/><stop offset="1" stop-color="#a5f3fc"/></linearGradient></defs>`;
  }

  function kitten(lv) {
    const s = 0.62 + lv * 0.055;
    const mane = lv >= 7;
    return `
      ${at(lv, 4, '<g><circle cx="22" cy="170" r="10" fill="#f472b6"/><circle cx="22" cy="170" r="4" fill="#facc15"/><circle cx="182" cy="164" r="10" fill="#a78bfa"/><circle cx="182" cy="164" r="4" fill="#facc15"/><path d="M22 180 v14 M182 174 v20" stroke="#16a34a" stroke-width="4"/></g>')}
      <ellipse cx="100" cy="186" rx="${44 + lv * 5}" ry="8" fill="#000" opacity=".12"/>
      <g transform="translate(100 186) scale(${s}) translate(-100 -186)">
        ${mane ? '<circle cx="100" cy="80" r="62" fill="#c2410c"/><circle cx="100" cy="80" r="52" fill="#ea580c"/>' : ''}
        <path d="M140 160 Q190 150 178 110" stroke="#f59e0b" stroke-width="14" fill="none" stroke-linecap="round"/>
        <ellipse cx="100" cy="150" rx="44" ry="36" fill="#f59e0b" stroke="#92400e" stroke-width="4"/>
        <ellipse cx="100" cy="158" rx="24" ry="20" fill="#fde68a"/>
        <path d="M60 60 L66 18 L90 44z M140 60 L134 18 L110 44z" fill="#f59e0b" stroke="#92400e" stroke-width="4" stroke-linejoin="round"/>
        <path d="M68 50 L70 30 L82 44z M132 50 L130 30 L118 44z" fill="#fda4af"/>
        <circle cx="100" cy="80" r="42" fill="#fbbf24" stroke="#92400e" stroke-width="4"/>
        <ellipse cx="84" cy="76" rx="7" ry="9" fill="#1f2937"/><ellipse cx="116" cy="76" rx="7" ry="9" fill="#1f2937"/>
        <circle cx="86" cy="73" r="3" fill="#fff"/><circle cx="118" cy="73" r="3" fill="#fff"/>
        <path d="M95 90 h10 l-5 6z" fill="#e11d48"/>
        <path d="M100 96 q-6 8 -14 4 M100 96 q6 8 14 4" stroke="#92400e" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M58 88 h-20 M58 96 h-18 M142 88 h20 M142 96 h18" stroke="#92400e" stroke-width="2.5" stroke-linecap="round"/>
        ${at(lv, 1, '<path d="M76 118 Q100 130 124 118 L124 126 Q100 138 76 126z" fill="#ef4444" stroke="#7f1d1d" stroke-width="2"/><circle cx="100" cy="132" r="6" fill="#facc15" stroke="#a16207" stroke-width="2"/>')}
        ${at(lv, 5, '<path d="M66 44 Q100 14 134 44 L130 52 Q100 34 70 52z" fill="#22c55e" stroke="#14532d" stroke-width="3"/><circle cx="118" cy="34" r="7" fill="#f472b6"/>')}
        ${at(lv, 6, '<path d="M70 40 l4 -20 l12 12 l14 -18 l14 18 l12 -12 l4 20z" fill="#facc15" stroke="#a16207" stroke-width="3" stroke-linejoin="round"/>')}
        <ellipse cx="80" cy="184" rx="14" ry="8" fill="#f59e0b" stroke="#92400e" stroke-width="3"/><ellipse cx="120" cy="184" rx="14" ry="8" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>
      </g>
      ${at(lv, 2, '<circle cx="168" cy="174" r="12" fill="#60a5fa" stroke="#1e3a8a" stroke-width="3"/><path d="M158 168 q10 6 20 0" stroke="#fff" stroke-width="2" fill="none"/>')}
      ${at(lv, 3, '<g transform="translate(150 40)"><ellipse cx="0" cy="0" rx="12" ry="9" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/><path d="M-4 -2 l-10 -8 l4 10z" fill="#0ea5e9"/><circle cx="5" cy="-2" r="2" fill="#111"/><path d="M11 0 l6 2 l-6 2z" fill="#f59e0b"/></g>')}`;
  }

  const DRAW = { space: robot, dino, magic: fairy, nature: kitten };
  function svg(theme, successes, cls = 'buddy') {
    const lv = levelOf(successes || 0);
    return `<svg viewBox="0 0 200 200" class="${cls} lv${lv}" aria-hidden="true">${DRAW[theme](lv)}</svg>`;
  }
  return { svg, levelOf, progress, MAX: LEVELS.length - 1 };
})();
