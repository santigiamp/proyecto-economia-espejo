/* Economía Espejo · grafo de relaciones: un punto por persona, una línea por vínculo.
   Los vínculos salen del motor (Motor.links); acá solo se acomodan y se dibujan. */
(function () {
  'use strict';
  const TYPES = {
    fam: 'Familia',
    ami: 'Amistad',
    tra: 'Trabajo',
    esc: 'Escuela',
    alq: 'Alquiler',
    soc: 'Dueños y socios',
    pre: 'Préstamos'
  };
  let svg,
    W,
    pick = () => {},
    pos = new Map(),
    key = '',
    drawn = '',
    w = 0,
    h = 0;
  const NS = 'http://www.w3.org/2000/svg';
  function settle(L) {
    // las personas que comparten hogar o amistad quedan cerca; el resto se repele
    const P = W.p,
      n = P.length,
      fresh = P.filter(p => !pos.has(p.id));
    for (const id of [...pos.keys()]) if (!P.some(p => p.id === id)) pos.delete(id);
    if (!fresh.length && key === size()) return;
    const all = fresh.length > n / 2,
      hh = [...new Set(P.map(p => p.h))];
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const p of fresh) {
      const m = P.find(q => q.h === p.h && pos.has(q.id)),
        i = hh.indexOf(p.h) * 2.4,
        d = 50 + 34 * Math.sqrt(hh.indexOf(p.h));
      pos.set(p.id, m ? [pos.get(m.id)[0] + 20 * r() - 10, pos.get(m.id)[1] + 20 * r() - 10] : [Math.cos(i) * d * 1.5, Math.sin(i) * d]);
    }
    key = size();
    const x = P.map(p => pos.get(p.id)[0]),
      y = P.map(p => pos.get(p.id)[1]),
      at = new Map(P.map((p, i) => [p.id, i])),
      E = L.filter(l => l[2] === 'fam' || l[2] === 'ami' || l[2] === 'tra').map(l => [
        at.get(l[0]),
        at.get(l[1]),
        l[2] === 'fam' ? (P[at.get(l[0])].h === P[at.get(l[1])].h ? 0.16 : 0.02) : l[2] === 'ami' ? 0.02 : 0.004,
        l[2] === 'fam' ? 34 : 80
      ]),
      asp = w / h;
    for (let k = 0, K = all ? 320 : 60; k < K; k++) {
      const t = 14 * (1 - k / K) + 0.6,
        fx = new Float64Array(n),
        fy = new Float64Array(n);
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const dx = x[i] - x[j] || 0.1,
            dy = y[i] - y[j] || 0.1,
            d2 = dx * dx + dy * dy + 1,
            f = 900 / d2 + (d2 < 900 ? 1.2 : 0);
          fx[i] += (dx * f) / 8;
          fy[i] += (dy * f) / 8;
          fx[j] -= (dx * f) / 8;
          fy[j] -= (dy * f) / 8;
        }
      for (const [a, b, q, l] of E) {
        const dx = x[b] - x[a],
          dy = y[b] - y[a],
          d = Math.hypot(dx, dy) || 1,
          f = ((d - l) * q) / d;
        fx[a] += dx * f;
        fy[a] += dy * f;
        fx[b] -= dx * f;
        fy[b] -= dy * f;
      }
      for (let i = 0; i < n; i++) {
        fx[i] -= x[i] * 0.012;
        fy[i] -= y[i] * 0.012 * asp;
        const d = Math.hypot(fx[i], fy[i]) || 1,
          m = Math.min(d, t) / d;
        x[i] += fx[i] * m;
        y[i] += fy[i] * m;
      }
    }
    P.forEach((p, i) => pos.set(p.id, [x[i], y[i]]));
  }
  const size = () => W.seed + '_' + W.border + '_' + (w / h).toFixed(1);
  function screen() {
    // encaja el dibujo en el espacio disponible
    const v = [...pos.values()],
      x0 = Math.min(...v.map(p => p[0])),
      x1 = Math.max(...v.map(p => p[0])),
      y0 = Math.min(...v.map(p => p[1])),
      y1 = Math.max(...v.map(p => p[1])),
      mx = 34,
      my = 30,
      b = 34;
    return id => {
      const p = pos.get(id);
      return [mx + ((p[0] - x0) / (x1 - x0 || 1)) * (w - 2 * mx), my + ((p[1] - y0) / (y1 - y0 || 1)) * (h - my - b)];
    };
  }
  function show(world, sel, on) {
    W = world;
    const r = svg.parentElement.getBoundingClientRect();
    if (!r.width) return;
    w = r.width;
    h = r.height;
    const L = Motor.links(W);
    settle(L);
    const at = screen(),
      mine = sel && L.filter(l => l[0] === sel || l[1] === sel),
      near = new Set(mine ? mine.flatMap(l => [l[0], l[1]]) : []),
      E = mine || L.filter(l => on.has(l[2]));
    const sig = [sel, [...on], w, h, W.p.map(p => p.id + p.h).join(), E.map(l => l.slice(0, 3).join('')).join()].join('|');
    if (sig === drawn) return;
    drawn = sig;
    const by = {},
      multi = {};
    for (const [a, b, t] of E) {
      const [x, y] = at(a),
        [u, v] = at(b),
        k = a < b ? a + '_' + b : b + '_' + a,
        c = (multi[k] = (multi[k] || 0) + 1),
        q = c > 1 ? (c % 2 ? 1 : -1) * 9 * (c >> 1) : 0,
        d = Math.hypot(u - x, v - y) || 1;
      (by[t] = by[t] || []).push(
        `M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + u) / 2 - ((v - y) / d) * q).toFixed(1)} ${((y + v) / 2 + ((u - x) / d) * q).toFixed(1)} ${u.toFixed(1)} ${v.toFixed(1)}`
      );
    }
    const used = [],
      lab = [],
      P = W.p
        .slice()
        .sort((a, b) => (b.id === sel) - (a.id === sel) || !!b.fijo - !!a.fijo || near.has(b.id) - near.has(a.id) || b.age - a.age);
    for (const p of P) {
      if (mine && !near.has(p.id) && p.id !== sel) continue;
      const [x, y] = at(p.id),
        f = p.id === sel || p.fijo ? 9 : 7,
        k = [x - (p.n.length * f) / 2, y + 8, p.n.length * f, 15];
      if (used.some(u => k[0] < u[0] + u[2] && k[0] + k[2] > u[0] && k[1] < u[1] + u[3] && k[1] + k[3] > u[1])) continue;
      used.push(k);
      lab.push(`<text x="${x.toFixed(1)}" y="${(y + 20).toFixed(1)}" class="${p.id === sel ? 'on' : p.fijo ? 'fij' : ''}">${p.n}</text>`);
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML =
      Object.keys(TYPES)
        .filter(t => by[t])
        .map(
          t =>
            `<path d="${by[t].join('')}" style="stroke:var(--v-${t})" class="${mine ? 'me' : t === 'tra' || t === 'esc' || t === 'soc' ? 'fi' : ''}"/>`
        )
        .join('') +
      W.p
        .map(p => {
          const [x, y] = at(p.id);
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${p.id === sel ? 9 : p.fijo ? 8.5 : p.age < 18 ? 4.5 : 6.5}" data-id="${p.id}" class="${p.id === sel ? 'on' : mine && !near.has(p.id) ? 'off' : ''}${p.fijo ? ' fij' : ''}"><title>${p.n} ${p.ap}, ${p.age}</title></circle>`;
        })
        .join('') +
      lab.join('');
  }
  function nearest(e) {
    const r = svg.getBoundingClientRect(),
      at = screen();
    let b = null,
      d = 22;
    for (const p of W.p) {
      const [x, y] = at(p.id),
        q = Math.hypot(x - e.clientX + r.left, y - e.clientY + r.top);
      if (q < d) {
        d = q;
        b = p.id;
      }
    }
    return b;
  }
  window.Vinculos = {
    TYPES,
    show,
    init(el, cb) {
      svg = el;
      pick = cb;
      el.setAttribute('xmlns', NS);
      el.addEventListener('click', e => {
        if (W) pick(nearest(e));
      });
    },
    reset() {
      pos = new Map();
      drawn = '';
    }
  };
})();
