// ===== أدوات عامة: عشوائية، ضجيج، خامات، دمج مجسمات =====
const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let R = mulberry(7);
const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const interp = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return pts.at(-1)[1]; };
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ضجيج قابل للتكرار بلا حواف
function noiseMap(n, cells, oct, seed) {
  const rnd = mulberry(seed), out = new Float32Array(n * n);
  let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const c = cells << o; if (c > n) break;
    const g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = rnd();
    for (let y = 0; y < n; y++) {
      const fy = y / n * c, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = y0 * c, b = ((y0 + 1) % c) * c;
      for (let x = 0; x < n; x++) {
        const fx = x / n * c, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % c;
        const p = g[a + x0] + (g[a + x1] - g[a + x0]) * sx, q = g[b + x0] + (g[b + x1] - g[b + x0]) * sx;
        out[y * n + x] += (p + (q - p) * sy) * amp;
      }
    }
    sum += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function tex(c, srgb = true, rep = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8; return t;
}
function pixels(n, fn) {
  const c = mkCanvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, o = [0, 0, 0];
  for (let i = 0; i < n * n; i++) { fn(i, o, i % n, i / n | 0); d[i * 4] = o[0]; d[i * 4 + 1] = o[1]; d[i * 4 + 2] = o[2]; d[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
function normalFrom(h, n, k) {
  return tex(pixels(n, (i, o, x, y) => {
    const l = h[y * n + (x + n - 1) % n], r = h[y * n + (x + 1) % n], u = h[((y + n - 1) % n) * n + x], d = h[((y + 1) % n) * n + x];
    let a = (l - r) * k, b = (d - u) * k; const s = 1 / Math.hypot(a, b, 1);
    o[0] = (a * s * .5 + .5) * 255; o[1] = (b * s * .5 + .5) * 255; o[2] = (s * .5 + .5) * 255;
  }), false);
}
const cache = {}; const once = (k, f) => cache[k] ||= f();

const T = {
  asphalt: () => once('asphalt', () => {
    const n = 1024, m = noiseMap(n, 4, 5, 3), f = noiseMap(n, 128, 3, 9), rnd = mulberry(5), h = new Float32Array(n * n);
    const map = tex(pixels(n, (i, o) => {
      const s = rnd(), g = 116 + (m[i] - .5) * 46 + (f[i] - .5) * 34 + (s - .5) * 26 + (s > .985 ? 40 : 0);
      h[i] = f[i] * .7 + s * .3; o[0] = g * 1.01; o[1] = g; o[2] = g * .985;
    }));
    const rough = tex(pixels(n, (i, o) => { const w = sstep(.5, .6, m[i]); o[0] = 0; o[1] = lerp(26, 150, w); o[2] = 0; }), false);
    return { map, normalMap: normalFrom(h, n, 1.6), wet: rough };
  }),
  // رصف بلوك مستطيل
  pavers: (key, tones, joint, cols, rows) => once('pv' + key, () => {
    const n = 1024, c = mkCanvas(n, n), g = c.getContext('2d'), hc = mkCanvas(n, n), q = hc.getContext('2d'), rnd = mulberry(key.length * 31 + 4);
    g.fillStyle = joint; g.fillRect(0, 0, n, n); q.fillStyle = '#000'; q.fillRect(0, 0, n, n);
    const w = n / cols, h = n / rows;
    for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
      const x = k * w + (r % 2) * w / 2, id = ((k + (r % 2 && k === cols ? 0 : 0)) + cols) % cols;
      const pr = mulberry(r * 97 + id * 13 + 5); g.fillStyle = tones[pr() * tones.length | 0];
      g.fillRect(x + 2, r * h + 2, w - 4, h - 4);
      g.fillStyle = `rgba(${pr() > .5 ? '255,255,255' : '0,0,0'},${pr() * .09})`; g.fillRect(x + 2, r * h + 2, w - 4, h - 4);
      const v = 170 + pr() * 60; q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(x + 3, r * h + 3, w - 6, h - 6);
    }
    const nm = noiseMap(n, 6, 7, 21), im = g.getImageData(0, 0, n, n), d = im.data;
    for (let i = 0; i < n * n; i++) { const a = .78 + nm[i] * .42 + (rnd() - .5) * .07; d[i * 4] *= a; d[i * 4 + 1] *= a; d[i * 4 + 2] *= a; }
    g.putImageData(im, 0, 0);
    const hd = q.getImageData(0, 0, n, n).data, H = new Float32Array(n * n); for (let i = 0; i < H.length; i++) H[i] = hd[i * 4] / 255 + nm[i] * .25;
    return { map: tex(c), normalMap: normalFrom(H, n, 1.4) };
  }),
  ground: (kind) => once('gr' + kind, () => {
    if (kind === 'grass' && LIB.grassImg) { const t = new THREE.Texture(LIB.grassImg); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return { map: t, normalMap: normalFrom(noiseMap(256, 32, 4, 12), 256, 2) }; }
    const n = 512, a = noiseMap(n, 4, 7, 11), b = noiseMap(n, 32, 4, 12), rnd = mulberry(8);
    const P = { grass: [[54, 74, 26], [112, 132, 52]], sand: [[176, 138, 92], [222, 186, 134]], snow: [[206, 216, 230], [246, 249, 253]], dirt: [[96, 78, 56], [140, 118, 86]] }[kind];
    const h = new Float32Array(n * n);
    const map = tex(pixels(n, (i, o, x, y) => {
      let t = a[i] * .6 + b[i] * .4 + (rnd() - .5) * (kind === 'grass' ? .5 : .08);
      if (kind === 'sand') t += Math.sin((y + a[i] * 90) / n * Math.PI * 2 * 14) * .1;
      h[i] = t; t = clamp((t - .25) * 1.8, 0, 1); for (let k = 0; k < 3; k++) o[k] = lerp(P[0][k], P[1][k], t);
    }));
    return { map, normalMap: normalFrom(h, n, kind === 'snow' ? 1.2 : 2) };
  }),
  kerb: () => once('kerb', () => {
    const n = 512, m = noiseMap(n, 8, 6, 14), rnd = mulberry(2);
    return { map: tex(pixels(n, (i, o, x) => {
      const w = x < n / 2, chip = m[i] > .66 || (Math.abs(x % (n / 2)) < 3);
      let g = (w ? 218 : 34) * (0.8 + m[i] * .35) + (rnd() - .5) * 10; if (chip) g = lerp(g, 118, .75);
      o[0] = g; o[1] = g; o[2] = g * .97;
    })) };
  }),
  leaf: () => once('leaf', () => {
    const c = mkCanvas(256, 256), g = c.getContext('2d'), rnd = mulberry(77);
    for (let i = 0; i < 210; i++) {
      const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 26 + rnd() * 26 + i / 9;
      g.save(); g.translate(x, y); g.rotate(rnd() * 6.28); g.fillStyle = `hsl(${78 + rnd() * 24},${24 + rnd() * 14}%,${l * .8}%)`;
      g.beginPath(); g.ellipse(0, 0, 11, 4.6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,200,.18)'; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.stroke(); g.restore();
    }
    return tex(c, true, false);
  }),
  frond: () => once('frond', () => {
    const c = mkCanvas(512, 128), g = c.getContext('2d'), rnd = mulberry(5);
    g.strokeStyle = '#8c8a4a'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 64); g.lineTo(505, 64); g.stroke();
    for (let i = 0; i < 74; i++) for (const s of [-1, 1]) {
      const x = 14 + i * 6.6, L = Math.sin(clamp(i / 74 * .9 + .1, 0, 1) * Math.PI) * 58 + 5;
      g.strokeStyle = `hsl(${76 + rnd() * 18},${38 + rnd() * 14}%,${27 + rnd() * 20}%)`; g.lineWidth = 4.4;
      g.beginPath(); g.moveTo(x, 64); g.lineTo(Math.min(510, x + 26), 64 + s * L); g.stroke();
    }
    return tex(c, true, false);
  }),
  tuft: () => once('tuft', () => {
    const c = mkCanvas(128, 128), g = c.getContext('2d'), rnd = mulberry(4);
    for (let i = 0; i < 46; i++) { const x = 14 + rnd() * 100, h = 50 + rnd() * 70; g.strokeStyle = `hsl(${74 + rnd() * 26},${40 + rnd() * 20}%,${24 + rnd() * 24}%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - h * .6, x + (rnd() - .5) * 34, 128 - h); g.stroke(); }
    return tex(c, true, false);
  }),
  cracks: i => once('ck' + i, () => {
    const c = mkCanvas(512, 512), g = c.getContext('2d'), rnd = mulberry(60 + i);
    const walk = (x, y, a, w, n) => { for (let k = 0; k < n; k++) { const nx = x + Math.cos(a) * 9, ny = y + Math.sin(a) * 9; g.strokeStyle = `rgba(12,12,13,${.5 + rnd() * .4})`; g.lineWidth = w * (.6 + rnd() * .7); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (rnd() - .5) * 1.1; if (rnd() < .05 && w > 1) walk(x, y, a + (rnd() > .5 ? 1 : -1), w * .6, n / 2 | 0); } };
    walk(20, 120 + rnd() * 260, 0, 3, 58); if (i % 2) walk(250, 10, 1.5, 2.4, 50);
    return tex(c, true, false);
  }),
  glow: () => once('glow', () => { const c = mkCanvas(128, 128), g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.25, 'rgba(255,255,255,.42)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); return tex(c, true, false); }),
  beam: () => once('beam', () => { const c = mkCanvas(256, 128), g = c.getContext('2d'); for (const y of [50, 78]) for (const [cx, rx, ry, a] of [[62, 60, 17, .7], [112, 106, 34, .5]]) { g.save(); g.translate(cx, y); g.scale(rx, ry); const k = g.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, `rgba(255,255,255,${a})`); k.addColorStop(.5, `rgba(255,255,255,${a * .3})`); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(-1, -1, 2, 2); g.restore(); } return tex(c, true, false); }),
  wear: () => once('wear', () => { const c = mkCanvas(8, 128), g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 128); [[0, 0], [.22, .0], [.3, .34], [.38, 0], [.5, .16], [.62, 0], [.7, .34], [.78, 0], [1, 0]].forEach(([p, a]) => k.addColorStop(p, `rgba(16,16,18,${a})`)); g.fillStyle = k; g.fillRect(0, 0, 8, 128); return tex(c); }),
  shadow: () => once('shadow', () => { const c = mkCanvas(128, 64), g = c.getContext('2d'); g.filter = 'blur(7px)'; g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(14, 13, 100, 38); return tex(c, true, false); }),
  // واجهات المباني: أربع وحدات × أربعة طوابق
  facade: (style, wall) => once('fc' + style + wall, () => {
    const n = 1024, c = mkCanvas(n, n), g = c.getContext('2d'), e = mkCanvas(n, n), q = e.getContext('2d'), rnd = mulberry(style.length * 7 + wall.length + 3), s = n / 4;
    g.fillStyle = wall; g.fillRect(0, 0, n, n); q.fillStyle = '#000'; q.fillRect(0, 0, n, n); const N2 = 512, hC = mkCanvas(N2, N2), hg = hC.getContext('2d'), rC = mkCanvas(N2, N2), rg = rC.getContext('2d'), hr = (v, x, y, w, h) => { hg.fillStyle = `rgb(${v},${v},${v})`; hg.fillRect(x / 2, y / 2, w / 2, h / 2); }, rm = (ro, me, x, y, w, h) => { rg.fillStyle = `rgb(0,${ro},${me})`; rg.fillRect(x / 2, y / 2, w / 2, h / 2); }; hr(170, 0, 0, n, n); rm(218, 0, 0, 0, n, n);
    const warm = ['#ffd58a', '#ffe7b8', '#ffc46b', '#cfe2ff'];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
      const x = k * s, y = r * s, lit = rnd() < .26, lc = pick2(warm, rnd);
      if (style === 'glass') {
        const gr = g.createLinearGradient(x, y, x + s, y + s), v = 24 + rnd() * 16; gr.addColorStop(0, `hsl(208,42%,${v + 14}%)`); gr.addColorStop(1, `hsl(212,46%,${v}%)`);
        g.fillStyle = gr; g.fillRect(x, y, s, s * .84); g.fillStyle = wall; g.fillRect(x, y + s * .84, s, s * .16);
        g.fillStyle = 'rgba(210,222,232,.5)'; for (const t of [0, .5]) g.fillRect(x + s * t - 3, y, 6, s); rm(16 + rnd() * 26, 205, x, y, s, s * .84); rm(130, 70, x, y + s * .84, s, s * .16); hr(110 + rnd() * 8, x, y, s, s * .84); hr(230, x, y + s * .84, s, s * .16); for (const t of [0, .5]) hr(230, x + s * t - 4, y, 8, s);
        for (const t of [0, .5]) if (rnd() < .24) { q.fillStyle = lc; q.globalAlpha = .2 + rnd() * .6; q.fillRect(x + s * t + 5, y + 4, s * .5 - 10, s * .8); q.globalAlpha = 1; }
      } else if (style === 'old') {
        g.fillStyle = 'rgba(70,40,15,.2)'; g.fillRect(x, y + s * .95, s, 8);
        const wx = x + s * .33, ww = s * .34, top = y + s * .3; hr(240, wx - 12, top - 40, ww + 24, s * .52 + 52); hr(60, wx, top - 26, ww, s * .52 + 26); hr(230, x, y + s * .95, s, 10); const arch = (G, d) => { G.beginPath(); G.moveTo(wx - d, y + s * .82 + d); G.lineTo(wx - d, top); G.arc(wx + ww / 2, top, ww / 2 + d, Math.PI, 0); G.lineTo(wx + ww + d, y + s * .82 + d); G.fill(); };
        g.fillStyle = '#f0dcb8'; arch(g, 12); g.fillStyle = '#2c1c12'; arch(g, 0); g.strokeStyle = '#7a4e2a'; g.lineWidth = 6;
        for (let t = 0; t <= 4; t++) { g.beginPath(); g.moveTo(wx + ww * t / 4, top - 20); g.lineTo(wx + ww * t / 4, y + s * .82); g.stroke(); } for (let t = 0; t < 5; t++) { g.beginPath(); g.moveTo(wx, top + t * s * .11); g.lineTo(wx + ww, top + t * s * .11); g.stroke(); }
        if (lit) { q.fillStyle = lc; q.globalAlpha = .6; arch(q, 0); q.globalAlpha = 1; }
        g.fillStyle = 'rgba(80,45,15,.55)'; for (let t = 0; t < 5; t++) g.fillRect(x + 18 + t * s / 5, y + 14, 14, 14);
      } else {
        const wx = x + s * .2, wy = y + s * .24, ww = s * .6, wh = s * .5; hr(250, wx - 9, wy - 9, ww + 18, wh + 18); hr(40, wx, wy, ww, wh); hr(210, wx + ww / 2 - 4, wy, 8, wh); hr(235, wx - 12, wy + wh, ww + 24, 12); hr(205, x, y + s * .95, s, 10); rm(20, 185, wx, wy, ww / 2 - 4, wh); rm(20, 185, wx + ww / 2 + 4, wy, ww / 2 - 4, wh);
        g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y + s * .97, s, 5); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(wx - 9, wy - 9, ww + 18, wh + 18);
        const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#141c24'); gr.addColorStop(.5, '#34495a'); gr.addColorStop(1, '#1b262f'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
        if (rnd() < .5) { g.fillStyle = `rgba(${220 + rnd() * 30 | 0},${210 + rnd() * 20 | 0},190,.55)`; g.fillRect(wx, wy, ww * (.2 + rnd() * .3), wh); }
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(wx, wy, ww, 13); g.fillStyle = '#e9e6df'; g.fillRect(wx + ww / 2 - 4, wy, 8, wh); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(wx - 12, wy + wh + 12, ww + 24, 9);
        if (rnd() < .3) { g.fillStyle = '#d8d8d4'; g.fillRect(x + s * .82, wy + wh * .6, 34, 40); g.fillStyle = '#777'; g.beginPath(); g.arc(x + s * .82 + 17, wy + wh * .6 + 20, 12, 0, 7); g.fill(); }
        if (lit) { q.fillStyle = lc; q.globalAlpha = .4 + rnd() * .55; q.fillRect(wx, wy + 8, ww / 2 - 5, wh - 8); q.fillRect(wx + ww / 2 + 5, wy + 8, ww / 2 - 5, wh - 8); q.globalAlpha = 1; }
      }
    }
    if (style !== 'glass') { const m = noiseMap(n, 4, 7, 40), im = g.getImageData(0, 0, n, n), d = im.data; for (let i = 0; i < n * n; i++) { const a = .84 + m[i] * .32; d[i * 4] *= a; d[i * 4 + 1] *= a; d[i * 4 + 2] *= a; } g.putImageData(im, 0, 0); }
    const hd = hg.getImageData(0, 0, N2, N2).data, HH = new Float32Array(N2 * N2), nz = noiseMap(N2, 32, 4, 9); for (let i = 0; i < HH.length; i++) HH[i] = hd[i * 4] / 255 + (style === 'glass' ? 0 : nz[i] * .12); return { map: tex(c), emissiveMap: tex(e), normalMap: normalFrom(HH, N2, style === 'glass' ? 1.6 : 2.6), rm: tex(rC, false) };
  }),
};
const pick2 = (a, rnd) => a[rnd() * a.length | 0];

// ---- دمج المجسمات مع لون لكل رأس
const tc = new THREE.Color();
function paint(g, hex) { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n * 3); tc.set(hex); for (let i = 0; i < n; i++) { a[i * 3] = tc.r; a[i * 3 + 1] = tc.g; a[i * 3 + 2] = tc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function merge(list) {
  list = list.filter(Boolean).map(g => g.index ? g.toNonIndexed() : g);
  const out = new THREE.BufferGeometry(); let n = 0; for (const g of list) n += g.attributes.position.count;
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
    if (k === 'color' && !list.some(g => g.attributes.color)) continue;
    const a = new Float32Array(n * s); let o = 0;
    for (const g of list) { const b = g.attributes[k], c = g.attributes.position.count; if (b) a.set(b.array, o); else if (k === 'color') a.fill(1, o, o + c * 3); o += c * s; }
    out.setAttribute(k, new THREE.BufferAttribute(a, s));
  }
  return out;
}
const box = (w, h, d, x, y, z, hex, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return hex === undefined ? g.toNonIndexed() : paint(g, hex); };
const cyl = (r1, r2, h, x, y, z, hex, seg = 14) => paint(new THREE.CylinderGeometry(r1, r2, h, seg).translate(x, y, z), hex);
const upV = new THREE.Vector3(0, 1, 0);
function rod(a, b, r, hex, r2 = r, cap = false) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const g = cap ? new THREE.CapsuleGeometry(r, L, 6, 14) : new THREE.CylinderGeometry(r2, r, L, 10);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(upV, d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return paint(g, hex);
}
function beam4(a, b, w, d, hex) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), v = B.clone().sub(A), g = new THREE.BoxGeometry(w, v.length(), d); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(upV, v.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return paint(g, hex); }
function plane(w, d, x, y, z, su = 1, sv = 1) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / su, u.getY(i) * d / sv); g.translate(x, y, z); return g; }
