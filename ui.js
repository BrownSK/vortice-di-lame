// ui.js — menu, comandi, suoni, salvataggio e classifica
{
  const $ = i => document.getElementById(i), { swordIcon, OPT } = ART, KEY = 'vortice-di-lame-v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => Math.round(n).toLocaleString('it-IT'), mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const rnd = n => Math.floor(Math.random() * n);

  const OLD = ['t0', 't1', 't2', 't3', 't4', 'e9', 'e7', 'e6', 'e0', 'e5', 'e8', 'e79'], types = r => [...(r.e || '')].map(Number);
  const runLook = r => r.e ? ELEM.look(types(r).map(t => ({ t, l: 1 }))) : OLD[Math.min(r.g, 11)], runName = r => (r.e ? ELEM.name(types(r)) + ', grado ' : 'Spada di grado ') + (r.g + 1);
  const gName = G => G.el.length ? ELEM.name(G.el.map(e => e.t)) : 'Lama di Carta', eIcon = (t, c = '') => `<svg viewBox="0 0 24 24" class="${c}" style="background:${ELEM.LIST[t].c[1]}"><path d="${ELEM.LIST[t].i}"/></svg>`;
  // ---------- dati salvati ----------
  const DEF = { skin: 0, hairC: 1, suitC: 0, capeC: 2, hair: 0, hat: 0, suit: 0, face: 0 };
  const LIM = { skin: OPT.skin, hairC: OPT.hairC, suitC: OPT.suitC, capeC: OPT.capeC, hair: OPT.hair, hat: OPT.hat, suit: OPT.suit, face: OPT.face };
  let S = { name: '', hero: { ...DEF }, runs: [], friends: [], save: null, snd: 1, at: 0 };
  const okHero = h => { const o = {}; for (const k in DEF) o[k] = h && Number.isInteger(h[k]) && h[k] >= 0 && h[k] < LIM[k].length ? h[k] : DEF[k]; return o; };
  const okRun = r => { // ogni voce viene ricontrollata: i punti si ricalcolano da tempo e grado
    if (!r || typeof r !== 'object') return null; const n = (v, m) => Number.isFinite(v) && v >= 0 && v <= m ? Math.floor(v) : NaN;
    const o = { i: String(r.i || '').slice(0, 24), n: String(r.n || 'Anonimo').replace(/[\u0000-\u001f]/g, '').slice(0, 16), t: n(r.t, 86400), g: n(r.g, 999), k: n(r.k, 1e5), p: n(r.p, 1e4), l: n(r.l, 1e4), d: n(r.d, 4e12) }; if (/^\d{1,5}$/.test(r.e || '')) o.e = r.e;
    if (!o.i || [o.t, o.g, o.k, o.p, o.l, o.d].some(Number.isNaN)) return null; o.s = o.t * (o.g + 1) * 10; return o;
  };
  const okSave = g => g && g.v === 1 && g.P && Number.isFinite(g.P.x) && Number.isFinite(g.t) && Array.isArray(g.E) && !g.over ? g : null;
  const adopt = d => { if (!d) return; S = { name: String(d.name || '').slice(0, 16), hero: okHero(d.hero), runs: (d.runs || []).map(okRun).filter(Boolean), friends: (d.friends || []).map(okRun).filter(Boolean), save: okSave(d.save), snd: d.snd ?? 1, at: +d.at || 0 }; };
  try { adopt(JSON.parse(localStorage.getItem(KEY))); } catch {}
  let storeOk = true; const store = (cloud = true) => { S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { storeOk = false; } if (cloud) pushCloud(); };
  const top = (a, n) => { const m = new Map(); for (const r of a) if (r) m.set(r.i, m.has(r.i) && m.get(r.i).n !== 'Anonimo' ? m.get(r.i) : r); return [...m.values()].sort((x, y) => y.s - x.s || y.t - x.t).slice(0, n); };

  // ---------- archivio condiviso ----------
  let db = null, uid = null, shared = [], mineSh = [], canWrite = false, netMsg = 'Mi collego alla classifica condivisa…', busy = false, again = false, lastCloud = 0, seen = false;
  const pushCloud = async force => { // salvataggio privato, per riprendere da un altro dispositivo
    if (!db || !uid || !seen || (!force && Date.now() - lastCloud < 15000)) return; lastCloud = Date.now();
    try { await db.doc('data/users/' + uid + '/state').set({ j: JSON.stringify(S), at: S.at }); } catch {}
  };
  const pushScores = async () => {
    if (!db || !uid || !canWrite) return; if (busy) { again = true; return; } busy = true;
    try { const ref = db.doc('scores/' + uid), cur = await ref.get(), old = cur.exists ? (cur.data().runs || []).map(okRun) : [], a = top([...S.runs, ...S.friends, ...old], 40); if (JSON.stringify(a) !== JSON.stringify(old)) await ref.set({ runs: a }); netMsg = 'Classifica condivisa: la vede chiunque apra il gioco.'; } catch { canWrite = false; netMsg = 'Puoi vedere la classifica condivisa. I tuoi punti restano qui: mandali agli amici con la sfida.'; }
    busy = false; if (again) { again = false; pushScores(); } drawBoard();
  };
  const connect = async () => {
    const off = () => { netMsg = 'Qui i punteggi restano su questo dispositivo. Usa la sfida per scambiarli con gli amici.'; drawBoard(); };
    const c = window.claude; if (!c?.use) return off(); const tm = setTimeout(off, 10000);
    try {
      db = await c.use('db'); const user = await c.use('user'); if (!db) { clearTimeout(tm); return off(); } try { uid = await user?.id(); } catch {}
      if (uid) { try { const s = await db.doc('data/users/' + uid + '/state').get(); if (s.exists && s.data().at > S.at && mode === 'menu') { const d = JSON.parse(s.data().j), keep = S; adopt(d); S.runs = top([...S.runs, ...keep.runs], 50); S.friends = top([...S.friends, ...keep.friends], 50); GAME.setHero(S.hero); refresh(); } seen = true; } catch {} canWrite = (await user.can?.('data.write')) !== false; }
      db.collection('scores').onSnapshot(q => { clearTimeout(tm); shared = []; for (const d of q.docs) for (const r of (d.data().runs || []).slice(0, 60)) { const o = okRun(r); if (o) shared.push(o); } if (!canWrite) netMsg = 'Classifica condivisa in sola lettura per te: manda i tuoi punti agli amici con la sfida.'; else if (netMsg.startsWith('Mi')) netMsg = 'Classifica condivisa: la vede chiunque apra il gioco.'; drawBoard(); }, () => { clearTimeout(tm); off(); });
      pushScores();
    } catch { clearTimeout(tm); off(); }
  };

  // ---------- sfida: testo + codice da copiare ----------
  const sum = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
  const enc = a => { const b = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(a.map(r => [r.i, r.n, r.t, r.g, r.k, r.p, r.l, r.d, r.e || '']))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); return 'LAME-' + b + '.' + sum(b); };
  const dec = t => { const out = []; for (const m of t.replace(/\s+/g, ' ').matchAll(/LAME-([\w-]+)\.([a-z0-9]+)/g)) { if (sum(m[1]) !== m[2]) continue; try { const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); for (const [i, n, t, g, k, p, l, d, e] of j.slice(0, 10)) { const r = okRun({ i, n, t, g, k, p, l, d, e }); if (r) out.push(r); } } catch {} } return out; };
  const challenge = a => { const r = a[0]; return `Sfida a Vortice di Lame! ${r.n}: ${num(r.s)} punti, ${mmss(r.t)} di sopravvivenza, ${runName(r)}, ${r.k} nemici e ${r.p} potenziamenti.${window.claude ? '' : '\nGioca qui: ' + location.href.split('#')[0]}\nIncolla questo messaggio nella Classifica del gioco:\n${enc(a)}`; };
  const copy = async (a, el) => { if (!a.length) { el.textContent = 'Gioca almeno una partita, poi potrai sfidare gli amici.'; return; } const t = challenge(a); try { await navigator.clipboard.writeText(t); el.textContent = 'Sfida copiata. Incollala in chat ai tuoi amici.'; } catch { show('board'); const c = $('code'); c.value = t; c.focus(); c.select(); $('bMsg').textContent = 'Copia da qui il testo selezionato.'; } };

  // ---------- suoni ----------
  let ac = null; const last = {};
  const tone = (f, d, type = 'square', v = .05, f2 = f, w = 0) => { const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); };
  let cv = null; const SND = { clash: () => { const g = cv?.g || 0, v = Math.min(1, (cv?.v || 6) / 16), f = 1900 - Math.min(g, 14) * 75 + rnd(500); [[1, .05], [2.76, .028], [5.4, .012]].forEach(([m, a], i) => tone(f * m * .8, .2 - i * .05, i ? 'sine' : 'triangle', a * (.5 + v), f * m * .78)); tone(3200, .025, 'square', .018 * v, 900); }, tink: () => tone(2600 + rnd(900), .07, 'sine', .018, 2200), elem: () => [330, 494, 659, 988].forEach((f, i) => tone(f, .34, 'sine', .1, f * 1.01, i * .06)), elup: () => [587, 880].forEach((f, i) => tone(f, .22, 'triangle', .09, f, i * .08)), ask: () => tone(700, .12, 'sine', .06, 1000), fount: () => [988, 740, 494, 330].forEach((f, i) => tone(f, .4, 'sine', .1, f * .9, i * .09)), slash: () => tone(420, .1, 'sawtooth', .05, 90), pick: () => tone(880, .08, 'triangle', .07, 1500), kill: () => { tone(300, .2, 'sawtooth', .06, 60); tone(660, .12, 'triangle', .07, 990, .05); }, hurt: () => tone(180, .28, 'sawtooth', .11, 50), grade: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .26, 'triangle', .1, f, i * .08)), level: () => [660, 880].forEach((f, i) => tone(f, .16, 'triangle', .07, f, i * .08)), power: () => [392, 587, 784, 1175].forEach((f, i) => tone(f, .3, 'sine', .11, f, i * .07)), boss: () => [110, 98, 82].forEach((f, i) => tone(f, .5, 'sawtooth', .1, f * .8, i * .3)), bosskill: () => [262, 392, 523, 784, 1047].forEach((f, i) => tone(f, .4, 'triangle', .1, f, i * .1)), dash: () => tone(200, .18, 'sine', .1, 900), bolt: () => tone(1900, .25, 'sawtooth', .06, 70), nova: () => tone(1300, .5, 'sine', .07, 250), shield: () => tone(500, .3, 'sine', .11, 1000), shot: () => tone(500, .2, 'sine', .04, 220), over: () => [392, 330, 262, 165].forEach((f, i) => tone(f, .5, 'triangle', .12, f, i * .2)) };
  const snd = k => { if (!S.snd || !ac || !SND[k]) return; const n = performance.now(); if (n - (last[k] || 0) < (k === 'clash' ? 55 : 40)) return; last[k] = n; try { SND[k](); } catch {} };
  const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} };
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);

  // ---------- partita ----------
  let mode = 'menu', G = null, run = null, demoT = 0, cnt = 0, inp = { x: 0, z: 0, dash: false }, joy = null, ui = 'menu'; const keys = {};
  const demo = () => { G = GAME.fresh(); G.P.n = 10; G.P.a = 0; G.P.g = 0; G.t = 0; GAME.setSeed(G.seed); GAME.clearFx(); };
  const show = id => { ui = id; for (const s of ['menu', 'custom', 'pause', 'over', 'board', 'help']) $(s).hidden = s !== id; const on = id === ''; $('hud').hidden = $('dash').hidden = !(on || id === 'pause'); $('ask').hidden = true; askK = ''; if (!on) { joy = null; $('toast').classList.remove('on'); } if (id === 'board') { $('bMsg').textContent = ''; drawBoard(); } };
  let tt; const toast = (a, b = '') => { const e = $('toast'); e.children[0].textContent = a; e.children[1].textContent = b; e.children[1].hidden = !b; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 1900); };
  const refresh = () => { const b = top(S.runs, 1)[0]; $('best').textContent = b ? `Il tuo record: ${num(b.s)} punti, ${mmss(b.t)}` : ''; const c = S.save; $('bCont').hidden = !c; if (c) $('bCont').textContent = `Continua (${mmss(c.t)}, grado ${c.P.g + 1})`; $('bNew').textContent = c ? 'Nuova partita' : 'Gioca'; $('bNew').className = c ? '' : 'go'; $('name').value = S.name; $('bSnd').style.opacity = S.snd ? 1 : .55; $('sndOn').style.display = S.snd ? '' : 'none'; };
  const toMenu = () => { mode = 'menu'; demo(); refresh(); show('menu'); };
  const begin = g => { G = GAME.upgrade(g); GAME.setSeed(G.seed); GAME.clearFx(); hudK = ''; mode = 'play'; show(''); };
  const save = force => { if (G && (mode === 'play' || mode === 'pause') && !G.over) { S.save = JSON.parse(JSON.stringify(G)); store(false); pushCloud(force); } };
  const pause = () => { if (mode !== 'play' || G.over) return; mode = 'pause'; cnt = 0; $('count').hidden = true; save(true); $('pStats').innerHTML = stats(G); $('pSave').textContent = storeOk || db ? 'Partita salvata. Puoi chiudere e riprenderla quando vuoi.' : 'Questo browser non permette di salvare: se chiudi perdi la partita.'; show('pause'); };
  const resume = () => { mode = 'play'; cnt = 3; show(''); };
  const stats = G => [['Sopravvivenza', mmss(G.t)], ['Punti', num(GAME.score(G))], ['Grado migliore', G.mg + 1], ['Nemici uccisi', G.kills], ['Potenziamenti', G.pups], ['Livello', G.lvl]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
  const finish = () => {
    const prev = top(S.runs, 1)[0]; run = okRun({ i: G.id, n: S.name || 'Anonimo', t: G.t, g: G.mg, e: G.be.join(''), k: G.kills, p: G.pups, l: G.lvl, d: Date.now() }); S.save = null; S.runs = top([...S.runs, run], 50); store(false); pushCloud(true); pushScores();
    $('oScore').textContent = num(run.s); $('oStats').innerHTML = stats(G); $('oName').value = S.name; $('oMsg').textContent = ''; $('oNote').textContent = !prev || run.s > prev.s ? 'Nuovo record personale!' : `Il tuo record resta ${num(prev.s)} punti.`; $('oBlade').textContent = G.be.length ? 'La tua spada migliore: ' + ELEM.name(G.be) : ''; mode = 'over'; show('over');
  };
  GAME.on((k, a) => {
    if (k === 'clash') cv = a; if (k !== 'grade') snd(k); if (k === 'ask') return; if (k === 'elem') toast(ELEM.short(G.el.map(e => e.t)), gName(G) + ', grado ' + (G.P.g + 1)); if (k === 'elup') toast(ELEM.LIST[a.t].n + ' ' + a.l, 'Il tuo elemento più debole sale di livello'); if (k === 'fount') toast('Elementi azzerati', 'Protetto per 6 secondi: scegline di nuovi'); if (k === 'grade_') ; if (k === 'level' && !$('toast').classList.contains('on')) toast('Livello ' + a); if (k === 'power') toast(GAME.POWERS[a].n, GAME.POWERS[a].d); if (k === 'boss') toast('Re ' + a, 'Un re nemico ti sta cercando'); if (k === 'locked') toast('Altare chiuso', `Serve livello ${a.l} e grado ${a.g + 1}`);
    if (k === 'hurt') { $('flash').style.opacity = .8; setTimeout(() => $('flash').style.opacity = 0, 120); } if (k === 'over') setTimeout(() => { if (G.over) finish(); }, 1300);
  });

  let hudK = ''; const hud = () => {
    const P = G.P, k = P.lk + P.g + '|' + P.n + '|' + G.el.map(e => e.t + '.' + e.l); if (k !== hudK) { hudK = k; swordIcon($('gIcon'), P.lk, P.g); $('gName').textContent = ELEM.short(G.el.map(e => e.t)); $('gSub').textContent = `Grado ${P.g + 1}, ${P.n}/${GAME.maxN(G)} spade`; $('els').innerHTML = [0, 1, 2, 3, 4].map(i => G.el[i] ? `<span>${eIcon(G.el[i].t)}<b>${G.el[i].l}</b></span>` : '<span class="no"></span>').join(''); }
    card();
    $('gBar').style.width = Math.min(100, G.fg / GAME.needF(P.g) * 100) + '%'; $('xBar').style.width = G.xp / GAME.needX(G.lvl) * 100 + '%'; $('lv').textContent = 'Liv ' + G.lvl; $('hT').textContent = mmss(G.t); $('hS').textContent = num(GAME.score(G)) + ' punti'; $('hK').textContent = `${G.kills} uccisi, ${G.pups} potenz.`; $('dash').style.setProperty('--p', Math.min(100, (1 - Math.max(0, G.dash) / 2.6) * 100) + '%');
  };

  // ---------- scelta dell'elemento ----------
  let askK = ''; const card = () => {
    const q = mode === 'play' ? G.ask : null, k = q ? q.key + q.l + G.el.length : ''; if (k === askK) return; askK = k; $('ask').hidden = !q; if (!q) return;
    if (q.k === 'f') { $('aT').textContent = 'Fontana'; $('aI').innerHTML = '<svg viewBox="0 0 24 24" style="background:#37b8ff"><path d="' + ELEM.LIST[1].i + '"/></svg>'; $('aD').textContent = 'Azzera i tuoi elementi: la spada torna di Carta finché non ne prendi altri. Ne compaiono tre qui intorno e sei protetto per 6 secondi.'; $('aG').textContent = `Grado ${G.P.g + 1} → 1`; $('aG').className = 'dn'; $('aYt').textContent = 'Azzera'; return; }
    const E = ELEM.LIST[q.t], v = GAME.preview(G, q.t); $('aT').textContent = `${E.n} ${q.l}`; $('aI').innerHTML = eIcon(q.t); $('aG').textContent = `Grado ${v.from + 1} → ${v.to + 1}`; $('aG').className = v.to > v.from ? 'up' : 'dn'; $('aYt').textContent = 'Prendi';
    $('aD').textContent = E.d + '. ' + (v.fus.length ? `Unione: ${v.fus.join(', ')}. ` : '') + (v.opp.length ? `Contrasta con ${v.opp.map(c => ELEM.LIST[c[0] === q.t ? c[1] : c[0]].n).join(' e ')}: perdi un grado. ` : '') + v.name + '.';
  };
  const reply = y => { if (mode === 'play' && G.ask) { GAME.answer(G, y); card(); hud(); } }; $('aY').onclick = () => reply(true); $('aN').onclick = () => reply(false);

  // ---------- comandi ----------
  const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (MAP[e.code]) { keys[MAP[e.code]] = 1; if (mode === 'play') e.preventDefault(); } if (mode === 'play' && !e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) { if (G.ask) { reply(true); e.preventDefault(); } } if (mode === 'play' && e.code === 'KeyQ') reply(false); if (e.code === 'Space' && mode === 'play') { inp.dash = true; e.preventDefault(); } if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); } });
  addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; joy = null; });
  const gl = $('gl'); gl.addEventListener('pointerdown', e => { if (mode !== 'play' || joy) return; joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { gl.setPointerCapture(e.pointerId); } catch {} });
  gl.addEventListener('pointermove', e => { if (!joy || e.pointerId !== joy.id) return; let x = (e.clientX - joy.x) / 54, y = (e.clientY - joy.y) / 54; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; if (l > 1.5) { joy.x = e.clientX - x * 81; joy.y = e.clientY - y * 81; } } joy.dx = x; joy.dy = y; });
  const up = e => { if (joy && e.pointerId === joy.id) joy = null; }; gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up); addEventListener('contextmenu', e => { if (e.target === gl) e.preventDefault(); });
  $('dash').addEventListener('pointerdown', e => { e.preventDefault(); inp.dash = true; }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); else save(true); } }); addEventListener('pagehide', () => save(true));
  const read = () => { let x = (keys.r || 0) - (keys.l || 0), z = (keys.d || 0) - (keys.u || 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } if (joy && Math.hypot(joy.dx, joy.dy) > .14) { x = joy.dx; z = joy.dy; } try { const g = navigator.getGamepads?.()[0]; if (g && Math.hypot(g.axes[0], g.axes[1]) > .2) { x = g.axes[0]; z = g.axes[1]; } if (g?.buttons[0]?.pressed) inp.dash = true; } catch {} inp.x = x; inp.z = z; };

  // ---------- eroe ----------
  const ROWS = [['suit', 'Costume'], ['suitC', 'Colore del costume'], ['hair', 'Capelli'], ['hairC', 'Colore dei capelli'], ['hat', 'Copricapo'], ['face', 'Volto'], ['skin', 'Pelle'], ['capeC', 'Mantello']];
  const drawOpts = () => { $('opts').innerHTML = ROWS.map(([k, n]) => `<div><h3>${n}</h3><div class="sw">${LIM[k].map((v, i) => { const c = /C$|^skin$/.test(k); return `<button class="${c ? (v ? '' : 'none') : 't'}" ${v && c ? `style="background:${v}"` : ''} data-k="${k}" data-i="${i}" aria-pressed="${S.hero[k] === i}" aria-label="${c ? n + ' ' + (v ? i + 1 : 'nessuno') : v}">${c ? '' : v}</button>`; }).join('')}</div></div>`).join(''); };
  $('opts').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.hero[b.dataset.k] = +b.dataset.i; for (const o of b.parentNode.children) o.setAttribute('aria-pressed', o === b); GAME.setHero(S.hero); store(); };
  $('bRnd').onclick = () => { for (const k in DEF) S.hero[k] = rnd(LIM[k].length); GAME.setHero(S.hero); drawOpts(); store(); };
  const rename = v => { S.name = v.trim().slice(0, 16); if (run && mode === 'over') { run.n = S.name || 'Anonimo'; const r = S.runs.find(x => x.i === run.i); if (r) r.n = run.n; } store(); };
  $('name').oninput = e => rename(e.target.value); $('oName').oninput = e => rename(e.target.value); $('oName').onchange = () => { renameShared(); };
  const renameShared = async () => { if (!db || !uid || !canWrite || !run) return; try { const ref = db.doc('scores/' + uid), c = await ref.get(); if (c.exists) await ref.set({ runs: (c.data().runs || []).map(r => r.i === run.i ? { ...r, n: run.n } : r) }); } catch {} };

  // ---------- classifica ----------
  let tab = 'all'; const drawBoard = () => {
    if (ui !== 'board') return; $('tAll').setAttribute('aria-pressed', tab === 'all'); $('tMe').setAttribute('aria-pressed', tab === 'me'); const mine = new Set(S.runs.map(r => r.i)), a = top(tab === 'me' ? S.runs : [...S.runs, ...shared, ...S.friends], 50);
    $('list').innerHTML = a.length ? a.map((r, i) => `<div class="r ${mine.has(r.i) && tab === 'all' ? 'me' : ''}"><div class="p">${i + 1}</div><canvas width="120" height="138" data-g="${r.g}" data-k="${runLook(r)}"></canvas><div><div class="n">${esc(r.n)}</div><div class="d">${mmss(r.t)}, ${esc(runName(r))}<br>${r.k} uccisi, ${r.p} potenziamenti</div></div><div class="s">${num(r.s)}</div></div>`).join('') : '<p class="empty">Ancora nessun tentativo. Il primo posto è libero.</p>';
    for (const c of $('list').querySelectorAll('canvas')) swordIcon(c, c.dataset.k, +c.dataset.g); $('bNet').textContent = netMsg;
  };
  $('tAll').onclick = () => { tab = 'all'; drawBoard(); }; $('tMe').onclick = () => { tab = 'me'; drawBoard(); }; $('bCopy').onclick = () => copy(top(S.runs, 5), $('bMsg')); $('bShare').onclick = () => copy([run], $('oMsg'));
  $('bImp').onclick = () => { const a = dec($('code').value); if (!a.length) { $('bMsg').textContent = 'Non trovo una sfida valida: incolla il messaggio intero.'; return; } S.friends = top([...S.friends, ...a], 50); store(); pushScores(); $('code').value = ''; tab = 'all'; drawBoard(); $('bMsg').textContent = `Aggiunti i punti di ${[...new Set(a.map(r => r.n))].join(', ')}.`; };

  // ---------- app installabile (solo fuori da Claude) ----------
  const WEB = !window.claude && /^https?:$/.test(location.protocol), alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone; let ask = null;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (WEB) { $('app').hidden = false; $('bInst').hidden = !!alone; if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => { $('bInst').hidden = true; }); }
  $('bInst').onclick = async () => { if (ask) { ask.prompt(); ask = null; return; } $('hint').textContent = ios ? 'In Safari tocca Condividi, poi "Aggiungi alla schermata Home".' : 'Apri il menu del browser e scegli "Installa app" o "Aggiungi a schermata Home".'; };
  $('bInv').onclick = async () => { const d = { title: 'Vortice di Lame', text: 'Prova Vortice di Lame, il gioco delle spade rotanti!', url: location.href.split('#')[0] }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.text + ' ' + d.url); $('hint').textContent = 'Link copiato.'; } } catch {} };

  // ---------- pulsanti ----------
  let back = 'menu', sure = 0; $('bNew').onclick = () => { if (S.save && Date.now() - sure > 4000) { sure = Date.now(); $('bNew').textContent = 'Cancello la partita salvata?'; setTimeout(refresh, 4000); return; } sure = 0; S.save = null; begin(GAME.fresh()); toast('Si parte!', 'Cerca gli elementi: danno forma e forza alla spada'); };
  $('bCont').onclick = () => { begin(JSON.parse(JSON.stringify(S.save))); cnt = 3; }; $('bCust').onclick = () => { drawOpts(); show('custom'); }; $('bCustOk').onclick = () => { refresh(); show('menu'); }; $('bHelp').onclick = () => show('help'); $('bHX').onclick = () => show('menu');
  $('bBoard').onclick = () => { back = 'menu'; show('board'); }; $('bOB').onclick = () => { back = 'over'; show('board'); }; $('bBX').onclick = () => show(back); $('bOM').onclick = toMenu; $('bAgain').onclick = () => begin(GAME.fresh()); $('bPause').onclick = pause; $('bRes').onclick = resume; $('bMenu').onclick = () => { save(true); toMenu(); };
  $('bSnd').onclick = () => { S.snd = S.snd ? 0 : 1; store(false); refresh(); };
  $('elist').innerHTML = ELEM.LIST.map((E, t) => `<div>${eIcon(t)}<canvas width="120" height="138"></canvas><b>${E.n}</b><span>${E.d}. Si unisce con ${ELEM.FUS.filter(f => f[0] === t || f[1] === t).map(f => `${ELEM.LIST[f[0] === t ? f[1] : f[0]].n} (${f[2]})`).join(', ')}.${(o => o ? ' Contrasta con ' + o + '.' : '')(ELEM.OPP.filter(f => f[0] === t || f[1] === t).map(f => ELEM.LIST[f[0] === t ? f[1] : f[0]].n).join(' e '))}</span></div>`).join(''); [...$('elist').querySelectorAll('canvas')].forEach((c, i) => swordIcon(c, 'e' + i, 8));
  $('pws').innerHTML = GAME.POWERS.map(p => `<div><svg viewBox="0 0 24 24"><path fill="#16212b" fill-rule="evenodd" d="${p.i}"/></svg><b>${p.n}</b><span>${p.d}. Da livello ${p.l}, grado ${p.g + 1}.</span></div>`).join('');

  // ---------- ciclo ----------
  let prev = 0, time = 0, slow = 0, frames = 0, sv = 0, hk = 0;
  const tick = now => {
    requestAnimationFrame(tick); const raw = (now - prev) / 1000, dt = Math.min(.05, Math.max(0, raw)); prev = now; time += dt;
    if (mode === 'menu') { demoT += dt; G.P.rot += dt * 2; if (demoT > 2.4) { demoT = 0; G.el = Array.from({ length: 1 + rnd(5) }, () => ({ t: rnd(10), l: 1 })); GAME.regrade(G, true); G.P.n = 10; } }
    if (mode === 'play' && !G.over) { if (cnt > 0) { cnt -= dt; $('count').hidden = cnt <= 0; $('count').textContent = Math.ceil(cnt); } else { read(); GAME.step(G, dt, inp); inp.dash = false; } sv += dt; if (sv > 5) { sv = 0; save(); } hk += dt; if (hk > .08) { hk = 0; hud(); } if (!GAME.isLow() && raw < .5) { frames++; slow += raw; if (frames > 120) { if (slow / frames > .027) GAME.setLow(); frames = slow = 0; } } }
    GAME.draw(G, mode, dt, time, { joy, low: ui === 'custom' });
  };
  const start = (d = {}) => { if (okSave(d?.run) && d.run.t >= (S.save?.t || 0)) S.save = d.run; refresh(); requestAnimationFrame(t => { prev = t; tick(t); }); connect(); };
  try { demo(); GAME.init($('gl'), $('ov'), S.hero); const h = window.claude?.hot; h?.snapshot?.(() => ({ run: (mode === 'play' || mode === 'pause') && !G.over ? G : S.save })); if (h?.ready) h.ready(start); else start(h?.data ?? {}); }
  catch (e) { console.error(e); $('best').textContent = 'Il gioco usa la grafica 3D, che qui non è disponibile. Prova con un altro browser aggiornato.'; $('bNew').hidden = true; }
}
