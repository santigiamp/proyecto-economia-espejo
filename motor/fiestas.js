/* Economía Espejo · Las fiestas: qué se festeja, quién, y qué cambia eso en lo que compra la gente.
   Una cosa es la costumbre, que es de cada casa, y otra el feriado, que lo pone o lo saca el Gobierno. */
'use strict';

// [nombre, mes y día, o cuántos días antes o después de la Pascua]. reg: regalos; com: mesa de esa semana; don: lo que se da en misa; sal: salidas; tur: visitas de afuera. Son proporciones elegidas, no medidas.
const FIESTAS = {
  ano: { n: 'Año Nuevo', f: '1-1', com: 0.25, sal: 0.4, misa: 1, q: 'Cena de fin de año y salidas.' },
  rey: { n: 'Reyes', f: '1-6', reg: 0.3, chicos: 1, com: 0.05, misa: 1, q: 'Regalos para los chicos.' },
  vie: { n: 'Viernes Santo', p: -2, q: 'Los fieles no comen carne. En toda la Cuaresma, tampoco los viernes.' },
  pas: { n: 'Pascua', p: 0, com: 0.2, don: 0.3, tur: 0.3, misa: 1, q: 'Almuerzo en familia y gente que viene de visita.' },
  tra: { n: 'Día del Trabajo', f: '5-1', q: 'No se festeja con compras.' },
  asu: { n: 'Asunción de María', f: '8-15', fe: 1, com: 0.06, don: 0.2, misa: 1, q: 'Van a misa los fieles.' },
  san: { n: 'Todos los Santos', f: '11-1', fe: 1, com: 0.06, don: 0.2, misa: 1, q: 'Van a misa los fieles.' },
  inm: {
    n: 'Inmaculada Concepción',
    f: '12-8',
    fe: 1,
    com: 0.06,
    don: 0.2,
    misa: 1,
    q: 'Van a misa los fieles y se arma el árbol en la plaza.'
  },
  nav: {
    n: 'Navidad',
    f: '12-25',
    reg: 0.8,
    com: 0.35,
    don: 0.5,
    misa: 1,
    q: 'Regalos, mesa grande, visitas a la familia y una colecta en la parroquia.'
  }
};
const FERIA0 = { ano: 1, vie: 1, tra: 1, nav: 1 }; // los que rigen al empezar; el Gobierno los cambia
const fieMemo = new Map();
function fiestaDe(day) {
  // qué fiestas caen ese día
  let l = fieMemo.get(day);
  if (l) return l;
  const c = cal(day),
    k = `${c.m + 1}-${c.d}`;
  l = Object.keys(FIESTAS).filter(x => (FIESTAS[x].f ? FIESTAS[x].f === k : FIESTAS[x].p === c.ea));
  if (fieMemo.size > 4000) fieMemo.clear();
  fieMemo.set(day, l);
  return l;
}
const feriadoDe = (W, day) => {
  const F = W.fer || FERIA0,
    k = fiestaDe(day).find(x => F[x]),
    c = cal(day),
    z = F[`${c.m + 1}-${c.d}`];
  return k ? FIESTAS[k].n : z || '';
};
const calW = (W, day) => {
  const c = cal(day),
    fer = feriadoDe(W, day);
  return fer ? { ...c, fer, hab: false } : c;
}; // el almanaque con los feriados que rigen en ese pueblo
const cuandoEs = (day, k) => {
  for (let d = day; d < day + 370; d++) if (FIESTAS[k] ? fiestaDe(d).includes(k) : `${cal(d).m + 1}-${cal(d).d}` === k) return d;
  return 0;
}; // la próxima vez que cae
// ───────── lo que cierra un feriado ─────────
let ferK = '',
  ferM = new Map();
function perdidos(W) {
  // días de trabajo que se lleva el mes por feriados
  const F = W.fer || FERIA0,
    k = Object.keys(F).join(),
    c = cal(W.day);
  if (k !== ferK) {
    ferK = k;
    ferM.clear();
  }
  const q = c.y * 12 + c.m;
  let n = ferM.get(q);
  if (n !== undefined) return n;
  n = 0;
  for (let d = W.day - c.d + 1; cal(d).m === c.m; d++) if (cal(d).hab && feriadoDe(W, d)) n++;
  if (ferM.size > 400) ferM.clear();
  ferM.set(q, n);
  return n;
}
const habiles = (W, e) => (ABRE.has(rubro(e)) ? 1 : 1 - perdidos(W) / 22); // un feriado en día de semana es un día menos de los veintidós que se trabajan
function feriado(W, k, on, n) {
  // lo decide el Gobierno: k es una fiesta o una fecha, «mes-día»
  const F = (W.fer = { ...(W.fer || FERIA0) }),
    t = FIESTAS[k] ? FIESTAS[k].n : F[k] || String(n || '').slice(0, 40) || 'Feriado nuevo';
  if (!!F[k] === !!on || (!FIESTAS[k] && !/^\d{1,2}-\d{1,2}$/.test(k))) return false;
  if (on) F[k] = FIESTAS[k] ? 1 : t;
  else delete F[k];
  const x = on ? `${t} pasa a ser feriado` : `${t} deja de ser feriado`;
  W.acts.unshift({ d: W.day, on: on ? 1 : 0, x });
  W.acts.length = Math.min(W.acts.length, 60);
  news(W, 'gob', `${x}.`, 'regla');
  return true;
}
// ───────── cuánto festeja cada casa ─────────
const suyo = h => {
  let s = 7;
  for (const c of h) s = (s * 31 + c.charCodeAt(0)) % 997;
  return 0.65 + (0.7 * ((s * 37) % 101)) / 100;
}; // hay casas de fiesta grande y casas de fiesta chica
function gana(W, a) {
  // la costumbre de la casa, o lo que quiere cada uno si ya lo dijo; por la regla que se haya tocado
  const b = suyo(a.id),
    l = W.cri ? deLaCasa(W, a.id) : [],
    t = sum(l.map(peso));
  return (
    ((t && l.some(p => p.cri && p.cri.f !== undefined)
      ? sum(l.map(p => (p.cri && p.cri.f !== undefined ? p.cri.f / 100 : b) * peso(p))) / t
      : b) *
      reglaPara(W, 'fie', a.id)) /
    100
  );
}
const festeja = (W, h, x) => (!x.fe || vaAMisa(W, h)) && (!x.chicos || deCasa(W, h).some(p => p.age < 13)); // las que son solo de fe, solo en las casas de fe
function mesa(W, a) {
  // cuánto más grande es la compra si en los siete días que vienen hay fiesta
  let k = 0;
  for (let d = W.day; d < W.day + 7; d++)
    for (const f of fiestaDe(d)) {
      const x = FIESTAS[f];
      if (x.com && festeja(W, a.id, x)) k += x.com;
    }
  return k ? 1 + k * gana(W, a) : 1;
}
const CARNES = [12, 13, 25],
  PEZ = 20;
function vigilia(W, a) {
  // qué parte de la carne de la semana se cambia por otra cosa en Cuaresma
  const e = cal(W.day).ea;
  if (e < -46 || e > -1) return 0;
  const f = vaAMisa(W, a.id) ? 1 : 0,
    s = e >= -7;
  return (f ? (s ? 0.5 : 0.2) : s ? 0.15 : 0) * Math.min(1, reglaPara(W, 'fie', a.id) / 100);
}
function fiestasDia(W, HL) {
  // lo que pasa los días de fiesta y los anteriores
  for (let d = 0; d < 6; d++)
    for (const f of fiestaDe(W.day + d)) {
      const x = FIESTAS[f];
      if (!x.reg) continue;
      for (const h of HL) {
        // cada casa sale a comprar los regalos un día distinto, entre uno y cinco días antes
        const a = W.a[h];
        if ((Math.round(suyo(h) * 1000) % 5) + 1 !== d || !festeja(W, h, x) || !deCasa(W, h).some(p => !p.away)) continue;
        const B = budget(W, a),
          g = gana(W, a),
          n = f === 'nav' ? 'Regalos de Navidad' : 'Regalos de Reyes';
        vendeAlHogar(W, h, PAPEL.ropa, Math.min(B.rop * x.reg * g, a.dep * 0.15), n);
        equip(W, vendeAlHogar(W, h, PAPEL.electro, Math.min(B.tec * x.reg * g, a.dep * 0.15), n));
      }
    }
  for (const f of fiestaDe(W.day)) {
    const x = FIESTAS[f];
    if (x.sal)
      for (const h of HL) {
        const a = W.a[h];
        if (deCasa(W, h).some(p => !p.away))
          vendeAlHogar(W, h, PAPEL.bar, Math.min(budget(W, a).bar * x.sal * gana(W, a), a.dep * 0.15), 'Bar y salidas');
      }
    if (x.don && priest(W))
      for (const h of HL) {
        const a = W.a[h],
          y = pay(
            W,
            h,
            'igl',
            Math.min(
              ((dona(W, h) * reglaPara(W, 'sol', h)) / 100) * a.y * x.don * gana(W, a) * (a.cov < 0.9 ? 0.3 : 1),
              Math.max(0, a.dep - 0.1 * (a.fijo || 400)) * 0.2
            ),
            'Donativo a la iglesia',
            'colecta de ' + x.n
          );
        W.cons += y;
      }
  }
}
const visitas = W => {
  const c = cal(W.day),
    e = 1;
  let k = 0;
  for (let d = 1; d <= c.d + 5 && k < 1; d++)
    for (const f of fiestaDe(W.day - c.d + d)) if (cal(W.day - c.d + d).m === c.m) k += ((FIESTAS[f].tur || 0) * W.r.fie) / 100;
  return e + k;
}; // quienes vienen de afuera ese mes
const deMisa = day => cal(day).wd === 0 || fiestaDe(day).some(f => FIESTAS[f].misa); // los domingos y las fiestas de guardar
const seVienen = (W, n = 45) => {
  const l = [];
  for (let d = W.day; d <= W.day + n; d++) for (const f of fiestaDe(d)) l.push([f, d]);
  return l;
};
