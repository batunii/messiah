// ---------- Stained glass: one window for every role, miracle and moment ----------
const LEAD = '#080c22';
const poly = (pts, f) => `<polygon points="${pts}" fill="${f}"/>`, circ = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, path = (d, f) => `<path d="${d}" fill="${f}"/>`;
const star = (n, R, r, f, off = 0) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2 + off, q = i % 2 ? r : R; return (100 + q * Math.cos(a)).toFixed(1) + ',' + (110 + q * Math.sin(a)).toFixed(1); }).join(' '), f);
const EMBLEMS = {
  mafia: poly('100,166 86,132 90,86 110,86 114,132', '#e9eefc') + poly('100,166 100,86 110,86 114,132', '#aebbe6') + poly('72,76 128,76 128,88 72,88', '#f4b63f') + poly('93,54 107,54 107,76 93,76', '#7c1226') + circ(100, 50, 7, '#f4b63f'),
  detective: path('M48 110 Q100 62 152 110 Q100 158 48 110Z', '#e9eefc') + circ(100, 110, 23, '#2c6be0') + circ(100, 110, 10, LEAD),
  doctor: poly('86,62 114,62 114,96 148,96 148,124 114,124 114,158 86,158 86,124 52,124 52,96 86,96', '#e9eefc') + circ(100, 110, 11, '#d8304a'),
  worker: [0, 1, 2, 3, 4].map(i => { const a = i * 1.2566 - 1.5708; return circ((100 + 25 * Math.cos(a)).toFixed(1), (100 + 25 * Math.sin(a)).toFixed(1), 19, i % 2 ? '#ef5a78' : '#d8304a'); }).join('') + circ(100, 100, 12, '#f4b63f') + poly('97,138 103,138 103,170 97,170', '#2f9e7a'),
  messiah: star(12, 60, 36, '#f4b63f') + circ(100, 110, 30, '#fff3d0') + poly('96,90 104,90 104,102 116,102 116,110 104,110 104,132 96,132 96,110 84,110 84,102 96,102', '#d8304a'),
  villager: poly('52,108 100,64 148,108', '#d8304a') + poly('62,108 138,108 138,158 62,158', '#f0d9a0') + poly('90,126 110,126 110,158 90,158', '#2c6be0'),
  resurrection: path('M64 160 V104 A36 36 0 0 1 136 104 V160Z', '#fff3d0') + poly('100,76 118,160 82,160', '#f4b63f') + circ(142, 134, 27, '#8d9acb'),
  vision: poly('100,54 154,152 46,152', '#f4b63f') + path('M66 124 Q100 94 134 124 Q100 152 66 124Z', '#e9eefc') + circ(100, 123, 13, '#7a3fc0'),
  blood: circ(100, 110, 48, '#d8304a') + path('M100 62 A48 48 0 0 1 100 158 A62 62 0 0 0 100 62Z', '#7c1226') + circ(80, 96, 7, '#9e1c34') + circ(88, 130, 10, '#9e1c34'),
  holy: star(4, 62, 15, '#fff3d0') + star(4, 34, 11, '#f4b63f', Math.PI / 4) + circ(100, 110, 9, '#e9eefc'),
  seance: path('M100 48 C124 78 122 94 100 108 C78 94 76 78 100 48Z', '#f4b63f') + path('M100 72 C109 86 108 94 100 102 C92 94 91 86 100 72Z', '#fff3d0') + poly('84,116 116,116 116,166 84,166', '#e9eefc') + poly('84,116 98,116 98,138 90,146 84,136', '#aebbe6'),
  ghost: path('M66 162 V104 A34 34 0 0 1 134 104 V162 L117 148 L100 162 L83 148Z', '#cfe9e2') + circ(88, 104, 6, LEAD) + circ(112, 104, 6, LEAD),
  pawn: circ(100, 76, 18, '#e9eefc') + poly('86,96 114,96 122,144 78,144', '#aebbe6') + poly('68,144 132,144 138,162 62,162', '#e9eefc'),
  devil: path('M62 96 C44 84 44 62 54 48 C58 66 70 74 82 78Z', '#f4b63f') + path('M138 96 C156 84 156 62 146 48 C142 66 130 74 118 78Z', '#f4b63f') + path('M60 92 Q100 58 140 92 Q144 128 100 168 Q56 128 60 92Z', '#d8304a') + poly('72,104 94,114 76,120', '#fff3d0') + poly('128,104 106,114 124,120', '#fff3d0') + path('M80 134 Q100 146 120 134 Q100 158 80 134Z', LEAD),
  exorcism: circ(82, 104, 27, 'none') + `<g fill="none" stroke="${LEAD}" stroke-width="20"><path d="M88 82A28 28 0 1 0 88 134"/><path d="M112 82A28 28 0 1 1 112 134"/></g><g fill="none" stroke="#f4b63f" stroke-width="11"><path d="M88 82A28 28 0 1 0 88 134"/><path d="M112 82A28 28 0 1 1 112 134"/></g>` + poly('106,48 88,104 101,104 92,166 116,96 102,96', '#fff3d0'),
  dawn: path('M46 136 A54 54 0 0 1 154 136Z', '#f4b63f') + path('M72 136 A28 28 0 0 1 128 136Z', '#fff3d0') + poly('38,136 162,136 162,156 38,156', '#2f9e7a'),
  vote: poly('58,84 142,84 142,158 58,158', '#e9eefc') + poly('78,98 122,98 122,105 78,105', LEAD) + poly('86,58 114,58 114,92 86,92', '#f4b63f'),
  score: poly('58,160 58,122 78,122 78,160', '#2f9e7a') + poly('90,160 90,92 110,92 110,160', '#f4b63f') + poly('122,160 122,64 142,64 142,160', '#d8304a'),
  warn: poly('90,56 110,56 106,128 94,128', '#f4b63f') + circ(100, 150, 11, '#d8304a')
};
const TINT = {   // two ray colours and the halo behind each emblem
  mafia: ['#5c0f22', '#8a1a33', '#22306b'], detective: ['#173a86', '#2450ae', '#f4b63f'], doctor: ['#14614c', '#1f8063', '#2c6be0'], worker: ['#4b1d57', '#6c2b7a', '#f0d9a0'],
  messiah: ['#1d3f9c', '#2c5fd0', '#7a1730'], villager: ['#24508f', '#2f6db3', '#8fc3e8'], resurrection: ['#14614c', '#239070', '#1d3f9c'], vision: ['#3d2272', '#56319a', '#1b2a66'],
  blood: ['#2a0d1c', '#4d1226', '#f0b46a'], holy: ['#122a70', '#1d3f9c', '#0f1c4d'], seance: ['#12474a', '#1b6467', '#22306b'], ghost: ['#12474a', '#1b6467', '#2a5a7a'],
  warn: ['#5c0f22', '#8a1a33', '#141c46'], exorcism: ['#3d2272', '#56319a', '#7a1730'], devil: ['#1a0710', '#3d0c1c', '#e07a2c'], pawn: ['#5c0f22', '#22306b', '#f4b63f'], dawn: ['#1d5fa8', '#2f86c9', '#f7d58a']
};
function glass(kind, cls) {
  const [a, b, halo] = TINT[kind] || TINT.messiah, n = 16;
  let rays = '';
  for (let i = 0; i < n; i++) { const t = k => (k - .5) * 2 * Math.PI / n, p = k => (100 + 260 * Math.cos(t(k))).toFixed(1) + ',' + (110 + 260 * Math.sin(t(k))).toFixed(1); rays += poly(`100,110 ${p(i)} ${p(i + 1)}`, i % 2 ? a : b); }
  const e = document.createElement('div'); e.className = 'glass ' + (cls || ''); e.setAttribute('aria-hidden', 'true');
  const id = 'c' + Math.random().toString(36).slice(2);
  e.innerHTML = `<svg viewBox="0 0 200 224"><defs><clipPath id="${id}"><path d="M8 216V100A92 92 0 0 1 192 100V216Z"/></clipPath></defs><g clip-path="url(#${id})" stroke="${LEAD}" stroke-width="4" stroke-linejoin="round">${rays}${circ(100, 110, 74, halo)}${EMBLEMS[kind] || EMBLEMS.messiah}</g><path d="M8 216V100A92 92 0 0 1 192 100V216Z" fill="none" stroke="${LEAD}" stroke-width="8"/></svg>`;
  return e;
}
function icon(kind) {
  const e = document.createElement('span'); e.className = 'icon'; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<svg viewBox="34 42 132 132"><g stroke="${LEAD}" stroke-width="5" stroke-linejoin="round">${EMBLEMS[kind] || EMBLEMS.villager}</g></svg>`;
  return e;
}
