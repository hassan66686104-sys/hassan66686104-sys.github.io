// ===== الواجهة وبنك الأسئلة =====
const SAMPLE = [
  ['ما العضية المسؤولة عن إنتاج الطاقة في الخلية؟', 'الميتوكوندريا', ['النواة', 'الريبوسوم'], 'تُنتج الميتوكوندريا جزيئات ATP التي تستخدمها الخلية مصدراً للطاقة.'],
  ['من العالم الذي وضع قوانين الحركة الثلاثة؟', 'نيوتن', ['أينشتاين', 'غاليليو'], 'نشرها إسحاق نيوتن سنة ١٦٨٧.'],
  ['ما أكبر كوكب في المجموعة الشمسية؟', 'المشتري', ['زحل', 'الأرض'], 'كتلته أكبر من كتلة بقية الكواكب مجتمعة.'],
  ['ما الغاز الذي تمتصه النباتات في البناء الضوئي؟', 'ثاني أكسيد الكربون', ['الأكسجين', 'النيتروجين'], 'تستخدمه مع الماء والضوء لصنع الغلوكوز.'],
  ['كم ناتج ٧ × ٨؟', '٥٦', ['٥٤', '٦٣'], ''],
  ['ما الرمز الكيميائي للذهب؟', 'Au', ['Ag', 'Fe'], 'من الاسم اللاتيني Aurum.'],
  ['ما وحدة قياس القوة؟', 'النيوتن', ['الجول', 'الواط'], ''],
  ['ما الجهاز الذي يضخ الدم في الجسم؟', 'القلب', ['الرئتان', 'الكبد'], ''],
  ['ما أكبر محيط في العالم؟', 'الهادئ', ['الأطلسي', 'الهندي'], ''],
  ['ما جمع كلمة «كتاب»؟', 'كُتُب', ['كاتبون', 'مكاتب'], ''],
  ['كم عدد أضلاع الشكل السداسي؟', '٦', ['٥', '٨'], ''],
  ['ما الكوكب المعروف بالكوكب الأحمر؟', 'المريخ', ['الزهرة', 'عطارد'], 'لونه من أكسيد الحديد على سطحه.'],
  ['ما ناتج ١٥٪ من ٢٠٠؟', '٣٠', ['١٥', '٤٥'], ''],
  ['ما الصيغة الكيميائية للماء؟', 'H₂O', ['CO₂', 'O₂'], ''],
  ['أي خلايا الدم تدافع عن الجسم؟', 'البيضاء', ['الحمراء', 'الصفائح'], ''],
  ['ما عاصمة دولة قطر؟', 'الدوحة', ['المنامة', 'مسقط'], ''],
  ['ما قيمة س إذا كان ٢س + ٤ = ١٢؟', '٤', ['٦', '٨'], 'نطرح ٤ ثم نقسم على ٢.'],
  ['أين يوجد أكبر عضو في جسم الإنسان؟', 'الجلد يغطي الجسم', ['الكبد في البطن', 'الدماغ في الرأس'], ''],
  ['ما الطبقة التي نعيش عليها من الأرض؟', 'القشرة', ['الوشاح', 'اللب'], ''],
  ['ما ضد كلمة «الكرم»؟', 'البخل', ['الجود', 'السخاء'], ''],
  ['كم يساوي مجموع زوايا المثلث؟', '١٨٠°', ['٩٠°', '٣٦٠°'], ''],
].map(([q, a, w, note], i) => ({ id: 's' + i, q, a, w, note, stage: 0, sample: 1 }));
let local = store.get('bank', []), remote = [], db = null, dbReady = false;
const mine = () => remote.length ? remote : local, bank = () => mine().length ? mine() : SAMPLE;
const clean = q => ({ q: String(q.q || '').trim().slice(0, 300), a: String(q.a || '').trim().slice(0, 80), w: (q.w || []).map(x => String(x || '').trim().slice(0, 80)).filter(Boolean).slice(0, 3), note: String(q.note || '').trim().slice(0, 400), stage: clamp(+q.stage || 0, 0, STAGES.length), at: +q.at || Date.now() });
(async () => { try { db = await window.claude?.use?.('db'); if (!db) return; db.collection('questions').onSnapshot(s => { remote = s.docs.map(d => ({ id: d.id, ...clean(d.data() || {}) })).filter(q => q.q && q.a && q.w.length).sort((a, b) => a.at - b.at); dbReady = !s.metadata?.fromCache; drawBank(); }, () => { db = null; }); } catch { db = null; } })();
async function saveQ(q, id) { const v = clean(q); id ||= 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); if (db) { try { await db.doc('questions/' + id).set(v); return true; } catch { note('لم يُحفظ في الرابط المشترك، فالحفظ متاح لصاحب اللعبة فقط. حُفظ على هذا الجهاز.'); } } const i = local.findIndex(x => x.id === id); i < 0 ? local.push({ id, ...v }) : local[i] = { id, ...v }; store.set('bank', local); drawBank(); return false; }
async function delQ(id) { const q = mine().find(x => x.id === id); if (!q) return; if (db && remote.some(x => x.id === id)) { try { await db.doc('questions/' + id).delete(); } catch { return note('حذف هذا السؤال متاح لصاحب اللعبة فقط.'); } } else { local = local.filter(x => x.id !== id); store.set('bank', local); drawBank(); } note('حُذف السؤال.', () => saveQ(q, id)); }
function note(t, undo) { const e = $('#note'); e.textContent = t; if (undo) { const b = document.createElement('button'); b.textContent = 'تراجع'; b.onclick = () => { undo(); e.hidden = true; }; e.append(b); } e.hidden = false; clearTimeout(note.t); note.t = setTimeout(() => e.hidden = true, 6000); }

let sel = 0, wait; const isOpen = i => opt.all || i <= prog.open;
function show(id) { for (const k of ['menu', 'hud', 'panel', 'bank', 'opts', 'cred', 'tpage', 'bpage']) $('#' + k).hidden = !(k === id || (k === 'hud' && id === 'panel' && game && !team)); document.body.dataset.v = id || ''; if (id === 'hud') lock(); else unlock(); }
function drawHero() { $('#hn').textContent = hero().n; const t = isThobe(hero().id); $('#thc').hidden = $('#ghc').hidden = !t; $('#thc i').style.background = THOBE[opt.th][0]; $('#thc').setAttribute('aria-label', 'لون الثوب: ' + THOBE[opt.th][1]); $('#ghc i').style.background = opt.gh ? '#fff' : 'repeating-conic-gradient(#c8323a 0 25%,#fff 0 50%) 0/9px 9px'; }
$('#thc').onclick = () => { opt.th = (opt.th + 1) % THOBE.length; store.set('opt', opt); drawHero(); setHero(); }; $('#ghc').onclick = () => { opt.gh = opt.gh ? 0 : 1; store.set('opt', opt); drawHero(); setHero(); };
$('#toTeam').onclick = () => show('tpage'); $('#toBoard').onclick = () => { const B = board(); $('#blist').innerHTML = B.length ? B.map((b, i) => `<li><b>${ar(i + 1)}</b><span>${esc(b.n)}</span><em>المرحلة ${ar(b.l)}</em><strong>${ar(b.s)}</strong></li>`).join('') : ''; $('#bnone').hidden = !!B.length; $('#bclr').hidden = !B.length; show('bpage'); }; $('#bclr').onclick = () => { const B = board(); store.set('board', []); $('#toBoard').click(); note('مُسحت اللوحة.', () => { store.set('board', B); $('#toBoard').click(); }); };
$('#tform').onsubmit = e => { e.preventDefault(); const n = [$('#ta').value.trim() || 'الفريق الأول', $('#tb').value.trim() || 'الفريق الثاني']; store.set('teams', n); snd.start(); startTeams(n, +$('#tr').value); };
{ const n = store.get('teams', null); if (n) [$('#ta').value, $('#tb').value] = n; } function pickHero(d) { opt.hero = (opt.hero + d + HEROES.length) % HEROES.length; store.set('opt', opt); drawHero(); const h = hero().id; $('#hn').classList.toggle('wait', !!h && !LIB[h]); if (h && !LIB[h]) loadLib(h).then(() => { if (hero().id === h) { $('#hn').classList.remove('wait'); setHero(); heroHi = 2; } }).catch(() => note('تعذّر تحميل الشخصية. تحقق من الاتصال ثم أعد الاختيار.')); setHero(); heroHi = 2; }
$('#hp').onclick = () => pickHero(-1); $('#hx').onclick = () => pickHero(1);
function drawStage() { drawHero(); const S = STAGES[sel], o = isOpen(sel); $('#sn').textContent = S.name; $('#se').textContent = S.en; $('#sk').textContent = `المرحلة ${ar(sel + 1)} من ${ar(STAGES.length)}`; $('#sd').textContent = S.note; $('#tags').innerHTML = S.tags.map(t => `<li>${t}</li>`).join(''); $('#ss').innerHTML = stars(prog.stars[sel] || 0); const b = $('#go'); b.disabled = !o; b.textContent = o ? 'ابدأ العبور' : `أكمل «${STAGES[sel - 1].name}» أولاً`; $('#dots').innerHTML = STAGES.map((s, i) => `<button data-i="${i}" aria-label="${s.name}" class="${i === sel ? 'on' : ''}${isOpen(i) ? '' : ' no'}">${ar(i + 1)}</button>`).join(''); }
function pickStage(i) { sel = (i + STAGES.length) % STAGES.length; drawStage(); clearTimeout(wait); wait = setTimeout(async () => { await goStage(sel); if (mode === 'menu') world.signs.forEach((s, k) => { if (!s.text) s.set(MENU_SIGNS[k] || ''); }); }, 380); }
$('#prev').onclick = () => pickStage(sel - 1); $('#next').onclick = () => pickStage(sel + 1); $('#dots').onclick = e => { const b = e.target.closest('button'); if (b) pickStage(+b.dataset.i); }; $('#go').onclick = () => { clearTimeout(wait); startStage(sel); };
$('#panel').onclick = e => { const a = e.target.closest('button')?.dataset.a; if (!a) return; ({ next: () => { game.k++; ask(); }, again: () => ask(), retry: () => { const k = saved ? 0 : game.total; saved = !!team; startStage(game.L, k); }, wait: () => { clearInterval(auto); const m = $('#panel .main'); m.textContent = m.textContent.replace(/ \([^)]*\)$/, ''); e.target.closest('button').hidden = true; }, menu: () => { clearInterval(auto); if (team || !runScore() || saved) toMenu(); else endRun(); }, menu2: toMenu, turn: () => startStage(team.r, 0), card: () => turnCard(), rematch: () => { toMenu(); $('#toTeam').click(); }, finish, nextstage: () => startStage(game.L + 1, game.total), resume: () => { mode = 'play'; show('hud'); lock(); } })[a](); };

// محرر الأسئلة
let editing = null; const F = { q: $('#fq'), a: $('#fa'), w1: $('#fw1'), w2: $('#fw2'), w3: $('#fw3'), note: $('#fn'), stage: $('#fs') };
F.stage.innerHTML = '<option value="0">أي مرحلة</option>' + STAGES.map((s, i) => `<option value="${s.id}">${ar(i + 1)}. ${s.name}</option>`).join('');
function drawBank() { const L = mine(), box = $('#list'); $('#cnt').textContent = L.length ? `${L.length === 1 ? 'سؤال واحد' : L.length === 2 ? 'سؤالان' : ar(L.length) + (L.length < 11 ? ' أسئلة' : ' سؤالاً')} في بنكك` : 'لم تضف أسئلة بعد، فاللعبة تستخدم أسئلة تجريبية. أول سؤال تضيفه يحل محلها.'; $('#copy').hidden = !L.length; box.textContent = ''; for (const q of L) { const li = document.createElement('li'); li.innerHTML = `<div><b>${esc(q.q)}</b><span class="g">${esc(q.a)}</span>${q.w.map(w => `<span>${esc(w)}</span>`).join('')}${+q.stage ? `<em>${STAGES.find(s => s.id === +q.stage)?.name || ''}</em>` : ''}</div><button data-e="${esc(q.id)}">تعديل</button><button data-d="${esc(q.id)}">حذف</button>`; box.append(li); } }
$('#list').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) return delQ(b.dataset.d); const q = mine().find(x => x.id === b.dataset.e); if (!q) return; editing = q; F.q.value = q.q; F.a.value = q.a;[F.w1.value, F.w2.value, F.w3.value] = [q.w[0] || '', q.w[1] || '', q.w[2] || '']; F.note.value = q.note; F.stage.value = q.stage; formUI(); F.q.focus(); };
function formUI() { $('#save').textContent = editing ? 'احفظ التعديل' : 'أضف السؤال'; $('#cancel').hidden = !editing; } const clearF = () => { for (const k in F) if (k !== 'stage') F[k].value = ''; editing = null; formUI(); }; $('#cancel').onclick = clearF;
$('#qf').onsubmit = async e => { e.preventDefault(); const q = { q: F.q.value, a: F.a.value, w: [F.w1.value, F.w2.value, F.w3.value], note: F.note.value, stage: F.stage.value, at: editing?.at }, c = clean(q); if (!c.q || !c.a || !c.w.length) return note('اكتب السؤال والإجابة الصحيحة وإجابة خاطئة واحدة على الأقل.'); if (c.w.includes(c.a)) return note('إحدى الإجابات الخاطئة تطابق الإجابة الصحيحة. غيّرها.'); if (await saveQ(q, editing?.id)) note('حُفظ السؤال.'); clearF(); F.q.focus(); };
$('#bulkGo').onclick = async () => { const L = $('#bulk').value.split('\n').map(s => s.trim()).filter(Boolean); let ok = 0; const bad = []; for (const l of L) { const p = l.split(/\s*[|\t]\s*/), q = clean({ q: p[0], a: p[1], w: p.slice(2, 5), note: p[5], at: Date.now() + ok }); if (q.q && q.a && q.w.length && !q.w.includes(q.a)) { await saveQ(q); ok++; } else bad.push(l); } $('#bulk').value = bad.join('\n'); note(bad.length ? `أُضيف ${ar(ok)}، وبقيت في المربع ${ar(bad.length)} تحتاج إلى تصحيح.` : ok ? `أُضيفت الأسئلة: ${ar(ok)}.` : 'الصق الأسئلة أولاً، كل سؤال في سطر.'); };
$('#copy').onclick = async () => { const t = mine().map(q => [q.q, q.a, q.w[0] || '', q.w[1] || '', q.w[2] || '', q.note].join(' | ')).join('\n'); try { await navigator.clipboard.writeText(t); note('نُسخت الأسئلة.'); } catch { $('#bulk').value = t; $('#bulk').select(); note('النسخ التلقائي غير متاح. الأسئلة محددة في المربع، انسخها منه.'); } };
$('#toBank').onclick = () => { drawBank(); show('bank'); }; $('#toCred').onclick = () => show('cred'); $('#toOpts').onclick = () => { drawOpts(); show('opts'); }; document.querySelectorAll('.back').forEach(b => b.onclick = () => { show('menu'); drawStage(); });
function drawOpts() { document.querySelectorAll('#opts [data-k]').forEach(b => b.setAttribute('aria-pressed', String(JSON.stringify(opt[b.dataset.k]) === b.dataset.v))); }
$('#opts').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; opt[k] = JSON.parse(b.dataset.v); store.set('opt', opt); drawOpts(); if (k === 'q') store.set('slow', 0); if (k === 'q') note('تُطبَّق جودة الرسوم عند فتح اللعبة من جديد.'); if (k === 'sound') { if (opt.sound) snd.start(); else { snd.ctx?.close(); snd.ctx = null; snd.ch = []; } } });

// حفظ المسودة عند تحديث الصفحة
const snap = () => ({ v: Object.fromEntries(Object.entries(F).map(([k, e]) => [k, e.value])), b: $('#bulk').value, ed: editing, sel }); window.claude?.hot?.snapshot(snap);
async function boot(d) {
  if (d?.v) { for (const k in F) F[k].value = d.v[k] ?? ''; $('#bulk').value = d.b || ''; editing = d.ed; } formUI(); sel = d?.sel ?? (crashed ? crashed.L % STAGES.length : null) ?? Math.min(prog.open, STAGES.length - 1); drawStage(); drawBank();
  try { await Promise.race([Promise.all([document.fonts.load(`700 60px "IBM Plex Sans Arabic"`, 'سؤال'), document.fonts.load(`600 60px "IBM Plex Sans Arabic"`, 'سؤال')]), new Promise(r => setTimeout(r, 3500))]); } catch { }
  const bar = p => { $('#bar i').style.width = p * 100 + '%'; }, im = new Image(); im.src = 'a/grass.jpg'; im.decode().then(() => { LIB.grassImg = im; }).catch(() => { });
  const ps = prep(STAGES[sel]); await loadMany([...CAR_IDS, 'rider', 'hand', 'palm', 'camel', 'props', ...(hero().id ? [hero().id] : [])], bar);
  if (!CAR_IDS.some(k => LIB[k])) { $('#load').textContent = 'تعذّر تحميل السيارات. تحقق من الاتصال ثم حدّث الصفحة.'; $('#bar').hidden = true; return; }
  await ps; buildHand(); await frame1(); resize(); loadStage(sel); await warm(); mode = 'menu'; world.signs.forEach((s, k) => s.set(MENU_SIGNS[k])); show('menu'); $('#fade').className = ''; requestAnimationFrame(loop); $('#bar').hidden = true; if (crashed) note('توقفت الصفحة في المرة السابقة، فخفّضنا جودة الرسوم. اضغط ابدأ لتكمل من المكان نفسه.');
  { const L = HEROES.map(h => h.id).filter(h => h && !LIB[h]); for (let i = L.length; i > 1;) { const j = Math.random() * i-- | 0; [L[i], L[j]] = [L[j], L[i]]; } loadMany(L.slice(0, LOWMEM() ? 3 : 6)).then(() => world.addPeds()); }
}
window.__g = { useHelp, startTeams, get team() { return team; }, STAGES, get help() { return help; },  snd, shout, finish,  keys: k => keys = k,  THREE, makeCar, LIB, opt, setHero, HEROES, scene, paper,  goStage, startStage, P, get body() { return body; }, get world() { return world; }, get game() { return game; }, update, render, hit, answer, cam, renderer };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
