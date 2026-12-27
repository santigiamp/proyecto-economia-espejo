/* Economía Espejo · Probar un hecho escrito con palabras: quién se enteró, quién se lo contó a quién y qué hizo cada uno, al lado del mismo pueblo donde eso no pasó. */
'use strict';

const DIASE = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  esHecho = () => !!(separados.antes && separados.antes.hc && A.he && A.he.d === separados.antes.d);
function pasanPor(id) {
  // quiénes van ahí o pasan caminando por la puerta en su camino de todos los días: al trabajo, a la escuela o a la plaza
  const [x, y] = Pueblo.puerta(id),
    cerca = (a, b) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = dx * dx + dy * dy,
        t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
      return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) < 1.7;
    };
  return A.p
    .filter(p => p.age >= 13)
    .filter(p => {
      const f = p.job ? Motor.place(p) : p.t === 'menor' ? 'esc' : 'plaza',
        r = f !== id && Pueblo.camino(p.h, f);
      return f === id || (r && r.some((q, i) => i && cerca(r[i - 1], q)));
    })
    .map(p => p.id);
}

// ───── lo que cada uno sabe cuando se le pregunta: qué pasó, cómo se enteró y qué queda en su casa ─────
function porHecho(p) {
  const o = A.he,
    v = o.v[p.id],
    t = `«${o.txt}»${o.dura ? ` Va hasta el ${DIASE[Motor.cal(o.d1).wd]} ${fechaCorta(o.d1)}` : ''}`,
    q = v && typeof v.de === 'number' && persona('p' + v.de),
    L = o.lu ? NAME(o.lu) : '';
  if (!v) return '';
  return ` LO QUE PASÓ HOY: ${q ? `${q.n} ${q.ap} le contó esto: ` : v.de === 'super' ? 'fue a comprar y vio esto: ' : v.de === 'trabaja' ? `trabaja en ${L} y vio esto: ` : v.de === 'puerta' ? `pasó caminando (${L}) y vio esto: ` : ''}${t}.`;
}
const quedaTxt = (h, i) => {
  const g = Motor.GOODS[i],
    x = (A.a[h].al || [])[i] || 0;
  return `${iniciaEnMinuscula(g.n)}, ${cifra(x, 1)} ${g.u}`;
};
function superTxt(h) {
  if (!A.he.g.length) return '';
  const a = A.a[h],
    n = a.us === undefined ? null : A.day - a.us,
    d = DIASE[Motor.diaSuper(A, h)];
  return ` AL SÚPER suelen ir los ${d}${d.endsWith('s') ? '' : 's'}${n === null ? '' : `; la última compra fue ${n ? `hace ${n} ${n > 1 ? 'días' : 'día'}` : 'hoy'}`}. LES QUEDA: ${A.he.g.map(i => quedaTxt(h, i)).join('; ')}.`;
}
const sabeHecho =
  () => `super: va al súper un día en particular. x: en cuántos días; hoy es 0. Si nombró un día, contá desde hoy, que es ${DIASE[Motor.cal(A.day).wd]}.
lleva:NÚMERO: cuánto compra de más de un producto del súper. ${Motor.GOODS.map((g, i) => `${i} (${g.n}, en ${g.u})`).join(', ')}.
cuenta:A QUIÉN: le cuenta a alguien lo que pasó. Sin número. ${Object.entries(Motor.ACUENTA)
    .map(([k, x]) => `${k} (${x})`)
    .join(', ')}.
`;

// ───── correrlo ─────
async function correrHecho() {
  // día por día: a quien se entera, o a quien se lo cuentan, se le pregunta ese mismo día
  const x = interfaz.x,
    r = separados.antes;
  Object.assign(x, { d0: A.day, d1: A.he.d1 + 2, seco: '', q: '', vi: 'este', corto: 0, paso: 'corre' });
  apunta(x.ia ? 'ia' : 'reglas');
  frena();
  interfaz.panel = 'exps';
  playing(false);
  render(true);
  if (await pasaHecho(r, x.d1)) {
    finX();
  }
}
async function pasaHecho(r, lim) {
  const x = interfaz.x;
  let mal = 0;
  while (A.day < lim) {
    await new Promise(ok => adelantar(1, ok));
    if (separados.antes !== r) return false;
    if (x.corto) break;
    for (let i = 0; i < 3 && x.ia && mal < 2 && Motor.hechoHoy(A) && !x.corto; i++) {
      const Q = Motor.recienVen(A);
      if (!Q.length) break;
      mal = (await decidenHecho(Q)) ? 0 : mal + 1;
      if (separados.antes !== r) return false;
      render();
    }
  }
  const c = corridaR();
  if (c) c.iaf = [x.d1, A.day];
  return true;
}
async function decidenHecho(Q) {
  const r = separados.antes,
    n = Q.length,
    t = n > 1 ? `Lo piensan ${n} personas que se enteraron` : 'Lo piensa una persona que se enteró';
  let D = null;
  estadoIA.he = 1;
  estadoIA.est = t;
  estadoIA.err = '';
  estadoIA.ctl = new AbortController();
  render();
  try {
    D = await responden(t, new Set(Q.map(p => 'p' + p.id)));
  } catch (e) {
    estadoIA.err = FALLA[e && e.code] || 'No se pudo consultar a la IA. El tiempo siguió sin sus decisiones.';
    if (!e || !e.code) console.error(e);
  }
  if (D) {
    for (const p of Q) A.he.v[p.id].q = A.day;
    const z = aplica(D, null);
    (r.ia = r.ia || []).push({ d: A.day, r: z[0], n: z[1], t: z[2] });
  }
  estadoIA.he = 0;
  estadoIA.est = '';
  estadoIA.ctl = null;
  return !!D;
}

// ───── contar lo que pasó ─────
const listoHecho = () => {
  const L = interfaz.x.lee;
  return !!interfaz.x.he && !!L && L.k === 'he' && !L.falta.length;
};
const reglaHecho =
  '<p class="mut">Con las reglas, lo material cambia para todos, y nadie hace algo distinto por haberse enterado. Eso lo decide cada persona, con IA.</p>';
const COMOSUPO = [
  ['Pasaron por la puerta', z => z.de === 'puerta'],
  ['Fueron a comprar y lo vieron', z => z.de === 'super'],
  ['Trabajan ahí', z => z.de === 'trabaja'],
  ['Lo supo todo el pueblo', z => z.de === 'todos'],
  ['Les tocó', z => z.de === 'les'],
  ['Se lo contaron', z => typeof z.de === 'number']
];
function resHecho() {
  const o = A.he,
    V = paralelos.antes,
    a = A.ojo,
    b = V && V.ojo;
  if (!o || !a || !b) return '<p class="mut">Todavía no hay nada para contar.</p>';
  const v = Object.values(o.v),
    fu = o.van.filter(z => z[3]),
    n = w => Object.keys(w.h).length,
    fila = (t, x, y, f = cifraEntera) => `<tr><td>${t}</td><td><b>${f(x)}</b></td><td>${f(y)}</td></tr>`,
    no = Object.keys(a.h).filter(h => !b.h[h]).length,
    r = separados.antes;
  const cu = {};
  for (const [, id, , k] of o.cu) if (k) cu[id] = (cu[id] || 0) + k;
  const L = Object.entries(cu)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 8),
    D = dijeron(r),
    hizo = new Set(D.filter(d => d.h.length || (d.z && d.z.length)).map(d => d.w)).size;
  const fc = new Set(fu.map(z => z[1])).size,
    salio = fu.length
      ? ` ${fc} ${fc > 1 ? 'casas fueron al súper por eso' : 'casa fue al súper por eso'}${fu.length > fc ? `, ${fu.length} salidas en total` : ''}.${no ? ` ${no} de las que compraron no habrían ido en esos días.` : ''}`
      : o.g.length
        ? ' Nadie fue al súper por eso.'
        : '';
  return `<p>${escapaHtml(o.txt)}</p>${o.g.length ? `<table class="xt"><thead><tr><th>Mientras duró</th><th>Con esto</th><th>Sin esto</th></tr></thead><tbody>${fila('Casas que fueron al súper', n(a), n(b))}${o.g.map((i, j) => fila(`${Motor.GOODS[i].n}, en ${Motor.GOODS[i].u}`, a.q[j], b.q[j], x => cifra(x, x < 100 ? 1 : 0))).join('')}${fila('Lo que vendió el súper', a.x, b.x, montoEnPesos)}</tbody></table>` : ''}
    <h3>Cómo se enteraron</h3><ul class="rows">${COMOSUPO.map(([t, f]) => [t, v.filter(f).length])
      .filter(x => x[1])
      .map(([t, k]) => `<li><span>${t}</span><span>${k}</span></li>`)
      .join('')}</ul>
    ${
      r.ia
        ? `<h3>Qué hicieron</h3><p>${hizo ? `${hizo} ${hizo > 1 ? 'personas hicieron' : 'persona hizo'} algo distinto.` : 'Nadie hizo algo distinto.'}${salio}${L.length ? '' : ' Nadie se lo contó a alguien que no supiera.'}</p>${
            fu.length
              ? `<ul class="rows">${fu
                  .slice(0, 12)
                  .map(
                    ([d, h, x]) =>
                      `<li><button class="lk" data-ir="${h}">${NAME(h)}</button><span>${fechaCorta(d)}, ${montoEnPesos(x)}</span></li>`
                  )
                  .join('')}</ul>`
              : ''
          }${
            L.length
              ? `<h3>Quiénes lo contaron</h3><ul class="rows">${L.map(([id, k]) => {
                  const p = persona('p' + id);
                  return p
                    ? `<li><button class="lk" data-ir="p${id}">${p.n} ${p.ap}</button><span>${k > 1 ? `se enteraron ${k}` : 'se enteró 1'}</span></li>`
                    : '';
                }).join('')}</ul>`
              : ''
          }${D.length ? `<h3>Qué dijo cada uno</h3>${htmlDic(D.slice(0, 60))}` : ''}`
        : reglaHecho
    }${estadoIA.err ? `<p class="mal" role="alert">${estadoIA.err}</p>` : ''}${o.g.length && A.day - o.d < 25 ? '' : `<h3>Qué cambió en el pueblo</h3>${resultado()}`}`;
}
