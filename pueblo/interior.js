/* Economía Espejo · interior: una casa por dentro.
   La casa se arma con lo que el motor sabe de esa familia: cuántos son, qué heladera o computadora tienen, qué hay en la despensa y quién está ahora.
   toca(p) dice qué hace cada persona a esta hora; lo usan esta escena y la ficha, para que digan lo mismo. */
(() => {
  const F = window.Figuras,
    S = Math.sin,
    PI = Math.PI;
  let W = null,
    casa = null,
    on = {},
    T = 0,
    planta = null,
    gente = new Map(),
    LZ = {},
    trajo = {};
  const h01 = (a, b = 0) => {
    const x = S(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // ───── qué hace cada quien a esta hora ─────
  const E = window.Edificios,
    tipoL = id => (W && W.sed && W.sed[id] && !W.sedc[id] ? window.Motor.rubro(W.sed[id]) : id),
    esEd = id => !!E.TIPO[tipoL(id)] && !!window.Pueblo.PLACES[id] && !(W && ((W.a[id] && W.a[id].nunca) || window.Motor.sinLugar(W, id))),
    /* a un lugar que este pueblo no tiene no se entra */ tiene = id =>
      ((id = (W && W.a[id] && W.a[id].lug) || id), !!id) && (esEd(id) || !!(W && W.a[id] && W.a[id].k === 'hogar' && W.a[id].np))
        ? id
        : null,
    quienes = () => (esEd(casa) ? window.Pueblo.en(casa) : vecinos(casa)),
    adentroDe = () => (esEd(casa) ? window.Pueblo.en(casa) : window.Pueblo.dentro(casa)); // en un edificio, los que están ahí a esta hora
  const trabaja = p => p.job && window.Motor.puesto(W, p) === casa,
    hacer = g => {
      if (!esEd(casa)) return toca(g.p);
      const l = trabaja(g.p);
      return { k: l ? 'trab' : 'vis', t: (g.st && g.st.t) || (l ? 'Trabajando' : 'Recién llega') };
    };
  const vecinos = h => W.p.filter(p => p.h === h),
    corr = p => ((p.id * 7) % 17) * 0.035;
  function toca(p, h = window.Pueblo.hora) {
    const C = window.Motor.calW(W, Math.max(1, W.day)),
      a = W.a[p.h],
      libre = !C.hab,
      d = corr(p),
      edad = p.age,
      F1 = vecinos(p.h),
      ad = F1.filter(q => q.age > 17 && !q.away && !q.sick),
      coci = ad.length ? ad[(W.day + p.h.charCodeAt(p.h.length - 1)) % ad.length] : null,
      coc = coci === p,
      r = (k, t) => ({ k, t });
    if (p.sick) return h > 12.8 && h < 13.4 ? r('comer', 'Almorzando') : r('cama', 'En cama, con un problema de salud');
    const arriba = (edad < 3 ? 7 : edad < 13 ? 6.7 : edad > 64 ? 6.2 : 6.35) + d + (libre ? 1.4 : 0),
      noche = (edad < 3 ? 20 : edad < 13 ? 21.8 : edad < 18 ? 22.8 : 22.9) + d * 1.6;
    if (h < arriba || h > noche) return r('cama', 'Durmiendo');
    if (edad < 3) return h > 13.5 && h < 15.5 ? r('cama', 'Durmiendo la siesta') : r('jugar', 'Jugando');
    if (h < arriba + 0.22) return r('bano', 'Lavándose los dientes');
    if (h < arriba + 0.75) return r('comer', 'Desayunando');
    if (h > 12 && h < 12.8 && coc) return r('cocina', 'Cocinando el almuerzo');
    if (h > 12.8 && h < 13.5) return r('comer', 'Almorzando');
    if (h > 13.5 && h < 13.9 && coc) return r('lava', 'Lavando los platos');
    if (edad > 64 && h > 14 && h < 15.4) return r('cama', 'Durmiendo la siesta');
    if (h > 19.9 && h < 20.8 && coc) return r('cocina', 'Cocinando la cena');
    if (h > 20.8 && h < 21.6) return r('comer', 'Cenando');
    if (h > 21.6 && h < 22 && coc) return r('lava', 'Lavando los platos');
    if (h > noche - 0.25) return r('bano', 'Lavándose los dientes');
    const z = h01(p.id * 3.7 + W.day * 1.3, Math.floor((h + d) / 1.6)),
      c = a.dur.compu,
      op =
        edad < 13
          ? [
              r('jugar', 'Jugando'),
              r('tele', 'Mirando la tele'),
              r('jugar', 'Jugando'),
              C.rec ? r('leer', 'Leyendo') : r('estudia', 'Haciendo la tarea')
            ]
          : edad < 18
            ? [
                c ? r('compu', 'Con la computadora') : r('leer', 'Leyendo'),
                r('tele', 'Mirando la tele'),
                C.rec ? r('leer', 'Leyendo') : r('estudia', 'Estudiando')
              ]
            : [
                r('tele', 'Mirando la tele'),
                r('mate', 'Tomando mate'),
                r('limpia', 'Barriendo'),
                r('leer', 'Leyendo'),
                c ? r('compu', 'Con la computadora') : r('mate', 'Tomando mate'),
                r('ordena', 'Ordenando la despensa')
              ];
    const R = window.Motor.ratosDe(W, p)
      .filter(([k]) =>
        k === 'siesta' ? h > 13.4 && h < 16 : k === 'riega' ? h > 7 && h < 20.5 : k === 'postre' ? !coc && h > 9 && h < 19.5 : true
      )
      .map(([k, t]) =>
        k === 'siesta'
          ? r('cama', t)
          : k === 'postre'
            ? r('cocina', t)
            : k === 'lee'
              ? r('leer', t)
              : k === 'series'
                ? r('tele', t)
                : k === 'juegos'
                  ? r(c ? 'compu' : 'tele', t)
                  : k === 'mates'
                    ? r('mate', t)
                    : r(k, t)
      );
    if (edad > 5 && Object.values(window.Motor.lleva(W, p)).includes('internet') && a.net) op.push(r('celu', 'Con el celular'));
    op.push(...R, ...(edad < 13 ? [] : R), ...(edad < 18 ? [] : R)); // lo que le gusta y lo que dijo que hace pesa más que el resto
    return op[Math.floor(z * op.length * 0.999)];
  }

  const oyen = h => vecinos(h).some(p => window.Motor.ratosDe(W, p).some(([k]) => k === 'musica' || k === 'baila')); // en qué casa hay parlante
  // ───── la planta: se arma según la gente y según la casa ─────
  function plano(h) {
    const a = W.a[h],
      G = vecinos(h),
      k = (window.Pueblo.PLACES[h] || {}).k,
      niv = k === 'villa' ? 0 : k === 'country' ? 2 : 1,
      L = [],
      bl = [],
      sl = {
        silla: [],
        sofa: [],
        cocina: [],
        lava: [],
        compu: [],
        estudia: [],
        juega: [],
        bano: [],
        limpia: [],
        ordena: [],
        lee: [],
        riega: []
      },
      cama = {};
    const par = [],
      solos = [],
      beb = [],
      visto = new Set();
    for (const p of G) {
      if (visto.has(p.id)) continue;
      const q = p.par !== undefined && G.find(q => q.id === p.par);
      if (q) {
        par.push([p, q]);
        visto.add(p.id);
        visto.add(q.id);
      } else if (p.age < 3) beb.push(p);
      else solos.push(p);
    }
    solos.sort((x, y) => y.age - x.age);
    const cuartos = par.map(p => ({ par: p, solo: [] })),
      cab = niv ? 2 : 3;
    for (const p of solos) {
      let c = cuartos.find(c => !c.par && c.solo.length < cab && Math.abs(c.solo[0].age - p.age) < 25);
      if (!c) {
        if (cuartos.length < (niv ? 3 : 2)) {
          c = { solo: [] };
          cuartos.push(c);
        } else c = cuartos.filter(c => !c.par).sort((x, y) => x.solo.length - y.solo.length)[0] || cuartos[0];
      }
      c.solo.push(p);
    }
    if (!cuartos.length) cuartos.push({ solo: [] });
    if (beb.length) cuartos[0].cuna = beb;
    const yi = niv === 2 ? 3.9 : niv ? 3.5 : 3.1,
      D = niv === 2 ? 8.9 : niv ? 7.9 : 7.5,
      wb = niv === 2 ? 2.5 : 2.1,
      anc = cuartos.map(c =>
        Math.max(niv === 2 ? 3.7 : niv ? 3.1 : 2.6, (c.par ? 2.75 : 0) + c.solo.length * 1.5 + (c.cuna ? 1.1 : 0) + 0.4)
      );
    let An = wb + anc.reduce((x, y) => x + y, 0);
    const min = niv === 2 ? 9.4 : niv ? 7.9 : 7;
    if (An < min) {
      anc[0] += min - An;
      An = min;
    }
    const mad = ['#8a6142', '#a87b52', '#6b4a35'][niv === 0 ? 1 : niv],
      blan = '#ece8de',
      ob = (n, x, y, z, w, d, al, col, o = {}) => {
        L.push({ n, x, y, z, w, d, h: al, col, ...o });
        if (!o.paso && z < 1) bl.push([x, y, x + w, y + d]);
      },
      salas = [],
      mur = [];
    let x = 0;
    cuartos.forEach((c, i) => {
      const x1 = x + anc[i],
        r = i;
      salas.push({ x0: x, y0: 0, x1, y1: yi, t: 'cuarto' });
      let u = x + 0.18;
      const acol = ['#b9553f', '#3f7391', '#6d8f58', '#8b6aa3', '#c99a3f'];
      if (c.par) {
        const col = acol[(G[0].id + i) % 5];
        ob('cama', u + 0.5, 0.12, 0, 1.55, 2.05, 0.42, '#f1ede4', { r, mad, frazada: col, doble: 1 });
        ob('resp', u + 0.5, 0.03, 0, 1.55, 0.09, 0.95, mad, { r });
        ob('mesita', u + 2.12, 0.1, 0, 0.4, 0.4, 0.5, mad, { r, vel: 1 });
        c.par.forEach((p, j) => (cama[p.id] = { x: u + 0.88 + j * 0.78, y: 0.42, ap: [j ? u + 2.34 : u + 0.2, 1.2], r }));
        u += 2.75;
      }
      c.solo.forEach((p, j) => {
        const chico = p.age < 13,
          col = acol[(p.id + j) % 5];
        ob('cama', u + 0.1, 0.12, 0, 0.9, 1.95, 0.4, '#f1ede4', { r, mad, frazada: col });
        ob('resp', u + 0.1, 0.03, 0, 0.9, 0.09, 0.8, chico && niv ? '#d9d2c2' : mad, { r });
        cama[p.id] = { x: u + 0.55, y: 0.4, ap: [u + 1.28, 1.3], r };
        u += 1.5;
      });
      if (c.cuna)
        c.cuna.forEach((p, j) => {
          ob('cuna', x1 - 0.85, 0.15 + j * 1.2, 0, 0.65, 1.05, 0.75, '#f3efe4', { r });
          cama[p.id] = { x: x1 - 0.52, y: 0.4 + j * 1.2, z: 0.38, ap: [x1 - 1.1, 0.8 + j * 1.2], r, cuna: 1 };
        });
      else if (niv && x1 - u > 0.62) ob('ropero', x1 - Math.min(1.1, x1 - u), 0.05, 0, Math.min(1.05, x1 - u - 0.05), 0.55, 2, mad, { r });
      mur.push([x1, 0, x1, yi]);
      x = x1;
    });
    const rb = cuartos.length;
    salas.push({ x0: x, y0: 0, x1: An, y1: yi, t: 'bano' });
    ob('pileta', x + 0.15, 0.06, 0, 0.6, 0.45, 0.82, blan, { r: rb, esp: 1 });
    ob('inodoro', x + wb - 0.6, 0.1, 0, 0.4, 0.62, 0.42, '#f6f5f1', { r: rb });
    ob('ducha', x + 0.08, yi - 1.15, 0, 0.95, 0.95, niv ? 1.9 : 0.12, '#bcd8df', { r: rb, vid: niv });
    sl.bano.push({ x: x + 0.45, y: 0.95, th: -PI / 2, k: 'dientes', r: rb });
    // cocina contra la pared izquierda y, enfrente, la vida de la casa
    const rc = rb + 1,
      xc = niv === 2 ? 3.3 : 2.7;
    salas.push({ x0: 0, y0: yi, x1: xc, y1: D, t: 'cocina' }, { x0: xc, y0: yi, x1: An, y1: D, t: 'estar' });
    const rs = rc + 1;
    let y = yi + 0.12;
    const mes = niv === 2 ? '#e9e6e0' : niv ? '#d8cdb8' : '#b9b2a4';
    if (a.dur.hela) {
      ob('heladera', 0.05, y, 0, 0.66, 0.68, 1.72, niv === 2 ? '#c4cacd' : '#eef0ef', { r: rc });
      y += 0.73;
    }
    ob('bacha', 0.05, y, 0, 0.6, 0.95, 0.88, mes, { r: rc, mad });
    sl.lava.push({ x: 1, y: y + 0.47, th: PI, k: 'cocina', r: rc });
    y += 0.95;
    ob('horno', 0.05, y, 0, 0.6, 0.62, 0.88, niv === 2 ? '#5d6569' : '#e4e4e0', { r: rc });
    sl.cocina.push({ x: 1, y: y + 0.31, th: PI, k: 'cocina', r: rc });
    y += 0.67;
    if (a.sin) {
      ob('garrafa', 0.72, y - 0.34, 0, 0.32, 0.32, 0.55, '#d9b13b', { r: rc });
    }
    const ya = Math.max(y + 0.02, D - 1.35);
    ob('alacena', 0.05, Math.min(ya, D - 1.28), 0, 0.42, 1.25, 1.75, mad, { r: rc, casa: h });
    sl.ordena.push({ x: 0.85, y: ya + 0.62, th: PI, k: 'cocina', r: rc });
    sl.limpia.push({ x: 1.7, y: yi + 1.2, th: PI / 2, k: 'barre', r: rc });
    // las puertas primero; los muebles del estar van donde no tapan ninguna
    const puertas = cuartos.map((c, i) => [salas[i].x1 - 1.1, salas[i].x1 - 0.15]).concat([[An - 0.98, An - 0.08]]),
      hue = [];
    {
      let a = xc + 0.2;
      for (const [p, q] of puertas) {
        if (p - a > 0.5) hue.push([a, p]);
        a = Math.max(a, q);
      }
    }
    const hs = hue.slice().sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0] || [xc + 0.5, xc + 1.7];
    const n = Math.max(2, Math.min(8, G.length)),
      lado = Math.ceil(n / 2),
      wm = Math.max(1.2, lado * 0.8),
      tel = ['#7f8f86', '#8d5f4b', '#c9c2b4'][niv],
      dsf = Math.max(0.7, Math.min(2.2, hs[1] - hs[0] - 0.5)),
      sx = hs[0] + 0.28;
    ob('asiento', sx, yi + 0.2, 0, dsf, 0.82, 0.42, tel, { r: rs, bl: 1 });
    ob('respaldo', sx, yi + 0.08, 0, dsf, 0.2, 0.86, tel, { r: rs, bl: 1 });
    ob('brazo', sx - 0.16, yi + 0.08, 0, 0.17, 0.92, 0.62, tel, { r: rs, bl: 1 });
    ob('brazo', sx + dsf, yi + 0.08, 0, 0.17, 0.92, 0.62, tel, { r: rs, bl: 1 });
    const as = Math.max(1, Math.floor(dsf / 0.62));
    for (let i = 0; i < as; i++) {
      const X = sx + (dsf * (i + 0.5)) / as;
      sl.sofa.push({ x: X, y: yi + 0.58, th: PI / 2, k: 'sienta', r: rs, z: -0.02, giro: 0.75, ap: [X, yi + 1.24] });
    }
    ob('mesatv', xc + 0.1, yi + 1.6, 0, 0.4, 1.25, 0.45, mad, { r: rs });
    ob('tele', xc + 0.24, yi + 1.73, 0.5, 0.07, 0.98, 0.6, '#16191b', { r: rs, paso: 1 });
    L.push({
      n: 'alfombra',
      x: xc + 0.85,
      y: yi + 1.5,
      z: 0,
      w: 1.7,
      d: 1.35,
      h: 0.012,
      col: ['#9a8f7c', '#b5654a', '#d8d0c0'][niv],
      r: rs,
      piso: 1
    });
    const mx = An - wm - 0.6,
      my = yi + 2.1;
    ob('mesa', mx, my, 0.7, wm, 0.85, 0.05, mad, { r: rs, casa: h });
    bl.push([mx, my, mx + wm, my + 0.85]);
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ])
      ob('pata', mx + 0.05 + i * (wm - 0.16), my + 0.05 + j * 0.7, 0, 0.06, 0.06, 0.7, mad, { r: rs });
    for (let i = 0; i < n; i++) {
      const f = i % 2,
        X = mx + (wm * ((i >> 1) + 0.5)) / lado,
        u = f ? 1 : -1,
        yb = f ? my + 0.72 : my - 0.27;
      ob('silla', X - 0.2, yb, 0, 0.4, 0.4, 0.44, mad, { r: rs, f, patas: 1, y0: yb, u });
      const s1 = L.at(-1);
      ob('dorso', X - 0.2, f ? my + 1.09 : my - 0.3, 0.44, 0.4, 0.04, 0.45, mad, { r: rs, y0: f ? my + 1.09 : my - 0.3, u });
      s1.par = L.at(-1);
      sl.silla.push({
        x: X,
        y: f ? my + 0.95 : my - 0.1,
        th: f ? -PI / 2 : PI / 2,
        k: 'sienta',
        r: rs,
        silla: s1,
        ap: [X + 0.4, f ? my + 1.72 : my - 0.87],
        via: [
          [X + 0.4, f ? my + 1.06 : my - 0.21],
          [X, f ? my + 1.06 : my - 0.21]
        ]
      });
    }
    for (let i = 0; i < 4; i++) {
      const X = xc + 1.1 + (i % 2) * 0.8,
        Y = yi + 1.75 + (i >> 1) * 0.75;
      if (X < mx - 0.3) sl.juega.push({ x: X, y: Y, th: [0, PI / 2, PI, PI / 2][i], k: 'piso', r: rs });
    }
    if (a.dur.compu) {
      const X = xc + 0.75;
      ob('escri', X, D - 0.65, 0, 1.2, 0.55, 0.74, mad, { r: rs, pc: 1 });
      ob('silla', X + 0.4, D - 1.15, 0, 0.42, 0.42, 0.45, '#3a4246', { r: rs, patas: 1 });
      sl.compu.push({ x: X + 0.6, y: D - 0.92, th: PI / 2, k: 'teclea', r: rs, ap: [X + 0.1, D - 1] });
    }
    if (niv === 2) ob('biblio', xc + 0.08, yi + 3.05, 0, 0.35, 1.15, 1.5, mad, { r: rs });
    sl.limpia.push({ x: xc + 1.3, y: yi + 3.2, th: 0, k: 'barre', r: rs }, { x: mx - 0.55, y: my + 0.4, th: PI, k: 'barre', r: rs });
    mur.push([0, yi, An, yi]);
    const ent = [Math.min(xc + 2.5, An - 0.5), D - 0.15];
    {
      // las plantas: tantas como tiene la casa, contra una pared, donde no tapan una puerta ni el paso
      const h2 = hue.find(q => q !== hs && q[1] - q[0] > 0.6),
        W1 = 0.32,
        pasos = (a, b) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.4)) }, (_, i) => a + i * 0.4),
        C0 = [
          ...(h2 ? [[h2[0] + 0.15, yi + 0.12]] : []),
          [An - 0.45, yi + 1.2],
          [An - 0.42, D - 0.42],
          [xc + 0.1, D - 0.42],
          [An - 0.45, yi + 2.9],
          [An - 0.45, yi + 0.75],
          [mx - 0.5, D - 0.42],
          [xc + 2.1, D - 0.42],
          [xc - 0.5, D - 0.42],
          ...pasos(xc + 0.1, An - 0.4).map(x => [x, D - 0.42]),
          ...pasos(yi + 0.3, D - 0.4).map(y => [An - 0.42, y]),
          ...pasos(yi + 0.3, D - 0.4).map(y => [xc + 0.1, y]),
          ...cuartos.map((_, i) => [salas[i].x0 + 0.16, yi - 0.5]),
          ...cuartos.map((_, i) => [salas[i].x0 + 0.16, yi - 0.95])
        ],
        S0 = Object.values(sl).flat(),
        pisa = (x0, y0, x1, y1) => bl.some(b => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]);
      const cabe = () =>
          llega(
            { An, D, yi, bl, mur, puertas },
            ent,
            [...Object.values(sl).flat(), ...Object.values(cama)].map(z => z.ap || [z.x, z.y])
          ),
        saca = () => {
          L.pop();
          bl.pop();
        };
      let falta = window.Motor.macetas(W, h);
      if (oyen(h))
        for (const [x, y] of [
          [xc + 0.12, yi + 1.29],
          [xc + 0.1, D - 0.4],
          [An - 0.36, D - 0.4],
          [An - 0.36, yi + 2.9],
          [0.08, D - 0.34]
        ]) {
          if (pisa(x, y, x + 0.26, y + 0.24)) continue;
          ob('parlante', x, y, 0, 0.26, 0.24, 0.52, '#2b2f33', { r: x < xc ? rc : rs });
          if (cabe()) break;
          saca();
        }
      for (const [px, py] of C0) {
        if (!falta) break;
        const cx = px + W1 / 2,
          cy = py + W1 / 2,
          qs = salas.findIndex(r => cx > r.x0 && cx < r.x1 && cy > r.y0 && cy < r.y1);
        if (
          qs < 0 ||
          px < 0.02 ||
          px + W1 > An - 0.02 ||
          py + W1 > D - 0.02 ||
          pisa(px - 0.05, py - 0.05, px + W1 + 0.05, py + W1 + 0.05) ||
          Math.hypot(cx - ent[0], cy - ent[1]) < 0.95 ||
          puertas.some(([a, b]) => cx > a - 0.3 && cx < b + 0.3 && Math.abs(cy - yi) < 0.95) ||
          S0.some(z => [[z.x, z.y], z.ap, ...(z.via || [])].some(q => q && Math.hypot(q[0] - cx, q[1] - cy) < 0.48))
        )
          continue;
        const p1 = [
          [0, 0.62],
          [-0.62, 0],
          [0.62, 0],
          [0, -0.62]
        ]
          .map(([u, v]) => [cx + u, cy + v, Math.atan2(-v, -u)])
          .find(
            ([X, Y]) =>
              X > 0.3 &&
              Y > 0.3 &&
              X < An - 0.3 &&
              Y < D - 0.25 &&
              salas.findIndex(r => X > r.x0 && X < r.x1 && Y > r.y0 && Y < r.y1) === qs &&
              !pisa(X - 0.2, Y - 0.2, X + 0.2, Y + 0.2)
          );
        if (!p1) continue;
        ob('planta', px, py, 0, W1, W1, W1, ['#b5694a', '#e9e6e0', '#7f8f86', '#c99a3f'][(falta + G[0].id) % 4], { r: qs });
        if (!cabe()) {
          saca();
          continue;
        }
        sl.riega.push({ x: p1[0], y: p1[1], th: p1[2], k: 'riega', r: qs });
        S0.push({ x: p1[0], y: p1[1] });
        falta--;
      }
    }
    return {
      h,
      L,
      sl,
      cama,
      An,
      D,
      yi,
      xc,
      salas,
      mur,
      puertas,
      niv,
      ...malla({ An, D, yi, bl, mur, puertas }),
      entrada: ent,
      mad,
      pared: niv === 0 ? '#c7b79c' : niv === 2 ? '#efece5' : ['#e9dcc3', '#d7e0d6', '#e6d3c5', '#d5dce3'][G[0] ? G[0].id % 4 : 0],
      ven: [...cuartos.map((c, i) => [0, (salas[i].x0 + salas[i].x1) / 2]), [1, yi + (a.dur.hela ? 1.3 : 0.65)], [1, 1.7]],
      n: G.length
    };
  }
  // por dónde se puede caminar
  function malla({ An, D, yi, bl, mur, puertas }) {
    const q = 0.1,
      NX = Math.ceil(An / q),
      NY = Math.ceil(D / q),
      M = new Uint8Array(NX * NY);
    for (const [a0, b0, a1, b1] of bl)
      for (let i = Math.floor((a0 - 0.15) / q); i <= Math.floor((a1 + 0.15) / q); i++)
        for (let j = Math.floor((b0 - 0.15) / q); j <= Math.floor((b1 + 0.15) / q); j++)
          if (i >= 0 && j >= 0 && i < NX && j < NY) M[j * NX + i] = 1;
    const tapia = (x0, y0, x1, y1) => {
      for (let i = Math.floor(x0 / q); i <= Math.floor(x1 / q); i++)
        for (let j = Math.floor(y0 / q); j <= Math.floor(y1 / q); j++) if (i >= 0 && j >= 0 && i < NX && j < NY) M[j * NX + i] = 2;
    }; // las paredes, con lugar para los hombros
    for (const m of mur) {
      if (m[0] === m[2]) tapia(m[0] - 0.17, 0, m[0] + 0.16, yi);
      else {
        let x = 0;
        for (const [a, b] of [...puertas, [An + 1, An + 1]]) {
          if (a - x > 0.02) tapia(x, yi - 0.17, a + 0.14, yi + 0.16);
          x = b - 0.14;
        }
      }
    }
    tapia(0, 0, 0.12, D);
    tapia(0, 0, An, 0.12);
    tapia(An - 0.12, 0, An, yi);
    return { NX, NY, M, q };
  }
  function llega(o, ent, l) {
    // si desde la puerta se puede ir a todos esos lugares
    const { NX, NY, q, M } = malla(o),
      V = new Uint8Array(NX * NY),
      c = (x, y) => {
        const i = Math.max(0, Math.min(NX - 1, Math.floor(x / q))),
          j = Math.max(0, Math.min(NY - 1, Math.floor(y / q)));
        for (let r = 0; r < 12; r++)
          for (let u = -r; u <= r; u++)
            for (let v = -r; v <= r; v++) {
              const I = i + u,
                J = j + v;
              if ((Math.abs(u) === r || Math.abs(v) === r) && I >= 0 && J >= 0 && I < NX && J < NY && !M[J * NX + I]) return J * NX + I;
            }
        return j * NX + i;
      },
      Q = [c(...ent)];
    V[Q[0]] = 1;
    for (let k = 0; k < Q.length; k++) {
      const i = Q[k] % NX,
        j = (Q[k] - i) / NX;
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const I = i + u,
          J = j + v,
          n = J * NX + I;
        if (I < 0 || J < 0 || I >= NX || J >= NY || M[n] || V[n]) continue;
        V[n] = 1;
        Q.push(n);
      }
    }
    return l.every(z => V[c(...z)]);
  }
  function arma(id) {
    if (!esEd(id)) return plano(id);
    const p = E.plano(id, W, window.Motor);
    return { ...p, ...malla({ ...p, bl: p.bl }) };
  }
  function camino(p, a, b, ob = []) {
    // el más corto sin atravesar muebles ni paredes
    const { NX, NY, q } = p,
      M = ob.length ? p.M.slice() : p.M;
    for (const [X, Y] of ob)
      for (let i = Math.floor((X - 0.38) / q); i <= Math.floor((X + 0.38) / q); i++)
        for (let j = Math.floor((Y - 0.38) / q); j <= Math.floor((Y + 0.38) / q); j++)
          if (i >= 0 && j >= 0 && i < NX && j < NY && Math.hypot((i + 0.5) * q - X, (j + 0.5) * q - Y) < 0.36) M[j * NX + i] = 3;
    const id = (x, y) => {
      let i = Math.max(0, Math.min(NX - 1, Math.floor(x / q))),
        j = Math.max(0, Math.min(NY - 1, Math.floor(y / q)));
      for (let r = 0; r < 12; r++)
        for (let u = -r; u <= r; u++)
          for (let v = -r; v <= r; v++) {
            const I = i + u,
              J = j + v;
            if ((Math.abs(u) === r || Math.abs(v) === r) && I >= 0 && J >= 0 && I < NX && J < NY && !M[J * NX + I]) return J * NX + I;
          }
      return j * NX + i;
    };
    const s0 = id(...a),
      t = id(...b),
      de = new Int32Array(NX * NY).fill(-1),
      Q = [s0];
    de[s0] = s0;
    for (let k = 0; k < Q.length && de[t] < 0; k++) {
      const c = Q[k],
        i = c % NX,
        j = (c - i) / NX;
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1]
      ]) {
        const I = i + u,
          J = j + v,
          n = J * NX + I;
        if (I < 0 || J < 0 || I >= NX || J >= NY || M[n] || de[n] >= 0 || (u && v && (M[j * NX + I] || M[J * NX + i]))) continue;
        de[n] = c;
        Q.push(n);
      }
    }
    if (de[t] < 0) return null;
    const l = [b];
    if (de[t] >= 0) for (let c = t; c !== s0; c = de[c]) l.push([((c % NX) + 0.5) * q, (Math.floor(c / NX) + 0.5) * q]);
    l.push(a);
    return l.reverse();
  }

  // ───── la gente de la casa ─────
  const USO = {
    celu: ['sofa', 'celu'],
    comer: ['silla', 'come'],
    mate: ['silla', 'mate'],
    tele: ['sofa', 'sienta'],
    leer: ['sofa', 'lee'],
    cocina: ['cocina'],
    lava: ['lava'],
    compu: ['compu'],
    estudia: ['silla', 'lee'],
    jugar: ['juega'],
    bano: ['bano'],
    limpia: ['limpia'],
    ordena: ['ordena'],
    musica: ['sofa', 'oye'],
    baila: ['juega', 'baila'],
    guitarra: ['sofa', 'guitarra'],
    teje: ['sofa', 'teje'],
    riega: ['riega'],
    dibuja: ['silla', 'dibuja'],
    arma: ['silla', 'arma']
  };
  function lugarEd(g, k) {
    // en un edificio: su puesto si trabaja ahí; si no, donde va quien viene de afuera
    const oc = new Set([...gente.values()].filter(x => x !== g && x.st).map(x => x.st.s)),
      sl = planta.sl,
      en = p => p.sick,
      l = k === 'trab' ? sl.trab : sl.vis.filter(z => !!z.cama === !!en(g.p) || (!z.cama && !sl.vis.some(z => z.cama && !oc.has(z)))),
      i0 =
        planta.ed === 'iglesia'
          ? k === 'trab'
            ? 0
            : (g.p.id * 5) % 9
          : k === 'trab' && !planta.ronda
            ? g.p.id % Math.max(1, l.length)
            : Math.floor(h01(g.p.id, Math.floor(T / 5)) * l.length);
    for (let i = 0; i < l.length; i++) {
      const z = l[(i + i0) % l.length];
      if (!oc.has(z) && z !== (planta.ronda && g.st && g.st.s)) return { ...z, s: z };
    }
    for (let i = 0; i < 90; i++) {
      const x = 0.6 + h01(g.p.id, i) * (planta.An - 1.2),
        y = 0.6 + h01(i, g.p.id) * (planta.D - 1.2);
      if (planta.M[Math.floor(y / planta.q) * planta.NX + Math.floor(x / planta.q)]) continue;
      if (
        [...gente.values()].some(o => o !== g && o.st && Math.hypot(o.st.x - x, o.st.y - y) < 0.6) ||
        [...sl.trab, ...sl.vis].some(z => Math.hypot(z.x - x, z.y - y) < 0.45)
      )
        continue;
      const z = { x, y, th: -PI / 2 + (h01(i, 7) - 0.5), k: 'nada', r: 0, t: k === 'trab' ? 'Trabajando' : 'Esperando' };
      return { ...z, s: z };
    }
    return null;
  }
  function puesto(g, k) {
    // un lugar libre para eso; si no hay, otro parecido
    if (planta.ed) return lugarEd(g, k);
    if (k === 'cama') {
      const c = planta.cama[g.p.id];
      return c && { ...c, k: 'acuesta', cama: 1 };
    }
    const oc = new Set([...gente.values()].filter(x => x !== g && x.st).map(x => x.st.s)),
      pr = [USO[k], ['sofa', 'sienta'], ['silla', 'sienta'], ['juega'], ['limpia', 'nada']];
    if (k === 'mate' || k === 'comer') pr.splice(1, 0, ['sofa', 'mate']);
    if (k === 'guitarra' || k === 'teje') pr.splice(1, 0, ['silla', k]);
    for (const [t, po] of pr) {
      const l = planta.sl[t],
        i0 = t === 'silla' ? vecinos(casa).indexOf(g.p) : t === 'limpia' || t === 'riega' ? Math.floor(T / 7) : 0;
      for (let i = 0; i < l.length; i++) {
        const z = l[(i + Math.max(0, i0)) % l.length];
        if (!oc.has(z)) return { ...z, k: po || z.k, s: z };
      }
    }
    return null;
  }
  const sala = (x, y) => {
    const i = planta.salas.findIndex(r => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
    return i < 0 ? planta.salas.length - 1 : i;
  };
  function mueve(dt) {
    const quien = quienes(),
      adentro = new Set(adentroDe().map(p => p.id));
    if (!planta.ed)
      for (const p of quien) {
        const v = window.Pueblo.que(p.id);
        if (v && v.bag && v.to === casa) trajo[p.id] = 1;
      }
    for (const p of quien)
      if (
        adentro.has(p.id) &&
        !gente.has(p.id) &&
        (planta.recien ||
          ![...gente.values()].some(o => Math.hypot(o.x - planta.entrada[0], o.y - planta.entrada[1]) < (o.k === 'sale' ? 1.1 : 0.65)))
      ) {
        const g = { p, x: planta.entrada[0], y: planta.entrada[1], th: -PI / 2, u: h01(p.id) * 9, t: 0, mz: 0 };
        gente.set(p.id, g);
        if (!g.ya && planta.recien) {
          const c = hacer(g),
            z = puesto(g, c.k);
          if (z) {
            g.x = z.x;
            g.y = z.y;
            g.th = z.th || 0;
            g.st = z;
            g.k = c.k;
            g.mz = 1;
            g.w = null;
            g.t = 3 + h01(p.id, 5) * 16;
          }
        } else if (trajo[p.id]) {
          g.bolsa = 5;
          delete trajo[p.id];
        }
      }
    planta.recien = 0;
    const sillas = new Map();
    for (const [id, g] of gente) {
      g.u += dt;
      const sale = !adentro.has(id),
        q = sale ? { k: 'sale' } : g.bolsa > 0 ? { k: 'ordena' } : hacer(g);
      g.p = quien.find(p => p.id === id) || g.p;
      g.t -= dt;
      if (g.k !== q.k || ((q.k === 'limpia' || q.k === 'riega' || (planta.ronda && !sale)) && g.t < 0 && !g.w)) {
        // va a cambiar de actividad: primero se levanta, después camina
        if (
          g.st &&
          g.st.ap &&
          !g.w &&
          g.mz > 0.97 &&
          (g.pasa = (g.pasa || 0) + dt) < 4 &&
          [...gente.values()].some(
            o => o !== g && !(o.st && o.st.ap && !o.w && o.mz > 0.3) && Math.hypot(o.x - g.st.ap[0], o.y - g.st.ap[1]) < 0.6
          )
        )
          continue; // espera a que pase quien viene por ahí
        if (g.st && g.st.ap && !g.w && g.mz > 0) {
          g.lev = 1;
          g.pasa = 0;
          g.mz = Math.max(0, g.mz - dt * ritmo(g));
          [g.x, g.y] = lugar(g.st, g.mz, g);
        } else {
          const z = sale ? { x: planta.entrada[0], y: planta.entrada[1], th: PI / 2, k: 'nada' } : puesto(g, q.k);
          if (z) {
            const w = camino(planta, [g.x, g.y], z.ap || [z.x, z.y]);
            if (w) {
              g.w = w;
              g.i = 0;
              g.st = z;
              g.k = q.k;
              g.mz = 0;
              g.t = planta.ed ? 9 + h01(id, T) * 14 : 7;
              g.pa0 = 0;
            } else if (sale) {
              gente.delete(id);
              continue;
            }
          }
        }
      } else if (g.w) anda(g, dt, sale, id);
      else if (g.st) {
        g.lev = 0;
        g.mz = Math.min(1, g.mz + dt * ritmo(g));
        if (g.bolsa > 0) g.bolsa -= dt;
        if (g.st.ap) [g.x, g.y] = lugar(g.st, g.mz, g);
        const via = g.st.via && g.mz > 0.25 && g.mz < 0.62;
        if (!via) gira(g, g.st.cama ? PI / 2 : g.k === 'baila' ? g.st.th + S(T * 0.8 + id) * 0.7 : g.st.th, dt * (g.k === 'baila' ? 3 : 8));
      }
      if (gente.has(id) && g.st && g.st.silla && !g.w) sillas.set(g.st.silla, g.mz);
    }
    for (const s of planta.sl.silla) {
      const m = sillas.get(s.silla),
        o = m === undefined || m <= 0 ? -0.16 : m < 0.25 ? -0.16 + (m / 0.25) * 0.68 : m < 0.7 ? 0.52 : 0.52 * (1 - (m - 0.7) / 0.3);
      s.silla.y = s.silla.y0 + o * s.silla.u;
      s.silla.par.y = s.silla.par.y0 + o * s.silla.u;
    }
  }
  const ritmo = g => (g.st.silla ? (g.mz >= 0.7 ? 0.3 : 0.6) : g.st.cama ? 0.6 : g.mz > 0.35 ? 0.72 : 1.1),
    gira = (g, a, k) => {
      let e = a - g.th;
      e = Math.atan2(S(e), Math.cos(e));
      g.th += e * Math.min(1, k);
    };
  function lugar(z, m, g) {
    // del costado del mueble a sentarse, sin pasar por encima. En la mesa: corre la silla, entra por el costado y se arrima
    const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      f = [z.x, z.y];
    if (!z.via) return L(z.ap, f, m);
    if (m < 0.25) return z.ap;
    if (m >= 0.7) return L(z.via[1], f, (m - 0.7) / 0.3);
    const t = (m - 0.25) / 0.45,
      d = t < 0.6 ? [z.ap, z.via[0], t / 0.6] : [z.via[0], z.via[1], (t - 0.6) / 0.4];
    if (g) g.th = Math.atan2(d[1][1] - d[0][1], d[1][0] - d[0][0]);
    return L(...d);
  }
  const baja = g => (!g.st || g.w ? 0 : g.st.via ? Math.max(0, (g.mz - 0.7) / 0.3) : g.st.ap ? Math.max(0, (g.mz - 0.35) / 0.65) : g.mz); // cuánto lleva de sentarse o acostarse
  const libre = (x, y) => {
      const { NX, NY, q, M } = planta,
        i = Math.floor(x / q),
        j = Math.floor(y / q);
      return i >= 0 && j >= 0 && i < NX && j < NY && !M[j * NX + i];
    },
    recta = (a, b) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08);
      for (let i = 1; i < n; i++) if (!libre(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
      return true;
    };
  const DES = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8];
  function anda(g, dt, sale, id) {
    // camina hacia un punto del camino que tenga a la vista, y se corre o afloja el paso si viene alguien
    const w = g.w,
      n = w.length - 1,
      yo = [g.x, g.y],
      fin = Math.hypot(w[n][0] - g.x, w[n][1] - g.y),
      V = 1.1 * (g.p.age > 72 ? 0.7 : 1),
      v = V * dt;
    if (g.wi !== w) {
      g.wi = w;
      g.vx = g.vy = 0;
    }
    const otros = [...gente.values()].filter(
        o => o !== g && Math.abs(o.x - g.x) < 2.4 && Math.abs(o.y - g.y) < 2.4 && !(o.st && (o.st.ap || o.st.cama) && !o.w && o.mz > 0.3)
      ),
      tapa = fin < 0.7 && otros.find(o => Math.hypot(o.x - w[n][0], o.y - w[n][1]) < 0.45);
    if (fin <= v || (sale && fin < 0.5 && tapa)) {
      if (sale) {
        gente.delete(id);
        return;
      }
      g.x = w[n][0];
      g.y = w[n][1];
      g.w = null;
      g.quieto = 0;
      return;
    }
    for (let j = Math.min(n, g.i + 9); j > g.i; j--)
      if (Math.hypot(w[j][0] - g.x, w[j][1] - g.y) < 0.22) {
        g.i = j;
        break;
      }
    let m = null;
    for (let j = Math.min(n, g.i + 8); j > g.i && !m; j--) if (j === g.i + 1 || recta(yo, w[j])) m = w[j];
    m = m || w[n];
    const a0 = Math.atan2(m[1] - g.y, m[0] - g.x),
      afl = (g.topa || 0) > 4 ? 0.16 : 0.44,
      cierra = Math.min(1, fin / 0.5);
    let mejor = 1e9,
      ba = a0,
      bk = 0;
    for (const k of [1, 0.5, 0])
      for (const e of k ? DES : [0]) {
        const a = a0 + e,
          c = Math.cos(a),
          s = Math.sin(a),
          X = g.x + c * v * k,
          Y = g.y + s * v * k;
        if (k && e && !(libre(X, Y) && libre(g.x + c * 0.16, g.y + s * 0.16))) continue;
        if (
          k &&
          otros.some(o => {
            const r = Math.hypot(o.x - X, o.y - Y);
            return r < afl && r < Math.hypot(o.x - g.x, o.y - g.y) - 1e-6;
          })
        )
          continue;
        let x =
          Math.abs(e) * 0.55 +
          (1 - k) * 1.1 -
          e * 0.02 +
          (g.dir === undefined ? 0 : Math.abs(Math.atan2(Math.sin(a - g.dir), Math.cos(a - g.dir))) * 0.12);
        for (const t of [0.3, 0.6, 1, 1.4])
          for (const o of otros) {
            const r = Math.hypot(
              o.x + (o.w ? o.vx || 0 : 0) * t - g.x - c * V * k * t * cierra,
              o.y + (o.w ? o.vy || 0 : 0) * t - g.y - s * V * k * t * cierra
            );
            if (r < 0.62) x += ((0.62 - r) / 0.62) * 4 * (1 - t / 2);
          }
        if (x < mejor) {
          mejor = x;
          ba = a;
          bk = k;
        }
      }
    const f = Math.min(1, dt * 6),
      dx = Math.cos(ba) * V * bk,
      dy = Math.sin(ba) * V * bk;
    g.vx += (dx - g.vx) * f;
    g.vy += (dy - g.vy) * f;
    if (!bk) {
      g.quieto = 1;
      g.topa = (g.topa || 0) + dt;
      g.esp = (g.esp || 0) + dt;
      if (g.esp > 0.7 + (g.p.id % 5) * 0.25) {
        g.esp = 0;
        const l = camino(
          planta,
          yo,
          w[n],
          otros.filter(o => Math.hypot(o.x - g.x, o.y - g.y) < 1.6).map(o => [o.x, o.y])
        );
        if (l) {
          g.w = l;
          g.i = 0;
        } else if ((g.tr = (g.tr || 0) + 1) > 6) {
          g.tr = 0;
          g.k = '';
        }
      }
      return;
    }
    g.quieto = 0;
    g.topa = Math.max(0, (g.topa || 0) - dt);
    g.x += dx * dt;
    g.y += dy * dt;
    g.dir = ba;
    gira(g, ba, dt * 8);
    g.pa = (g.pa || 0) + (v * bk * 5.4) / F.talla(g.p.age);
    if ((g.lejo = m === w[n] || recta([g.x, g.y], m) ? 0 : (g.lejo || 0) + dt) > 0.4) {
      g.lejo = 0;
      const l = camino(planta, [g.x, g.y], w[n]);
      if (l) {
        g.w = l;
        g.i = 0;
      }
    } // se corrió y perdió de vista el camino: busca otro
  }

  // ───── lo que mira el 3D ─────
  const prendida = () => [...gente.values()].some(g => g.k === 'tele' && g.mz > 0.3),
    suena = () => [...gente.values()].some(g => (g.k === 'musica' || g.k === 'baila') && !g.w && g.mz > 0.2);
  function luces(so, dt) {
    // cada ambiente prende la luz si hay alguien despierto adentro
    const p = planta,
      falta = Motor.corte(W, 'luz'),
      corte = falta > 0.05 && h01(W.day, Math.floor(window.Pueblo.hora)) < falta,
      des = new Set([...gente.values()].filter(g => g.k !== 'cama' || g.w).map(g => sala(g.x, g.y)));
    p.salas.forEach((r, i) => {
      const q = so.n * (!corte && des.has(i) ? 1 : 0);
      LZ[i] = LZ[i] === undefined ? q : LZ[i] + (q - LZ[i]) * Math.min(1, dt * 5);
    });
    LZ.tv = prendida() && !corte;
    LZ.mu = suena() && !corte;
  }
  const cuenta = g =>
      g.w
        ? g.k === 'sale'
          ? 'Saliendo'
          : planta.ed
            ? 'Caminando'
            : 'Yendo a ' +
              ({
                cama: 'la cama',
                bano: 'el baño',
                comer: 'la mesa',
                cocina: 'la cocina',
                lava: 'la cocina',
                tele: 'mirar la tele',
                celu: 'sentarse',
                compu: 'la computadora',
                jugar: 'jugar',
                estudia: 'estudiar',
                leer: 'leer',
                mate: 'tomar mate',
                limpia: 'barrer',
                ordena: 'la despensa',
                musica: 'escuchar música',
                baila: 'bailar',
                guitarra: 'buscar la guitarra',
                teje: 'tejer',
                riega: 'regar las plantas',
                dibuja: 'dibujar',
                arma: 'la mesa'
              }[g.k] || 'otro lado')
        : g.bolsa > 0
          ? 'Guardando la compra'
          : hacer(g).t,
    tarima = g => (planta.ed === 'iglesia' && g.y < 2.4 && g.x > 0.5 && g.x < 6.9 ? 0.16 : 0),
    dormido = () => window.Pueblo.hora > 22.6 || window.Pueblo.hora < 6.6;
  function cuadro(dt) {
    if (!casa || !W) return;
    const a = W.a[casa],
      ed = esEd(casa);
    if (!ed && (!a || !a.np)) {
      salir();
      return;
    }
    T += dt;
    const dk = ed
      ? 'e' + W.p.filter(trabaja).length
      : vecinos(casa).length +
        '|' +
        window.Motor.macetas(W, casa) +
        '|' +
        oyen(casa) +
        '|' +
        !!a.dur.hela +
        '|' +
        !!a.dur.compu +
        '|' +
        !!a.sin;
    if (!planta || planta.h !== casa || planta.dk !== dk) {
      planta = arma(casa);
      planta.dk = dk;
      planta.recien = 1;
      gente = new Map();
      LZ = {};
    }
    mueve(dt);
    const so = window.Pueblo.sol();
    luces(so, dt);
  }
  function entrar(id) {
    if (!tiene(id)) return false;
    casa = id;
    planta = null;
    on.cambia && on.cambia(id);
    return true;
  }
  function salir() {
    if (!casa) return;
    casa = null;
    planta = null;
    on.cambia && on.cambia(null);
  }
  /* Lo que necesita el 3D para dibujar: la planta, dónde está cada uno y qué hace, y qué luces hay prendidas. */
  function vivos3() {
    if (!casa || !planta) return null;
    const ed = !!planta.ed,
      mes = window.Motor.calW(W, Math.max(1, W.day)).m;
    return {
      casa,
      W,
      planta,
      on,
      LZ,
      hora: window.Pueblo.hora,
      still: T === vivos3.T,
      T: (vivos3.T = T),
      cocinan: [...gente.values()].some(g => g.k === 'cocina' && !g.w),
      gente: [...gente.values()].map(g => {
        const st = g.st || {},
          cam = !!g.w,
          cama = !!st.cama && !cam;
        return {
          g,
          p: g.p,
          id: g.p.id,
          x: g.x,
          y: g.y,
          z: tarima(g),
          th: g.th,
          k: cam ? 'camina' : st.k || 'nada',
          hace: g.k,
          baja: baja(g),
          lev: !!g.lev && !g.w,
          cama,
          lecho: st.z ? 0.33 : 0.43,
          camina: cam && !g.quieto,
          silla: !cam && planta.sl.silla.includes(st.s) ? st.s : null,
          st,
          bolsa: g.bolsa > 0,
          duerme: cama && g.mz === 1 && !g.p.sick,
          pijama: ed ? cama : g.k === 'cama' || dormido(),
          asp: F.aspecto(g.p, mes),
          dice: cuenta(g)
        };
      })
    };
  }
  window.Interior = {
    init(o) {
      on = o;
    },
    set world(w) {
      W = w;
    },
    vivos3,
    get casa() {
      return casa;
    },
    entrar,
    salir,
    tiene,
    esEd,
    cuadro,
    toca,
    _g: () => gente,
    _p: () => planta,
    _t: {
      plano,
      camino,
      mueve: d => mueve(d),
      pon(h) {
        casa = h;
        planta = arma(h);
        planta.recien = 1;
        gente = new Map();
        return planta;
      }
    }
  };
})();
