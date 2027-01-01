// art.js — tutta la grafica 3D: spade, mostri, eroe, oggetti della mappa
const ART = (() => {
  const T = THREE;
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P3 = new T.Vector3(), S3 = new T.Vector3();

  // ---- unione di forme semplici con colore per vertice ----
  const base = {
    sph: new T.IcosahedronGeometry(1, 2), low: new T.IcosahedronGeometry(1, 0), box: new T.BoxGeometry(1, 1, 1),
    cone: new T.ConeGeometry(1, 1, 8), cone4: new T.ConeGeometry(1, 1, 4), cyl: new T.CylinderGeometry(1, 1, 1, 9),
    tap: new T.CylinderGeometry(.62, 1, 1, 9), tor: new T.TorusGeometry(1, .22, 6, 14), dome: new T.SphereGeometry(1, 10, 6, 0, 6.2832, 0, 1.5708)
  };
  const paint = (g, color) => {
    g = g.index ? g.toNonIndexed() : g.clone();
    const n = g.attributes.position.count, c = new T.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
  };
  // p(forma, colore, [x,y,z], scala, [rx,ry,rz])
  const p = (k, color, pos, sc = 1, rot = [0, 0, 0]) => {
    const g = paint(base[k], color); const s = typeof sc === 'number' ? [sc, sc, sc] : sc;
    M.compose(P3.set(...pos), Q.setFromEuler(E.set(...rot)), S3.set(...s)); g.applyMatrix4(M); return g;
  };
  const merge = parts => {
    parts = parts.flat(9).filter(Boolean); let n = 0; for (const g of parts) n += g.attributes.position.count;
    const out = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) {
      const a = new Float32Array(n * 3); let o = 0;
      for (const g of parts) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
      out.setAttribute(k, new T.BufferAttribute(a, 3));
    }
    return out;
  };
  const mirror = f => [f(-1), f(1)];

  // ---- SPADE: i materiali semplici di partenza; tutte le altre nascono dagli elementi ----
  const TIERS = [
    { n: 'Carta', c: ['#ffffff', '#dfe8f2'], guard: '#f4f7fb', grip: '#c9d4e0', len: .95, w: .15, disc: '#ffffff', pr: [[1, 0], [1, .8], [0, 1]] },
    { n: 'Legno', c: ['#b9783f', '#8f5526'], guard: '#6b3c18', grip: '#4d2a10', len: 1.08, w: .13, disc: '#c98a4b', pr: [[.8, 0], [.95, .3], [.85, .88], [0, 1]] },
    { n: 'Pietra', c: ['#9aa3a8', '#6f797f'], guard: '#555e63', grip: '#6b4a2c', len: 1.18, w: .2, disc: '#9aa3a8', pr: [[.9, 0], [1.15, .25], [.8, .5], [1.05, .75], [0, 1]] },
    { n: 'Bronzo', c: ['#e39a55', '#a95f27'], guard: '#7c4317', grip: '#3d2a1c', len: 1.28, w: .21, disc: '#e08a3c', pr: [[.5, 0], [.6, .2], [1, .6], [.7, .85], [0, 1]] },
    { n: 'Ferro', c: ['#b4bcc4', '#7d8790'], guard: '#3c444b', grip: '#5a1f1f', len: 1.4, w: .17, disc: '#8b98a5', pr: [[1, 0], [.9, .82], [0, 1]] }
  ];
  const swLen = g => Math.min(2.75, .95 + g * .13);

  // Aspetto: 't0'..'t4' = materiali semplici, 'e072' = lama elementale (forma e colori dagli elementi che la compongono)
  const spec = key => {
    if (key[0] !== 'e') { const t = TIERS[+key[1]]; return { c: t.c, guard: t.guard, grip: t.grip, w: t.w / t.len, pr: t.pr, gem: null, glow: null, gi: 0, disc: t.disc, t: +key[1] }; }
    const q = [...key.slice(1)].map(Number), A = ELEM.LIST[q[0]], B = ELEM.LIST[q[1]], C = ELEM.LIST[q[2]];
    return { c: [A.c[0], B ? B.c[1] : A.c[1]], guard: C ? C.c[1] : B ? B.k : A.k, grip: A.k, w: A.w, pr: A.p, gem: B ? B.c[0] : A.c[0], glow: A.c[1], gi: A.gi, disc: A.c[A.gi > .7 || q[0] === 3 ? 0 : 1], t: -1, n: q.length };
  };
  const cut = (pr, lo, hi) => { const o = []; const at = y => { for (let i = 0; i < pr.length - 1; i++) if (y <= pr[i + 1][1]) { const k = (y - pr[i][1]) / (pr[i + 1][1] - pr[i][1]); return pr[i][0] + (pr[i + 1][0] - pr[i][0]) * k; } return 0; }; o.push([at(lo), lo]); for (const q of pr) if (q[1] > lo && q[1] < hi) o.push(q); o.push([at(hi), hi]); return o; };
  // part: 0 intera, 1 moncone con elsa, 2 punta spezzata. Lunga 1, si scala col grado
  const bladeGeo = (key, part = 0) => {
    const t = spec(key), pos = [], colr = [], c = t.c.map(x => new T.Color(x)), h = t.t === 0 ? .018 : t.w * .34, y0 = .12, bl = 1 - y0, pr = part === 1 ? cut(t.pr, 0, .5) : part === 2 ? cut(t.pr, .5, 1) : t.pr;
    const tri = (A, B, C, k) => { pos.push(...A, ...B, ...C); for (let n = 0; n < 3; n++) colr.push(k.r, k.g, k.b); };
    for (let s = -1; s <= 1; s += 2) for (let f = -1; f <= 1; f += 2) for (let n = 0; n < pr.length - 1; n++) { const [w0, a0] = pr[n], [w1, a1] = pr[n + 1], z = q => f * h * (1 - q * .8), A = [0, y0 + a0 * bl, z(a0)], B = [0, y0 + a1 * bl, z(a1)], C = [s * w1 * t.w, y0 + a1 * bl + (part === 1 && n === pr.length - 2 ? s * .05 : 0), 0], D = [s * w0 * t.w, y0 + a0 * bl, 0], k = c[s > 0 ? 0 : 1]; tri(A, B, C, k); tri(A, C, D, k); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.computeVertexNormals(); const parts = [g];
    if (part !== 2) { const gw = t.w * (t.t >= 0 && t.t < 2 ? 1.5 : 2); parts.push(p('box', t.guard, [0, y0, 0], [gw * 2, .07, t.w * .85]), p('box', t.grip, [0, 0, 0], [.065, .22, .065])); if (t.gem) parts.push(p('low', t.gem, [0, y0, 0], [.085, .085, t.w * .7]), p('low', t.c[0], [0, -.13, 0], .065), ...mirror(s => p('cone4', t.guard, [s * gw, y0 + .06, 0], [.05, .2, .05], [0, 0, -s * .5]))); if (t.n > 2) parts.push(...mirror(s => p('cone4', t.guard, [s * t.w * 1.7, y0 + .16, 0], [.05, .28, .04], [0, 0, -s * .8]))); }
    if (!part && t.t === 0) { for (let k = 1; k < 6; k++) parts.push(p('box', '#7fb0e8', [0, .2 + k * .11, 0], [.24, .014, .05])); parts.push(p('box', '#ef6a6a', [-.09, .5, 0], [.014, .55, .055])); }
    if (!part && t.t === 1) parts.push(p('box', '#5d3413', [0, .5, 0], [.05, .46, .09]));
    const m = merge(parts); m.rotateX(Math.PI / 2); return m;
  };

  const swordIcon = (cv, key, g = 0) => {
    const t = spec(key), x = cv.getContext('2d'), W = cv.width, H = cv.height; x.clearRect(0, 0, W, H);
    x.save(); x.translate(W / 2, H / 2); x.rotate(.7); const L = H * 1.14 * (.7 + .3 * Math.min(g, 14) / 14), w = L * t.w * .95, y = q => L / 2 - L * .2 - q * L * .8;
    if (t.glow) { x.shadowColor = t.glow; x.shadowBlur = W * .12; }
    for (const s of [1, -1]) { x.fillStyle = t.c[s > 0 ? 0 : 1]; x.beginPath(); x.moveTo(0, y(0)); for (const [q, b] of t.pr) x.lineTo(s * q * w, y(b)); x.closePath(); x.fill(); x.strokeStyle = '#16212b'; x.lineWidth = W * .018; x.stroke(); }
    x.shadowBlur = 0; x.fillStyle = t.grip; x.fillRect(-L * .03, y(0), L * .06, L * .18); x.strokeRect(-L * .03, y(0), L * .06, L * .18); x.fillStyle = t.guard; x.fillRect(-w * 2, y(0) - L * .02, w * 4, L * .06); x.strokeRect(-w * 2, y(0) - L * .02, w * 4, L * .06);
    if (t.gem) { x.fillStyle = t.gem; x.beginPath(); x.arc(0, y(0) + L * .01, L * .045, 0, 7); x.fill(); x.stroke(); } x.restore();
  };

  // ---- MOSTRI (personaggi originali, guardano verso +Z) ----
  const eyes = (y, z, d, r, c = '#fff', pup = '#111', ang = 0) => mirror(s => [p('sph', c, [s * d, y, z], [r, r, r * .6]), pup && p('sph', pup, [s * d * .9, y, z + r * .45], r * .5), ang && p('box', '#1a1014', [s * d, y + r * 1.05, z + r * .3], [r * 2.3, r * .45, r * .8], [0, 0, s * ang])]);
  // g = busto, hd = testa (ruota attorno a hp), lg = gambe, ar = braccia, x = parti che ondeggiano (ali, code, mantelli)
  // lg: [coscia, piede, distanza, spessore, lunghezza]   ar: [braccio, avambraccio, mano, altezza spalla, distanza, lunghezza, spessore]
  const KINDS = {
    slime: { el: [1, 6], n: 'Gelatina', r: .8, v: 3.4, hp: 2, b: [0, 1, 2, 3, 4, 5], t0: 0, mv: 'jelly', g: () => [p('sph', '#35c7f0', [0, .62, 0], [.9, .72, .9]), p('sph', '#8feaff', [-.35, 1.02, .2], [.2, .12, .2]), eyes(.72, .74, .3, .2, '#fff', '#10222b'), p('sph', '#10222b', [0, .42, .84], [.24, .1, .06]), p('cone', '#35c7f0', [0, 1.38, 0], [.2, .35, .2])] },
    goblin: { el: [6, 2], n: 'Goblin', r: .7, v: 4.4, hp: 2, b: [0, 1], t0: 0, hp0: 1.2, lg: ['#6fae35', '#3f6b23', .2, .12, .58], ar: ['#6fae35', '#6fae35', '#7cc13c', 1.12, .42, .62, .1], g: () => [p('tap', '#8a4b22', [0, .88, 0], [.42, .62, .36]), p('cyl', '#c0392b', [0, .66, 0], [.44, .1, .39])], hd: () => [p('sph', '#7cc13c', [0, 1.52, 0], [.48, .42, .44]), mirror(s => p('cone', '#7cc13c', [s * .68, 1.59, 0], [.15, .6, .1], [0, 0, -s * 1.35])), eyes(1.58, .36, .19, .13, '#ffe94d', '#111', .4), p('cone', '#5c9928', [0, 1.44, .52], [.09, .28, .09], [1.6, 0, 0]), mirror(s => p('cone', '#fff', [s * .14, 1.31, .38], [.04, .13, .04]))] },
    wolf: { el: [3, 8], n: 'Lupo mannaro', r: .85, v: 5.3, hp: 3, b: [1, 3], t0: 40, lean: .28, hp0: 1.6, lg: ['#566079', '#3b4252', .25, .16, .76], ar: ['#566079', '#566079', '#2b3140', 1.5, .58, .95, .14], g: () => [p('sph', '#566079', [0, 1.2, -.05], [.56, .64, .48]), p('sph', '#c9d1e0', [0, 1.15, .28], [.34, .42, .22])], hd: () => [p('sph', '#566079', [0, 1.92, .1], [.42, .4, .42]), p('tap', '#8d98b0', [0, 1.82, .55], [.19, .42, .17], [1.57, 0, 0]), p('sph', '#111', [0, 1.88, .78], .09), mirror(s => p('cone4', '#3b4252', [s * .26, 2.35, 0], [.14, .42, .1])), eyes(2.02, .43, .18, .1, '#ffcf33', '#200', .45), mirror(s => p('cone', '#fff', [s * .1, 1.67, .66], [.04, .15, .04], [3.14, 0, 0]))], x: [{ at: [0, .95, -.4], m: 'tail', g: () => [p('cone', '#3b4252', [0, 0, -.45], [.18, .9, .18], [-1.57, 0, 0])] }] },
    skel: { el: [8, 2], n: 'Scheletro', r: .7, v: 3.9, hp: 2, b: [2, 4, 5], t0: 0, hp0: 1.38, lg: ['#eee9d6', '#eee9d6', .17, .07, .68], ar: ['#eee9d6', '#eee9d6', '#fffbe9', 1.36, .4, .78, .06], g: () => [p('box', '#eee9d6', [0, .72, 0], [.42, .12, .2]), p('cyl', '#eee9d6', [0, 1.02, 0], [.06, .6, .06]), [.97, 1.13, 1.29].map((y, i) => p('tor', '#eee9d6', [0, y, 0], [.24 + i * .05, .2, .28], [1.57, 0, 0]))], hd: () => [p('sph', '#fffbe9', [0, 1.77, 0], [.4, .4, .38]), p('box', '#fffbe9', [0, 1.45, .1], [.36, .16, .36]), mirror(s => [p('sph', '#15121c', [s * .16, 1.79, .32], [.13, .14, .09]), p('sph', '#ff3b2f', [s * .16, 1.79, .4], .045)]), [-.1, 0, .1].map(x => p('box', '#15121c', [x, 1.45, .28], [.02, .12, .02])), p('dome', '#6a4630', [0, 1.89, 0], [.45, .32, .43])] },
    oni: { el: [0, 2], n: 'Oni rosso', r: .95, v: 4.1, hp: 4, b: [0, 4, 1], t0: 60, hp0: 1.75, lg: ['#d92a2f', '#b51f24', .3, .2, .74], ar: ['#d92a2f', '#d92a2f', '#b51f24', 1.62, .72, .98, .17], g: () => [p('sph', '#d92a2f', [0, 1.28, 0], [.7, .65, .52]), p('tap', '#f2b01e', [0, .85, 0], [.66, .34, .5]), [-.35, 0, .35].map(x => p('box', '#2a1a0c', [x, .87, .44], [.1, .26, .06]))], hd: () => [p('sph', '#d92a2f', [0, 2.05, .05], [.48, .44, .44]), p('sph', '#1b1016', [0, 2.25, -.1], [.52, .4, .48]), mirror(s => p('cone', '#fff3cf', [s * .26, 2.61, .15], [.12, .5, .12], [.1, 0, -s * .3])), eyes(2.09, .42, .2, .13, '#ffe94d', '#111', .5), p('box', '#3d0709', [0, 1.83, .44], [.36, .1, .06]), mirror(s => p('cone', '#fff', [s * .14, 1.91, .49], [.05, .2, .05]))] },
    ronin: { el: [9, 3], n: 'Ronin maledetto', r: .75, v: 4.7, hp: 3, b: [0, 3, 5], t0: 80, dash: 1, lean: .2, hp0: 1.45, lg: ['#1d2340', '#111111', .2, .15, .72], ar: ['#2a3160', '#2a3160', '#15131c', 1.42, .44, .8, .13], g: () => [p('tap', '#1d2340', [0, .95, 0], [.52, .95, .44]), p('cyl', '#b3122e', [0, 1.02, 0], [.45, .16, .4])], hd: () => [p('sph', '#17151f', [0, 1.7, 0], [.34, .36, .34]), mirror(s => p('box', '#ff2147', [s * .13, 1.7, .31], [.15, .05, .05], [0, 0, s * .3])), p('cone', '#c9a25b', [0, 2.08, 0], [.85, .42, .85]), p('cone', '#a37c39', [0, 2.15, 0], [.45, .36, .45])], x: [{ at: [0, 1.45, -.34], m: 'cape', g: () => mirror(s => p('box', '#b3122e', [s * .13, -.42, 0], [.11, .85, .04], [0, 0, s * .15])) }] },
    vamp: { el: [8, 0], n: 'Conte vampiro', r: .75, v: 4.5, hp: 3, b: [5, 3], t0: 90, steal: 1, hp0: 1.5, lg: ['#201a2e', '#100c18', .18, .13, .72], ar: ['#201a2e', '#201a2e', '#e8e2f2', 1.42, .42, .78, .11], g: () => [p('tap', '#201a2e', [0, 1.05, 0], [.42, .85, .34]), p('box', '#fff', [0, 1.3, .28], [.18, .36, .08]), p('low', '#e0123a', [0, 1.38, .36], .08), mirror(s => p('cone4', '#8f0f2b', [s * .38, 1.68, -.12], [.2, .6, .1], [0, 0, -s * .3]))], hd: () => [p('sph', '#e8e2f2', [0, 1.86, .05], [.35, .4, .34]), p('dome', '#120d18', [0, 1.96, -.02], [.39, .34, .38]), p('cone4', '#120d18', [0, 2.02, .34], [.13, .22, .06], [3.14, 0, 0]), eyes(1.88, .33, .14, .08, '#ff2147', null, .4), mirror(s => p('cone', '#fff', [s * .08, 1.65, .34], [.03, .12, .03], [3.14, 0, 0]))], x: [{ at: [0, 1.5, -.28], m: 'cape', g: () => [p('box', '#8f0f2b', [0, -.35, 0], [.8, .7, .06]), p('box', '#8f0f2b', [0, -.9, -.03], [1.05, .55, .06]), p('box', '#120d18', [0, -.6, .035], [.7, 1.1, .03])] }] },
    mage: { el: [4, 8], n: 'Stregone oscuro', r: .75, v: 3.5, hp: 2, b: [1, 5, 2], t0: 70, shot: '#b14bff', mv: 'float', hp0: 1.3, ar: ['#3d1f73', '#3d1f73', '#7ddf64', 1.3, .36, .7, .13], g: () => [p('cone', '#3d1f73', [0, .85, 0], [.5, 1.5, .46]), p('cyl', '#f2c230', [0, .95, 0], [.36, .1, .33])], hd: () => [p('sph', '#0e0817', [0, 1.55, .04], [.34, .34, .32]), mirror(s => p('sph', '#8dff5a', [s * .13, 1.58, .31], [.08, .07, .05])), p('cyl', '#2c1357', [0, 1.82, 0], [.75, .06, .75]), p('cone', '#3d1f73', [.06, 2.3, -.05], [.4, .95, .4], [-.15, 0, -.18]), p('tor', '#f2c230', [0, 1.9, 0], [.36, .36, .25], [1.57, 0, 0])], x: [{ at: [0, .75, 0], m: 'skirt', g: () => [p('cone', '#341a63', [0, -.1, 0], [.68, 1.1, .62])] }, { at: [.72, 1, .25], m: 'staff', g: () => [p('cyl', '#7a4a20', [0, 0, 0], [.05, 1.8, .05]), p('low', '#d98bff', [0, 1.03, 0], .2)] }] },
    golem: { el: [2, 9], n: 'Golem', r: 1.15, v: 2.9, hp: 7, b: [2, 3, 4], t0: 100, heavy: 1, hp0: 2, lg: ['#6a717b', '#5b6068', .42, .29, .82], ar: ['#7d858f', '#7d858f', '#5b6068', 1.85, 1.12, 1.25, .28], g: () => [p('low', '#7d858f', [0, 1.45, 0], [1, .85, .75]), mirror(s => p('low', '#6a717b', [s * 1.05, 1.78, 0], .42)), p('low', '#35f2ff', [0, 1.55, .68], .2), p('sph', '#5aa84a', [-.4, 2.15, -.1], [.5, .16, .4])], hd: () => [p('box', '#8f98a3', [0, 2.35, .08], [.72, .58, .62]), mirror(s => p('box', '#35f2ff', [s * .18, 2.38, .41], [.18, .1, .05])), p('sph', '#5aa84a', [.1, 2.65, 0], [.36, .1, .32])] },
    knight: { el: [9, 8], n: 'Cavaliere nero', r: .9, v: 4, hp: 5, b: [0, 4, 5], t0: 130, hp0: 1.65, lg: ['#2d323d', '#15171c', .25, .18, .74], ar: ['#2d323d', '#454c5b', '#15171c', 1.5, .62, .86, .15], g: () => [p('tap', '#2d323d', [0, 1.2, 0], [.58, .95, .46]), p('box', '#e02424', [0, 1.17, .44], [.16, .7, .06]), mirror(s => [p('dome', '#454c5b', [s * .64, 1.52, 0], [.36, .32, .36]), p('cone', '#9aa3b5', [s * .78, 1.92, 0], [.08, .36, .08], [0, 0, -s * .3])])], hd: () => [p('cyl', '#2d323d', [0, 2, 0], [.38, .56, .38]), p('cone', '#454c5b', [0, 2.42, 0], [.4, .32, .4]), p('box', '#ff3a1f', [0, 2.04, .36], [.5, .07, .08]), mirror(s => p('cone', '#d8dbe3', [s * .5, 2.37, 0], [.1, .62, .1], [0, 0, -s * .55]))], x: [{ at: [0, 1.65, -.42], m: 'cape', g: () => [p('box', '#9c1414', [0, -.65, 0], [.9, 1.3, .05])] }] },
    kitsune: { el: [7, 5], n: 'Volpe spirito', r: .75, v: 5, hp: 3, b: [3, 1, 0], t0: 110, dash: 1, lean: .18, hp0: 1.4, lg: ['#f6f2ff', '#ff5a36', .18, .12, .7], ar: ['#f6f2ff', '#f6f2ff', '#ff5a36', 1.32, .42, .76, .12], g: () => [p('tap', '#f6f2ff', [0, .95, 0], [.47, .85, .4]), p('cyl', '#ff5a36', [0, 1, 0], [.4, .16, .36])], hd: () => [p('sph', '#fff', [0, 1.72, 0], [.42, .38, .38]), p('cone', '#fff', [0, 1.64, .48], [.15, .36, .14], [1.57, 0, 0]), p('sph', '#111', [0, 1.65, .67], .06), mirror(s => [p('cone4', '#fff', [s * .27, 2.17, 0], [.17, .46, .1]), p('cone4', '#ff5a36', [s * .27, 2.14, .05], [.1, .3, .07]), p('box', '#ff5a36', [s * .19, 1.78, .36], [.2, .05, .05], [0, 0, s * .45])])], x: [{ at: [0, .8, -.32], m: 'tail', g: () => [-1, -.5, 0, .5, 1].map(a => [p('sph', '#f6f2ff', [a * .55, .5 - Math.abs(a) * .2, -.35], [.15, .58, .15], [-.5, 0, -a * .8]), p('sph', '#ff8a5c', [a * .88, .95 - Math.abs(a) * .35, -.6], .15)]) }] },
    mummy: { el: [7, 2], n: 'Faraone', r: .8, v: 3.7, hp: 4, b: [2], t0: 50, hp0: 1.5, lg: ['#e6d6ac', '#bda670', .21, .14, .7], ar: ['#e6d6ac', '#e6d6ac', '#d9c79a', 1.45, .46, .82, .12], g: () => [p('tap', '#e6d6ac', [0, 1.1, 0], [.46, .9, .36]), [.85, 1.05, 1.25].map(y => p('box', '#bda670', [0, y, .33], [.66, .03, .1], [0, 0, y - 1.05])), p('cyl', '#1fa3a8', [0, 1.48, 0], [.5, .14, .42])], hd: () => [p('sph', '#e6d6ac', [0, 1.86, .03], [.35, .38, .34]), mirror(s => [p('box', '#f6b91f', [s * .42, 1.7, -.03], [.2, .7, .4]), p('box', '#1b56a8', [s * .42, 1.65, -.03], [.21, .09, .41])]), p('dome', '#f6b91f', [0, 1.98, -.02], [.5, .36, .44]), p('cone', '#1fa3a8', [0, 2.32, .32], [.07, .32, .07]), eyes(1.88, .34, .14, .08, '#38ffd0', null), p('cyl', '#1b56a8', [0, 1.45, .36], [.05, .34, .05])] },
    drago: { el: [0, 4], n: 'Drago', r: 1.15, v: 4, hp: 6, b: [4, 3], t0: 170, shot: '#ff6a1f', heavy: 1, hp0: 1.5, lg: ['#c31d3f', '#8e1230', .42, .24, .74], ar: ['#c31d3f', '#c31d3f', '#ffe2ae', 1.5, .66, .6, .13], g: () => [p('sph', '#c31d3f', [0, 1.3, -.05], [.78, .75, .85]), p('sph', '#ffc46b', [0, 1.2, .32], [.5, .58, .56]), [0, 1, 2].map(i => p('cone4', '#ff8a3d', [0, 2.1 - i * .3, -.5 - i * .22], [.12, .34, .2], [-.6, 0, 0]))], hd: () => [p('cyl', '#c31d3f', [0, 1.8, .25], [.32, .7, .32], [.35, 0, 0]), p('sph', '#c31d3f', [0, 2.25, .45], [.48, .44, .5]), p('box', '#a81734', [0, 2.15, .98], [.5, .32, .55]), mirror(s => [p('sph', '#4a0616', [s * .13, 2.25, 1.24], .06), p('cone', '#ffe2ae', [s * .3, 2.75, .2], [.1, .6, .1], [-.5, 0, -s * .25])]), eyes(2.4, .82, .26, .13, '#ffe94d', '#200', .4)], x: [-1, 1].map(s => ({ at: [s * .55, 1.75, -.35], m: s < 0 ? 'wingL' : 'wingR', g: () => [p('cone4', '#5e0a20', [s * .75, .2, 0], [.85, 1.35, .05], [0, 0, -s * .95]), p('cone4', '#ff8a3d', [s * .7, .12, .04], [.6, 1, .05], [0, 0, -s * .95])] })).concat({ at: [0, 1, -.7], m: 'tail', g: () => [p('cone', '#c31d3f', [0, -.1, -.6], [.3, 1.4, .3], [-1.75, 0, 0]), p('cone4', '#ff8a3d', [0, -.22, -1.3], [.2, .4, .08], [-1.57, 0, 0])] }) }
  };
  // arti comuni a tutti i mostri: un segmento lungo 1 che pende dal giunto, colorato per istanza
  const LIMB = { seg: () => merge([p('cyl', '#ffffff', [0, -.5, 0], [.92, 1, .92]), p('sph', '#ffffff', [0, 0, 0], [1, .16, 1]), p('sph', '#ffffff', [0, -1, 0], [.95, .14, .95])]), foot: () => merge([p('sph', '#ffffff', [0, 0, .35], [1.15, .8, 1.75])]), hand: () => merge([p('sph', '#ffffff', [0, 0, 0], 1)]) };
  const crown = () => merge([p('cyl', '#ffc400', [0, 0, 0], [.42, .2, .42]), [0, 1, 2, 3, 4, 5].map(i => p('cone4', '#ffd94a', [Math.cos(i * 1.047) * .36, .24, Math.sin(i * 1.047) * .36], [.12, .34, .12])), p('low', '#e8112d', [0, .04, .42], .1)]);

  // ---- OGGETTI DELLA MAPPA ----
  const PROPS = {
    tree: { r: .55, g: () => [p('tap', '#7a4a26', [0, .9, 0], [.3, 1.8, .3]), p('low', '#2f9440', [0, 2.5, 0], [1.35, 1.2, 1.35]), p('low', '#49b552', [.3, 3.25, .15], [.95, .85, .95]), p('low', '#257a37', [-.75, 2.2, .3], .75)] },
    pine: { r: .5, g: () => [p('cyl', '#5d3a20', [0, .5, 0], [.22, 1, .22]), p('cone', '#1f6b3f', [0, 1.7, 0], [1.25, 1.7, 1.25]), p('cone', '#27804b', [0, 2.6, 0], [.98, 1.5, .98]), p('cone', '#329659', [0, 3.45, 0], [.66, 1.3, .66])] },
    snowpine: { r: .5, g: () => [p('cyl', '#5d3a20', [0, .5, 0], [.22, 1, .22]), p('cone', '#2c6f6b', [0, 1.6, 0], [1.25, 1.6, 1.25]), p('cone', '#f4fbff', [0, 2.1, 0], [.95, 1, .95]), p('cone', '#2c6f6b', [0, 2.6, 0], [.9, 1.2, .9]), p('cone', '#fff', [0, 3.2, 0], [.68, 1.2, .68])] },
    cactus: { r: .4, g: () => [p('cyl', '#3c9a4c', [0, 1.1, 0], [.3, 2.2, .3]), p('sph', '#3c9a4c', [0, 2.2, 0], .3), mirror(s => [p('cyl', '#348a43', [s * .5, 1.2 + s * .15, 0], [.16, .5, .16], [0, 0, 1.57]), p('cyl', '#348a43', [s * .74, 1.55 + s * .15, 0], [.17, .75, .17])]), p('low', '#ff5e9a', [0, 2.52, 0], .17)] },
    rock: { r: .7, g: () => [p('low', '#8b949c', [0, .4, 0], [.9, .7, .75]), p('low', '#a5aeb6', [.5, .25, .4], .42)] },
    sandrock: { r: .8, g: () => [p('low', '#c98a4e', [0, .6, 0], [.95, 1, .8]), p('low', '#dda468', [-.6, .3, .4], .5)] },
    grave: { r: .45, g: () => [p('box', '#8a8f9e', [0, .55, 0], [.75, 1.1, .2]), p('cyl', '#8a8f9e', [0, 1.1, 0], [.375, .2, .375], [1.57, 0, 0]), p('box', '#5c6070', [0, .8, .11], [.1, .5, .03]), p('box', '#5c6070', [0, .88, .11], [.34, .1, .03]), p('box', '#4b3c3a', [0, .05, .6], [.8, .12, 1.1])] },
    dead: { r: .4, g: () => [p('tap', '#4a3b46', [0, 1.1, 0], [.26, 2.2, .26]), p('cyl', '#4a3b46', [.45, 1.9, 0], [.08, 1.2, .08], [0, 0, -.9]), p('cyl', '#4a3b46', [-.4, 2.2, .1], [.07, 1.1, .07], [.2, 0, .8]), p('cyl', '#4a3b46', [.1, 2.6, -.1], [.06, 1, .06], [-.3, 0, -.15])] },
    lava: { r: .7, g: () => [p('low', '#3a2a2e', [0, .5, 0], [.9, .9, .8]), p('low', '#ff5a1f', [.1, .62, .25], [.6, .6, .62]), p('cone', '#2a1d21', [-.55, .6, -.2], [.4, 1.5, .4], [0, 0, .2])] },
    crystal: { r: .5, g: () => [p('cone4', '#7fe3ff', [0, .9, 0], [.35, 1.8, .35]), p('cone4', '#c4f4ff', [.4, .55, .1], [.24, 1.1, .24], [0, .4, -.35]), p('cone4', '#4cc0f0', [-.35, .5, .2], [.24, 1, .24], [.2, 0, .4])] },
    shroom: { r: 0, g: () => [p('tap', '#fff2dc', [0, .25, 0], [.14, .5, .14]), p('dome', '#e53935', [0, .45, 0], [.42, .32, .42]), p('sph', '#fff', [.15, .7, .15], .07), p('sph', '#fff', [-.2, .63, .1], .06)] },
    flower: { r: 0, g: () => [p('cyl', '#3c8f3a', [0, .2, 0], [.03, .4, .03]), p('low', '#ffffff', [0, .42, 0], [.17, .08, .17]), p('low', '#ffcc33', [0, .47, 0], .07), p('cyl', '#3c8f3a', [.35, .15, .2], [.03, .3, .03]), p('low', '#ff7ab0', [.35, .32, .2], [.15, .08, .15])] },
    tuft: { r: 0, g: () => [-.14, 0, .15].map((x, i) => p('cone4', i % 2 ? '#5ec45a' : '#3fa548', [x, .2, (i - 1) * .06], [.07, .46, .05], [0, 0, -x * 2])) },
    drytuft: { r: 0, g: () => [-.14, 0, .15].map((x, i) => p('cone4', '#b59a4c', [x, .2, (i - 1) * .06], [.05, .46, .05], [0, 0, -x * 3])) },
    pebble: { r: 0, g: () => [p('low', '#9a9fa8', [0, .08, 0], [.2, .13, .17]), p('low', '#7d828c', [.3, .06, .1], .1)] }
  };
  const orbGeo = () => merge([p('cyl', '#7c879b', [0, .1, 0], [.8, .2, .8]), p('cyl', '#a4afc2', [0, .25, 0], [.55, .14, .55])]);
  const gemGeo = () => merge([p('low', '#ffffff', [0, 0, 0], [.55, .7, .55]), ...[0, 1, 2].map(i => p('low', '#dfe6ee', [Math.cos(i * 2.094) * .85, 0, Math.sin(i * 2.094) * .85], .15))]);
  const fountGeo = () => merge([p('cyl', '#8d99ad', [0, .2, 0], [1.9, .4, 1.9]), p('cyl', '#b9c4d6', [0, .48, 0], [1.75, .2, 1.75]), p('cyl', '#5fd4ff', [0, .56, 0], [1.5, .1, 1.5]), p('tap', '#8d99ad', [0, 1.05, 0], [.38, 1.1, .38]), p('cyl', '#b9c4d6', [0, 1.65, 0], [.9, .16, .9]), p('cyl', '#8feaff', [0, 1.72, 0], [.76, .08, .76]), p('low', '#ffffff', [0, 2.05, 0], [.24, .42, .24])]);
  const altarGeo = () => merge([p('cyl', '#5b6577', [0, .15, 0], [1.25, .3, 1.25]), p('cyl', '#7c879b', [0, .42, 0], [.95, .28, .95]), p('cyl', '#5b6577', [0, .85, 0], [.42, .65, .42]), p('cyl', '#a4afc2', [0, 1.22, 0], [.62, .14, .62]), [0, 1, 2, 3].map(i => p('cone4', '#a4afc2', [Math.cos(i * 1.571 + .785) * 1.02, .75, Math.sin(i * 1.571 + .785) * 1.02], [.15, .95, .15]))]);

  // ---- EROE personalizzabile ----
  const OPT = {
    skin: ['#ffd9b8', '#f0b88a', '#c98552', '#8d5524', '#5a3419', '#8fd18a', '#9db8ff'],
    hairC: ['#1d1a22', '#6b3f1d', '#f4c93a', '#e5482d', '#f2f4f8', '#3aa0ff', '#ff5fa8', '#35c56a'],
    suitC: ['#e8352b', '#1f6fe0', '#17a673', '#22262e', '#f5f6fa', '#f2a31b', '#7a3fe0', '#ff6fae'],
    capeC: ['', '#e8352b', '#1f6fe0', '#22262e', '#f5f6fa', '#f2c230', '#7a3fe0', '#17a673'],
    hair: ['Ribelli', 'Corti', 'Lunghi', 'Coda alta', 'Cresta', 'Rasato'],
    hat: ['Nessuno', 'Elmo', 'Corona', 'Mago', 'Fascia ninja', 'Corna', 'Orecchie', 'Aureola'],
    suit: ['Avventuriero', 'Ninja', 'Cavaliere', 'Mago'],
    face: ['Deciso', 'Allegro', 'Maschera', 'Occhi di luce']
  };
  const hero = (k, mat) => {
    const G = new T.Group(), sk = OPT.skin[k.skin], hc = OPT.hairC[k.hairC], sc = OPT.suitC[k.suitC], cp = OPT.capeC[k.capeC], dark = '#20242d';
    const mk = (parts, x = 0, y = 0, z = 0) => { const m = new T.Mesh(merge(parts), mat); m.castShadow = true; m.position.set(x, y, z); G.add(m); return m; };
    const metal = '#c3ccd8', body = [p('tap', sc, [0, 0, 0], [.42, .72, .33]), p('cyl', k.suit === 2 ? '#8a5a2b' : dark, [0, -.22, 0], [.4, .12, .33]), p('box', '#ffd23f', [0, -.22, .32], [.16, .12, .06])];
    if (k.suit === 0) body.push(p('box', '#8a5a2b', [0, .08, .3], [.1, .72, .07], [0, 0, .7]), p('cyl', '#fff', [0, .34, 0], [.28, .1, .25]));
    if (k.suit === 1) body.push(p('box', dark, [-.08, .12, .3], [.09, .55, .07], [0, 0, -.55]), p('box', dark, [.08, .12, .3], [.09, .55, .07], [0, 0, .55]), p('cyl', dark, [0, .36, 0], [.32, .16, .3]));
    if (k.suit === 2) body.push(p('tap', metal, [0, .1, .04], [.43, .44, .34]), p('low', sc, [0, .12, .38], [.13, .17, .06]), mirror(s => p('dome', metal, [s * .46, .2, 0], [.25, .24, .25])));
    if (k.suit === 3) body.push(p('tap', sc, [0, -.42, 0], [.56, .55, .46]), p('box', '#ffd23f', [0, -.25, .42], [.1, .85, .05], [-.16, 0, 0]));
    const B = mk(body, 0, .88, 0);
    const legC = k.suit === 2 ? metal : dark, armC = k.suit === 1 ? dark : sc, join = (a, b, y) => { G.remove(b); b.position.set(0, y, 0); a.add(b); a.userData.low = b; return a; };
    const L = mirror(s => join(mk([p('cyl', legC, [0, -.12, 0], [.135, .27, .135]), p('sph', legC, [0, -.25, 0], .13)], s * .18, .56, 0), mk([p('cyl', legC, [0, -.1, 0], [.12, .22, .12]), p('sph', k.suit === 0 ? '#6b3f1d' : '#15171c', [0, -.23, .06], [.16, .11, .23])]), -.25));
    const A = mirror(s => join(mk([p('sph', armC, [0, 0, 0], .13), p('cyl', armC, [0, -.11, 0], [.115, .24, .115]), p('sph', armC, [0, -.23, 0], .112)], s * .45, 1.13, 0), mk([p('cyl', k.suit === 2 ? metal : armC, [0, -.1, 0], [.105, .2, .105]), p('sph', sk, [0, -.24, 0], .13)]), -.23));
    // testa grande, stile manga
    const h = [p('sph', sk, [0, 0, 0], [.46, .44, .43]), mirror(s => p('sph', sk, [s * .45, -.03, 0], .09))], f = k.face;
    if (f === 0) h.push(mirror(s => [p('sph', '#fff', [s * .17, .02, .36], [.11, .13, .08]), p('sph', '#1a1420', [s * .16, .01, .42], [.065, .09, .04]), p('box', hc, [s * .18, .17, .4], [.2, .045, .05], [0, 0, s * .28])]), p('box', '#8a3b2c', [.04, -.2, .385], [.13, .028, .03], [0, 0, .15]));
    if (f === 1) h.push(mirror(s => [p('sph', '#fff', [s * .17, .03, .36], [.12, .15, .08]), p('sph', '#2b62c9', [s * .17, .02, .42], [.08, .11, .04]), p('sph', '#fff', [s * .17 + .03, .07, .46], .03), p('box', hc, [s * .18, .22, .38], [.17, .035, .05], [0, 0, -s * .12])]), p('sph', '#a3232b', [0, -.19, .375], [.13, .08, .04]));
    if (f === 2) h.push(p('sph', '#f7f7fa', [0, -.02, .1], [.4, .4, .37]), mirror(s => [p('box', '#1a1420', [s * .17, .03, .45], [.17, .07, .05], [0, 0, s * .3]), p('box', '#e8352b', [s * .2, -.14, .41], [.05, .17, .05])]));
    if (f === 3) h.push(mirror(s => p('sph', '#6ffcff', [s * .17, .02, .37], [.12, .09, .07])), p('box', '#8a3b2c', [0, -.2, .385], [.13, .028, .03]));
    const cap = k.hat === 1 || k.hat === 3, H = k.hair;
    if (H !== 5) h.push(p('dome', hc, [0, .05, -.05], [.5, .47, .47]), p('sph', hc, [0, -.02, -.17], [.47, .42, .36]));
    if (H === 5) h.push(p('dome', hc, [0, .09, -.03], [.465, .38, .44]));
    if (H === 0) h.push([[-.3, .28, .25, .6], [0, .36, .32, .2], [.3, .28, .25, -.6]].map(([x, y, z, r]) => p('cone4', hc, [x, y, z], [.15, .34, .12], [1.9, 0, r])), !cap && [[0, .62, -.05, -.2, 0], [-.32, .5, -.1, -.3, .75], [.32, .5, -.1, -.3, -.75], [-.2, .45, -.42, -1, .35], [.2, .45, -.42, -1, -.35], [0, .2, -.58, -1.6, 0]].map(([x, y, z, a, b]) => p('cone4', hc, [x, y, z], [.2, .55, .2], [a, 0, b])));
    if (H === 1) h.push(p('box', hc, [0, .26, .34], [.6, .14, .14], [.3, 0, .08]));
    if (H === 2) h.push(p('sph', hc, [0, -.35, -.28], [.46, .62, .22]), mirror(s => p('sph', hc, [s * .42, -.2, .08], [.1, .42, .15])), p('box', hc, [.1, .28, .33], [.5, .14, .14], [.3, 0, -.15]));
    if (H === 3) h.push(!cap && p('sph', hc, [0, .5, -.28], .19), p('cone', hc, [0, .12, -.72], [.2, .95, .2], [2.75, 0, 0]), p('box', hc, [-.1, .28, .33], [.5, .13, .14], [.3, 0, .15]), !cap && p('tor', '#e8352b', [0, .42, -.33], [.13, .13, .16], [.7, 0, 0]));
    if (H === 4 && !cap) h.push([0, 1, 2, 3, 4].map(i => p('cone4', hc, [0, .5 - Math.abs(i - 1.5) * .08, .28 - i * .19], [.12, .48, .18], [.4 - i * .35, 0, 0])));
    const W = k.hat;
    if (W === 1) h.push(p('dome', metal, [0, .07, -.02], [.55, .55, .52]), p('tor', '#8a95a5', [0, .09, -.02], [.5, .48, .28], [1.57, 0, 0]), p('box', metal, [0, .02, .47], [.08, .34, .07]), p('cone4', '#e8352b', [0, .78, -.12], [.1, .5, .34], [-.3, 0, 0]));
    if (W === 2) h.push(p('cyl', '#ffc400', [0, .47, 0], [.34, .15, .34]), [0, 1, 2, 3, 4].map(i => p('cone4', '#ffd94a', [Math.sin(i * 1.257) * .29, .63, Math.cos(i * 1.257) * .29], [.1, .26, .1])), p('low', '#e8112d', [0, .48, .34], .07));
    if (W === 3) h.push(p('cyl', '#2f2a78', [0, .28, 0], [.82, .05, .82]), p('cone', '#3a34a0', [0, .78, -.06], [.46, 1, .46], [-.16, 0, .08]), p('tor', '#ffd23f', [0, .35, 0], [.42, .42, .28], [1.57, 0, 0]));
    if (W === 4) h.push(p('tor', '#e8352b', [0, .2, -.02], [.45, .44, .42], [1.5, 0, 0]), p('box', metal, [0, .22, .47], [.34, .14, .05]), mirror(s => p('box', '#e8352b', [s * .1, .05, -.68], [.1, .5, .04], [.7, 0, s * .3])));
    if (W === 5) h.push(mirror(s => [p('cone', '#f3e6c8', [s * .4, .5, 0], [.12, .42, .12], [0, 0, -s * .7]), p('cone', '#b3122e', [s * .55, .74, 0], [.07, .3, .07], [0, 0, s * .1])]));
    if (W === 6) h.push(mirror(s => [p('cone4', hc, [s * .28, .58, -.02], [.19, .4, .12], [0, 0, -s * .2]), p('cone4', '#ff9ab8', [s * .28, .55, .05], [.11, .26, .08], [0, 0, -s * .2])]));
    if (W === 7) h.push(p('tor', '#ffe066', [0, .8, 0], [.34, .34, .2], [1.45, 0, 0]));
    const HD = mk(h, 0, 1.66, 0);
    let C = null; if (cp) { C = mk([p('box', cp, [0, -.5, 0], [.78, 1.02, .05]), p('box', cp, [0, -.98, -.02], [.95, .12, .05]), p('cyl', cp, [0, 0, .12], [.36, .12, .3])], 0, 1.28, -.3); }
    G.userData = { B, L, A, HD, C }; return G;
  };

  const discTex = () => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128);
    const g = x.createRadialGradient(0, 0, 30, 0, 0, 126); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.6, 'rgba(255,255,255,.28)'); g.addColorStop(.93, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(-128, -128, 256, 256); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineCap = 'round';
    for (let i = 0; i < 9; i++) { x.rotate(.698); x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 76 + i % 3 * 17, 0, .5); x.stroke(); }
    return new T.CanvasTexture(c);
  };
  return { T, p, merge, spec, swLen, bladeGeo, swordIcon, KINDS, LIMB, PROPS, crown, altarGeo, orbGeo, gemGeo, fountGeo, OPT, hero, discTex };
})();
