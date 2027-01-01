// elements.js — i dieci elementi, le loro unioni e il grado della spada che ne nasce
const ELEM = (() => {
  // c: due colori della lama, p: profilo [larghezza, altezza], d: cosa fa, adj: aggettivo per il nome della lama, i: icona 24x24
  const LIST = [
    { n: 'Fuoco', adj: 'ardente', c: ['#ffd23f', '#ff4a12'], k: '#5a1207', w: .135, gi: .6, d: 'Brucia le spade che tocchi', p: [[.9, 0], [.6, .15], [1.2, .3], [.7, .45], [1.2, .6], [.6, .75], [.8, .85], [0, 1]], i: 'M12 1c1 5 7 7 7 14a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 0-6 1-10zM12 13c-2 2-3 3-3 5a3 3 0 0 0 6 0c0-2-2-3-3-5z' },
    { n: 'Acqua', adj: 'fluente', c: ['#8fd8ff', '#1877e0'], k: '#0c3f80', w: .125, gi: .3, d: 'Ti cura a poco a poco', p: [[.7, 0], [1, .12], [.75, .3], [1.05, .5], [.8, .68], [.95, .82], [0, 1]], i: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13zM8 14a4 4 0 0 0 4 5v-2a2 2 0 0 1-2-3z' },
    { n: 'Terra', adj: 'tellurica', c: ['#c99a62', '#7b5430'], k: '#4a3018', w: .17, gi: .1, d: 'Le tue spade si rompono meno', p: [[.9, 0], [1.15, .25], [.8, .5], [1.05, .75], [0, 1]], i: 'M2 20L9 6l4 7 3-4 6 11zM9 10l-2 4 2 1 1-2z' },
    { n: 'Aria', adj: 'ventosa', c: ['#f4fffb', '#a8e6d8'], k: '#5aa796', w: .095, gi: .25, d: 'Corri più veloce', p: [[.6, 0], [1.1, .2], [1, .5], [.7, .8], [0, 1]], i: 'M2 8h11a3 3 0 1 0-3-3h2a1 1 0 1 1 1 1H2zM2 12h16a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H2zM2 16h8a2.500 2.500 0 1 1-2.500 2.500h2a.5.5 0 1 0 .5-.5H2z' },
    { n: 'Fulmine', adj: 'folgorante', c: ['#fff89a', '#ffc400'], k: '#4b3b8f', w: .14, gi: .65, d: 'Scariche che colpiscono altri nemici', p: [[.7, 0], [1.3, .25], [.55, .32], [1.25, .58], [.5, .64], [.9, .85], [0, 1]], i: 'M14 1L4 14h6l-2 9 11-14h-7z' },
    { n: 'Ghiaccio', adj: 'gelida', c: ['#e9fdff', '#54c8ff'], k: '#1b6fc2', w: .13, gi: .45, d: 'Rallenta chi tocchi', p: [[.7, 0], [1.6, .2], [.7, .22], [1.5, .45], [.7, .47], [1.3, .7], [.6, .72], [0, 1]], i: 'M11 1h2v8l7-4 1 1.700-7 4.300 7 4-1 1.800-7-4V23h-2v-8.200l-7 4-1-1.800 7-4-7-4.300L4 5l7 4z' },
    { n: 'Natura', adj: 'selvaggia', c: ['#8cf06a', '#1f9d3f'], k: '#6b3c18', w: .16, gi: .25, d: 'Fa ricrescere le spade', p: [[.35, 0], [.6, .15], [1.1, .45], [.9, .75], [0, 1]], i: 'M21 3c0 11-5 17-12 17-2 0-3-.5-4-1l-2 3-1.500-1 3-4C3 9 9 3 21 3zM7 16c3-4 6-6 9-8-4 1-8 4-10 7z' },
    { n: 'Luce', adj: 'radiosa', c: ['#ffffff', '#ffe27a'], k: '#ffb800', w: .13, gi: .75, d: 'Ti curi a ogni nemico abbattuto', p: [[.8, 0], [1.4, .15], [.9, .3], [1, .75], [1.35, .85], [0, 1]], i: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 5.400L5.400 4l2.800 2.800-1.400 1.400zM15.800 17.200l1.400-1.400L20 18.600 18.600 20zM4 18.600l2.800-2.800 1.400 1.400L5.400 20zM15.800 6.800L18.600 4 20 5.400l-2.800 2.800z' },
    { n: 'Ombra', adj: 'oscura', c: ['#a445ff', '#3a0c78'], k: '#ff2e88', w: .145, gi: .6, d: 'Rubi le spade che spezzi', p: [[.6, 0], [1.6, .1], [.9, .3], [1.5, .55], [.8, .6], [1.2, .85], [0, 1]], i: 'M15 2A10 10 0 1 0 22 15 8 8 0 0 1 15 2z' },
    { n: 'Metallo', adj: 'ferrea', c: ['#f1f7ff', '#8fa5bd'], k: '#2c3a4d', w: .14, gi: .1, d: 'Colpi più potenti', p: [[1, 0], [1.1, .08], [.95, .78], [0, 1]], i: 'M12 1l10 5.500v11L12 23 2 17.500v-11zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z' }
  ];
  // unioni che danno un grado in più: [a, b, nome]
  const FUS = [[0, 2, 'Magma'], [0, 3, 'Incendio'], [0, 4, 'Plasma'], [0, 7, 'Sole'], [0, 8, 'Inferno'], [0, 9, 'Forgia'], [1, 4, 'Tempesta'], [1, 5, 'Ghiacciaio'], [1, 6, 'Vita'], [1, 8, 'Abisso'], [1, 2, 'Palude'], [2, 6, 'Giungla'], [2, 9, 'Titano'], [3, 4, 'Tuono'], [3, 5, 'Bufera'], [3, 7, 'Cielo'], [4, 9, 'Magnete'], [4, 8, 'Caos'], [5, 7, 'Aurora'], [5, 9, 'Cristallo'], [6, 7, 'Fata'], [6, 8, 'Veleno'], [8, 9, 'Maledizione']];
  // opposti: insieme tolgono un grado
  const OPP = [[0, 1], [0, 5], [7, 8], [2, 3], [6, 9]];
  const has = (L, a, b) => L.find(f => (f[0] === a && f[1] === b) || (f[0] === b && f[1] === a));
  const fusions = t => { const u = [...new Set(t)], o = []; for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) { const f = has(FUS, u[i], u[j]); if (f) o.push(f[2]); } return o; };
  const clashes = t => { const u = [...new Set(t)], o = []; for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) if (has(OPP, u[i], u[j])) o.push([u[i], u[j]]); return o; };
  const bonus = t => { const f = fusions(t).length, m = Math.max(0, ...LIST.map((_, i) => t.filter(x => x === i).length)); return (f ? Math.ceil((f + 1) / 2) : 0) - clashes(t).length + (m >= 5 ? 4 : m >= 4 ? 2 : m >= 3 ? 1 : 0); };
  // el: [{t: tipo, l: livello}], al massimo cinque
  const grade = el => el.length ? Math.max(1, el.reduce((s, e) => s + e.l, 0) + bonus(el.map(e => e.t))) : 0;
  const order = el => { const m = new Map(); el.forEach(e => m.set(e.t, (m.get(e.t) || 0) + e.l)); return [...m].sort((a, b) => b[1] - a[1]).map(a => a[0]); };
  const look = el => el.length ? 'e' + order(el).slice(0, 3).join('') : 't0';
  const short = t => { if (!t.length) return 'Carta'; const f = fusions(t); return f.length ? f[0] : LIST[t[0]].n; };
  const name = t => { // ogni combinazione ha il suo nome
    if (!t.length) return 'Lama di Carta'; const u = [...new Set(t)], f = fusions(t), n = short(t), m = Math.max(...u.map(x => t.filter(y => y === x).length)); let rest = u; if (f.length) { const q = FUS.find(x => x[2] === n); rest = u.filter(x => x !== q[0] && x !== q[1]); } else rest = u.slice(1);
    const a = rest.map(x => LIST[x].adj); if (m >= 5) a.push('assoluta'); else if (m >= 3) a.push('pura'); return 'Lama di ' + n + (a.length ? ' ' + (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0]) : '');
  };
  return { LIST, FUS, OPP, fusions, clashes, bonus, grade, order, look, short, name };
})();
