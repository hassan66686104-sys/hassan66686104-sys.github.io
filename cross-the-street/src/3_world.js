// ===== المراحل: كل مرحلة مكان بطقسه ومروره وتحدياته =====
const STAGES = [ // أماكن في قطر، مرتبة من الأسهل إلى الأصعب
  { name: 'الحي الثقافي كتارا', en: 'Katara', note: 'أبراج الحمام والمسجد الأزرق، ومرور هادئ للبداية.', tags: ['مرور خفيف'], lanes: 2, build: 'old', id: 1, mark: 'katara', zebra: 1, tree: 'palm', ground: 'grass', sun: [44, 318, '#fff1dc', 3.4], sky: ['#1c5fae', '#b9cfe2', .4], fog: ['#c3d2de', .0019], ambi: .62 },
  { name: 'سوق واقف', en: 'Souq Waqif', note: 'بيوت الطين ومنارة الفنار، والدراجات تمر بسرعة.', tags: ['دراجات نارية'], lanes: 2, build: 'old', id: 2, mark: 'souq', tree: 'palm', ground: 'dirt', bikes: 1, sun: [36, 42, '#ffe2b4', 3.5], sky: ['#3372b4', '#e8d3ae', .36], fog: ['#dcc8a6', .0024], ambi: .62 },
  { name: 'درب الساعي', en: 'Darb Al Saai', note: 'خيام وأعلام اليوم الوطني، والجمال تعبر الشارع.', tags: ['جمال تعبر', 'دراجات نارية'], lanes: 2, build: 'none', id: 13, mark: 'darb', tree: 'fewpalm', ground: 'sand', bikes: 1, camels: 1, change: 1, sun: [42, 40, '#ffeccb', 3.4], sky: ['#2f72b8', '#dfe0d4', .34], fog: ['#d9d3bf', .0017], ambi: .64 },
  { name: 'متحف الفن الإسلامي', en: 'Museum of Islamic Art', note: 'المتحف على البحر والمراكب الخشبية من حوله.', tags: ['دراجات نارية', 'تغيير حارات'], lanes: 2, build: 'sky', id: 3, mark: 'mia', tree: 'palm', ground: 'sea', bikes: 1, change: 1, sun: [38, 300, '#fff0d8', 3.3], sky: ['#2a69b0', '#cfdbe4', .42], fog: ['#c6d3dc', .0016], ambi: .64 },
  { name: 'كورنيش الدوحة', en: 'Doha Corniche', note: 'غروب على البحر وأبراج الدوحة في الأفق.', tags: ['غروب', 'تغيير حارات'], lanes: 2, build: 'sky', id: 4, mark: 'corniche', tint: [1.3, 1.1, .8], amb: 1, zebra: 1, tree: 'palm', ground: 'sea', bikes: 1, change: 1, sun: [14, 262, '#ffc98a', 3.3], sky: ['#3a6299', '#f3c795', .46], fog: ['#e3bf9b', .0015], ambi: .68 },
  { name: 'جزيرة اللؤلؤة', en: 'The Pearl', note: 'مرسى اليخوت، وحواجز تسد أجزاء من الجزيرة الوسطى.', tags: ['حواجز', 'دراجات نارية'], lanes: 2, build: 'none', id: 5, mark: 'pearl', tree: 'palm', ground: 'sea', bikes: 1, works: 1, change: 1, sun: [48, 322, '#fff4e2', 3.4], sky: ['#1f66b8', '#c5dbe8', .34], fog: ['#c2d5e0', .0017], ambi: .64 },
  { name: 'المدينة التعليمية', en: 'Education City', note: 'المسجد بمئذنتيه المائلتين، ومكتبة قطر الوطنية.', tags: ['ممر مشاة', 'إسعاف'], lanes: 3, build: 'none', id: 14, mark: 'edu', tree: 'leaf', ground: 'grass', bikes: 1, change: 1, zebra: 1, amb: 1, sun: [46, 320, '#fff4e4', 3.3], sky: ['#1f62b2', '#c6d9e6', .4], fog: ['#c0cfda', .0018], ambi: .62 },
  { name: 'مشيرب', en: 'Msheireb Downtown', note: 'قلب الدوحة: محلات وأروقة وترام يمر خلف اللافتات.', tags: ['ممر مشاة', 'ترام'], lanes: 3, build: 'none', id: 15, mark: 'msheireb', el: 58, tree: 'leaf', ground: 'pave', bikes: 1, change: 1, zebra: 1, amb: 1, sun: [50, 34, '#fff0da', 3.3], sky: ['#2466b4', '#cfdbe4', .4], fog: ['#cbd2d6', .002], ambi: .66 },
  { name: 'أسباير زون', en: 'Aspire Zone', note: 'برج الشعلة واستاد خليفة، وثلاث حارات لأول مرة.', tags: ['٣ حارات', 'تغيير حارات'], lanes: 3, build: 'none', id: 6, mark: 'aspire', amb: 1, zebra: 1, tree: 'leaf', ground: 'grass', bikes: 1, change: 1, sun: [46, 326, '#fff4e4', 3.3], sky: ['#1c5aa8', '#c3d6e6', .46], fog: ['#bccbd6', .0019], ambi: .62 },
  { name: 'فجر الخور', en: 'Al Khor', note: 'ضباب الفجر كثيف: اسمع السيارة قبل أن تراها.', tags: ['ضباب كثيف', '٣ حارات'], lanes: 3, build: 'apart', id: 7, mark: 'khor', amb: 1, tree: 'palm', ground: 'sand', change: 1, trucks: 1, sun: [16, 70, '#ffe9d2', 1.7], sky: ['#93a6b4', '#c9ced0', .85], fog: ['#c0c6c8', .0185], ambi: .95 },
  { name: 'استاد البيت', en: 'Al Bayt Stadium', note: 'خيمة بيت الشعر الضخمة، وجمهور متجه إلى المباراة.', tags: ['٣ حارات', 'إسعاف', 'شاحنات'], lanes: 3, build: 'none', id: 16, mark: 'albayt', tree: 'palm', ground: 'grass', bikes: 1, change: 1, trucks: 1, amb: 1, sun: [18, 292, '#ffcf98', 3.1], sky: ['#3f69a4', '#efcfa4', .42], fog: ['#dcc6a8', .002], ambi: .66 },
  { name: 'سيلين', en: 'Sealine', note: 'كثبان ومخيمات وقافلة جمال، وسيارات مسرعة نحو البر.', tags: ['جمال تعبر', 'شاحنات'], lanes: 3, build: 'none', id: 17, mark: 'sealine', tint: [1.15, 1, .86], tree: 'fewpalm', ground: 'sand', trucks: 1, change: 1, camels: 1, sun: [20, 300, '#ffc98e', 3.2], sky: ['#4a78ae', '#f1cb98', .3], fog: ['#e6c79a', .0026], ambi: .72 },
  { name: 'قلعة الزبارة', en: 'Al Zubarah Fort', note: 'عاصفة رملية تحجب الرؤية وشاحنات مسرعة.', tags: ['عاصفة رملية', 'شاحنات'], lanes: 3, build: 'none', id: 8, mark: 'zubarah', haze: .5, tint: [1.25, .98, .62], camels: 1, tree: 'fewpalm', ground: 'sand', trucks: 1, change: 1, weather: 'sand', sun: [30, 300, '#ffd59a', 2.6], sky: ['#c39a63', '#dcb67e', .6], fog: ['#d6af78', .0112], ambi: .8 },
  { name: 'الخليج الغربي', en: 'West Bay', note: 'برج الدوحة وبرج التورنادو، ومرور ذروة لا يهدأ.', tags: ['وقت الذروة', 'حواجز'], lanes: 3, build: 'tower', id: 9, mark: 'westbay', amb: 1, tree: 'palm', ground: 'pave', bikes: 1, change: 1, works: 1, rush: 1, sun: [50, 326, '#fff4e4', 3.2], sky: ['#1e5aa8', '#c3d6e6', .5], fog: ['#b8c8d6', .0024], ambi: .6 },
  { name: 'متحف قطر الوطني', en: 'National Museum of Qatar', note: 'وردة الصحراء تحت المطر، والأرض زلقة.', tags: ['مطر', 'أرض زلقة'], lanes: 3, build: 'none', id: 10, mark: 'museum', amb: 1, zebra: 1, tree: 'palm', ground: 'pave', weather: 'rain', wet: 1, slip: 1, dusk: 1, bikes: 1, change: 1, sun: [40, 330, '#c5d2de', 1.1], sky: ['#4a5866', '#8d9aa5', .97], fog: ['#7f8c97', .0062], ambi: .85 },
  { name: 'لوسيل ليلاً', en: 'Lusail', note: 'أبراج الهلال والاستاد الذهبي، وأربع حارات في كل اتجاه.', tags: ['ليل', '٤ حارات'], lanes: 4, build: 'tower', id: 11, mark: 'lusail', amb: 1, tree: 'palm', ground: 'pave', night: 1, bikes: 1, change: 1, works: 1, sun: [32, 214, '#9db8ec', .6], sky: ['#050a18', '#2b3350', .42], fog: ['#1f2740', .004], ambi: .4 },
  { name: 'عاصفة طريق الكورنيش', en: 'Corniche Street', note: 'ليل ومطر وبرق وأربع حارات. للخبراء فقط.', tags: ['٤ حارات', 'برق', 'أرض زلقة'], lanes: 4, build: 'tower', id: 12, mark: 'storm', amb: 1, tree: 'palm', ground: 'pave', night: 1, weather: 'rain', wet: 1, slip: 1, bikes: 1, trucks: 1, change: 1, works: 1, storm: 1, sun: [50, 330, '#8ea6cf', .5], sky: ['#060910', '#20293a', .98], fog: ['#1a2231', .0072], ambi: .42 },
];
// كل مرحلة أسرع وأزحم من التي قبلها، وتتبدل فيها الإجابات أسرع
STAGES.forEach((s, i) => { const e = i * 11 / 16; s.speed = 10.2 + e * .58; const lo = 33 + e * .35 - (s.rush ? 4 : 0) + (s.lanes > 3 ? 4 : 0); s.gap = [lo, lo + 25]; s.swap = 14 - e * .5; s.limit = Math.round(80 - e * 3); });

const LANE = 3.6, MED = 2.6;
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, cov: { value: .5 }, night: { value: 0 }, ph: { value: null }, po: { value: new THREE.Vector4() }, pt: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,hor,sunC,sun;uniform float cov,night;uniform sampler2D ph;uniform vec4 po;uniform vec3 pt;
  float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=p*2.03+vec3(3.1,1.7,9.2);a*=.5;}return s;}
  float cl(vec2 q){float b=fbm(vec3(q*.9,2.))*.55+fbm(vec3(q*2.6,7.))*.45;return smoothstep(1.-cov*.95-.02,1.-cov*.95+.26,b+.14);}
  vec3 photo(vec3 v){float u=(atan(v.x,v.z)-po.y)/6.2831853+po.z;float t=1.-acos(clamp(v.y,0.,1.))/1.5707963;t=max(t,.004);return pow(texture2D(ph,vec2(fract(u),t)).rgb,vec3(2.4))*4.;}
  void main(){vec3 v=normalize(d);if(po.x>.5){float s=max(dot(v,sun),0.);vec3 c=photo(v)*pt*(1.+(h(v*913.)-.5)*.02);c=mix(hor,c,smoothstep(po.w*.15,po.w,v.y));c+=sunC*(smoothstep(.99955,.9999,s)*22.+pow(s,900.)*2.5+pow(s,40.)*.10)*step(.05,1.-cov);if(v.y<0.)c=mix(hor,hor*vec3(.5,.46,.4),smoothstep(0.,-.3,v.y));gl_FragColor=vec4(c,1.);return;}
    float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.62));
    float s=max(dot(v,sun),0.);c+=sunC*(pow(s,6.)*.12+pow(s,60.)*.3)*(1.-night*.6);
    if(night>.5){vec3 g=floor(v*210.);float r=h(g);c+=step(.9975,r)*vec3(.8,.9,1.)*smoothstep(.05,.4,y)*(r-.9975)*300.;c+=smoothstep(.9994,.9997,s)*vec3(2.2,2.3,2.5);}
    else c+=sunC*smoothstep(.9993,.9998,s)*7.;
    if(v.y>.0){vec2 q=v.xz/(v.y+.16)*1.25;float a=cl(q);vec2 sd=normalize(sun.xz+.001)*.09;float sh=clamp((cl(q+sd)*.6+cl(q+sd*2.2)*.4),0.,1.);
      vec3 lit=mix(hor,vec3(1.),.62)*mix(1.,.16,night)*(.86+.5*pow(s,4.))+sunC*.10*(1.-night);vec3 dark=mix(top,hor,.55)*.78;
      vec3 cc=mix(lit,dark,sh*mix(.62,.9,smoothstep(.7,1.,cov)));c=mix(c,cc,a*smoothstep(.015,.2,v.y)*.96);}
    c=mix(hor*.98,c,smoothstep(-.01,.07,v.y));if(v.y<0.)c=mix(hor,hor*.42,smoothstep(0.,-.35,v.y));
    gl_FragColor=vec4(c,1.);}`,
});
let skyRT, pmrem, envRT;
const fogC = new THREE.Color();
function bakeSky(S, size) {
  const sk = SKY[S.id], pi = sk && phT('s_' + sk[0], false); if (pi) { pi.generateMipmaps = false; pi.minFilter = THREE.LinearFilter; pi.wrapT = THREE.ClampToEdgeWrapping; }
  const u = skyMat.uniforms, el = (pi && !S.weather ? S.el || Math.max(sk[2], 9) : S.sun[0]) * Math.PI / 180, az = S.sun[1] * Math.PI / 180;
  u.top.value.set(S.sky[0]); u.hor.value.set(S.fog[0]); u.sunC.value.set(S.sun[2]); u.cov.value = S.sky[2]; u.night.value = S.night ? 1 : 0;
  u.sun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  fogC.set(S.fog[0]); u.ph.value = null; u.po.value.set(pi ? 1 : 0, az, pi ? sk[1] : 0, S.haze ?? .13); if (pi) { const T = S.tint || [1, 1, 1]; u.ph.value = pi; u.pt.value.set(...T); const l = fogC.r * .3 + fogC.g * .6 + fogC.b * .1; if (!S.weather) fogC.lerp(new THREE.Color(sk[3][0] * T[0], sk[3][1] * T[1], sk[3][2] * T[2]).multiplyScalar(S.dusk ? .8 : .92), .7); u.hor.value.copy(fogC); u.cov.value = S.weather || S.mark === 'khor' ? 1 : .3; }
  if (!skyRT) skyRT = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, depthBuffer: false });
  const sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), skyMat); sc.add(m);
  new THREE.CubeCamera(.1, 50, skyRT).update(renderer, sc);
  pmrem ||= new THREE.PMREMGenerator(renderer); envRT?.dispose(); envRT = pmrem.fromCubemap(skyRT.texture);
  return u.sun.value.clone();
}

function leafTree() {
  R = mulberry(31); const leaves = [], trunk = [rod([0, 0, 0], [.1, 2.3, .05], .19, '#5a4a3a', .13)];
  for (const [x, z, h] of [[1.1, .4, 3.9], [-1, .7, 4.1], [.1, -1.1, 4.2], [.3, .2, 4.9]]) trunk.push(rod([.1, 2.2, .05], [x, h, z], .1, '#54453a', .04));
  const c = new THREE.Vector3(0, 4.4, 0), p = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let i = 0; i < 78; i++) {
    const th = rr(0, 6.28), ph = Math.acos(rr(-1, 1)), rad = Math.pow(R(), .33); p.set(Math.sin(ph) * Math.cos(th) * 2.05 * rad, Math.cos(ph) * 2.0 * rad, Math.sin(ph) * Math.sin(th) * 2.05 * rad); p.x += Math.sin(i) * .3;
    const s = rr(1.25, 1.95), g = new THREE.PlaneGeometry(s, s); g.rotateX(rr(-1.2, 1.2)); g.rotateY(rr(0, 6.28)); g.translate(p.x, p.y + c.y, p.z);
    const q = paint(g, '#fff'), P = q.attributes.position, N = q.attributes.normal, C = q.attributes.color;
    for (let k = 0; k < P.count; k++) { nrm.set(P.getX(k), P.getY(k) - c.y + .5, P.getZ(k)); const l = nrm.length(); nrm.normalize(); N.setXYZ(k, nrm.x, nrm.y, nrm.z); const a = clamp(.34 + l * .26 + (P.getY(k) - c.y) * .07, .25, 1.05); C.setXYZ(k, a, a, a); }
    leaves.push(q);
  }
  return { leaves: merge(leaves), trunk: merge(trunk) };
}
function frondStrip(L, w, up, droop, yaw, y0) {
  const P = [], U = [], I = [], n = 7; for (let i = 0; i <= n; i++) { const t = i / n, x = L * t * (1 - droop * .18 * t), y = y0 + up * t * L - droop * t * t * L * .75; for (const s of [-1, 0, 1]) { P.push(x, y - Math.abs(s) * w * .28, s * w / 2); U.push(t, .5 + s / 2); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.rotateY(yaw); return paint(g, '#fff');
}
function palmTree() {
  R = mulberry(12); const tr = []; for (let i = 0; i < 9; i++) { const y = i * .72, x = Math.sin(i * .16) * .32, x2 = Math.sin((i + 1) * .16) * .32; tr.push(rod([x, y, 0], [x2, y + .74, 0], .21 - i * .006, i % 2 ? '#7a6248' : '#6b553e', .165 - i * .005)); }
  const lv = []; for (let i = 0; i < 24; i++) lv.push(frondStrip(rr(2.6, 3.4), 1.05, rr(.1, .85), rr(.75, 1.25), i / 24 * 6.28 * 2.62, 6.4).translate(.32, 0, 0));
  return { leaves: merge(lv), trunk: merge(tr) };
}
function pineTree() {
  R = mulberry(19); const lv = [], H = 9; for (let k = 0; k < 13; k++) { const t = k / 13, y = 1.1 + t * (H - 1.4), L = (1 - t) * 2.5 + .4, n = 8 - (t * 3 | 0); for (let i = 0; i < n; i++) lv.push(frondStrip(L * rr(.85, 1.1), L * .72, .12, .62, (i + k * .37) / n * 6.28 + rr(-.1, .1), y)); }
  for (const g of lv) { const P = g.attributes.position, C = g.attributes.color; for (let i = 0; i < P.count; i++) { const d = clamp(.3 + Math.hypot(P.getX(i), P.getZ(i)) * .42, .3, 1); C.setXYZ(i, d * .62, d * .82, d * .78); } }
  return { leaves: merge(lv), trunk: rod([0, 0, 0], [0, H - .6, 0], .17, '#4a3a2c', .03) };
}

const signFont = '"IBM Plex Sans Arabic","Noto Sans Arabic",Tahoma,sans-serif';
function wrapFit(g, text, w, h, max, min, weight, lh = 1.34) {
  for (let s = max; ; s -= 4) { g.font = `${weight} ${s}px ${signFont}`; const L = []; let cur = ''; for (const wd of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + wd : wd; if (g.measureText(t).width > w && cur) { L.push(cur); cur = wd; } else cur = t; } L.push(cur); if (s <= min || (L.length * s * lh <= h && L.every(l => g.measureText(l).width <= w))) return { L, s, lh: s * lh }; }
}
class Sign {
  constructor(night) {
    this.c = mkCanvas(1024, 512); this.t = tex(this.c, true, false); this.g = new THREE.Group(); this.state = 'blue'; this.text = ''; this.a = 1; this.night = night;
    const F = '#8d9397'; const fr = merge([box(.13, 3.9, .13, -2.12, 1.95, -.06, F), box(.13, 3.9, .13, 2.12, 1.95, -.06, F), box(4.36, .1, .1, 0, 3.88, -.06, F), box(4.36, .1, .1, 0, 1.62, -.06, F), box(4.2, .07, .07, 0, .5, -.06, F), box(.4, .05, .5, -2.12, .03, -.06, '#5c6165'), box(.4, .05, .5, 2.12, .03, -.06, '#5c6165'), rod([-2.12, 1.3, -.1], [-2.12, .05, -.85], .035, F), rod([2.12, 1.3, -.1], [2.12, .05, -.85], .035, F)]);
    const f = new THREE.Mesh(fr, plainMat); f.castShadow = f.receiveShadow = true; this.g.add(f);
    this.p = new THREE.Group(); this.p.position.set(0, 2.75, 0); this.g.add(this.p);
    this.m = new THREE.MeshStandardMaterial({ map: this.t, roughness: .32, metalness: .1, emissive: '#fff', emissiveMap: this.t, emissiveIntensity: night ? .62 : .2 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(4.12, 2.06, .05), [backMat, backMat, backMat, backMat, this.m, backMat]); b.castShadow = true; this.p.add(b);
  }
  draw() {
    const g = this.c.getContext('2d'), C = { blue: '#0c479e', green: '#0a8f43', red: '#b3161f', gray: '#4c5358' }[this.state], W = 1024, H = 512;
    g.fillStyle = C; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 11; g.beginPath(); g.roundRect(20, 20, W - 40, H - 40, 34); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    const f = wrapFit(g, this.text, W - 130, H - 90, String(this.text).length < 5 ? 310 : 225, 44, 700, 1.3); f.L.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (f.L.length - 1) / 2) * f.lh + 6)); this.t.needsUpdate = true;
  }
  set(text, state = 'blue', flip = false) { this.next = [text, state]; if (this.text === '' || (state !== 'blue' && !flip)) { [this.text, this.state] = this.next; this.next = null; this.a = 1; this.p.rotation.x = 0; this.draw(); } else this.a = 0; }
  tick(dt) { if (this.a < 1) { const o = this.a; this.a = Math.min(1, this.a + dt * 1.9); if (o < .5 && this.a >= .5 && this.next) { [this.text, this.state] = this.next; this.next = null; this.draw(); } this.p.rotation.x = (this.a < .5 ? this.a * 2 : this.a * 2 - 2) * Math.PI / 2; } }
}
let plainMat, backMat;

let keepT = new Set();
function buildWorld(i, Q) { // Q: مستوى الجودة 0..2
  const S = STAGES[i], g = new THREE.Group(), W = { S, i, g, upd: [], own: [], obst: [] }, dark = S.night || S.dusk; R = mulberry(100 + i * 17);
  const H = S.lanes * LANE + MED / 2; W.H = H; W.half = 32;
  const own = o => (W.own.push(o), o);
  const mesh = (geo, mat, cs = false, rs = true) => { own(geo); const m = new THREE.Mesh(geo, mat); m.castShadow = cs; m.receiveShadow = rs; g.add(m); return m; };
  const std = o => own(new THREE.MeshStandardMaterial(o));
  W.noRefl = [];
  plainMat ||= Q ? triMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .03 }), .85) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .06 }); backMat ||= new THREE.MeshStandardMaterial({ color: '#8b9195', roughness: .5, metalness: .5 });

  // السماء والإضاءة
  const sd = bakeSky(S, Q > 1 && !LOWMEM() ? 1024 : 512); scene.background = skyRT.texture; scene.environment = envRT.texture; scene.environmentIntensity = S.ambi; scene.fog = new THREE.FogExp2(0, S.fog[1]); scene.fog.color.copy(fogC);
  sun.color.set(S.sun[2]); sun.intensity = W.sunI = S.sun[3]; W.sunDir = sd; W.envI = S.ambi;

  // الأسفلت
  const A = photo('asphalt') || T.asphalt(), PA = !!A.rm, RL = 640, snow = S.ground === 'snow';
  const road = mesh(plane(RL, H * 2, 0, 0, 0, PA ? 4.5 : 8, PA ? 4.5 : 8), std({ map: A.map, normalMap: A.normalMap, normalScale: new THREE.Vector2(PA ? 1 : .55, PA ? 1 : .55), color: S.wet ? (PA ? '#8b8f94' : '#5a5e63') : PA ? '#ffffff' : '#dddbd6', roughness: S.wet ? 1 : .95, roughnessMap: S.wet ? T.asphalt().wet : null, metalness: 0, envMapIntensity: S.wet ? (Q > 1 ? .9 : 2.4) : .8 })); if (PA) groundMat(road.material, { mix: 1, road: 1, k: .75, ...(S.ground === 'sand' && { sand: .62 }) }); if (S.wet && Q > 1) { W.wetRoad = road; wetRoad(road.material); W.noRefl.push(road); }
  const flat = (o) => std({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, ...o });
  // خطوط الحارات والتآكل
  const marks = [], wear = [], lanesZ = []; const Lw = '#e6e5de';
  for (const s of [1, -1]) for (let k = 0; k < S.lanes; k++) {
    const z = s * (MED / 2 + LANE * (k + .5)); lanesZ.push({ z, dir: s });
    const w = plane(RL, LANE, 0, .003, z, 40, LANE); wear.push(w);
    if (k) for (let x = -150; x < 150; x += 9) marks.push(paint(plane(3, .14, x, .008, s * (MED / 2 + LANE * k)), Lw));
  }
  for (const s of [1, -1]) marks.push(paint(plane(300, .13, 0, .008, s * (H - .32)), Lw), paint(plane(300, .13, 0, .008, s * (MED / 2 + .32)), '#e0b23c'));
  mesh(merge(wear), flat({ map: T.wear(), roughness: .8 })); mesh(merge(marks), flat({ vertexColors: true, roughness: .62, opacity: .86, polygonOffsetFactor: -2 }));
  W.lanes = lanesZ;
  // شقوق ورقع وأغطية
  for (let k = 0; k < 4; k++) { const c = []; for (let j = 0; j < 7; j++) { const s = rr(5, 9), p = new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2).rotateY(rr(0, 6)); p.translate(rr(-55, 55), .006, rr(-H + 3, H - 3)); c.push(p); } mesh(merge(c), flat({ map: T.cracks(k), opacity: .7, roughness: 1 })); }
  const pt = []; for (let j = 0; j < 9; j++) { const w = rr(2, 5), d = rr(1.4, 2.6), x = rr(-50, 50), z = pick(lanesZ).z; pt.push(paint(plane(w + .1, d + .1, x, .0045, z), '#161617'), paint(plane(w, d, x, .0055, z), pick(['#77787a', '#4c4d50', '#66676a']))); } mesh(merge(pt), flat({ vertexColors: true, opacity: PA ? .2 : .55, roughness: .95 }));
  const mh = []; for (let j = 0; j < 7; j++) { const x = rr(-34, 34), z = pick(lanesZ).z + rr(-.6, .6); mh.push(paint(new THREE.CylinderGeometry(.42, .42, .012, 28).translate(x, .008, z), '#38393b'), paint(new THREE.TorusGeometry(.36, .02, 4, 28).rotateX(Math.PI / 2).translate(x, .014, z), '#1c1c1d')); for (let q = -3; q < 4; q++) mh.push(box(.5, .012, .03, x, .014, z + q * .08, '#1e1e1f')); } mesh(merge(mh), plainMat);

  // الأرصفة والجزيرة
  const uvk = (g, k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k); return g; }; const side = 6.4, tones = snow ? ['#e6ebf2', '#dce3ec', '#f2f5f9'] : S.ground === 'sand' || S.build === 'old' ? ['#c9b08a', '#b99c74', '#d6c09c', '#a98c66'] : S.night || S.wet ? ['#8f8b84', '#7d7a76', '#a19a8f', '#6f7175'] : ['#cdbfa5', '#b5aea2', '#9c9c9b', '#d8ccb6', '#c2ad92'];
  const pq = !IMG[PV(S) + '_c'], pv = !pq ? {} : T.pavers('w' + (snow ? 's' : S.build === 'old' || S.ground === 'sand' ? 'o' : S.night || S.wet ? 'n' : 'd'), tones, '#5a544a', 6, 12), rd = !pq ? {} : T.pavers('red' + (snow ? 's' : ''), snow ? ['#c4b3b4', '#d8ccd0'] : ['#b0584c', '#a44d43', '#bd6759', '#b65f50'], '#5b2f29', 5, 10);
  const pp = photo(PV(S)), rp = photo('red'); if (pp) Object.assign(pv, pp); if (rp) Object.assign(rd, rp); const pvM = std({ map: pv.map, normalMap: pv.normalMap, roughnessMap: S.wet ? null : pv.rm || null, color: S.night ? '#b9b5ae' : S.wet ? '#a5a29c' : '#fff', roughness: S.wet ? .42 : pp ? 1 : .86, ...(S.wet && { envMapIntensity: 1.5 }) }), rdM = std({ map: rd.map, normalMap: rd.normalMap, roughness: S.wet ? .4 : .85 }), kbM = std({ map: T.kerb().map, roughness: S.wet ? .4 : .8 }); if (pp) { groundMat(pvM, { k: .7, ...(S.ground === 'sand' && { sand: .6 }) }); groundMat(rdM, { k: .8, ...(S.ground === 'sand' && { sand: .6 }) }); if (Q) triMat(kbM, .7, .35); }
  const ky = .16; mesh(merge([plane(RL, side, 0, ky, H + .75 + side / 2, 4, 4), plane(RL, side, 0, ky, -H - .75 - side / 2, 4, 4)].map(g => (pq || uvk(g, 4 / ({ pvd: 3.2, pvo: 2.6, pvm: 4.2 })[PV(S)]), g))), pvM);
  mesh(merge([plane(RL, .5, 0, ky + .002, H + .5, 1.6, 1.6), plane(RL, .5, 0, ky + .002, -H - .5, 1.6, 1.6), plane(RL, MED - .5, 0, ky + .002, 0, 1.6, 1.6)]), rdM);
  const kb = []; for (const z of [H + .13, -H - .13, MED / 2 - .13, -MED / 2 + .13]) { const s = Math.sign(z) * (Math.abs(z) > H ? -1 : 1), q = [[RL, .26, 0, ky + .004, 0]]; const t = plane(RL, .26, 0, ky + .004, z, 2.2, 1), v = new THREE.PlaneGeometry(RL, ky); const u = v.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * RL / 2.2); if (s < 0) v.rotateY(Math.PI); v.translate(0, ky / 2, z + s * .13); kb.push(t, v); } mesh(merge(kb), kbM);

  // الأرض المحيطة
  const oz = H + .75 + side, gk = S.ground === 'pave' ? 'pave' : S.ground === 'sea' ? 'sand' : S.ground;
  const gp = photo(gk === 'pave' ? 'slab' : gk === 'grass' ? '-' : 'sand'), gt = gp || (gk === 'pave' ? T.pavers('g' + (S.night ? 'n' : 'd'), S.night ? ['#6b6d70', '#5d5f63', '#77787a'] : ['#b9b7b2', '#a9a8a5', '#c6c3bb'], '#4c4c4c', 4, 4) : T.ground(gk)), gs = gk === 'pave' ? 3.2 : gk === 'grass' ? 9 : 5;
  const gm = std({ map: gt.map, normalMap: gt.normalMap, roughness: .95, color: S.ground === 'grass' ? (S.wet ? '#9aa39a' : '#dfe0cf') : S.night ? '#a9a9a9' : gk === 'dirt' ? '#d9c3a2' : '#fff' }); if (gp || gk === 'grass') groundMat(gm, { mix: gk !== 'pave' ? 1 : 0, k: .9 });
  mesh(merge([plane(900, 420, 0, .12, oz + 210, gs, gs), ...(S.ground === 'sea' ? [plane(900, 5, 0, .12, -oz - 2.5, gs, gs)] : [plane(900, 420, 0, .12, -oz - 210, gs, gs)])]), gm);
  if (S.ground === 'sea') {
    const nm = own(normalFrom(noiseMap(256, 6, 5, 71), 256, 5)); nm.repeat.set(60, 40); const m = std({ color: '#0b4a5c', roughness: .1, metalness: 0, normalMap: nm, normalScale: new THREE.Vector2(1.5, 1.5), envMapIntensity: .85 }); hook(m, 'sea', s => { s.fragmentShader = s.fragmentShader.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = (texture2D( normalMap, vNormalMapUv ).xyz + texture2D( normalMap, vNormalMapUv.yx * 2.7 ).xyz + texture2D( normalMap, vNormalMapUv * .31 ).xyz) * .6667 - 1.0;'); });
    mesh(plane(1400, 700, 0, -1.4, -oz - 355, 1400, 700), m); W.upd.push(t => nm.offset.set(t * .012, t * .02));
    const wl = []; for (let x = -160; x < 160; x += 2.4) wl.push(box(.14, 1, .14, x, .6, -oz - 4.6, '#e8e4da')); wl.push(box(320, .12, .2, 0, 1.12, -oz - 4.6, '#f1ede2'), box(320, .5, .4, 0, .1, -oz - 4.8, '#cfc6b4')); mesh(merge(wl), plainMat, true);
    const bt = []; for (const [x, z, s, r] of [[-34, -40, 1, .3], [26, -62, 1.3, -.4], [70, -46, 1, .9], [-85, -90, 1.6, 2]]) { const b = [box(9, 1.1, 2.6, 0, .4, 0, '#7a4a28'), box(9.6, .2, 2.8, 0, 1, 0, '#a06a3c'), box(2.4, 1.4, 1.9, -2.6, 1.7, 0, '#d9c7a4'), rod([.4, 1, 0], [.9, 8, 0], .09, '#5a3a20')]; const sl = new THREE.BufferGeometry(); sl.setAttribute('position', new THREE.Float32BufferAttribute([.9, 8.4, 0, -4, 2, .2, 4.6, 1.6, .2, .9, 8.4, 0, 4.6, 1.6, .2, -4, 2, .2], 3)); sl.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); sl.computeVertexNormals(); b.push(paint(sl, '#f3ead6')); const M = merge(b); M.scale(s, s, s); M.rotateY(r); M.translate(x, -1.3, -oz + z); bt.push(M); } mesh(merge(bt), plainMat, false);
  }

  // تفاصيل الشارع
  const inst = (geo, mat, list, cs = true) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((p, k) => { o.position.set(p.x, p.y ?? 0, p.z); o.rotation.set(p.tx || 0, p.r || 0, p.tz || 0); o.scale.setScalar(p.s || 1); o.updateMatrix(); m.setMatrixAt(k, o.matrix); if (p.c) m.setColorAt(k, tc.set(p.c)); }); m.castShadow = cs; m.receiveShadow = true; m.frustumCulled = false; g.add(m); own(m); return m; };
  const bol = once('bollard', () => merge([paint(new THREE.LatheGeometry([[.001, 1.0], [.06, .985], [.105, .93], [.115, .88], [.1, .83], [.075, .81], [.095, .79], [.095, .77], [.075, .75], [.075, .3], [.1, .28], [.1, .2], [.12, .18], [.12, -.14]].map(a => new THREE.Vector2(...a)), 18), '#17181a'), cyl(.079, .079, .06, 0, .67, 0, '#e8e8e4', 18)]));
  const bl = []; for (let x = -75; x <= 75; x += 2.6) for (const s of [1, -1]) bl.push({ x: x + (s > 0 ? 0 : 1.3), y: ky, z: s * (H + 1.05) }); inst(bol, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .35 })), bl); W.bol = bl;
  const lamp = once('lamp', () => { const c = '#1d2022'; const a = [cyl(.13, .17, .7, 0, .35, 0, c), cyl(.055, .085, 7.6, 0, 4.2, 0, c)]; for (const s of [1, -1]) a.push(rod([0, 7.7, 0], [0, 8.25, s * .8], .04, c), rod([0, 8.25, s * .8], [0, 8.2, s * 1.9], .035, c), box(.3, .1, .72, 0, 8.18, s * 2.1, c)); a.push(rod([0, 7.9, 0], [0, 8.6, 0], .03, c, .01)); return merge(a); });
  const heads = once('heads', () => merge([box(.24, .03, .6, 0, 8.12, 2.1, '#fff'), box(.24, .03, .6, 0, 8.12, -2.1, '#fff')]));
  const lp = []; for (let x = -132; x <= 132; x += 22) for (const s of [1, -1]) lp.push({ x: x + (s > 0 ? 6 : 11), y: ky, z: s * (H + 1.5) }); inst(lamp, plainMat, lp);
  inst(heads, own(new THREE.MeshBasicMaterial({ color: dark ? new THREE.Color(5, 3.9, 2.4) : '#dfe3e6' })), lp, false);
  if (dark) { const pool = [], sp = own(new THREE.SpriteMaterial({ map: T.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffc983', opacity: .5 })); for (const p of lp) { if (Math.abs(p.x) > 90) continue; for (const s of [1, -1]) { const h = new THREE.Sprite(sp); h.scale.setScalar(2.4); h.position.set(p.x, 8.25, p.z + s * 2.1); g.add(h); } const q = new THREE.PlaneGeometry(17, 15).rotateX(-Math.PI / 2); q.translate(p.x, .03, p.z - Math.sign(p.z) * 3.5); pool.push(q); }
    mesh(merge(pool), own(new THREE.MeshBasicMaterial({ map: T.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffb866', opacity: S.night ? .24 : .12 })), false, false).renderOrder = 1;
    for (const [x, z] of [[-9, H], [11, -H], [0, 0]]) { const l = new THREE.PointLight('#ffc988', S.night ? 95 : 40, 34, 1.7); l.position.set(x, 7.6, z); g.add(l); } }
  // سلال ومقاعد
  const fu = []; for (let x = -60; x <= 60; x += 15) for (const s of [1, -1]) { const z = s * (H + 6.2), X = x + rr(-2, 2); if (s < 0 && Math.abs(X) < 17) continue; if ((x / 15) % 2) { if (!LIB.props) fu.push(cyl(.24, .2, .8, X, ky + .5, z, '#23282a'), cyl(.27, .27, .05, X, ky + .92, z, '#30373a'), cyl(.05, .05, .2, X, ky + .1, z, '#1a1a1a')); } else { for (let k = 0; k < 4; k++) fu.push(box(1.7, .04, .1, X, ky + .46, z - .18 + k * .12, '#8a5c34')); for (let k = 0; k < 3; k++) fu.push(box(1.7, .1, .035, X, ky + .62 + k * .14, z + s * .26, '#8a5c34')); for (const e of [-.7, .7]) fu.push(box(.06, .46, .5, X + e, ky + .23, z, '#1f2224'), box(.06, .55, .05, X + e, ky + .7, z + s * .28, '#1f2224')); } } mesh(merge(fu), plainMat, true);

  // الأشجار
  if (S.tree) {
    const kind = S.tree === 'fewpalm' ? 'palm' : S.tree, realPalm = kind === 'palm' && LIB.palm, tr = realPalm ? once('treeReal', () => { let q; LIB.palm.scene.updateMatrixWorld(true); LIB.palm.scene.traverse(o => { if (o.isMesh) q = o; }); const ge = q.geometry.clone().applyMatrix4(q.matrixWorld), b = new THREE.Box3().setFromBufferAttribute(ge.attributes.position), k = 8.4 / (b.max.y - b.min.y); ge.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); ge.scale(k, k, k); return { leaves: ge, mat: new THREE.MeshStandardMaterial({ map: q.material.map, alphaTest: .42, side: THREE.DoubleSide, roughness: .75, envMapIntensity: .8 }) }; }) : kind === 'leaf' && TREE && IMG.leaf ? once('treePhoto' + quality, photoTree) : once('tree' + kind, { leaf: leafTree, palm: palmTree, pine: pineTree }[kind]), L = [];
    const put = (x, z, s = 1) => L.push({ x, y: .1, z, r: rr(0, 6.28), s: s * rr(.82, 1.25), c: kind === 'leaf' ? (IMG.leaf ? pick(['#fff', '#f2efd8', '#e6ecd2', '#dfe6c9', '#fbf3d6']) : pick(['#d8dcc4', '#c6cfae', '#b3c199', '#d2cda4', '#a9b98e'])) : kind === 'pine' && snow ? pick(['#e6f2f4', '#c8dcdc', '#f4fafa']) : pick(['#fff', '#e4ecd0', '#d6dcb8']) });
    const zb = S.ground === 'sea' ? [1] : [1, -1];
    if (S.tree === 'fewpalm') for (let k = 0; k < 12; k++) put(rr(-90, 90), pick([1, -1]) * (oz + rr(4, 40)), 1.1);
    else if (kind === 'palm') { for (let x = -110; x <= 110; x += 9) for (const s of [1, -1]) put(x + rr(-1, 1), s * (H + (s < 0 ? 7.6 : 7.2))); for (const s of zb) for (let k = 0; k < 12; k++) put(rr(-100, 100), s * (oz + rr(5, 16))); }
    else { const n = kind === 'pine' ? 150 : S.ground === 'pave' ? 0 : 74; for (let x = -115; x <= 115; x += S.ground === 'pave' ? 11 : 8) for (const s of [1, -1]) put(x + rr(-1.5, 1.5), s * (oz + rr(1.2, 2.6))); for (let k = 0; k < n * (Q ? 1 : .6); k++) put(rr(-130, 130), pick([1, -1]) * (oz + rr(5, kind === 'pine' ? 60 : 19))); }
    const lm = own(new THREE.MeshStandardMaterial({ map: kind === 'leaf' ? phT('leaf', true, false) || T.leaf() : T.frond(), vertexColors: true, alphaTest: .36, alphaToCoverage: Q > 1, side: THREE.DoubleSide, roughness: .8, envMapIntensity: .8, color: kind === 'pine' ? (snow ? '#dfe9ea' : '#a9c4ac') : '#fff' }));
    lm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
    inst(tr.leaves, tr.mat || lm, L); if (tr.trunk) inst(tr.trunk, kind === 'leaf' && IMG.bark && TREE ? std({ map: phT('bark', true), roughness: .95 }) : plainMat, L);
  }
  if (S.ground === 'grass' && Q) { const tf = once('tuftG', () => { const a = []; for (let k = 0; k < 3; k++) { const q = new THREE.PlaneGeometry(IMG.tuft ? .8 : .55, .4); if (IMG.tuft) { const u = q.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, (u.getX(j) + k % 2) / 2); } q.translate(0, .18, 0); q.rotateY(k * 1.05); const N = q.attributes.normal; for (let j = 0; j < 4; j++) N.setXYZ(j, 0, 1, 0); a.push(q); } return merge(a); }), L = []; for (let k = 0; k < (Q > 1 ? 5200 : 2600); k++) L.push({ x: rr(-34, 34), y: .1, z: (k % 4 ? -1 : 1) * (oz + Math.pow(R(), 1.6) * 13), r: rr(0, 6), s: rr(.45, .95) }); inst(tf, own(new THREE.MeshStandardMaterial({ map: phT('tuft', true, false) || T.tuft(), color: IMG.tuft ? '#d6dcc0' : '#8f9a78', alphaToCoverage: Q > 1, alphaTest: .4, side: THREE.DoubleSide, roughness: 1 })), L, false); }

  // المباني
  const fac = {}, far = [], near = []; let pl = far; const bayW = 3.5, flH = 3.25;
  const quad = (key, w, h, x, y, z, ry) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv, ou = (R() * 4 | 0) / 4, ov = (R() * 4 | 0) / 4; for (let k = 0; k < 4; k++) u.setXY(k, ou + u.getX(k) * w / (bayW * 4), ov + u.getY(k) * h / (flH * 4)); q.rotateY(ry); q.translate(x, y, z); (fac[key] ||= []).push(q.toNonIndexed()); };
  const bld = (key, w, h, d, x, z, y0 = 0, top = '#a8a298') => { const y = y0 + h / 2 + .1; if (z > 0) key += '|n'; quad(key, w, h, x, y, z + d / 2, 0); quad(key, w, h, x, y, z - d / 2, Math.PI); quad(key, d, h, x + w / 2, y, z, Math.PI / 2); quad(key, d, h, x - w / 2, y, z, -Math.PI / 2); pl.push(box(w + .3, .7, d + .3, x, y0 + h + .4, z, top));
    if (!Q || Math.abs(z) > oz + 80 || h < 6) return; const st = key.split('|')[0], s = -Math.sign(z), zf = z + s * d / 2, col = key.split('|')[1]; tc.set(col).multiplyScalar(1.08); const c2 = '#' + tc.getHexString(); tc.set(col).multiplyScalar(.72); const c3 = '#' + tc.getHexString();
    if (st === 'flat') { for (let e = 1; e * flH < h; e++) pl.push(box(w + .24, .16, .3, x, y0 + e * flH + .1, zf + s * .08, c2)); for (let b = 0; b <= w / bayW; b += 2) pl.push(box(.42, h, .3, x - w / 2 + b * bayW, y, zf + s * .1, c2)); pl.push(box(w + .9, .35, .9, x, y0 + h + .15, zf + s * .3, c3)); for (let e = 0; e < 4; e++) pl.push(box(1.3, .9, 1, x + rr(-w / 2.4, w / 2.4), y0 + h + 1.2, z + rr(-d / 3, d / 3), '#c9ccce')); }
    if (st === 'glass') { for (let b = 0; b <= w / bayW * 2; b++) pl.push(box(.1, h, b % 2 ? .22 : .5, x - w / 2 + b * bayW / 2, y, zf + s * .16, b % 2 ? '#c4ccd2' : c2)); for (let e = 4; e * flH < h; e += 4) pl.push(box(w + .3, .4, .5, x, y0 + e * flH + .1, zf + s * .14, c2)); pl.push(box(w * .7, 2.6, d * .7, x, y0 + h + 1.6, z, '#737d84')); for (const e of [-1, 1]) pl.push(box(.5, 3.4, d, x + e * (w / 2 - .25), y0 + h + 1.7, z, c2)); if (!y0) { pl.push(box(w + 1.4, .4, 4, x, 5.2, zf + s * 1.8, '#dfe3e6')); for (let b = 0; b < w / bayW; b++) pl.push(cyl(.22, .22, 5, x - w / 2 + (b + .5) * bayW, 2.6, zf + s * 3.4, '#e6e8ea')); } } };
  const walls = { apart: ['#e4d8c0', '#ddd0ba', '#e9e0d0', '#d5c7ae'], tower: ['#8b98a4', '#6f7f8d', '#a7a9a8'], old: ['#cfa873', '#c39a64', '#d8b684'], chalet: ['#b98d5e', '#a87b4d', '#d9cdb8'], ...(S.mark === 'katara' && { old: ['#ead9b8', '#e2cda4', '#f0e2c6'] }) };
  const ap = (x, z, front) => { const w = pick([5, 6, 7]) * bayW, f = S.mark === 'khor' ? pick([2, 2, 3]) : pick([5, 6, 7, 8]), h = f * flH, k = 'flat|' + pick(walls.apart), d = 14; bld(k, w, h, d, x, z); if (R() < .6) bld(k, bayW * 2, flH, 7, x + rr(-4, 4), z, h); for (let q = 0; q < 3; q++) pl.push(cyl(.7, .7, 1.4, x + rr(-w / 3, w / 3), h + 1.4, z + rr(-3, 3), '#e8e8e6')); const s = Math.sign(-z); if (front) for (let c = 0; c < w / bayW; c++) if (c % 3 !== 1) for (let e = 1; e < f; e++) { const bx = x - w / 2 + (c + .5) * bayW, by = e * flH + .12, bz = z + s * (d / 2 + .55); pl.push(box(2.9, .14, 1.15, bx, by, bz, '#d6cbb6'), box(2.9, .85, .09, bx, by + .45, bz + s * .54, pick(['#efe7d8', '#e6dcc8']))); } };
  if (S.build === 'apart') for (const s of [1, -1]) { for (let x = -160; x <= 160; x += 31) ap(x + rr(-3, 3), s * (oz + 46 + rr(0, 7)), Q > 0 || s < 0); for (let x = -170; x <= 170; x += 38) ap(x, s * (oz + 84 + rr(0, 8)), false); }
  if (S.build === 'tower') { const sea = false, row = (s, z0, st, hm, n) => { pl = s > 0 ? near : far; for (let x = -n; x <= n; x += st) { const w = pick([5, 6, 7]) * bayW, d = pick([5, 6]) * bayW, h = Math.round(rr(hm * .45, hm) / flH) * flH, X = x + rr(-3, 3), Z = s * (z0 + rr(0, 6) + d / 2); if (s < 0 && z0 < oz + 90 && Math.abs(X) < (S.mark === 'lusail' ? 88 : 66)) continue; const k = (R() < .78 ? 'glass|' : 'flat|') + pick(walls.tower); bld(k, w, h, d, X, Z, 0, '#5d666e'); const t = R(); if (t < .4) bld(k, w - bayW * 2, Math.round(h * .25 / flH) * flH, d - bayW * 2, X, Z, h, '#5d666e'); else if (t < .6) pl.push(rod([X, h, Z], [X, h + 16, Z], .35, '#aeb4b8', .05)); if (!sea || s > 0) for (let q = 0; q <= w / bayW; q++) pl.push(box(.4, 4.6, .4, X - w / 2 + q * bayW, 2.4, Z - s * (d / 2 + 2), '#c9c6be')), 0; if (!sea || s > 0) pl.push(box(w + 1, .4, 3, X, 4.8, Z - s * (d / 2 + 1.2), '#dcd8ce')); } };
    if (sea) { row(1, oz + 20, 30, 60, 165); R = mulberry(5); row(-1, oz + 230, 24, 150, 260); } else for (const s of [1, -1]) { row(s, oz + 9, 27, 70, 165); row(s, oz + 44, 34, 150, 190); } }
  if (S.build === 'old') for (const s of [1, -1]) { pl = s > 0 ? near : far; let x = -150; while (x < 150) { if (S.mark === 'katara' && s < 0 && Math.abs(x + 8) < 44) { x += 8; continue; } const n = pick([3, 4, 5]), w = n * bayW, f = pick([2, 2, 3]), h = f * flH, k = 'old|' + pick(walls.old), z = s * (oz + 8 + rr(0, 2)), X = x + w / 2; bld(k, w, h, 10.5, X, z, 0, '#b8935f'); for (let c = 0; c < w; c += 1.1) pl.push(box(.55, .55, .35, x + c + .5, h + .9, z - s * 5.3, '#c9a26a')); for (let c = 0; c < n; c++) for (const e of [1, 2]) if (e < f + 1) pl.push(rod([x + (c + .5) * bayW, e * flH - .1, z - s * 5], [x + (c + .5) * bayW, e * flH - .1, z - s * 5.9], .07, '#6b4524'));
        if (R() < .5) { const tx = X + rr(-3, 3), th = h + 6; bld(k, 3.5, 6.5, 3.5, tx, z, h - .1, '#b8935f'); for (const e of [-1, 0, 1]) pl.push(box(.45, 3.4, 3.7, tx + e * 1.05, th - 1.2, z, '#5a3b1e'), box(3.7, 3.4, .45, tx, th - 1.2, z + e * 1.05, '#5a3b1e')); }
        if (R() < .7) { const c = pick(['#a8322a', '#2b6b6a', '#d49a2c', '#3f5b93']); for (let q = 0; q < 6; q++) pl.push(beam4([x + 1.2 + q * .8, 2.9, z - s * 5.3], [x + 1.2 + q * .8, 2.25, z - s * 7.2], .8, .05, q % 2 ? '#efe3c8' : c)); for (let q = 0; q < 5; q++) pl.push(cyl(.32, .26, .5, x + 1.4 + q * .85, .4, z - s * 6.4, pick(['#c77b2a', '#a33a22', '#8f9c3a', '#d8b04a']))); }
        x += w + pick([.05, .05, 3.2]); } }
    // مئذنة وقبة
  const EV = { S, W, g, own, mesh, std, box, cyl, rod, bld, plain: a => (pl = far).push(...a), oz, H, ky, dark, inst, sea: S.ground === 'sea' }; landmarks(EV);
  if (S.mark === 'katara' || S.mark === 'khor') { const x = 30, z = -oz - 30; pl.push(cyl(2.2, 2.6, 16, x, 8, z, '#e3cda2', 20), cyl(3.2, 2.4, 1.2, x, 16.4, z, '#d4b987', 20), cyl(1.6, 1.8, 9, x, 21.4, z, '#e3cda2', 20), cyl(2.3, 1.7, .8, x, 26, z, '#d4b987', 20), paint(new THREE.SphereGeometry(1.7, 20, 14).scale(1, 1.25, 1).translate(x, 27.4, z), '#4d8b86'), rod([x, 29, z], [x, 31.4, z], .09, '#d6b04c'), paint(new THREE.SphereGeometry(8, 30, 18).scale(1, .95, 1).translate(x + 19, 9, z - 4), '#4d8b86'), box(20, 9, 18, x + 19, 4.5, z - 4, '#dcc598')); }
  if (S.build === 'chalet') for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const x = -110 + k * 42 + rr(-6, 6), z = s * (oz + rr(16, 26)), w = 10.5, h = flH * 2; bld('flat|' + pick(walls.chalet), w, h, 10.5, x, z, 0, '#8b6a48'); const r = new THREE.CylinderGeometry(.01, 8.4, 4.6, 4).rotateY(Math.PI / 4).translate(x, h + 2.8, z); pl.push(paint(r, '#f3f7fb'), box(1, 3, 1, x + 2.6, h + 3.4, z, '#6f5a4c')); }
  const lit = S.night ? 1.15 : S.dusk ? .75 : 0;
  for (const k in fac) { const [st, w, nr] = k.split('|'), PF = photoFacade(st, w), F = PF || T.facade(st, w), gl = st === 'glass' || PF && !/f01[89]/.test(PF.k), fm = std({ ...(PF && { color: tc.set('#fff').lerp(new THREE.Color(w), /f01[89]/.test(PF.k) ? .3 : 0).getHex() }),  map: F.map, normalMap: F.normalMap, roughnessMap: F.rm, metalnessMap: F.rm, roughness: 1, metalness: 1, envMapIntensity: gl ? 1.7 : 1.15, ...(lit && F.emissiveMap && { emissive: '#fff', emissiveMap: F.emissiveMap, emissiveIntensity: PF ? lit * .8 : lit }) }); if (!PF && Q) triMat(fm, .6); mesh(merge(fac[k]), fm, S.build !== '~' && !nr); }
  { const m = std({ vertexColors: true, roughness: .85 }); if (Q) triMat(m, .9, .16); if (far.length) mesh(merge(far), m, S.build !== '~'); if (near.length) mesh(merge(near), m, false); } pl = far;

  // تلال وكثبان بعيدة
  const ridge = (r, h, c, seed, far) => { const P = [], C = [], I = [], n = 200, rnd = noiseMap(256, 6, 6, seed), a = new THREE.Color(c), f = new THREE.Color(S.fog[0]); for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2, y = Math.max(0, (rnd[(k % n) + 256 * 9] - .3)) * h; for (const e of [0, .45, 1]) { P.push(Math.cos(t) * (r + (1 - e) * -40), -3 + y * e, Math.sin(t) * (r + (1 - e) * -40)); const q = a.clone().multiplyScalar(.8 + rnd[(k * 5 % 256) + 256 * 40] * .5 + e * .1).lerp(f, far); C.push(q.r, q.g, q.b); } } for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const q = k * 3 + j, b = q + 3; I.push(q, b, q + 1, b, b + 1, q + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); mesh(q, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, fog: false })), false, false); };
  if (S.hills) { ridge(560, snow ? 330 : 130, S.hills, 51, .5); ridge(430, snow ? 190 : 70, S.hills, 52, .35); }
  if (S.ground === 'sand') { const d = []; for (let k = 0; k < 26; k++) { const s = rr(9, 26), q = new THREE.SphereGeometry(1, 26, 12); q.scale(s * 1.8, s * rr(.13, .24), s); q.rotateY(rr(-.5, .5)); q.translate(rr(-130, 130), -.3, pick([1, -1]) * (oz + s * 1.1 + rr(4, 60))); const u = q.attributes.uv; for (let e = 0; e < u.count; e++) u.setXY(e, u.getX(e) * 9, u.getY(e) * 4); d.push(q); } mesh(merge(d), gm, true); }

  // حواجز أشغال على الجزيرة
  // مجسمات الشارع: حواجز وأقماع وسلال وموقف حافلات ولوحات
  const prop = (id, L, cs = true) => { let root; LIB.props.scene.traverse(o => { if (o.name === id) root = o; }); if (!root || !L.length) return; LIB.props.scene.updateMatrixWorld(true); const M = new THREE.Matrix4(), q = new THREE.Object3D(); root.traverse(o => { if (!o.isMesh) return; if (o.material.transparent) o.material.depthWrite = false; const m = new THREE.InstancedMesh(o.geometry, o.material, L.length); L.forEach((p, k) => { q.position.set(p.x, p.y ?? ky, p.z); q.rotation.set(0, p.r || 0, 0); q.updateMatrix(); m.setMatrixAt(k, M.multiplyMatrices(q.matrix, o.matrixWorld)); }); m.castShadow = cs; m.receiveShadow = true; m.frustumCulled = false; g.add(m); own(m); }); };
  if (LIB.props) {
    const bins = [], hyd = [], sg = []; for (let x = -60; x <= 60; x += 15) for (const s of [1, -1]) if ((x / 15) % 2) { const X = x + rr(-2, 2); if (!(s < 0 && Math.abs(X) < 17)) bins.push({ x: X, z: s * (H + 6), r: s > 0 ? Math.PI : 0 }); }
    for (const x of [-46, 27, 64]) for (const s of [1, -1]) hyd.push({ x: x * s, z: s * (H + 1.9), r: rr(0, 6) }); for (const x of [-52, -19, 34]) for (const s of [1, -1]) sg.push({ x: x * s, z: s * (H + 1.5), r: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
    prop('st-bin', bins); prop('st-hydrant', hyd); prop('st-no-waiting', sg); prop('old-soviet-bus-stop', [{ x: -27, z: H + 5.2, r: Math.PI / 2 }, { x: 29, z: -H - 5.2, r: -Math.PI / 2 }]);
    if (S.works) { const rb = [], cn = [], br = []; for (const [x, w] of (S.zebra ? [[-13, 9], [3.5, 11]] : [[-13, 9], [3.5, 11], [21, 8]])) { const n = Math.round(w / 1.14); for (const z of [MED / 2 - .42, -MED / 2 + .42]) for (let q = 0; q < n; q++) rb.push({ x: x - w / 2 + (q + .5) * w / n, z, r: (z > 0 ? 0 : Math.PI) + rr(-.05, .05) }); W.obst.push({ x, z: 0, w: w / 2, d: MED / 2 - .1 }); for (const e of [-1, 1]) br.push({ x: x + e * (w / 2 + .6), z: rr(-.3, .3), r: rr(0, 6) }); }
      for (const s of [1, -1]) for (let q = 0; q < 6; q++) cn.push({ x: s + q * 7.3 - 20, z: pick([.9, -.9]), r: rr(0, 6) }); prop('st-red-barrier', rb); prop('st-cone', cn); prop('br-11', br); }
  } else if (S.works) { const b = []; for (const [x, w] of (S.zebra ? [[-13, 9], [3.5, 11]] : [[-13, 9], [3.5, 11], [21, 8]])) { for (const z of [MED / 2 - .3, -MED / 2 + .3]) { for (let q = 0; q < w; q++) b.push(box(1, .24, .07, x - w / 2 + q + .5, 1.02, z, q % 2 ? '#e8e6e0' : '#d3331f'), box(1, .24, .07, x - w / 2 + q + .5, .66, z, q % 2 ? '#d3331f' : '#e8e6e0')); for (let q = 0; q <= w; q += 2) b.push(box(.08, 1, .08, x - w / 2 + q, .66, z, '#ececec'), box(.5, .06, .6, x - w / 2 + q, .2, z, '#33363a')); } W.obst.push({ x, z: 0, w: w / 2, d: MED / 2 - .2 }); b.push(paint(new THREE.SphereGeometry(1, 16, 8).scale(1.7, .6, .7).translate(x, .2, 0), '#94795a')); }
    for (const s of [1, -1]) for (let q = 0; q < 6; q++) { const x = s * 1 + q * 7.3 - 20, z = pick([.9, -.9]); b.push(cyl(.02, .16, .62, x, .5, z, '#e5561b'), cyl(.075, .115, .14, x, .52, z, '#f3f3f0'), box(.38, .04, .38, x, .18, z, '#2b2b2b')); } mesh(merge(b), plainMat, true); }

  // الطقس
  const wx = S.weather; if (wx) {
    const rain = wx === 'rain', n = (rain ? 2600 : 3200) * (Q ? 1 : .5) | 0, P = new Float32Array((rain ? 2 : 1) * n * 3), E = new Float32Array((rain ? 2 : 1) * n); for (let k = 0; k < n; k++) { const x = R(), y = R(), z = R(); if (rain) { P.set([x, y, z, x, y, z], k * 6); E[k * 2 + 1] = 1; } else P.set([x, y, z], k * 3); }
    const q = own(new THREE.BufferGeometry()); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('e', new THREE.BufferAttribute(E, 1));
    const u = { t: { value: 0 }, c: { value: new THREE.Vector3() }, v: { value: new THREE.Vector3(...(rain ? [1.6, -15, .8] : wx === 'snow' ? [.7, -1.5, .3] : [11, -.6, 1.5])) }, col: { value: new THREE.Color(rain ? (S.night ? '#8794ab' : '#b8c4ce') : wx === 'snow' ? '#ffffff' : '#e9c48c') }, px: { value: 1 } };
    const m = own(new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute float e;uniform float t,px;uniform vec3 c,v;varying float a;void main(){vec3 B=vec3(34.,17.,34.);vec3 p=position*B+v*t*(.8+position.x*.4)${wx === 'snow' ? '+vec3(sin(t+position.y*40.),0.,cos(t*.8+position.x*40.))*.5' : ''};p=mod(p-c+B*.5,B)-B*.5+c;p-=v*e*.035;vec4 q=modelViewMatrix*vec4(p,1.);a=smoothstep(17.,6.,-q.z)*smoothstep(.3,1.5,-q.z);gl_Position=projectionMatrix*q;gl_PointSize=px*${wx === 'snow' ? '46.' : '15.'}*(.5+position.z)/max(.6,-q.z);}`, fragmentShader: `uniform vec3 col;varying float a;void main(){${rain ? 'gl_FragColor=vec4(col,a*.42);' : 'float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(col,a*smoothstep(.5,.1,d)*' + (wx === 'snow' ? '.92' : '.5') + ');'}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    const o = rain ? new THREE.LineSegments(q, m) : new THREE.Points(q, m); o.frustumCulled = false; o.renderOrder = 9; g.add(o); W.upd.push(t => { u.t.value = t; u.c.value.copy(cam.position); u.px.value = innerHeight / 800 * renderer.getPixelRatio(); });
  }
  if (S.storm) { let nx = 3; W.upd.push((t, dt) => { if (t > nx) { W.fl = 1; nx = t + rr(5, 12); snd.thunder(rr(.4, 1.6)); } W.fl = Math.max(0, (W.fl || 0) - dt * 2.4); const f = W.fl > .75 || (W.fl < .55 && W.fl > .3) ? W.fl : W.fl * .25; sun.intensity = W.sunI + f * 5; scene.environmentIntensity = W.envI + f * 2; scene.backgroundIntensity = 1 + f * 7; }); }

  // المركبات
  W.cars = []; const types = ['sedan', 'sedan', 'saloon', 'saloon', 'suv', 'suv', 'suv', 'hatch', 'mpv', 'jeep', 'wagon', 'taxi', 'sport', 'van', 'bus', 'box', 'hilux', 'hilux', 'hilux', 'gclass', 'gclass', ...(S.bikes ? ['bike', 'bike', 'bike', 'bike'] : []), ...(S.trucks ? ['box', 'box', 'bus', 'pickup', 'box'] : [])]; let bag = [];
  const nextT = () => { if (!bag.length) bag = types.slice().sort(() => R() - .5); return bag.pop(); };
  W.span = 125; W.lanes.forEach((ln, li) => { ln.id = li; let x = -W.span + rr(0, 20); const f = 1.12 - .16 * (Math.abs(ln.z) - MED / 2) / (S.lanes * LANE); while (x < W.span - S.gap[0] * .7) { const c = makeCar(nextT(), dark); c.lane = ln; c.x = x; c.z = ln.z; c.v0 = S.speed * f * rr(.88, 1.14) * (c.type === 'bike' ? 1.2 : c.L > 6 ? .9 : 1); c.v = c.v0; c.tch = rr(3, 12); c.g.rotation.y = ln.dir > 0 ? 0 : Math.PI; g.add(c.g); if (S.wet) { c.sp = [0, 1].map(e => { const m = new THREE.Sprite(MAT.spray); m.position.set(-c.L / 2 - .7 - e * 1.5, .42 + e * .14, 0); c.g.add(m); return m; }); } W.cars.push(c); x += rr(...S.gap) * (Q ? 1 : 1.12) + c.L; } });
  // سيارة معطلة على الرصيف البعيد كتفصيلة
  const c = makeCar('hatch', false); c.g.position.set(27, ky, -H - 2.6); c.g.rotation.y = .06; g.add(c.g); W.parked = c;
  MAT.halo.opacity = S.night ? .55 : .42; MAT.tail.opacity = S.night ? .6 : .45; MAT.beam.opacity = S.wet ? .5 : .4; MAT.blob.opacity = S.night || S.sky[2] > .7 ? .75 : .45;

  streetEvents(EV);
  // اللافتات
  W.signs = []; W.ss = 1 + (S.lanes - 2) * .14; scene.add(g);
  W.setSigns = n => { W.signs.forEach(s => { g.remove(s.g); s.t.dispose(); s.m.dispose(); }); W.signs = Array.from({ length: n }, (_, k) => { const s = new Sign(S.night); s.g.scale.setScalar(W.ss); s.g.position.set((k - (n - 1) / 2) * 8.4 * W.ss, ky, -H - 5.4); g.add(s.g); return s; }); };
  W.setSigns(3);
  // آثار احتكاك الإطارات عند الفرملة
  { const q = merge([-1, 1].map(e => plane(5.5, .2, 0, .011, e * .72))), pool = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(q, own(new THREE.MeshBasicMaterial({ color: '#0a0a0b', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))); m.renderOrder = 1; g.add(m); return m; }); own(q); let n = 0; W.skid = c => { const m = pool[n++ % 8]; m.position.set(c.x + c.lane.dir * 2.4, 0, c.z); m.material.opacity = .6; }; W.upd.push((t, dt) => pool.forEach(m => m.material.opacity = Math.max(0, m.material.opacity - dt * .05))); }
  // مشاة على الرصيفين
  W.peds = []; W.addPeds = () => { if (W.peds.length || !Q) return; const ids = HEROES.filter(h => h.id && LIB[h.id] && h.id !== hero().id).map(h => h.id), n = Q > 1 ? 10 : 5; if (ids.length < 3) return; for (let k = 0; k < n; k++) { const p = makePerson(ids[k % ids.length]); p.s = k % 3 ? -1 : 1; p.x = -34 + k * (Q > 1 ? 7.4 : 14) + Math.random() * 4; p.d = k % 2 ? 1 : -1; p.v = 1.2 + Math.random() * .4; p.g.position.set(p.x, ky, p.s > 0 ? H + 5.4 + (k % 2) * .8 : -H - 2.3 - (k % 2) * .7); p.g.rotation.y = p.d * Math.PI / 2; g.add(p.g); W.peds.push(p); } };
  W.upd.push((t, dt) => { for (const p of W.peds) { if (p.sh > 0) p.sh -= dt; else p.x += p.d * p.v * dt; if (Math.abs(p.x) > 44) p.d = -Math.sign(p.x); const y = p.sh > 0 ? (p.s > 0 ? Math.PI : 0) : p.d * Math.PI / 2; p.g.rotation.y += (y - p.g.rotation.y) * Math.min(1, dt * 3); p.g.position.x = p.x; const f = Math.abs(p.x - cam.position.x) < 45; p.g.visible = f; if (f) p.tick(dt, p.sh > 0 ? 0 : p.v, p.sh > 0 ? 1 : 0); } });
  W.addPeds();
  W.dispose = () => { scene.remove(g); for (const o of W.own) o.dispose?.(); W.signs.forEach(s => { s.t.dispose(); s.m.dispose(); });
    // تفريغ خامات هذا المكان حتى لا تمتلئ ذاكرة الهاتف
    for (const k in cache) if (/^(fc|pv|gr)/.test(k)) { for (const t of Object.values(cache[k])) t.dispose?.(); delete cache[k]; } else if (/^ph(?!plas|asphalt|red|leaf|bark|tuft)/.test(k) && !keepT.has(k.slice(2))) { cache[k].dispose(); delete cache[k]; delete IMG[k.slice(2)]; } g.traverse(freeSkin); };
  return W;
}

function tickTraffic(W, dt0, player) { const dt = dt0 * (W.slow > 0 ? .32 : 1); if (W.slow > 0) W.slow -= dt0;
  const S = W.S, by = W.lanes.map(() => []); for (const c of W.cars) by[c.lane.id].push(c);
  for (const L of by) { if (!L.length) continue; const d = L[0].lane.dir; L.sort((a, b) => (a.x - b.x) * d);
    L.forEach((c, i) => { const n = L[(i + 1) % L.length]; let gap = (n.x - c.x) * d; if (i === L.length - 1) gap += W.span * 2; gap -= (n.L + c.L) / 2; if (L.length < 2) gap = 99;
      let tv = c.v0; if (c.amb && gap < 42 && n.lane === c.lane && !n.amb) { const t = W.lanes.find(l => l.dir === d && l !== n.lane && Math.abs(l.z - n.lane.z) < LANE * 1.2); if (t && by[t.id].every(q => Math.abs(q.x - n.x) > 7)) n.lane = t; }
      if (W.zeb && W.zeb.state !== 'g' && !c.amb) { const ds = (W.zeb.x - d * 3.7 - c.x) * d - c.L / 2; if (ds > -.4 && ds < 55 && (ds > c.v * c.v / 17 || c.v < 4)) tv = Math.min(tv, Math.sqrt(Math.max(0, 9 * (ds - .5)))); }
      if (W.camels) for (const k of W.camels) if (Math.abs(k.z - c.z) < c.W / 2 + 2.3) { const ds = (k.x - c.x) * d - c.L / 2 - 2.6; if (ds > -1 && ds < 55) tv = Math.min(tv, Math.sqrt(Math.max(0, 9 * ds))); }
      if (gap < 14) tv = Math.min(tv, n.v * clamp((gap - 2.5) / 8, 0, 1.02)); c.brk = null;
      if (player && Math.abs(player.z - c.z) < c.W / 2 + .7) { const pd = (player.x - c.x) * d - c.L / 2; if (pd > 0 && pd < 30) { c.brk = pd; const k = player.brake; if (k) tv = Math.min(tv, c.v0 * clamp((pd + 6) / 30, 1 - k, 1)); if (pd < 22 && !(c.hk > 0)) { c.hk = 3.2 + Math.random() * 2; snd.horn(c); if (Math.random() < .55) shout(c); } } }
      if (c.brk !== null && c.brk < 24 && c.v > 6.5 && tv < c.v * .86 && !(c.sk > time)) { c.sk = time + 4; snd.brake(c); W.skid(c); } c.hk -= dt; const v1 = c.v; c.v += clamp(tv - c.v, -9 * dt, 4 * dt); c.dec = lerp(c.dec || 0, (v1 - c.v) / Math.max(dt, 1e-4), .25);
      if (S.change && (c.tch -= dt) < 0) { c.tch = rr(4, 12); const o = W.lanes.filter(l => l.dir === d && Math.abs(l.z - c.lane.z) < LANE * 1.2 && l !== c.lane), t = o[Math.random() * o.length | 0]; if (t && by[t.id].every(q => Math.abs(q.x - c.x) > 15) && !(player && Math.abs(player.x - c.x) < 45)) c.lane = t; }
    }); }
  const near = quality > 1 ? 30 : quality ? 19 : 10; W.parked.hi.visible = !(W.parked.lo.visible = W.parked.g.position.distanceTo(cam.position) > near);
  for (const c of W.cars) { const d = c.lane.dir; c.x += c.v * d * dt; if (c.x * d > W.span) c.x -= d * W.span * 2; const dz = c.lane.z - c.z; c.z += clamp(dz, -1.7 * dt, 1.7 * dt); c.g.position.set(c.x, 0, c.z); const yw = Math.abs(dz) > .05 ? clamp(dz * .1, -.07, .07) : 0; c.g.rotation.y = d > 0 ? -yw : Math.PI + yw; if (c.type === 'bike') c.g.rotation.x = yw * 3 * d; const ax = c.x - cam.position.x, az = c.z - cam.position.z; c.hi.visible = ax * ax + az * az < near * near; c.lo.visible = !c.hi.visible; c.g.visible = !(tp() && mode !== 'menu' && Math.abs(ax) < c.L / 2 + .9 && Math.abs(az) < c.W / 2 + .9 && cam.position.y < c.H + .35); c.bl.visible = c.dec > .9 || c.v < .6; if (c.sp) for (const [e, m] of c.sp.entries()) { const k = clamp((c.v - 5) / 9, 0, 1); m.visible = k > .05; m.scale.set((2.2 + e * 1.1) * (.9 + Math.random() * .2), (1 + e * .35) * k * (.85 + Math.random() * .3), 1); } if (c.hi.visible) for (const w of c.wheels) w.rotation.z -= c.v * dt / w.userData.r; }
}
