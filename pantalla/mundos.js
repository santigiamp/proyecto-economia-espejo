/* Economía Espejo · varios mundos: del mismo día salen hasta cuatro copias del pueblo, cada una con lo suyo, y una sin tocar.
   Tu pueblo no cambia ni avanza: corren aparte. Cada mundo se repite con otras suertes para separar el efecto de la casualidad. */
const MAXM = 4,
  SUER = 4;
let mundosEnCurso = null; // MU: lo que está corriendo o ya terminó. En ui.x.ms, los mundos armados: una lista de cambios por mundo
const mundos = () => interfaz.x.ms || [],
  nomC = c => {
    if (c.k === 'num') {
      const l = REGLA_POR_ID[c.id],
        v0 = interfaz.x.mb ? base(c.id) : A.r[c.id];
      return l.u === 'on' ? `${l.l}: ${iniciaEnMinuscula(val(l, c.v))}` : `${l.l}: de ${val(l, v0)} a ${val(l, c.v)}`;
    }
    return EXPS.flatMap(g => g[1]).find(q => q[0] === c.e)[1];
  };
const nomMu = m => m.map(nomC).join(' + '),
  actual = () => (interfaz.x.k === 'num' ? { k: 'num', id: interfaz.x.id, v: interfaz.x.v } : { k: 'sit', e: interfaz.x.e }),
  mismoC = (a, b) => a.k === b.k && (a.k === 'num' ? a.id === b.id : a.e === b.e);
function armarMundos(si) {
  // debajo del cambio: sumarlo a un mundo o abrir otro
  const L = mundos(),
    x = interfaz.x;
  return `<div class="mus">${L.length ? `<h3>Tus mundos</h3><ul class="rows">${L.map((m, i) => `<li><span class="mu m${i}"><b>Mundo ${i + 1}</b><br>${m.map((c, j) => `${nomC(c)} <button class="lk" data-mq="${i}.${j}" aria-label="Sacar ${nomC(c)} del mundo ${i + 1}">Sacar</button>`).join('<br>')}</span></li>`).join('')}</ul><p class="mut">Además corre uno sin tocar, para comparar.</p>` : ''}
    ${si ? `<div class="act">${L.length < MAXM ? `<button data-mmas="n">${L.length ? 'Poner este cambio en otro mundo' : 'Comparar varios cambios a la vez'}</button>` : ''}${L.map((m, i) => `<button data-mmas="${i}">Sumarlo al mundo ${i + 1}</button>`).join('')}</div>` : L.length < MAXM ? '<p class="mut">Escribí arriba otro cambio para sumar otro mundo.</p>' : ''}
    ${L.length ? `<h3>De dónde salen todos</h3><div class="seg" role="group"><button data-mb="0" aria-pressed="${!x.mb}">El pueblo como está</button><button data-mb="1" aria-pressed="${!!x.mb}">Con las reglas iniciales</button></div><div class="act"><button class="pri" data-mgo="365">Correr 1 año</button><button data-mgo="30">1 mes</button><button data-mgo="730">2 años</button></div><p class="mut">Todos salen del mismo día, con la misma gente y la misma suerte. Lo que cada uno decide sí puede cambiar: ahí está el efecto.</p>` : ''}</div>`;
}
function tocaMundo(d) {
  const x = interfaz.x,
    L = (x.ms = mundos());
  if (d.mmas) {
    const c = actual();
    if (c.k === 'num' && c.v === (x.mb ? base(c.id) : A.r[c.id])) {
      aviso('Ya es así: ese mundo sería igual al que no se toca.');
      return true;
    }
    if (d.mmas === 'n') {
      if (L.length < MAXM) L.push([c]);
    } else {
      const m = L[+d.mmas],
        i = m.findIndex(q => mismoC(q, c));
      if (i < 0) m.push(c);
      else m[i] = c;
    }
    x.lee = null;
    x.txt = '';
    render();
  } else if (d.mq) {
    const [i, j] = d.mq.split('.').map(Number);
    L[i].splice(j, 1);
    if (!L[i].length) L.splice(i, 1);
    render();
  } else if (d.mb) {
    x.mb = +d.mb;
    render();
  } else if (d.mgo) correMundos(+d.mgo);
  else if (d.mver) {
    x.q = d.mver;
    partes();
  } else if (d.mvuelve) {
    frenaM();
    mundosEnCurso = null;
    x.paso = 'armar';
    render(true);
  } else if (d.mmasT) {
    sigueM(+d.mmasT);
  } else return false;
  return true;
}
const frenaM = () => {
  if (mundosEnCurso) for (const w of mundosEnCurso.W) w.terminate();
};
function correMundos(dias) {
  const L = mundos();
  if (!L.length) return;
  frenaM();
  frena();
  playing(false);
  const b0 = copia(A);
  if (interfaz.x.mb) reglas0(b0);
  const T = [b0];
  for (const m of L) {
    const w = copia(b0);
    let ok = true;
    for (const c of m) {
      if (c.k === 'num') Motor.setRule(w, c.id, c.v);
      else if (EXPS.flatMap(g => g[1]).find(q => q[0] === c.e)[3](w) === false) ok = false;
    }
    if (!ok) {
      aviso(`Ahora no se puede: ${nomMu(m)}.`);
      return;
    }
    T.push(w);
  }
  const claves = [...new Set([...COMPARA.map(c => c[0]), 'exp', 'imp', 'tc'])];
  mundosEnCurso = {
    d: A.day,
    n: L.map(nomMu),
    R: {},
    W: [],
    claves,
    m0: Math.floor(mesConParte(A.day) - 0.001),
    hasta: A.day + enDias(dias),
    T,
    falta: 0
  };
  interfaz.x.paso = 'mundos';
  interfaz.x.q = '';
  interfaz.panel = 'exps';
  lanza();
  render(true);
}
function lanza() {
  // reparte las copias entre los núcleos que haya; si no se puede correr aparte, corre acá una sola suerte
  const U = mundosEnCurso,
    P = [];
  for (let s = 0; s < SUER; s++) U.T.forEach((w, i) => P.push([i, s]));
  U.falta = P.length;
  const n = Math.max(1, Math.min(innerWidth < 760 ? 2 : 4, (navigator.hardwareConcurrency || 4) - 2)),
    llega = z => {
      if (mundosEnCurso !== U) return;
      (U.R[z.i] = U.R[z.i] || {})[z.s] = z.a;
      U.falta--;
      if (interfaz.panel === 'exps' && interfaz.x.paso === 'mundos') partes();
    };
  const aca = () => {
    U.W.forEach(w => w.terminate());
    U.W = [];
    U.R = {};
    U.sola = 1;
    U.falta = U.T.length;
    const l = U.T.map((w, i) => ({ i, w: copia(w) }));
    const go = () => {
      if (mundosEnCurso !== U) return;
      const t = performance.now();
      while (l.length && performance.now() - t < 40) {
        const z = l[0];
        if (z.w.day >= U.hasta) {
          llega({ i: z.i, s: 0, a: z.w.hist.filter(h => h.m > U.m0) });
          l.shift();
          continue;
        }
        Motor.step(z.w);
        z.w.ev = [];
      }
      if (l.length) setTimeout(go);
    };
    go();
  };
  try {
    for (let k = 0; k < n; k++) {
      const w = new Worker('pantalla/futuros.js');
      w.onmessage = e => llega(e.data.mu);
      w.onerror = () => {
        if (mundosEnCurso === U && !U.sola) aca();
      };
      const mias = P.filter((_, j) => j % n === k);
      w.postMessage({
        mu: mias,
        T: U.T.map((t, i) => (mias.some(p => p[0] === i) ? t : null)),
        claves: U.claves,
        m0: U.m0,
        hasta: U.hasta
      });
      U.W.push(w);
    }
  } catch (e) {
    aca();
  }
}
function sigueM(dias) {
  frenaM();
  mundosEnCurso.hasta += enDias(dias);
  mundosEnCurso.R = {};
  mundosEnCurso.W = [];
  mundosEnCurso.sola = 0;
  lanza();
  render(true);
} // desde el mismo día y con la misma suerte da lo mismo, más largo
function midoM(c, i, s) {
  // cuánto se separa el mundo i del que no se tocó, con la suerte s, al final
  const a = mundosEnCurso.R[i][s],
    b = mundosEnCurso.R[0][s];
  return separa({ a, b }, c, Math.min(a.length, b.length) - 1);
}
const valM = (c, i) => {
  const l = mundosEnCurso.R[i][0],
    n = c[5] ? Math.min(3, l.length) : 1;
  return Motor.sum(l.slice(-n).map(h => dato(h, c[0]))) / n;
};
function resMundos() {
  const U = mundosEnCurso,
    tot = U.T.length * (U.sola ? 1 : SUER),
    k = 1 - U.falta / tot;
  if (U.falta)
    return `<p>Corren ${U.n.length + 1} mundos a la vez${U.sola ? '' : `, cada uno con ${SUER} suertes distintas`}. Tu pueblo te espera donde lo dejaste.</p><div class="xb" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(k * 100)}"><i style="width:${Math.round(k * 100)}%"></i></div><p class="mut">Van ${tot - U.falta} de ${tot}.</p>`;
  const T = U.R[0][0].length;
  if (!T) return '<p class="mut">Todavía no cerró ningún mes completo. Pasá más tiempo.</p>';
  const S = Object.keys(U.R[0]).map(Number),
    F = COMPARA.map(c => {
      const m = U.n.map((_, i) => {
        const v = S.map(s => midoM(c, i + 1, s)),
          up = v.filter(x => x.u >= c[4]).length,
          dn = v.filter(x => x.u <= -c[4]).length;
        return { v, z: Math.abs(v[0].u) / c[4], fijo: Math.max(up, dn) === S.length, nada: !up && !dn };
      });
      return { c, m, z: Math.max(...m.map(q => (q.fijo ? q.z + 1 : q.nada ? 0 : q.z * 0.5))) };
    });
  const fijos = ['gdpR', 'un', 'cpi'],
    V = [
      ...F.filter(f => f.z >= 1)
        .sort((a, b) => b.z - a.z)
        .slice(0, 7),
      ...F.filter(f => fijos.includes(f.c[0]))
    ]
      .filter((f, i, a) => a.indexOf(f) === i)
      .slice(0, 9),
    q = F.find(f => f.c[0] === interfaz.x.q) || V[0];
  const cel = (f, i) => {
    const m = f.m[i],
      c = f.c,
      t = difer(valM(c, i + 1), valM(c, 0), c[3]);
    return `<td class="${m.fijo ? '' : 'mut'}">${m.nada ? 'casi igual' : m.fijo ? `<b>${t}</b>` : `${t}<br><small>según la suerte</small>`}</td>`;
  };
  return `<ol class="muls">${U.n.map((n, i) => `<li class="mu m${i}"><b>Mundo ${i + 1}</b><br>${n}</li>`).join('')}</ol>${haces(q.c)}
    <div class="scroll"><table class="xt"><thead><tr><th></th><th>Sin tocar</th>${U.n.map((_, i) => `<th>Mundo ${i + 1}</th>`).join('')}</tr></thead><tbody>${V.map(f => `<tr${f === q ? ' class="el"' : ''}><td><button class="lk" data-mver="${f.c[0]}" aria-pressed="${f === q}">${f.c[1]}</button></td><td>${f.c[2](valM(f.c, 0))}</td>${f.m.map((_, i) => cel(f, i)).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="mut">Cada mundo se compara con el que no se tocó. ${T > 2 ? 'Lo que se produce, se vende y se cobra es el promedio de los últimos tres meses; los precios y los ahorros, a fin del último.' : ''}${U.sola ? ' Acá corrió con una sola suerte: algunas diferencias pueden ser casualidad.' : ` En negrita, lo que se repite con las ${SUER} suertes.`}</p>`;
}
function haces(c) {
  // una línea por mundo, y la del que no se tocó, punteada
  const U = mundosEnCurso,
    w = Math.max(300, Math.min(600, $('ficha').clientWidth - 38)),
    h = Math.round(w * 0.46),
    S = U.T.map((_, i) => U.R[i][0].map(x => dato(x, c[0]))),
    T = S[0].length,
    all = S.flat();
  let lo = Math.min(...all),
    hi = Math.max(...all);
  const pd = Math.max((hi - lo) * 0.1, Math.abs(hi) * 0.01, 0.5);
  lo -= pd;
  hi += pd;
  const X = i => (T < 2 ? 6 : 6 + ((w - 92) * i) / (T - 1)),
    Y = v => 10 + ((h - 34) * (hi - v)) / (hi - lo),
    Q = S.map((s, i) => ({ i, y: Y(s.at(-1)) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < Q.length; i++) Q[i].y = Math.max(Q[i].y, Q[i - 1].y + 15);
  const so = Q.at(-1).y - (h - 26);
  if (so > 0) for (const z of Q) z.y -= so;
  return `<h3>${c[1]}</h3><svg class="hac" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${c[1]}, mes a mes, en cada mundo. Los valores del final están en la tabla.">${[lo + pd, hi - pd].map((v, i) => `<line x1="6" x2="${X(T - 1)}" y1="${Y(v)}" y2="${Y(v)}"/><text class="m" x="6" y="${Y(v) + (i ? -4 : 14)}">${c[2](v)}</text>`).join('')}${S.map((s, i) => `<g class="${i ? 'm' + (i - 1) : 'b'}"><polyline points="${s.map((v, j) => `${X(j)},${Y(v)}`).join(' ')}"/>${s.map((v, j) => `<circle cx="${X(j)}" cy="${Y(v)}" r="9"><title>${i ? 'Mundo ' + i : 'Sin tocar'}, ${mesYAno(U.m0 + 1 + j)}: ${c[2](v)}</title></circle>`).join('')}</g>`).join('')}${Q.map(z => `<text x="${X(T - 1) + 8}" y="${z.y + 4}">${z.i ? 'Mundo ' + z.i : 'Sin tocar'}</text>`).join('')}<text class="m" x="6" y="${h - 4}">${mesYAno(U.m0 + 1)}</text><text class="m" x="${X(T - 1)}" y="${h - 4}" text-anchor="end">${mesYAno(U.m0 + T)}</text></svg>`;
}
PANEL.exps.din.mus = () => (mundosEnCurso ? resMundos() : '');
