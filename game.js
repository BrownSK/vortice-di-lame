// game.js — mondo infinito, regole e disegno della partita
const GAME = (() => {
  const { swLen, KINDS, PROPS, spec } = ART, T = THREE, KN = Object.keys(KINDS), PN = Object.keys(PROPS);
  const R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
  const pick = a => a[Math.floor(R() * a.length)], gauss = () => (R() + R() + R() - 1.5) * 1.15;

  // ---- potenziamenti: requisito base di livello (l) e grado (g); ogni rango alza il requisito ----
  const POWERS = [
    { n: 'Pioggia di lame', d: '+5 spade subito e anello più grande', l: 1, g: 0, max: 8, i: 'M12 2l2 3v8h-4V5zM8 14h8v2h-3v5h-2v-5H8zM4 4l1.5 2v5h-3V6zM20 4l1.5 2v5h-3V6z' },
    { n: 'Passo del vento', d: 'Corri più veloce', l: 2, g: 0, max: 5, i: 'M2 8h11a3 3 0 1 0-3-3h2a1 1 0 1 1 1 1H2zM2 12h16a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H2zM2 16h8a2.5 2.5 0 1 1-2.5 2.5h2a.5.5 0 1 0 .5-.5H2z' },
    { n: 'Calamita', d: 'Attiri le spade a terra da lontano', l: 2, g: 1, max: 4, i: 'M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0zM4 5.5h5v2H4zM15 5.5h5v2h-5z' },
    { n: 'Cuore di drago', d: 'Più vita massima e cura completa', l: 3, g: 1, max: 6, i: 'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z' },
    { n: 'Vortice', d: 'Le spade girano e colpiscono più in fretta', l: 4, g: 2, max: 5, i: 'M12 2a10 10 0 1 1-9 5.6l2.6 1.2A7 7 0 1 0 12 5v3L7 3.5 12-1zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z' },
    { n: 'Filo tagliente', d: 'Ogni colpo è più potente', l: 5, g: 2, max: 6, i: 'M20 2l2 2-11 13-4-4zM6 14l4 4-2 1-1 3-5-5 3-1z' },
    { n: 'Tempra', d: 'Le tue spade si rompono meno', l: 6, g: 3, max: 6, i: 'M12 1l9 4v7c0 5-4 9-9 11-5-2-9-6-9-11V5zM12 5L7 7v5c0 3 2 5 5 7z' },
    { n: 'Fabbro eterno', d: 'Crei una nuova spada ogni pochi secondi', l: 7, g: 3, max: 4, i: 'M2 6h14l6 3c-2 3-5 4-8 4v3l4 2v3H5v-3l4-2v-3C5 13 2 10 2 6z' },
    { n: 'Sete di sangue', d: 'Ti curi a ogni nemico abbattuto', l: 8, g: 4, max: 4, i: 'M12 1c4 6 7 9 7 14a7 7 0 0 1-14 0c0-5 3-8 7-14zM9 14a3 3 0 0 0 3 4v-2a1.500 1.500 0 0 1-1.300-2z' },
    { n: 'Fulmine', d: 'Un fulmine spezza le spade del nemico vicino', l: 9, g: 5, max: 5, i: 'M14 1L4 14h6l-2 9 11-14h-7z' },
    { n: 'Scudo runico', d: 'Blocca un colpo al corpo, poi si ricarica', l: 10, g: 5, max: 4, i: 'M12 1l9 4v7c0 5-4 9-9 11-5-2-9-6-9-11V5zM11 6v5H7v2h4v5h2v-5h4v-2h-4V6z' },
    { n: 'Nova di gelo', d: 'Un’onda gelida rallenta chi ti circonda', l: 12, g: 6, max: 4, i: 'M11 1h2v8l7-4 1 1.700-7 4.300 7 4-1 1.800-7-4V23h-2v-8.200l-7 4-1-1.800 7-4-7-4.300L4 5l7 4z' },
    { n: 'Ascesa', d: 'Il tuo elemento più debole sale di livello', l: 6, g: 4, max: 9, i: 'M12 1l9 9h-5v5H8v-5H3zM8 17h8v2H8zM8 21h8v2H8z' }
  ];
  const req = (G, i) => ({ l: POWERS[i].l + G.pw[i] * 2, g: Math.min(POWERS[i].g + G.pw[i], 11 + G.pw[i]) });
  const can = (G, i) => { const r = req(G, i); return G.lvl >= r.l && G.P.g >= r.g; };

  // ---- terreno procedurale ----
  const hash = (a, b, s) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const noise = (x, z, s) => { const X = Math.floor(x), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(z - Z), h = (a, b) => hash(a, b, s) / 4294967295; return lerp(lerp(h(X, Z), h(X + 1, Z), u), lerp(h(X, Z + 1), h(X + 1, Z + 1), u), v); };
  const BIO = [
    { n: 'Prateria', c: '#6cc04a', s: '#a9e4ff', t: .5, m: .42, p: [['tuft', 7], ['flower', 5], ['tree', 2], ['rock', 1], ['pebble', 2]] },
    { n: 'Bosco stregato', c: '#3f8f3c', s: '#9fd6c8', t: .46, m: .72, p: [['tree', 4], ['pine', 4], ['shroom', 3], ['tuft', 5], ['rock', 1]] },
    { n: 'Deserto dei re', c: '#efc677', s: '#ffe3b0', t: .78, m: .28, p: [['cactus', 3], ['sandrock', 2], ['drytuft', 4], ['pebble', 2]] },
    { n: 'Picchi gelati', c: '#cfe3f0', s: '#cfeaff', t: .2, m: .5, p: [['snowpine', 4], ['crystal', 1.5], ['rock', 1], ['pebble', 1]] },
    { n: 'Terre di lava', c: '#6b4a4a', s: '#ffb38a', t: .8, m: .68, p: [['lava', 3], ['rock', 1], ['dead', 1], ['pebble', 3]] },
    { n: 'Cimitero antico', c: '#7c8a78', s: '#c3c9dc', t: .28, m: .8, p: [['grave', 3], ['dead', 3], ['shroom', 1], ['drytuft', 3]] }
  ].map(b => ({ ...b, col: new T.Color(b.c), sky: new T.Color(b.s) }));
  const CH = 24; let seed = 1, off = [0, 0];
  const weights = (x, z) => {
    x = x / 62 + off[0]; z = z / 62 + off[1];
    const st = v => clamp((v - .5) * 1.75 + .5, 0, 1), t = st(noise(x, z, seed) * .75 + noise(x * 2.3, z * 2.3, seed + 7) * .25), m = st(noise(x, z, seed + 99) * .75 + noise(x * 2.3, z * 2.3, seed + 31) * .25);
    let s = 0; const w = BIO.map(b => { const d = (t - b.t) ** 2 + (m - b.m) ** 2, k = Math.exp(-d * 90); s += k; return k; }); return w.map(k => k / (s || 1));
  };
  const biome = (x, z) => { const w = weights(x, z); let b = 0; w.forEach((k, i) => { if (k > w[b]) b = i; }); return b; };
  const pcache = new Map();
  const propsOf = (cx, cz) => {
    const k = cx + ',' + cz; let a = pcache.get(k); if (a) return a;
    const r = rng(hash(cx, cz, seed)); a = [];
    for (let i = 0; i < 17; i++) {
      const x = (cx + r()) * CH, z = (cz + r()) * CH, L = BIO[biome(x, z)].p; let t = r() * L.reduce((s, q) => s + q[1], 0), type = L[0][0];
      for (const q of L) { t -= q[1]; if (t <= 0) { type = q[0]; break; } }
      const s = .8 + r() * .55; if (x * x + z * z < 30 && PROPS[type].r) continue; a.push({ x, z, type, s, r: PROPS[type].r * s, a: r() * 6.28 });
    }
    if (pcache.size > 400) pcache.clear(); pcache.set(k, a); return a;
  };
  const setSeed = s => { seed = s; pcache.clear(); const r = rng(s); off = [0, 0]; for (let i = 0; i < 400; i++) { const o = [r() * 50, r() * 50]; off = o; if (weights(0, 0)[0] > .75) break; } };

  // ---- stato (sempre semplice JSON, così si salva per intero) ----
  const pw = g => 1.6 ** g;
  const fresh = () => ({ v: 1, id: Date.now().toString(36) + Math.floor(R() * 1e6).toString(36), seed: Math.floor(R() * 1e9), t: 0, lvl: 1, xp: 0, fg: 0, kills: 0, pups: 0, boss: 75, bn: 0, spawn: 1, nid: 1, pw: POWERS.map(() => 0), sh: 1, tb: 3, tl: 4, tn: 6, dash: 0, dt: 0, el: [], mg: 0, be: [], P: { lk: 't0', x: 0, z: 0, vx: 0, vz: 0, kx: 0, kz: 0, a: 0, n: 5, g: 0, edge: 1, rot: 0, r: .7, hp: 100, mhp: 100, inv: 2, sc: 1 }, E: [], D: [], B: [], A: {} });
  const caps = [10, 16, 22, 28];
  const rings = n => { let k = 0; while (n > 0 && k < 4) { n -= caps[k++]; } return k; };
  const reach = e => e.n < 1 ? e.r * e.sc : e.r * e.sc + .35 + (rings(e.n) - 1) * (.35 + swLen(e.g) * .42) + swLen(e.g) * (e.sc > 1.3 ? 1.25 : 1);
  const foeLook = e => { const [a, b] = KINDS[e.k].el; return e.g < 3 ? 't' + e.g : e.g < 4 ? 't4' : 'e' + a + (e.g > 6 ? b : '') + (e.g > 9 ? (a + b + 3) % 10 : ''); };
  const setLook = e => { e.lk = foeLook(e); return e; }, cs = {}, cOf = e => cs[e.lk] || (cs[e.lk] = spec(e.lk || 't0').disc);
  // livello totale di un elemento posseduto: da qui dipendono i suoi effetti
  const lv = (G, t) => { let s = 0; for (const e of G.el) if (e.t === t) s += e.l; return Math.min(s, 15); };
  const force = G => (1 + G.pw[5] * .15) * (1 + Math.min(.45, lv(G, 9) * .05)), tough = G => (1 + G.pw[6] * .16) * (1 + Math.min(.6, lv(G, 2) * .06));
  const regrade = (G, quiet) => { const P = G.P, old = P.g; P.g = ELEM.grade(G.el); P.lk = ELEM.look(G.el); P.edge = pw(P.g); if (P.g > G.mg) { G.mg = P.g; G.be = G.el.map(e => e.t); } if (!quiet) { ev('grade', P.g - old); burst(P.x, 1, P.z, cOf(P), 40, 9); fx.push({ k: 'ring', x: P.x, z: P.z, t: 0, d: .7, r: 9, c: cOf(P) }); } };
  const maxN = G => 22 + G.pw[0] * 5;
  const power = (G, e) => Math.round(e.n * pw(e.g) * 10 * (e === G.P ? force(G) : 1));
  const needX = l => 20 + l * 14 + l * l * 2.2, needF = g => 3.6 + g * 2.7 + g * g * .25;
  const score = G => Math.floor(G.t) * (G.mg + 1) * 10;
  let ev = () => {}; const fx = []; // effetti solo grafici

  const addSw = (G, n) => { const P = G.P, m = maxN(G); P.n += n; if (P.n > m) { forge(G, (P.n - m) * .2); P.n = m; } };
  const forge = (G, v) => { G.fg += v; while (G.fg >= needF(G.P.g)) { if (!G.el.length) { G.fg = needF(G.P.g); return; } G.fg -= needF(G.P.g); empower(G); } };
  const empower = G => { const w = G.el.reduce((a, b) => b.l < a.l ? b : a), P = G.P; w.l++; P.n = Math.min(maxN(G), P.n + 2); regrade(G); ev('elup', w); }; // sale l'elemento più debole
  const gainX = (G, v) => { G.xp += v; while (G.xp >= needX(G.lvl)) { G.xp -= needX(G.lvl); G.lvl++; const P = G.P; P.mhp += 8; P.hp = Math.min(P.mhp, P.hp + 25); ev('level', G.lvl); fx.push({ k: 'ring', x: P.x, z: P.z, t: 0, d: .6, r: 5, c: '#ffffff' }); } };
  const burst = (x, y, z, c, n, v) => { if (Math.hypot(x - camP.x, z - camP.z) > 32) return; for (let i = 0; i < n; i++) { const a = R() * TAU, s = v * (.4 + R() * .6); parts.push({ x, y, z, vx: Math.cos(a) * s, vy: 2 + R() * v * .7, vz: Math.sin(a) * s, l: .5 + R() * .4, s: .08 + R() * .12, c }); } if (parts.length > 300) parts.splice(0, parts.length - 300); };
  const text = (x, z, s, c) => fx.push({ k: 'txt', x, z, t: 0, d: .9, s, c });
  let parts = [], deb = [], shake = 0;

  const spawn = (G, boss) => {
    const P = G.P, a = R() * TAU, d = boss ? 24 : Math.min(26, 14.5 + reach(P) * 1.6) + R() * (G.t < 12 ? 3 : 8), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, b = biome(x, z);
    const ok = KN.filter(k => KINDS[k].t0 <= G.t + (boss ? 200 : 0)), near = ok.filter(k => KINDS[k].b.includes(b)), k = boss ? pick(['oni', 'knight', 'drago', 'golem', 'mage', 'mummy', 'vamp', 'ronin']) : pick(near.length && R() < .8 ? near : ok), K = KINDS[k];
    const tt = (G.t / 46) ** 1.12, weak = G.t < 14 || R() < Math.max(.2, .42 - G.t / 2400); let g = weak ? Math.min(P.g, tt) - R() * 1.6 : Math.max(tt, lerp(P.g, tt, .4)) + gauss() * .9;
    g = Math.max(0, Math.round(boss ? Math.max(P.g, tt) + .4 : g));
    let n = boss ? Math.round(12 + G.t / 16) : Math.max(1, Math.round((weak ? 1.5 + G.t / 60 : 3 + G.t / 20) * (.6 + R() * .8))); if (weak) n = Math.min(n, Math.max(1, Math.round(P.n * .65)));
    const sc = boss ? 1.75 : .95 + R() * .2, hp = boss ? 12 + G.bn * 3 : K.hp;
    G.E.push(setLook({ id: G.nid++, k, x, z, vx: 0, vz: 0, kx: 0, kz: 0, a: 0, n: Math.min(n, boss ? 76 : 48), g, edge: pw(g), rot: R() * 6, r: K.r * .8, sc, hp, mhp: hp, boss: boss ? 1 : 0, st: 'w', th: 0, wa: R() * TAU, slow: 0, sp: 2, hit: 0, ph: R() * 6, tg: 0 }));
    if (boss) { G.bn++; ev('boss', K.n); }
  };
  const drop = (G, x, z, g, n, lk) => { for (let i = 0; i < n; i++) { const a = R() * TAU, d = .6 + R() * 2; G.D.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, g, lk, a: R() * 6, t: 0 }); } if (G.D.length > 90) G.D.splice(0, G.D.length - 90); };
  const foeUp = (G, e, v) => { // un mostro guadagna forgia e sale di grado
    if (e.boss) return; e.fg = (e.fg || 0) + v; while (e.fg >= needF(e.g) * .3) { e.fg -= needF(e.g) * .3; e.g++; setLook(e); e.edge = pw(e.g); e.n = Math.min(48, e.n + 2); e.hp = e.mhp; if (Math.hypot(e.x - G.P.x, e.z - G.P.z) < 24) { fx.push({ k: 'ring', x: e.x, z: e.z, t: 0, d: .6, r: 4.5, c: cOf(e) }); text(e.x, e.z, 'Grado ' + (e.g + 1), '#ffffff'); burst(e.x, 1, e.z, cOf(e), 16, 6); } }
  };
  const kill = (G, e, by) => {
    const byP = by === G.P;
    const ix = G.E.indexOf(e); if (ix < 0) return; G.E.splice(ix, 1); burst(e.x, 1, e.z, cOf(e), e.boss ? 60 : 18, e.boss ? 12 : 7); fx.push({ k: 'ring', x: e.x, z: e.z, t: 0, d: .45, r: e.boss ? 9 : 3.5, c: '#ffffff' });
    drop(G, e.x, e.z, e.g, e.boss ? 10 : 1 + Math.floor(R() * 2 + Math.min(2, e.mhp / 4)), e.lk);
    if (!byP) { if (by) { foeUp(G, by, clamp(1.6 * 1.3 ** (e.g - by.g), .5, 4)); by.tg = 0; by.th = 0; } return; } G.kills++; const df = e.g - G.P.g; gainX(G, (17 + e.g * 6) * (e.boss ? 6 : 1)); forge(G, clamp(1.9 * 1.3 ** df, .5, 3.8) * (e.boss ? 4 : 1));
    { const h = 4 * G.pw[8] + (lv(G, 7) ? 2 + lv(G, 7) : 0); if (h) G.P.hp = Math.min(G.P.mhp, G.P.hp + h); } text(e.x, e.z, '+1', '#ffffff'); ev(e.boss ? 'bosskill' : 'kill'); shake = Math.max(shake, e.boss ? .8 : .2);
  };
  // ---- FISICA DELLE LAME ----
  // Ogni spada ha angolo, velocità e inclinazione propri. Una molla la tiene al suo posto nell'anello;
  // quando due lame si toccano davvero rimbalzano, secondo peso e velocità, e solo quelle si consumano.
  const BL = new WeakMap(), angd = a => Math.atan2(Math.sin(a), Math.cos(a));
  const spinOf = (G, e) => e === G.P ? 3.1 * (1 + G.pw[4] * .16) : e.boss ? 2 : 2.5;
  const blades = (e, dt = 0, spin = 2.5) => {
    let L = BL.get(e); if (!L) BL.set(e, L = []); if (L.length > e.n) L.length = Math.max(0, e.n);
    let left = e.n, k = 0, i = 0; const len = swLen(e.g) * (e.sc > 1.3 ? 1.25 : 1), b0 = e.r * e.sc + .35;
    while (left > 0 && k < 4) {
      const m = Math.min(left, caps[k]), d = k % 2 ? -1 : 1, r = b0 + k * (.35 + swLen(e.g) * .42), om = spin * d * (1 - k * .12), base = e.rot * d * (1 - k * .12);
      for (let j = 0; j < m; j++, i++) {
        const to = base + j / m * TAU; let q = L[i]; if (!q) L[i] = q = { a: to, w: om, b: 0, bw: 0, r: r * .5, s: .1, cd: 0, up: 0, uw: 0 };
        if (dt) { q.cd -= dt; q.w += (angd(to - q.a) * 55 - (q.w - om) * 8) * dt; q.a += q.w * dt; q.bw += (-q.b * 150 - q.bw * 11) * dt; q.b = clamp(q.b + q.bw * dt, -1.1, 1.1); q.uw += (-q.up * 120 - q.uw * 10) * dt; q.up = clamp(q.up + q.uw * dt, -.6, .6); q.r = lerp(q.r, r, 1 - Math.exp(-9 * dt)); q.s = Math.min(1, q.s + dt * 5); }
        q.d = d; q.k = k; q.y = q.a + d * .32 + q.b; const ca = Math.cos(q.a), sa = Math.sin(q.a); q.x0 = e.x + ca * q.r; q.z0 = e.z + sa * q.r; q.x1 = q.x0 + Math.cos(q.y) * len; q.z1 = q.z0 + Math.sin(q.y) * len;
      }
      left -= m; k++;
    }
    return L;
  };
  const SP = { x: 0, z: 0 };
  const touch = (a, b) => { // due lame si incrociano? il punto finisce in SP
    const rx = a.x1 - a.x0, rz = a.z1 - a.z0, sx = b.x1 - b.x0, sz = b.z1 - b.z0, c = rx * sz - rz * sx, qx = b.x0 - a.x0, qz = b.z0 - a.z0; if (Math.abs(c) < 1e-5) return false;
    const t = (qx * sz - qz * sx) / c, u = (qx * rz - qz * rx) / c; if (t < .02 || t > 1.07 || u < .02 || u > 1.07) return false; SP.x = a.x0 + rx * t; SP.z = a.z0 + rz * t; return true;
  };
  const spark = (x, z, dx, dz, v, n, c) => { for (let i = 0; i < n; i++) { const s = v * (.35 + R() * .9), f = gauss() * .55, k = Math.cos(f), h = Math.sin(f); parts.push({ x, y: 1, z, vx: (dx * k - dz * h) * s, vy: 1 + R() * v * .45, vz: (dx * h + dz * k) * s, l: .16 + R() * .28, s: .05 + R() * .05, c: R() < .45 ? '#ffffff' : c, q: 1 }); } parts.push({ x, y: 1.05, z, vx: 0, vy: 0, vz: 0, l: .07, s: .42, c: '#ffffff', f: 1 }); if (parts.length > 340) parts.splice(0, parts.length - 340); };
  const near = e => Math.hypot(e.x - camP.x, e.z - camP.z) < 30;
  const snap = (e, q, dx, dz, v) => { // la lama si spezza in due: il moncone cade, la punta vola via
    if (!near(e)) return; const len = swLen(e.g), x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2, ry = Math.PI / 2 - q.y;
    for (const part of [1, 2]) { const f = part === 2 ? 1 : .45; deb.push({ x: part === 2 ? x : q.x0, y: 1, z: part === 2 ? z : q.z0, vx: dx * v * f + gauss() * 2.5, vy: (4 + R() * 4) * (part === 2 ? 1.15 : .7), vz: dz * v * f + gauss() * 2.5, rx: 0, ry, rz: R() * 6, wx: (6 + R() * 14) * (R() < .5 ? -1 : 1), wy: gauss() * 9, l: 1.5 + R() * .7, L: len, lk: e.lk, p: part }); }
    if (deb.length > 70) deb.splice(0, deb.length - 70);
  };
  const cutRing = (G, e, dmg, o, q) => { // q = la lama che ha preso il colpo
    if (e.n < 1) return 0; if (e === G.P) dmg /= tough(G); e.edge -= dmg; let c = 0; const L = BL.get(e);
    while (e.edge <= 0 && e.n > 0) { e.n--; c++; e.edge += pw(e.g); if (L && L.length) { let i = q ? L.indexOf(q) : -1; if (i < 0) { let bd = 1e9; L.forEach((b, n) => { const d = (b.x1 - o.x) ** 2 + (b.z1 - o.z) ** 2; if (d < bd) { bd = d; i = n; } }); } const b = L.splice(i, 1)[0]; q = null; if (c < 4) { const d = Math.hypot(b.x1 - o.x, b.z1 - o.z) || 1; snap(e, b, (b.x1 - o.x) / d, (b.z1 - o.z) / d, 7); } } }
    if (e.n < 1) e.edge = pw(e.g); return c;
  };
  const touchFx = (G, e, x, z) => { // effetti degli elementi del giocatore sul nemico toccato
    if (lv(G, 0)) { e.brn = 2.5; } if (lv(G, 5)) e.slow = Math.max(e.slow, .7 + lv(G, 5) * .12);
    if (lv(G, 4) && R() < .05 + lv(G, 4) * .012 && (G.zap || 0) <= 0) { G.zap = .5; let b = null, bd = 9; for (const o of G.E) { const d = Math.hypot(o.x - e.x, o.z - e.z); if (o !== e && d < bd) { bd = d; b = o; } } b = b || e; fx.push({ k: 'arc', x, z, x2: b.x, z2: b.z, t: 0, d: .22, s: R() * 99 }); ev('bolt'); if (b.n > 0) cutRing(G, b, pw(G.P.g) * (1 + lv(G, 4) * .12), G.P); }
  };
  const meet = (G, A, B, dt) => { // anello contro anello
    const P = G.P, dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || .01, ra = reach(A), rb = reach(B); if (d > ra + rb + .1) { B.bud = 0; return; }
    const ux = dx / d, uz = dz / d, pa = pw(A.g) * (A === P ? force(G) : 1), pb = pw(B.g), c = 1 + Math.floor(Math.min(A.n, B.n) / 9), rate = A === P ? 8 * (1 + G.pw[4] * .16) : 5.5;
    const hit = (qa, qb) => { const ca = cutRing(G, B, pa * (.85 + R() * .35), A, qb); cutRing(G, A, pb * (.85 + R() * .35), B, qa); if (A === P && ca && lv(G, 8) && R() < .1 + lv(G, 8) * .02) addSw(G, 1); if (A === P && KINDS[B.k].steal && R() < .15 && A.n > 1) { A.n--; B.n++; } };
    B.bud = Math.min(c * 2.5, (B.bud || 0) + dt * rate * c);
    if (!near(A) && !near(B)) { while (B.bud >= 1 && A.n > 0 && B.n > 0) { B.bud--; hit(); } return; }
    const LA = BL.get(A) || blades(A), LB = BL.get(B) || blades(B), ma = 1 + A.g * .16 + (A.boss ? 2 : 0), mb = 1 + B.g * .16 + (B.boss ? 2 : 0), sa = mb / (ma + mb), sb = 1 - sa; let hits = 0;
    const CA = LA.filter(q => q.cd <= 0 && Math.hypot(q.x1 - B.x, q.z1 - B.z) < rb + .3), CB = LB.filter(q => q.cd <= 0 && Math.hypot(q.x1 - A.x, q.z1 - A.z) < ra + .3);
    for (const a of CA) { if (hits > 3) break; for (const b of CB) { if (b.cd > 0 || !touch(a, b)) continue;
      // velocità delle due lame nel punto di contatto
      const x = SP.x, z = SP.z, va = [-(z - A.z) * a.w + A.vx, (x - A.x) * a.w + A.vz], vb = [-(z - B.z) * b.w + B.vx, (x - B.x) * b.w + B.vz], rx = va[0] - vb[0], rz = va[1] - vb[1], rel = Math.hypot(rx, rz) || .1, j = clamp(rel, 3, 20), ga = Math.sign(a.w) || a.d, gb = Math.sign(b.w) || b.d;
      a.w -= ga * j * 1.15 * sa; b.w -= gb * j * 1.15 * sb; a.bw -= ga * j * 2.4 * sa; b.bw -= gb * j * 2.4 * sb; a.uw += j * .35 * sa * (R() < .5 ? 1 : -1); b.uw += j * .35 * sb * (R() < .5 ? 1 : -1); a.cd = b.cd = .1;
      A.kx -= ux * j * .11 * sa; A.kz -= uz * j * .11 * sa; B.kx += ux * j * .11 * sb; B.kz += uz * j * .11 * sb;
      const dirx = rx / rel, dirz = rz / rel; spark(x, z, dirx, dirz, 4 + j * .55, 2 + Math.round(j * .28), cOf(R() < .5 ? A : B)); hits++;
      if (A === P) { ev('clash', { g: Math.max(A.g, B.g), v: j }); shake = Math.max(shake, .05 + j * .006); touchFx(G, B, x, z); }
      if (B.bud >= 1 && A.n > 0 && B.n > 0) { B.bud--; hit(a, b); } break; } }
  };
  const hurt = (G, d, x, z) => {
    const P = G.P; if (P.inv > 0) return;
    if (G.pw[10] && G.sh) { G.sh = 0; G.ts = 16 - G.pw[10] * 2.5; P.inv = .8; ev('shield'); fx.push({ k: 'ring', x: P.x, z: P.z, t: 0, d: .5, r: 4, c: '#7fd8ff' }); return; }
    P.hp -= d; P.inv = .5; shake = .5; const a = Math.atan2(P.z - z, P.x - x); P.kx += Math.cos(a) * 11; P.kz += Math.sin(a) * 11; text(P.x, P.z, '-' + Math.round(d), '#ff3b30'); burst(P.x, 1, P.z, '#ff3b30', 12, 6); ev('hurt');
    if (P.hp <= 0) { P.hp = 0; G.over = 1; burst(P.x, 1, P.z, '#ffffff', 50, 10); ev('over'); }
  };
  const clash = (G, A, B) => {
    const P = G.P, dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || .01, ra = reach(A), rb = reach(B); if (d > ra + rb - .25) return;
    const ux = dx / d, uz = dz / d, pa = pw(A.g) * (A === P ? force(G) : 1), pb = pw(B.g) * (B === P ? force(G) : 1);
    if (A.n > 0 && B.n > 0) return;
    const hitBody = (at, df, pAt) => { // il portatore di spade colpisce un corpo senza difese
      if (df === P) { const q = at.g - P.g; hurt(G, clamp(17 + q * 4, 8, 45) + G.t / 40, at.x, at.z); }
      else { df.hp -= at === P ? 1 + G.pw[5] * .2 : .6; df.hit = .12; const a = Math.atan2(df.z - at.z, df.x - at.x); df.kx += Math.cos(a) * 2; df.kz += Math.sin(a) * 2; burst(df.x, 1, df.z, '#ffffff', 3, 5); if (at === P) ev('slash'); if (df.hp <= 0) kill(G, df, at); }
    };
    if (A.n > 0) hitBody(A, B, pa); else if (B.n > 0) hitBody(B, A, pb); else if (A === P && d < ra + rb) hurt(G, 7, B.x, B.z);
  };
  const push = (o, x, z, r) => { const dx = o.x - x, dz = o.z - z, d = dx * dx + dz * dz; if (d < r * r && d > 1e-4) { const q = Math.sqrt(d), k = (r - q) / q; o.x += dx * k; o.z += dz * k; } };
  const collide = e => { const cx = Math.floor(e.x / CH), cz = Math.floor(e.z / CH), lx = e.x / CH - cx, lz = e.z / CH - cz; for (let i = lx < .1 ? -1 : 0; i <= (lx > .9 ? 1 : 0); i++) for (let j = lz < .1 ? -1 : 0; j <= (lz > .9 ? 1 : 0); j++) for (const q of propsOf(cx + i, cz + j)) if (q.r) push(e, q.x, q.z, q.r + e.r * .6); };
  // elementi e fontane: nascono con la mappa; ogni ambiente ne favorisce alcuni
  const BEL = [[3, 6, 7, 4], [6, 8, 1, 2], [2, 7, 3, 0], [5, 1, 3, 9], [0, 2, 9, 4], [8, 4, 9, 5]];
  const elLevel = G => 1 + Math.floor(G.t / 100);
  const preview = (G, t) => { const el = [...G.el, { t, l: 0 }], a = G.P.g, types = el.map(e => e.t); return { from: a, to: ELEM.grade([...G.el, { t, l: G.ask ? G.ask.l : 1 }]), name: ELEM.name(types), fus: ELEM.fusions(types).filter(f => !ELEM.fusions(G.el.map(e => e.t)).includes(f)), opp: ELEM.clashes(types).filter(c => c.includes(t) && !G.el.some(e => e.t === t)) }; };
  const answer = (G, yes) => {
    const q = G.ask; if (!q) return; const A = G.A[q.key]; G.ask = null; if (!A) return; if (!yes) { A.no = 1; return; }
    const P = G.P; if (q.k === 'e' && G.el.length < 5) { A.u = 1; G.el.push({ t: A.t, l: q.l }); G.nel = (G.nel || 0) + 1; P.n = Math.min(maxN(G), P.n + 3); regrade(G); ev('elem', A.t); }
    if (q.k === 'f' && G.el.length) { // la fontana azzera tutto, protegge qualche secondo e richiama tre elementi
      A.dry = 60; A.no = 1; G.el = []; G.fg = 0; P.n = Math.max(P.n, 6); regrade(G, true); P.inv = 6; G.safe = 6; fx.push({ k: 'ring', x: P.x, z: P.z, t: 0, d: .9, r: 12, c: '#7fe0ff' }); burst(P.x, 1, P.z, '#7fe0ff', 50, 10); ev('fount'); for (const e of G.E) { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1; if (d < 14) { e.kx += dx / d * 18; e.kz += dz / d * 18; if (e.tg === -1 && !e.boss) { e.tg = 0; e.cd = 8; } } }
      const s = [...ELEM.LIST.keys()].sort(() => R() - .5); for (let i = 0; i < 3; i++) { const a = i * 2.094 + R(); G.nx = (G.nx || 0) + 1; G.A['x' + G.nx] = { k: 'e', t: s[i], x: A.x + Math.cos(a) * 7.5, z: A.z + Math.sin(a) * 7.5, u: 0 }; }
    }
  };
  const sites = (G, dt, real) => {
    const P = G.P; let best = null, bd = 2.9;
    for (const k in G.A) { const A = G.A[k]; if (!A.k || A.u) continue; const d = Math.hypot(A.x - P.x, A.z - P.z); if (k[0] === 'x' && d > 70) { delete G.A[k]; continue; } if (A.dry > 0) A.dry -= dt; if (A.k === 'f') push(P, A.x, A.z, 2.1); const rng = A.k === 'f' ? 3.8 : 2.9; if (d > rng + 1.6) A.no = 0; if (d < rng && !A.no && (A.k === 'e' ? G.el.length < 5 : G.el.length && !(A.dry > 0)) && d < bd + (A.k === 'f' ? .9 : 0)) { bd = d; best = k; } }
    if (!best) G.ask = null; else if (!G.ask || G.ask.key !== best) { const A = G.A[best]; G.ask = { key: best, k: A.k, t: A.t, l: elLevel(G), at: 0 }; ev('ask'); }
  };
  const altars = G => { // gli altari nascono insieme alla mappa, in base a seme e posizione
    const P = G.P, cx = Math.floor(P.x / CH), cz = Math.floor(P.z / CH);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const X = cx + i, Z = cz + j, k = X + ',' + Z, first = X === 0 && Z === -1; if (G.A[k] || (!X && !Z)) continue; const h = hash(X, Z, seed + 5); const el0 = (X === -1 && Z === -1) || (!X && Z === 1); if (!first) { const q = h % 100, px = (X + .2 + (h >>> 8) % 100 / 166) * CH, pz = (Z + .2 + (h >>> 16) % 100 / 166) * CH;
        if (el0 || (q > 17 && q < 38)) { const x = el0 ? (Z === -1 ? -8 : Z ? 5 : -12) : px, z = el0 ? (Z === -1 ? -7 : Z ? 10 : 6) : pz, b = BEL[biome(x, z)]; G.A[k] = { k: 'e', t: h % 7 < 4 ? b[(h >>> 5) % 4] : (h >>> 9) % 10, x, z, u: 0 }; continue; }
        if (q >= 38 && q < 47) { G.A[k] = { k: 'f', x: px, z: pz, u: 0 }; continue; } }
      if (!first && h % 100 > 17) continue;
      const ok = POWERS.map((_, n) => n).filter(n => { const r = req(G, n); return G.pw[n] < POWERS[n].max && r.l <= G.lvl + 3 && r.g <= P.g + 2; });
      G.A[k] = { x: first ? 6 : (X + .2 + (h >>> 8) % 100 / 166) * CH, z: first ? -11 : (Z + .2 + (h >>> 16) % 100 / 166) * CH, p: first ? 0 : ok.length ? pick(ok) : 0, u: 0 };
    }
  };

  const step = (G, dt, inp) => {
    if (G.ask) { G.ask.at += dt; if (G.ask.at < 3) dt *= .22; } // rallenta mentre scegli
    const P = G.P; G.t += dt; P.inv -= dt; G.dash -= dt; G.dt -= dt;
    // giocatore
    let sp = 6 * (1 + G.pw[1] * .07 + Math.min(.25, lv(G, 3) * .025)); if (lv(G, 1)) P.hp = Math.min(P.mhp, P.hp + dt * (.5 + lv(G, 1) * .25)); G.zap = (G.zap || 0) - dt; G.safe = (G.safe || 0) - dt;
    if (lv(G, 6)) { G.tg6 = (G.tg6 || 0) + dt * (1 + lv(G, 6) * .15); if (G.tg6 > 7) { G.tg6 = 0; if (P.n < maxN(G)) addSw(G, 1); } } if (inp.dash && G.dash <= 0 && (inp.x || inp.z)) { G.dash = 2.6; G.dt = .2; ev('dash'); } if (G.dt > 0) { sp *= 3.1; burst(P.x, .4, P.z, '#ffffff', 1, 2); }
    const k = 1 - Math.exp(-14 * dt); P.vx = lerp(P.vx, inp.x * sp, k); P.vz = lerp(P.vz, inp.z * sp, k);
    for (const e of [P, ...G.E]) { e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt; const f = Math.exp(-7 * dt); e.kx *= f; e.kz *= f; e.rot = (e.rot + dt * spinOf(G, e)) % (TAU * 25); if (Math.hypot(e.vx, e.vz) > .3) { let q = Math.atan2(e.vx, e.vz) - e.a; q = Math.atan2(Math.sin(q), Math.cos(q)); const w = q * (1 - Math.exp(-(e === P ? 12 : 6.5) * dt)); e.a += w; e.tr = lerp(e.tr || 0, clamp(w / dt, -5, 5), Math.min(1, 6 * dt)); } else e.tr = (e.tr || 0) * .9; const sp = Math.hypot(e.vx, e.vz); e.am = lerp(e.am || 0, clamp(sp / 4.2, 0, 1.25), 1 - Math.exp(-8 * dt)); e.ph = ((e.ph || 0) + sp * dt * (e === P ? 2.6 : KINDS[e.k].heavy ? 1.75 : 2.5) / e.sc) % (TAU * 60); collide(e); }
    if (P.n < 1) { G.tb -= dt; if (G.tb <= 0) { addSw(G, 2); G.tb = 2.6; } } else if (G.pw[7]) { G.tb -= dt; if (G.tb <= 0) { if (P.n < maxN(G)) addSw(G, 1); G.tb = 6.5 - G.pw[7] * 1.1; } } else G.tb = 2.6;
    if (G.pw[9]) { G.tl -= dt; if (G.tl <= 0) { let b = null, bd = 13; for (const e of G.E) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } } if (b) { G.tl = 7 - G.pw[9] * .8; fx.push({ k: 'bolt', x: b.x, z: b.z, t: 0, d: .3, s: R() * 99 }); ev('bolt'); shake = .3; if (b.n > 0) cutRing(G, b, pw(P.g) * (2 + G.pw[9]), P); else { b.hp -= 3; if (b.hp <= 0) kill(G, b, P); } } else G.tl = .5; } }
    if (G.pw[11]) { G.tn -= dt; if (G.tn <= 0) { G.tn = 10 - G.pw[11]; fx.push({ k: 'ring', x: P.x, z: P.z, t: 0, d: .7, r: 11, c: '#8fe6ff' }); ev('nova'); for (const e of G.E) if (Math.hypot(e.x - P.x, e.z - P.z) < 11) e.slow = 2 + G.pw[11] * .5; } }
    if (G.pw[10] && !G.sh) { G.ts -= dt; if (G.ts <= 0) G.sh = 1; }
    // comparsa dei nemici: casuale, sempre più fitta
    G.spawn -= dt; const want = Math.min(19, 10 + G.t / 34); if (G.spawn <= 0) { G.spawn = G.t < 5 ? .3 : .45 + R() * .8; if (G.E.length < want) spawn(G); }
    G.boss -= dt; if (G.boss <= 0) { G.boss = 80; spawn(G, 1); }
    // nemici
    // Solo i re inseguono senza sosta. Gli altri scelgono una preda (te o un altro mostro), dopo qualche
    // secondo si stancano, raccolgono spade e salgono di grado abbattendo i rivali.
    const pp = power(G, P) + 1, byId = new Map(G.E.map(e => [e.id, e])); let hunters = 0; for (const e of G.E) { e.pq = power(G, e) + 1; if (e.tg === -1 && !e.boss) hunters++; }
    const maxH = 3 + Math.floor(G.t / 75);
    for (const e of G.E) {
      const K = KINDS[e.k], dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz); e.th -= dt; e.slow -= dt; e.hit -= dt; if (e.brn > 0) { e.brn -= dt; e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = .5; burst(e.x, 1.2, e.z, '#ff7a1f', 4, 3); if (e.n > 0) cutRing(G, e, pw(P.g) * (.2 + lv(G, 0) * .04), P); } } e.cd = (e.cd || 0) - dt; e.tt = (e.tt || 0) - dt;
      if (d > 52) { e.dead = 1; continue; }
      if (e.n < 1) { e.rg = (e.rg || 0) + dt; if (e.rg > (e.boss ? 3 : 5)) { e.rg = 0; e.n = e.boss ? 4 : 1; } }
      if (e.boss) e.tg = -1;
      else if (e.th <= 0) {
        e.th = .35 + R() * .5; e.wa += gauss() * .9; let o = e.tg === -1 ? P : byId.get(e.tg); const od = o ? Math.hypot(o.x - e.x, o.z - e.z) : 0;
        if (o && (e.tt <= 0 || od > 17 || e.pq < (o === P ? pp : o.pq) * .6)) { if (e.tg === -1) { e.cd = 6 + R() * 6; hunters--; } e.tg = 0; o = null; }
        if (!o) { // nuova preda
          let bs = .05, b = 0; if (e.cd <= 0 && d < 13 && hunters < maxH && e.n > 0) { const q = e.pq / pp; if (q > .8 || R() < .08 + G.t / 2500) { bs = Math.min(q, 2) / (d + 4); b = -1; } }
          if (e.n > 0) for (const t of G.E) { if (t === e || t.boss) continue; const q = e.pq / t.pq, td = Math.hypot(t.x - e.x, t.z - e.z); if (td > 13 || q < .9) continue; const s = Math.min(q, 2.2) / (td + 4); if (s > bs) { bs = s; b = t.id; } }
          if (b) { e.tg = b; e.tt = 3.5 + R() * 3.5; if (b === -1) hunters++; }
        }
        e.st = e.tg ? 'c' : 'w'; if (!e.tg) { // pericolo vicino: scappa; altrimenti cerca spade a terra
          let fd = 9, f = null; if (pp > e.pq * 2.2 && d < fd) { fd = d; f = P; } for (const t of G.E) if (t !== e && t.tg === e.id) { const td = Math.hypot(t.x - e.x, t.z - e.z); if (td < fd) { fd = td; f = t; } }
          if (f) { e.st = 'f'; e.wa = Math.atan2(e.z - f.z, e.x - f.x); } else { let sd = 9, s = null; for (const q of G.D) { const td = Math.hypot(q.x - e.x, q.z - e.z); if (td < sd) { sd = td; s = q; } } if (s) { e.st = 'g'; e.wa = Math.atan2(s.z - e.z, s.x - e.x); } }
        }
        if (e.tg === -1 && K.dash && d < 11 && R() < .3 && e.slow <= 0) { e.kx += dx / d * 13; e.kz += dz / d * 13; }
      }
      let a = e.wa, v = e.st === 'f' ? .82 : e.st === 'g' ? .75 : .5; const o = e.tg === -1 ? P : byId.get(e.tg); if (o) { a = Math.atan2(o.z - e.z, o.x - e.x); v = o === P ? 1 : .88; }
      const s = K.v * v * (e.boss ? .95 : 1) * (1 + Math.min(1.1, (G.t / 800) ** 1.4)) * (e.slow > 0 ? .4 : 1), q = 1 - Math.exp(-4 * dt); e.vx = lerp(e.vx, Math.cos(a) * s, q); e.vz = lerp(e.vz, Math.sin(a) * s, q);
      if (K.shot && e.tg === -1 && d < 15 && d > 4) { e.sp -= dt; if (e.sp <= 0) { e.sp = 2.8 + R() * 1.5; G.B.push({ x: e.x, z: e.z, vx: dx / d * 8.5, vz: dz / d * 8.5, t: 2.4, g: e.g, c: K.shot }); ev('shot'); } }
    }
    G.E = G.E.filter(e => !e.dead);
    for (let i = 0; i < G.E.length; i++) for (let j = i + 1; j < G.E.length; j++) { const a = G.E[i], b = G.E[j], fight = a.tg === b.id || b.tg === a.id, r = fight ? a.r * a.sc + b.r * b.sc : Math.min(7, reach(a) + reach(b)), dx = b.x - a.x, dz = b.z - a.z, d = dx * dx + dz * dz; if (d < r * r && d > .001) { const q = Math.sqrt(d), k = (r - q) / q * .5 * Math.min(1, dt * (fight ? 8 : 2.2)); a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } }
    // scontri fra anelli di spade
    blades(P, dt, spinOf(G, P)); for (const e of G.E) if (near(e)) blades(e, dt, spinOf(G, e));
    const L = [...G.E]; for (const e of L) if (P.n > 0 && e.n > 0 && !(G.safe > 0)) meet(G, P, e, dt);
    G.ct = (G.ct || 0) - dt; if (G.ct <= 0) { G.ct = .1 / (1 + G.pw[4] * .16); for (const e of L) if (!G.over) clash(G, P, e); }
    G.cu = (G.cu || 0) - dt; const ck2 = G.cu <= 0; if (ck2) G.cu = .14; const byI = new Map(L.map(e => [e.id, e])); for (const a of L) { if (!(a.tg > 0) || a.boss) continue; const b = byI.get(a.tg); if (!b || b.boss || (b.tg === a.id && b.id < a.id) || a.hp <= 0 || b.hp <= 0) continue; if (a.n > 0 && b.n > 0) meet(G, a, b, dt); else if (ck2) clash(G, a, b); }
    // proiettili
    for (const b of G.B) { b.x += b.vx * dt; b.z += b.vz * dt; b.t -= dt; const d = Math.hypot(b.x - P.x, b.z - P.z); if (d < (P.n > 0 ? reach(P) : P.r + .3)) { b.t = 0; burst(b.x, 1, b.z, b.c, 14, 6); if (P.n > 0) { cutRing(G, P, pw(b.g) * 1.6, b); ev('clash'); } else hurt(G, 14, b.x, b.z); } } G.B = G.B.filter(b => b.t > 0);
    // spade a terra
    if (R() < dt * .8 && G.D.length < 60) { const a = R() * TAU, d = 10 + R() * 16; G.D.push({ x: P.x + Math.cos(a) * d, z: P.z + Math.sin(a) * d, g: P.g, lk: P.g < 3 ? 't' + P.g : 'e' + Math.floor(R() * 10), a: R() * 6, t: 0 }); }
    const mg = 1.9 + G.pw[2] * 1.7; for (const s of G.D) { s.t += dt; const dx = P.x - s.x, dz = P.z - s.z, d = Math.hypot(dx, dz); if (s.t > .35 && d < mg + 1) { const v = 15 * dt / (d || 1); s.x += dx * v; s.z += dz * v; } if (s.t > .35 && d < .9) { s.dead = 1; addSw(G, 1); forge(G, .16 * 1.5 ** clamp(s.g - P.g, -2, 3)); ev('pick'); } if (!s.dead && s.t > .8) for (const e of G.E) if (!e.boss && e.n < 48 && Math.hypot(e.x - s.x, e.z - s.z) < 1.2) { s.dead = 1; e.n++; foeUp(G, e, .2 * 1.5 ** clamp(s.g - e.g, -2, 3)); break; } if (d > 55) s.dead = 1; } G.D = G.D.filter(s => !s.dead);
    // altari
    altars(G); sites(G, dt); for (const k in G.A) { const A = G.A[k]; if (A.u || A.k) continue; const d = Math.hypot(A.x - P.x, A.z - P.z); if (d < 1.9) { const i = A.p, full = G.pw[i] >= POWERS[i].max; if (full || can(G, i)) { A.u = 1; G.pups++; takePower(G, i, full); } else if (!A.w) { A.w = 1; ev('locked', { p: i, ...req(G, i) }); } } else A.w = 0; push(P, A.x, A.z, 1.5); }
  };
  const takePower = (G, i, full) => { const P = G.P; if (full) { addSw(G, 8); P.hp = P.mhp; } else { G.pw[i]++; if (i === 0) addSw(G, 5); if (i === 3) { P.mhp += 30; P.hp = P.mhp; } if (i === 12) { if (G.el.length) empower(G); else addSw(G, 6); } if (i === 10) G.sh = 1; } burst(P.x, 1, P.z, '#ffe14d', 40, 9); fx.push({ k: 'ring', x: P.x, z: P.z, t: 0, d: .8, r: 7, c: '#ffe14d' }); ev('power', i); };

  // ---- disegno 3D ----
  let ren, scene, cam, sun, hemi, mat, hero, chunks = [], ck = '', I = {}, W = 1, H = 1, ov, ox, sky = new T.Color('#a9e4ff'), low = false, camP = { x: 0, z: 0, d: 14 }, m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3(), col = new T.Color();
  const inst = (g, m, n, sh) => { const x = new T.InstancedMesh(g, m, n); x.frustumCulled = false; x.castShadow = !!sh; x.count = 0; x.setColorAt(0, col.set('#fff')); scene.add(x); return x; };
  const put = (im, x, y, z, rx, ry, rz, sx, sy, sz, c) => { const i = im.count; if (i >= im.instanceMatrix.count) return; m4.compose(v4.set(x, y, z), q4.setFromEuler(e4.set(rx, ry, rz, 'YXZ')), s4.set(sx, sy, sz)); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(c || '#ffffff')); im.count = i + 1; };
  // le lame di ogni aspetto vengono create quando servono e liberate quando non si vedono più
  const SW = new Map(); let frame = 0;
  const swm = (lk, part = 0) => { const k = (lk || 't0') + part; let m = SW.get(k); if (!m) { const s = spec(lk || 't0'); m = inst(ART.bladeGeo(lk || 't0', part), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, emissive: s.glow || '#000', emissiveIntensity: s.gi * .8 }), part ? 70 : 260, 1); SW.set(k, m); } m.seen = frame; return m; };
  const flush = a => { for (const x of a) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; } };
  const init = (canvas, overlay, skin) => {
    ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); scene.background = sky; scene.fog = new T.Fog(sky, 34, 62); cam = new T.PerspectiveCamera(48, 1, .5, 120);
    hemi = new T.HemisphereLight('#ffffff', '#8a9a7a', 2.1); sun = new T.DirectionalLight('#fff3d6', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; scene.add(hemi, sun, sun.target);
    mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }); const gm = new T.MeshLambertMaterial({ vertexColors: true });
    for (let i = 0; i < 25; i++) { const g = new T.PlaneGeometry(CH, CH, 12, 12); g.rotateX(-Math.PI / 2); g.setAttribute('color', new T.BufferAttribute(new Float32Array(169 * 3), 3)); const m = new T.Mesh(g, gm); m.receiveShadow = true; scene.add(m); chunks.push(m); }
    I.orb = inst(ART.orbGeo(), mat, 40, 1); I.fount = inst(ART.fountGeo(), mat, 20, 1); I.gem = inst(ART.gemGeo(), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#555555' }), 40, 1);
    I.mo = {}; I.hd = {}; I.xt = {}; for (const k of KN) { const K = KINDS[k]; I.mo[k] = inst(ART.merge(K.g()), mat, 24, 1); if (K.hd) I.hd[k] = inst(ART.merge(K.hd()), mat, 24, 1); I.xt[k] = (K.x || []).map(x => inst(ART.merge(x.g()), mat, 24, 1)); }
    I.seg = inst(ART.LIMB.seg(), mat, 260, 1); I.foot = inst(ART.LIMB.foot(), mat, 60, 1); I.hand = inst(ART.LIMB.hand(), mat, 60, 1);
    I.pr = {}; for (const k of PN) I.pr[k] = inst(ART.merge(PROPS[k].g()), mat, 420, PROPS[k].r > 0);
    I.crown = inst(ART.crown(), mat, 6, 1); I.altar = inst(ART.altarGeo(), mat, 30, 1);
    I.disc = inst(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: ART.discTex(), transparent: true, opacity: .5, depthWrite: false }), 30);
    I.beam = inst(new T.CylinderGeometry(.75, .95, 9, 14, 1, true).translate(0, 4.5, 0), new T.MeshBasicMaterial({ transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), 30);
    I.ring = inst(new T.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .75, depthWrite: false, side: T.DoubleSide }), 20);
    I.part = inst(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), 350); I.ball = inst(new T.IcosahedronGeometry(.38, 1), new T.MeshBasicMaterial(), 40);
    I.shield = inst(new T.IcosahedronGeometry(1.45, 2), new T.MeshBasicMaterial({ transparent: true, opacity: .26, depthWrite: false, color: '#7fd8ff' }), 1);
    ov = overlay; ox = ov.getContext('2d'); setHero(skin); size(); addEventListener('resize', size);
  };
  const setHero = s => { if (hero) { scene.remove(hero); hero.traverse(o => o.geometry && o.geometry.dispose()); } hero = ART.hero(s, mat); scene.add(hero); };
  const size = () => { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, low ? 1 : 2); ren.setPixelRatio(d); ren.setSize(W, H, false); ov.width = W * d; ov.height = H * d; ox.setTransform(d, 0, 0, d, 0, 0); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  const setLow = () => { if (low) return; low = true; sun.castShadow = false; size(); };
  const terrain = (px, pz) => {
    const cx = Math.floor(px / CH), cz = Math.floor(pz / CH), k = cx + ',' + cz + ',' + seed; if (k === ck) return; ck = k; let i = 0; for (const t of PN) I.pr[t].count = 0;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const m = chunks[i++], id = (cx + a) + ',' + (cz + b) + ',' + seed; for (const q of propsOf(cx + a, cz + b)) put(I.pr[q.type], q.x, 0, q.z, 0, q.a, 0, q.s, q.s, q.s);
      m.position.set((cx + a + .5) * CH, 0, (cz + b + .5) * CH); const ps = m.geometry.attributes.position, c = m.geometry.attributes.color;
      for (let v = 0; v < ps.count; v++) { const x = ps.getX(v) + m.position.x, z = ps.getZ(v) + m.position.z, w = weights(x, z); let r = 0, g = 0, bl = 0; w.forEach((q, n) => { const o = BIO[n].col; r += o.r * q; g += o.g * q; bl += o.b * q; }); const s = .84 + noise(x / 7, z / 7, seed + 3) * .28; c.setXYZ(v, r * s, g * s, bl * s); } c.needsUpdate = true;
    }
    flush(PN.map(t => I.pr[t]));
  };
  const ring = e => { const L = BL.get(e) && BL.get(e).length === e.n ? BL.get(e) : blades(e), im = swm(e.lk), len = swLen(e.g) * (e.sc > 1.3 ? 1.25 : 1); for (const q of L) put(im, e.x + Math.cos(q.a) * q.r, .95 + q.k * .12, e.z + Math.sin(q.a) * q.r, q.up, Math.PI / 2 - q.y, q.b * .5, len * q.s, len * q.s, len * q.s, '#ffffff'); };
  // ---- animazione dei mostri: anche, ginocchia, spalle, gomiti, testa, code, mantelli e ali ----
  const mm = (base, x, y, z, rx, ry, rz) => new T.Matrix4().multiplyMatrices(base, m4.compose(v4.set(x, y, z), q4.setFromEuler(e4.set(rx, ry, rz, 'YXZ')), s4.set(1, 1, 1))), pool = (im, m, c) => { const i = im.count; if (i >= im.instanceMatrix.count) return; im.setMatrixAt(i, m); im.setColorAt(i, col.set(c)); im.count = i + 1; };
  const limb = (im, base, rx, ry, rz, c) => pool(im, m4.copy(base).scale(s4.set(rx, ry, rz)), c);
  const about = (base, x, y, z, rx, ry, rz) => mm(mm(base, x, y, z, rx, ry, rz), -x, -y, -z, 0, 0, 0);
  const monster = (e, time) => {
    const K = KINDS[e.k], f = e.ph || 0, am = e.am || 0, run = Math.min(1, am), s = Math.sin(f), c = Math.cos(f), br = Math.sin(time * 2.2 + e.id), tint = e.hit > 0 ? '#ff6a5a' : e.slow > 0 ? '#8fd8ff' : '', w = tint || '#ffffff', tc = x => tint || x, turn = clamp((e.tr || 0) * .05, -.22, .22) * run;
    const root = new T.Matrix4().compose(v4.set(e.x, 0, e.z), q4.setFromEuler(e4.set(0, e.a, 0, 'YXZ')), s4.set(e.sc, e.sc, e.sc));
    if (K.mv === 'jelly') { // balzo continuo: si schiaccia, si allunga, atterra morbida
      const q = f * .62, h = (.5 - .5 * Math.cos(q * 2)) * run, v = Math.sin(q * 2) * run, sy = 1 + .16 * (h - .35 * run) + .1 * Math.abs(v) + br * .025, sx = 1 / Math.sqrt(sy); pool(I.mo[e.k], mm(root, 0, h * .5, 0, v * -.1, 0, -turn).scale(s4.set(sx, sy, sx)), w); return 1.75 + h * .5;
    }
    const fl = K.mv === 'float', hv = K.heavy ? 1 : 0, L = K.lg, hip = L ? L[4] : .6, A = (.3 + .42 * run) * Math.min(1, am * 2.2);
    const bob = fl ? .3 + br * .07 : (Math.cos(f * 2) * .035 - .045) * run * (1 + hv * .5) + br * .008;
    const lean = (K.lean || .1) * run + (fl ? .12 * run : .02) + Math.sin(f * 2 + .6) * .02 * run, body = about(mm(root, 0, bob, 0, 0, 0, 0), 0, hip, 0, lean, s * .13 * run * (1 + hv * .4), -turn);
    pool(I.mo[e.k], body, w);
    if (K.hd) pool(I.hd[e.k], about(body, 0, K.hp0, 0, -lean * .75 + Math.sin(f * 2 - .5) * .025 * run + br * .02, -s * .1 * run + Math.sin(time * .9 + e.id) * .12 * (1 - run), turn * .5), w);
    if (L) for (let i = -1; i <= 1; i += 2) { const q = f + (i > 0 ? Math.PI : 0), sw = Math.sin(q), up = Math.max(0, Math.cos(q)), l = L[4] / 2, k = (.12 + up * up * 1.25 * run), th = mm(root, i * L[2], hip + bob, 0, -sw * A - .1 * run - k * .18, 0, 0); limb(I.seg, th, L[3], l, L[3], tc(L[0])); const sh = mm(th, 0, -l, 0, k, 0, 0); limb(I.seg, sh, L[3] * .86, l * .9, L[3] * .86, tc(L[1])); limb(I.foot, mm(sh, 0, -l * .86, 0, -k * .45 + sw * A * .5, 0, 0), L[3], L[3] * .8, L[3], tc(L[1])); }
    const R4 = K.ar; if (R4) for (let i = -1; i <= 1; i += 2) { const sw = Math.sin(f + (i > 0 ? 0 : Math.PI)), l = R4[5] / 2, up = mm(body, i * R4[4], R4[3], 0, fl ? -.75 + br * .12 : -sw * A * .95 + .1 * run + br * .03, 0, i * (.3 - .1 * run)), lo = mm(up, 0, -l, 0, fl ? -.5 : -.35 - run * .65 - Math.max(0, sw) * .35 * run, 0, 0); limb(I.seg, up, R4[6], l, R4[6], tc(R4[0])); limb(I.seg, lo, R4[6] * .9, l, R4[6] * .9, tc(R4[1])); limb(I.hand, mm(lo, 0, -l * 1.05, 0, 0, 0, 0), R4[6] * 1.25, R4[6] * 1.25, R4[6] * 1.25, tc(R4[2])); }
    (K.x || []).forEach((x, i) => { const t = time * 2.6 + e.id, flap = Math.sin(time * 7 + e.id) * .38; let r = [0, 0, 0]; if (x.m === 'tail') r = [Math.sin(f * 2) * .07 * run + br * .05, Math.sin(t) * .22 - s * .16 * run - (e.tr || 0) * .06, 0]; if (x.m === 'cape') r = [.12 + run * .65 + Math.sin(time * 8 + e.id) * .06 * (run + .3), Math.sin(t) * .05, turn]; if (x.m === 'skirt') r = [.25 * run + br * .05, 0, Math.sin(t) * .06]; if (x.m === 'staff') r = [.12 + br * .05, 0, -.1]; if (x.m === 'wingL') r = [0, .3, -flap]; if (x.m === 'wingR') r = [0, -.3, flap]; pool(I.xt[e.k][i], mm(body, ...x.at, ...r), w); });
    return ({ golem: 2.85, drago: 2.85, oni: 2.75, mage: 3, knight: 2.75 }[e.k] || 2.5) + bob;
  };
  const proj = (x, y, z) => { v4.set(x, y, z).project(cam); return [(v4.x + 1) / 2 * W, (1 - v4.y) / 2 * H, v4.z]; };
  const paths = POWERS.map(q => new Path2D(q.i));
  const label = (s, x, y, f, c, st = '#16212b') => { ox.font = `800 ${f}px "Alegreya Sans",sans-serif`; ox.textAlign = 'center'; ox.lineJoin = 'round'; ox.lineWidth = f * .28; ox.strokeStyle = st; ox.strokeText(s, x, y); ox.fillStyle = c; ox.fillText(s, x, y); };

  const epaths = ELEM.LIST.map(q => new Path2D(q.i));
  const badge = (x, y, r, bg, path, fg) => { ox.save(); ox.translate(x, y); ox.beginPath(); ox.arc(0, 0, r, 0, TAU); ox.fillStyle = bg; ox.fill(); ox.lineWidth = 3; ox.strokeStyle = '#16212b'; ox.stroke(); const k = r / 15; ox.scale(k, k); ox.translate(-12, -12); ox.lineWidth = 2.4; ox.stroke(path); ox.fillStyle = fg; ox.fill(path, 'evenodd'); ox.restore(); };
  // mode: menu | play | pause | over
  const draw = (G, mode, dt, time, hud) => {
    const P = G.P, menu = mode === 'menu'; terrain(P.x, P.z);
    const w = weights(P.x, P.z), tc = { r: 0, g: 0, b: 0 }; w.forEach((k, i) => { tc.r += BIO[i].sky.r * k; tc.g += BIO[i].sky.g * k; tc.b += BIO[i].sky.b * k; }); sky.lerp(tc, 1 - Math.exp(-2 * dt));
    // telecamera che segue il personaggio
    const por = H > W ? 1.28 : 1, want = menu ? (H > W ? 9.2 : 7.4) : (12.5 + reach(P) * 1.55) * por, f = 1 - Math.exp(-(menu ? 4 : 7) * dt); camP.x = lerp(camP.x, P.x, menu ? 1 : 1 - Math.exp(-9 * dt)); camP.z = lerp(camP.z, P.z, menu ? 1 : 1 - Math.exp(-9 * dt)); if (Math.hypot(camP.x - P.x, camP.z - P.z) > 20) { camP.x = P.x; camP.z = P.z; } camP.d = lerp(camP.d, want, f); camP.e = lerp(camP.e ?? .35, menu ? .36 : .96, f);
    shake *= Math.exp(-6 * dt); const sx = gauss() * shake * .5, sz = gauss() * shake * .5;
    cam.position.set(camP.x + sx, 1 + Math.sin(camP.e) * camP.d, camP.z + Math.cos(camP.e) * camP.d + sz); cam.lookAt(camP.x + sx, 1, camP.z + sz);
    if (menu) { const wide = W > 820; cam.setViewOffset(W, H, wide ? -W * .2 : 0, wide ? 0 : H * (hud.low ? .25 : .16), W, H); } else cam.clearViewOffset();
    sun.position.set(P.x - 14, 26, P.z + 12); sun.target.position.set(P.x, 0, P.z); scene.fog.near = camP.d + 20; scene.fog.far = camP.d + 46;
    frame++; for (const [k, m] of SW) { m.count = 0; if (SW.size > 30 && frame - m.seen > 400) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); SW.delete(k); } }
    const all = [I.orb, I.fount, I.gem, ...Object.values(I.mo), ...Object.values(I.hd), ...Object.values(I.xt).flat(), I.seg, I.foot, I.hand, I.crown, I.altar, I.disc, I.beam, I.ring, I.part, I.ball, I.shield]; for (const x of all) x.count = 0;
    // eroe
    const mv = Math.min(1, P.am || 0), ph = P.ph || 0, s1 = Math.sin(ph), br = Math.sin(time * 2.4), A = .85 * mv, u = hero.userData; hero.visible = !G.over; hero.position.set(P.x, (Math.cos(ph * 2) * .04 - .03) * mv, P.z); hero.rotation.set(0, menu ? Math.sin(time * .5) * .6 : P.a, -clamp((P.tr || 0) * .035, -.16, .16) * mv);
    [-1, 1].forEach((i, n) => { const q = ph + (i > 0 ? Math.PI : 0), sw = Math.sin(q), up = Math.max(0, Math.cos(q)), k = .06 + up * up * 1.3 * mv, l = u.L[n], a = u.A[n]; l.rotation.x = -sw * A - .1 * mv - k * .15; l.userData.low.rotation.x = k; a.rotation.set(sw * A * .95 + br * .03, 0, i * (.7 - .4 * mv)); a.userData.low.rotation.x = -.3 - mv * .75 - Math.max(0, -sw) * .35 * mv; });
    u.B.rotation.set(.14 * mv, s1 * .14 * mv, 0); u.HD.rotation.set(.02 + Math.sin(ph * 2) * .025 * mv, -s1 * .05 * mv, Math.sin(time * 2) * .025 * (1 - mv)); u.HD.position.z = .1 * mv; u.B.scale.y = 1 + br * .012; if (u.C) u.C.rotation.set(.18 + mv * .7 + Math.sin(time * 8) * .06 * (mv + .3), 0, 0);
    if (P.inv > 0 && P.inv < .5 && !menu && mode === 'play') hero.visible = Math.sin(time * 45) > -.2;
    if (!G.over) { if (menu) blades(P, dt, 2); ring(P); put(I.disc, P.x, .05, P.z, 0, -P.rot, 0, reach(P), 1, reach(P), cOf(P)); } if ((G.pw[10] && G.sh) || G.safe > 0) put(I.shield, P.x, 1.1, P.z, 0, time, 0, 1, 1, 1);
    for (const e of G.E) {
      const top = monster(e, time); if (e.boss) put(I.crown, e.x, top * e.sc, e.z, 0, e.a, 0, 1.4, 1.4, 1.4); ring(e); if (e.n > 0) put(I.disc, e.x, .04, e.z, 0, -e.rot, 0, reach(e), 1, reach(e), cOf(e));
    }
    for (const s of G.D) put(swm(s.lk), s.x, 1.45 + Math.sin(time * 3 + s.a) * .12, s.z, Math.PI / 2, time * 2 + s.a, 0, 1.05, 1.05, 1.05);
    for (const k in G.A) { const A = G.A[k]; if (Math.hypot(A.x - P.x, A.z - P.z) > 58) continue;
      if (A.k === 'e') { if (A.u) continue; const E = ELEM.LIST[A.t], y = 1.35 + Math.sin(time * 2.2 + A.x) * .14; put(I.orb, A.x, 0, A.z, 0, 0, 0, 1, 1, 1); put(I.gem, A.x, y, A.z, 0, time * 1.4, 0, 1, 1, 1, E.c[1]); put(I.beam, A.x, .3, A.z, 0, time, 0, .45, .42, .45, E.c[1]); if (R() < .05 && mode === 'play') parts.push({ x: A.x + gauss() * .6, y: .6, z: A.z + gauss() * .6, vx: 0, vy: 8, vz: 0, l: .7, s: .09, c: E.c[0] }); continue; }
      if (A.k === 'f') { const on = !(A.dry > 0); put(I.fount, A.x, 0, A.z, 0, 0, 0, 1, 1, 1, on ? '#ffffff' : '#8d94a3'); if (on) { put(I.beam, A.x, 1.8, A.z, 0, time, 0, .55, .5, .55, '#2a8fd0'); if (R() < .5 && mode === 'play') { const a = R() * TAU; parts.push({ x: A.x, y: 2, z: A.z, vx: Math.cos(a) * 1.6, vy: 5, vz: Math.sin(a) * 1.6, l: .55, s: .1, c: '#8feaff' }); } } continue; }
      put(I.altar, A.x, 0, A.z, 0, 0, 0, 1, 1, 1, A.u ? '#8d94a3' : '#ffffff'); if (!A.u) put(I.beam, A.x, 1.2, A.z, 0, time, 0, 1, 1, 1, can(G, A.p) || G.pw[A.p] >= POWERS[A.p].max ? '#ffe14d' : '#5b7fa8'); }
    for (const b of G.B) put(I.ball, b.x, 1, b.z, time * 5, time * 7, 0, 1, 1, 1, b.c);
    if (mode !== 'pause') { for (const a of parts) { a.l -= dt; a.vy -= 22 * dt; a.x += a.vx * dt; a.y = Math.max(.06, a.y + a.vy * dt); a.z += a.vz * dt; } parts = parts.filter(a => a.l > 0); for (const a of deb) { a.l -= dt; a.vy -= 24 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; a.rx += a.wx * dt; a.ry += a.wy * dt; if (a.y < .1) { a.y = .1; if (a.vy < -1.5) { a.vy *= -.42; a.wx *= .55; a.wy *= .6; a.vx *= .62; a.vz *= .62; if (a.vy > 2 && mode === 'play') ev('tink'); } else { a.vy = 0; a.vx *= .8; a.vz *= .8; a.wy *= .8; a.wx = 0; a.rx -= Math.sin(a.rx * 2) * .5 * Math.min(1, dt * 14); } } } deb = deb.filter(a => a.l > 0); for (const a of fx) a.t += dt; for (let i = fx.length; i--;) if (fx[i].t > fx[i].d) fx.splice(i, 1); }
    for (const a of parts) { const s = a.s * Math.min(1, a.l * 3); if (a.q) { const v = Math.hypot(a.vx, a.vz); put(I.part, a.x, a.y, a.z, -Math.atan2(a.vy, v || 1), Math.atan2(a.vx, a.vz), 0, a.s * .7, a.s * .7, .08 + v * .035, a.c); } else if (a.f) put(I.part, a.x, a.y, a.z, .7, a.x * 9, .7, a.s, a.s, a.s, a.c); else put(I.part, a.x, a.y, a.z, a.l * 9, a.l * 7, 0, s, s, s, a.c); } for (const a of deb) { const s = a.L * Math.min(1, a.l * 2.5); put(swm(a.lk, a.p), a.x, a.y, a.z, a.rx, a.ry, 0, s, s, s); }
    for (const a of fx) if (a.k === 'ring') { const q = a.t / a.d, r = a.r * (1 - (1 - q) ** 3); put(I.ring, a.x, .15, a.z, 0, 0, 0, r, 1, r, a.c); }
    flush(all); flush(SW.values()); ren.render(scene, cam);
    // testi sopra la scena
    ox.clearRect(0, 0, W, H); if (menu) return;
    const pp = power(G, P), fs = clamp(W / 52, 13, 17);
    for (const k in G.A) { const A = G.A[k]; if (A.u) continue; const [x, y] = proj(A.x, 2.6, A.z); if (x < -80 || x > W + 80 || y < -40 || y > H + 90) continue;
      if (A.k === 'e') { const E = ELEM.LIST[A.t]; badge(x, y - 12, 17, E.c[1], epaths[A.t], '#ffffff'); label(E.n + ' ' + elLevel(G), x, y + 20, fs, '#fff'); if (G.el.length >= 5) label('Hai già 5 elementi', x, y + 20 + fs * 1.1, fs - 1, '#ffb3a8'); continue; }
      if (A.k === 'f') { label('Fontana', x, y - 14, fs + 2, '#9be9ff'); label(A.dry > 0 ? 'Torna tra ' + Math.ceil(A.dry) + ' s' : 'Azzera gli elementi', x, y + 2, fs - 1, '#fff'); continue; } const ok = can(G, A.p) || G.pw[A.p] >= POWERS[A.p].max, r = req(G, A.p); ox.save(); ox.translate(x, y - 22 + Math.sin(time * 2.5) * 3); ox.beginPath(); ox.arc(0, 0, 19, 0, TAU); ox.fillStyle = ok ? '#ffe14d' : '#dfe5ec'; ox.fill(); ox.lineWidth = 3; ox.strokeStyle = '#16212b'; ox.stroke(); ox.translate(-12, -12); ox.fillStyle = ok ? '#16212b' : '#7d8894'; ox.fill(paths[A.p], 'evenodd'); ox.restore(); label(POWERS[A.p].n, x, y + 17, fs, '#fff'); label(ok ? 'Toccalo per prenderlo' : `Serve livello ${r.l}, grado ${r.g + 1}`, x, y + 17 + fs * 1.15, fs - 1, ok ? '#ffe14d' : '#ffb3a8'); }
    for (const e of G.E) { const [x, y] = proj(e.x, 2.75 * e.sc + .2, e.z); if (x < -60 || x > W + 60 || y < -30 || y > H + 30) continue; const q = power(G, e), c = e.n < 1 ? '#ffffff' : q > pp * 1.1 ? '#ff6b5e' : q < pp * .75 ? '#8dff8a' : '#ffd84d'; label(e.n ? String(q) : 'Disarmato', x, y, fs + (e.boss ? 7 : 2), c); label((e.boss ? 'Re ' : '') + KINDS[e.k].n, x, y - fs - (e.boss ? 6 : 1), fs - 2, '#fff'); if (e.boss || e.hp < e.mhp) bar(x, y + 6, e.boss ? 90 : 44, e.hp / e.mhp, '#ff4d3d'); }
    if (!G.over) { const [x, y] = proj(P.x, 2.9, P.z); label(String(pp), x, y - 8, fs + 7, '#ffffff', '#c41f14'); bar(x, y - 2, 64, P.hp / P.mhp, P.hp < P.mhp * .35 ? '#ff4d3d' : '#3ddc5b'); if (P.n < 1) label('Senza spade: scappa!', x, y + 110, fs + 3, '#ffe14d'); }
    for (const a of fx) { if (a.k === 'arc') { const [x, y] = proj(a.x, 1, a.z), [x2, y2] = proj(a.x2, 1, a.z2); ox.beginPath(); ox.moveTo(x, y); for (let i = 1; i < 7; i++) ox.lineTo(lerp(x, x2, i / 7) + Math.sin(a.s * i * 9) * 16, lerp(y, y2, i / 7) + Math.cos(a.s * i * 7) * 16); ox.lineTo(x2, y2); ox.strokeStyle = '#ffe14d'; ox.lineWidth = 7 * (1 - a.t / a.d); ox.stroke(); ox.strokeStyle = '#fff'; ox.lineWidth = 3; ox.stroke(); } if (a.k === 'txt') { const [x, y] = proj(a.x, 2 + a.t * 2, a.z); ox.globalAlpha = 1 - a.t / a.d; label(a.s, x, y, fs + 8, a.c); ox.globalAlpha = 1; } if (a.k === 'bolt') { const [x, y] = proj(a.x, 0, a.z); ox.beginPath(); ox.moveTo(x + 40, -10); for (let i = 1; i < 8; i++) ox.lineTo(x + 40 * (1 - i / 8) + Math.sin(a.s * i * 9) * 26, y * i / 8); ox.lineTo(x, y); ox.strokeStyle = '#fff27a'; ox.lineWidth = 9 * (1 - a.t / a.d); ox.stroke(); ox.strokeStyle = '#fff'; ox.lineWidth = 4; ox.stroke(); } }
    // frecce a bordo schermo: altare utile più vicino e re nemici
    const arrow = (o, c, i, ep) => { const dx = o.x - P.x, dz = o.z - P.z, [sx, sy] = proj(o.x, 1, o.z); if (sx > 30 && sx < W - 30 && sy > 30 && sy < H - 30) return; const a = Math.atan2(dz, dx), r = Math.min(W, H) * .36, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r; ox.save(); ox.translate(x, y); ox.rotate(a); ox.beginPath(); ox.moveTo(27, 0); ox.lineTo(13, -11); ox.lineTo(13, 11); ox.closePath(); ox.fillStyle = c; ox.strokeStyle = '#16212b'; ox.lineWidth = 3; ox.stroke(); ox.fill(); ox.beginPath(); ox.arc(0, 0, 15, 0, TAU); ox.stroke(); ox.fill(); ox.rotate(-a); if (ep) { ox.scale(.85, .85); ox.translate(-12, -12); ox.fillStyle = '#16212b'; ox.fill(ep, 'evenodd'); } else if (i >= 0) { ox.scale(.85, .85); ox.translate(-12, -12); ox.fillStyle = '#16212b'; ox.fill(paths[i], 'evenodd'); } else label('!', 0, 6, 18, '#fff'); ox.restore(); };
    let ne = null, ned = 1e9; if (G.el.length < 5) { for (const k in G.A) { const A = G.A[k]; if (A.u || A.k !== 'e' || A.no) continue; const d = Math.hypot(A.x - P.x, A.z - P.z); if (d < ned) { ned = d; ne = A; } } if (ne) arrow(ne, ELEM.LIST[ne.t].c[1], -1, epaths[ne.t]); }
    let na = null, nd = 1e9; for (const k in G.A) { const A = G.A[k]; if (A.u || A.k || !can(G, A.p)) continue; const d = Math.hypot(A.x - P.x, A.z - P.z); if (d < nd) { nd = d; na = A; } } if (na) arrow(na, '#ffe14d', na.p); for (const e of G.E) if (e.boss) arrow(e, '#ff4d3d', -1);
    // joystick
    const j = hud.joy; if (j) { ox.globalAlpha = .85; ox.beginPath(); ox.arc(j.x, j.y, 54, 0, TAU); ox.fillStyle = 'rgba(22,33,43,.28)'; ox.fill(); ox.lineWidth = 3; ox.strokeStyle = '#fff'; ox.stroke(); ox.beginPath(); ox.arc(j.x + j.dx * 54, j.y + j.dy * 54, 24, 0, TAU); ox.fillStyle = '#fff'; ox.fill(); ox.globalAlpha = 1; }
  };
  const bar = (x, y, w, v, c) => { ox.fillStyle = '#16212b'; ox.fillRect(x - w / 2 - 2, y, w + 4, 9); ox.fillStyle = c; ox.fillRect(x - w / 2, y + 2, w * clamp(v, 0, 1), 5); };
  const upgrade = G => { if (!G.el) { const g = G.P.g; G.el = []; for (const t of [9, 2, 6, 7, 3].slice(0, Math.min(5, g))) G.el.push({ t, l: 1 }); while (G.el.length && ELEM.grade(G.el) < g) G.el.reduce((a, b) => b.l < a.l ? b : a).l++; G.mg = g; G.be = []; } for (const e of G.E) if (!e.lk) setLook(e); for (const s of G.D) if (!s.lk) s.lk = s.g < 3 ? 't' + s.g : 'e9'; regrade(G, true); G.ask = null; return G; };
  return { upgrade, answer, preview, regrade, lv, POWERS, BIO, fresh, step, draw, init, setHero, setSeed, setLow, score, needX, needF, maxN, req, can, biome, power, reach, clearFx: () => { parts = []; deb = []; fx.length = 0; }, on: f => { ev = f; }, info: () => ren.info.render, isLow: () => low };
})();
