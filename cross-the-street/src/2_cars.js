// ===== تحميل المجسمات الحقيقية: سيارات ودراجة ويد وشخصيات =====
const LIB = {}, CAR_IDS = ['sedan', 'saloon', 'suv', 'hatch', 'mini', 'mpv', 'jeep', 'pickup', 'wagon', 'taxi', 'sport', 'van', 'bus', 'box', 'bike', 'hilux', 'gclass'];
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
const LOWMEM = () => touch || (navigator.deviceMemory || 8) <= 4;
// تصغير الخامات حسب الجهاز، وتحرير نسختها من الذاكرة بعد رفعها إلى بطاقة الرسوم
async function slim(lib, car) {
  const low = LOWMEM(), seen = new Set(), all = new Set(), refs = new Map(), jobs = []; lib.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) { const t = m[k]; if (!t?.isTexture) continue; if (!all.has(t)) { all.add(t); const so = t.source; refs.set(so, (refs.get(so) || 0) + 1); t.onUpdate = () => { t.onUpdate = null; refs.set(so, refs.get(so) - 1); if (!refs.get(so)) so.data?.close?.(); }; } if (seen.has(t.source)) continue; seen.add(t.source); const lim = k === 'map' ? (low ? 512 : 1024) : car ? 512 : low ? 256 : 512, im = t.source.data; if (!im || !im.close || Math.max(im.width, im.height) <= lim) continue; const s = lim / Math.max(im.width, im.height); jobs.push(createImageBitmap(im, { resizeWidth: Math.round(im.width * s), resizeHeight: Math.round(im.height * s), resizeQuality: 'medium', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(b => { t.source.data = b; im.close(); }).catch(() => { })); } });
  await Promise.all(jobs); return lib;
}
async function loadLib(id) {
  if (LIB[id]) return LIB[id];
  const r = await fetch(`a/${id}.json`); if (!r.ok) throw new Error(id); const s = atob((await r.json())[0].glb), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return LIB[id] = await slim(await gl.parseAsync(b.buffer, ''), CAR_IDS.includes(id));
}
async function loadMany(ids, step) { let n = 0; const q = ids.slice(), run = async () => { while (q.length) { const id = q.shift(); try { await loadLib(id); } catch { try { await loadLib(id); } catch (e) { console.warn('asset', id, e); } } step?.(++n / ids.length); } }; await Promise.all([run(), run(), run(), run()]); }

const PAINTS = ['#eceeee', '#eceeee', '#e3e5e6', '#0e0f11', '#0e0f11', '#8f959a', '#4a4f55', '#7a0c12', '#b3121a', '#12305f', '#1f6fa8', '#1d3b2c', '#a48d68', '#5d4632'];
const FIXED = { hilux: ['#eceeee', '#eceeee', '#eceeee', '#8f959a', '#0e0f11', '#a48d68'], gclass: ['#0e0f11', '#0e0f11', '#eceeee', '#4a4f55', '#39492c'], taxi: ['#f5b400'], bus: ['#0d7a86', '#b3121a', '#1d4f8c'], box: ['#eceeee', '#eceeee', '#1d4f8c', '#b3121a'], van: ['#eceeee', '#4a4f55', '#12305f', '#7a0c12'], sport: ['#b3121a', '#0f6fc0', '#e0a80c', '#0e0f11', '#eceeee'], jeep: ['#39492c', '#a48d68', '#b3121a', '#8f959a', '#eceeee'], bike: ['#b3121a', '#12305f', '#0e0f11'] };
const MAT = {};
function carMats(hi) {
  MAT.hi = hi; MAT.car = {};
  MAT.glass = new THREE.MeshStandardMaterial({ color: '#06090b', roughness: .035, metalness: .35, envMapIntensity: 1.7, transparent: true, opacity: .86 });
  MAT.glassS = new THREE.MeshStandardMaterial({ color: '#10181d', roughness: .035, metalness: .75, envMapIntensity: 1.35 });
  MAT.beam = new THREE.MeshBasicMaterial({ map: T.beam(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#fff0cf', opacity: .5 });
  MAT.halo = new THREE.SpriteMaterial({ map: T.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.6, 1.5, 1.3), opacity: .8 });
  MAT.tail = new THREE.SpriteMaterial({ map: T.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.7, .08, .04), opacity: .8 });
  MAT.spray = new THREE.SpriteMaterial({ map: T.glow(), transparent: true, depthWrite: false, color: '#c4ced6', opacity: .34 });
  MAT.core = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.8, 4.3) }); MAT.red = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .1, .06) });
  MAT.blob = new THREE.MeshBasicMaterial({ map: T.shadow(), transparent: true, depthWrite: false, opacity: .6, polygonOffset: true, polygonOffsetFactor: -4 });
}
// مادة واحدة لكل سيارة: القناة الحمراء في خريطة الخشونة تحدد أين يقع الطلاء
function carMat(id, col) {
  return MAT.car[id + col] ||= (() => {
    let src; LIB[id].scene.traverse(o => { if (o.isMesh && o.material.name === 'car') src = o.material; }); src.map.anisotropy = 8;
    const p = { map: src.map, roughnessMap: src.roughnessMap, metalnessMap: src.metalnessMap, roughness: 1, metalness: 1, envMapIntensity: 1.15, side: src.side };
    const m = MAT.hi ? new THREE.MeshPhysicalMaterial({ ...p, clearcoat: 1, clearcoatMap: src.roughnessMap, clearcoatRoughness: .04 }) : new THREE.MeshStandardMaterial(p), c = new THREE.Color(col);
    m.onBeforeCompile = s => { s.uniforms.paintC = { value: c }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 paintC;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat pk=texture2D(roughnessMap,vRoughnessMapUv).r;diffuseColor.rgb*=mix(vec3(1.),paintC*1.28,pk);' + (MAT.hi ? '' : 'roughnessFactor=mix(roughnessFactor,.2,pk);')); };
    m.customProgramCacheKey = () => 'carpaint' + MAT.hi; return m;
  })();
}
const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), beamGeo = new THREE.PlaneGeometry(13, 5).rotateX(-Math.PI / 2).translate(6.5, 0, 0), coreGeo = new THREE.SphereGeometry(.07, 10, 8);
const REAR_GLASS = new Set(['hatch', 'mini', 'mpv', 'jeep', 'pickup', 'wagon']);
function makeCar(type, night, col) {
  if (!LIB[type]) type = CAR_IDS.find(k => LIB[k] && k !== 'bus' && k !== 'box') || 'sedan';
  const src = LIB[type].scene, ud = src.userData, [L, H, Wd] = ud.size, g = new THREE.Group(), hi = new THREE.Group(), lo = new THREE.Group(), wheels = [];
  const cm = carMat(type, col || pick(FIXED[type] || PAINTS)), gm = REAR_GLASS.has(type) ? MAT.glassS : MAT.glass; src.updateMatrixWorld(true);
  const parts = []; src.traverse(o => o.isMesh && parts.push(o));
  for (const o of parts) {
    const n = o.parent && /^(hi|glass|lo|loglass|wheel\d)$/.test(o.name) ? o.name : (o.name || o.parent.name), m = new THREE.Mesh(o.geometry, o.material.name === 'glass' ? gm : cm); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.castShadow = true; m.receiveShadow = o.material.name !== 'glass';
    if (/^wheel/.test(n)) { const w = ud.wheels[+n.match(/\d+/)[0] - 1], pv = new THREE.Group(); pv.position.set(w[0], w[1], 0); m.matrix.premultiply(new THREE.Matrix4().makeTranslation(-w[0], -w[1], 0)); pv.add(m); pv.userData.r = w[2]; wheels.push(pv); hi.add(pv); }
    else (/^lo/.test(n) ? lo : hi).add(m);
  }
  if (type === 'bike' && LIB.rider) LIB.rider.scene.traverse(o => { if (o.isMesh) { const m = o.clone(); m.castShadow = true; o.updateWorldMatrix(true, false); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); g.add(m); } });
  g.add(hi, lo); hi.visible = false;
  const W = type === 'bike' ? .8 : Math.min(Wd * .9, 2.45), b = new THREE.Mesh(blobGeo, MAT.blob); b.scale.set(L * 1.16, 1, W * 1.45); b.position.y = .012; b.renderOrder = 2; g.add(b);
  if (night) {
    const m = new THREE.Mesh(beamGeo, MAT.beam); m.position.set(L / 2, .03, 0); m.renderOrder = 3; g.add(m); const y = type === 'bike' ? .98 : H > 2.5 ? .82 : H * .46, sd = type === 'bike' ? [0] : [1, -1];
    for (const s of sd) { const z = s * W * .37, fx = type === 'bike' ? .62 : L / 2 - .1, h = new THREE.Sprite(MAT.halo); h.scale.setScalar(1.25); h.position.set(fx + .16, y, z); const k = new THREE.Mesh(coreGeo, MAT.core); k.scale.set(.6, .8, 1.5); k.position.set(fx, y, z); const t = new THREE.Sprite(MAT.tail); t.scale.setScalar(.75); t.position.set(-L / 2 - .08, y + .08, z * 1.08); const r = new THREE.Mesh(coreGeo, MAT.red); r.scale.set(.4, .7, 1.5); r.position.set(-L / 2 + .06, y + .08, z * 1.08); g.add(h, k, t, r); }
  }
  // أضواء الفرامل
  const bl = new THREE.Group(); { const y = type === 'bike' ? 1.0 : H > 2.5 ? 1.0 : H * .56, sd = type === 'bike' ? [0] : [1, -1]; for (const s of sd) { const z = s * W * .4, t = new THREE.Sprite(MAT.tail); t.scale.setScalar(night ? 1.5 : .95); t.position.set(-L / 2 - .1, y, z); const r = new THREE.Mesh(coreGeo, MAT.red); r.scale.set(.4, .75, 2.1); r.position.set(-L / 2 + .02, y, z); bl.add(t, r); } } bl.visible = false; g.add(bl);
  return { g, hi, lo, bl, wheels, L: L - .1, W, H: type === 'bike' ? 1.8 : H, type };
}

// ===== الشخصيات =====
const THOBE = [['#ffffff', 'أبيض'], ['#e9dcc0', 'بيج'], ['#8b949c', 'رمادي'], ['#33435c', 'كحلي'], ['#6b5844', 'بني']], isThobe = id => /thobe/.test(id);
const HEROES = [{ id: '', n: 'بدون شخصية', sl: '#23497a', skin: '#ffffff' }, { id: 'g_khaleeji', n: 'بو سعود', sl: '#f4f5f8', skin: '#ecd2bd' }, { id: 'g_qatari', n: 'راشد', sl: '#f4f4f0', skin: '#ecd2bd' }, { id: 'g_izar', n: 'صاحب الإزار', sl: '#e8d9b0', skin: '#d6a987' }, { id: 'g_jacket', n: 'فهد', sl: '#16181c', skin: '#ffe9da' }, { id: 'g_adv', n: 'المغامر', sl: '#a02a2c', skin: '#c99c7c' }, { id: 'g_suit', n: 'المدير', sl: '#223258', skin: '#f3d9c6' }, { id: 'g_glasses', n: 'ياسر', sl: '#3a4656', skin: '#ffe9da' }, { id: 'g_doctor', n: 'الطبيب', sl: '#eef0ee', skin: '#ffeadc' }, { id: 'g_worker', n: 'العامل', sl: '#33265c', skin: '#c99c7c' }, { id: 'g_sheikh', n: 'الشيخ إبراهيم', sl: '#f1f1ec', skin: '#ecd2bd' }, { id: 'p_thobe', n: 'أبو ناصر', sl: '#f1f1ec', skin: '#e8cdb8' }, { id: 'p_abaya', n: 'أم ناصر', sl: '#121214', skin: '#fff3ea' }, { id: 'p_thobe2', n: 'خالد', sl: '#f1f1ec', skin: '#ead0bc' }, { id: 'p_hijab', n: 'مريم', sl: '#8d7c3f', skin: '#fff3ea' }, { id: 'p_youth', n: 'سالم', sl: '#a3242c', skin: '#ffe9da' }, { id: 'p_shirt', n: 'يوسف', sl: '#9fc0dc', skin: '#fff0e4' }, { id: 'p_hamad', n: 'الأستاذ حمد', sl: '#f3f4f5', skin: '#f3d9c6' }];
const freeSkin = o => { if (o.isInstancedMesh) o.dispose(); o.skeleton?.dispose(); if (o.userData.own) o.material.dispose(); };
function dressThobe(o, tint, white) { o.traverse(m => { if (!m.isMesh) return; const k = m.material.name; if (!/_body$|keffiyeh/.test(k)) return; m.material = m.material.clone(); m.userData.own = 1; const t = { value: new THREE.Color(tint) }, w = { value: white ? 1 : 0 }, kf = /keffiyeh/.test(k); m.material.onBeforeCompile = s => { s.uniforms.tn = t; s.uniforms.wh = w; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tn;uniform float wh;').replace('#include <map_fragment>', '#include <map_fragment>\n{vec3 c=diffuseColor.rgb;float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b));' + (kf ? 'diffuseColor.rgb=mix(c,vec3(pow(a,.6))*vec3(.98,.98,1.),wh*smoothstep(.02,.1,a));' : 'float q=smoothstep(.42,.2,(a-b)/(a+.001))*smoothstep(.06,.2,a);diffuseColor.rgb=c*mix(vec3(1.),tn,q);') + '}'); }; m.material.customProgramCacheKey = () => 'th' + kf; }); }
function makePerson(id, tint, white) {
  const src = LIB[id]; if (!src) return null; const o = cloneSkin(src.scene), g = new THREE.Group(); g.add(o);
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (m.material.transparent) { m.material.transparent = false; m.material.alphaTest = .45; m.material.depthWrite = true; } m.material.envMapIntensity = .8; if (m.material.map) m.material.map.anisotropy = 8; } });
  if (isThobe(id)) dressThobe(o, tint || pick(THOBE)[0], white ?? Math.random() < .45); const mx = new THREE.AnimationMixer(o), a = {}; for (const c of src.animations) { a[c.name] = mx.clipAction(c); a[c.name].play(); a[c.name].setEffectiveWeight(c.name === 'idle' ? 1 : 0); } a.idle?.setLoop(THREE.LoopPingPong, Infinity);
  const w = { idle: 1, walk: 0, run: 0, cheer: 0 };
  return { g, o, id, start() { if (a.cheer) a.cheer.time = 1.2; }, tick(dt, sp, cheer = 0) { const t = cheer ? { idle: 0, walk: 0, run: 0, cheer: 1 } : { idle: 1 - sstep(.1, .8, sp), run: sstep(2.7, 4.2, sp), cheer: 0 }; if (!cheer) t.walk = 1 - t.idle - t.run; let s = 0; for (const k in w) { w[k] += (t[k] - w[k]) * Math.min(1, dt * 9); s += w[k]; } for (const k in w) a[k]?.setEffectiveWeight(w[k] / s); if (a.walk) a.walk.timeScale = clamp(sp / 1.6, .6, 1.75); if (a.run) a.run.timeScale = id[0] === 'g' ? clamp(sp / 2.9, .7, 2) : clamp(sp / 3.7, .7, 1.7); mx.update(dt); } };
}
