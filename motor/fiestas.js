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
  let cuales = fieMemo.get(day);
  if (cuales) return cuales;
  const fecha = fechaDelDia(day),
    mesDia = `${fecha.m + 1}-${fecha.d}`;
  cuales = Object.keys(FIESTAS).filter(x => (FIESTAS[x].f ? FIESTAS[x].f === mesDia : FIESTAS[x].p === fecha.ea));
  if (fieMemo.size > 4000) fieMemo.clear();
  fieMemo.set(day, cuales);
  return cuales;
}
const feriadoDe = (W, day) => {
  const feriados = W.fer || FERIA0,
    fiesta = fiestaDe(day).find(x => feriados[x]),
    fecha = fechaDelDia(day),
    z = feriados[`${fecha.m + 1}-${fecha.d}`];
  return fiesta ? FIESTAS[fiesta].n : z || '';
};
const calW = (W, day) => {
  const fecha = fechaDelDia(day),
    fer = feriadoDe(W, day);
  return fer ? { ...fecha, fer, hab: false } : fecha;
}; // el almanaque con los feriados que rigen en ese pueblo
const cuandoEs = (day, clave) => {
  for (let dia = day; dia < day + 370; dia++)
    if (FIESTAS[clave] ? fiestaDe(dia).includes(clave) : `${fechaDelDia(dia).m + 1}-${fechaDelDia(dia).d}` === clave) return dia;
  return 0;
}; // la próxima vez que cae
// ───────── lo que cierra un feriado ─────────
let ferK = '',
  ferM = new Map();
function perdidos(W) {
  // días de trabajo que se lleva el mes por feriados
  const feriados = W.fer || FERIA0,
    claveFeriados = Object.keys(feriados).join(),
    fecha = fechaDelDia(W.day);
  if (claveFeriados !== ferK) {
    ferK = claveFeriados;
    ferM.clear();
  }
  const mesCorrido = fecha.y * 12 + fecha.m;
  let cantidad = ferM.get(mesCorrido);
  if (cantidad !== undefined) return cantidad;
  cantidad = 0;
  for (let dia = W.day - fecha.d + 1; fechaDelDia(dia).m === fecha.m; dia++) if (fechaDelDia(dia).hab && feriadoDe(W, dia)) cantidad++;
  if (ferM.size > 400) ferM.clear();
  ferM.set(mesCorrido, cantidad);
  return cantidad;
}
const habiles = (W, empresa) => (ABRE.has(rubro(empresa)) ? 1 : 1 - perdidos(W) / 22); // un feriado en día de semana es un día menos de los veintidós que se trabajan
function feriado(W, clave, poner, nombre) {
  // lo decide el Gobierno: clave es una fiesta o una fecha, «mes-día»
  const feriados = (W.fer = { ...(W.fer || FERIA0) }),
    titulo = FIESTAS[clave] ? FIESTAS[clave].n : feriados[clave] || String(nombre || '').slice(0, 40) || 'Feriado nuevo';
  if (!!feriados[clave] === !!poner || (!FIESTAS[clave] && !/^\d{1,2}-\d{1,2}$/.test(clave))) return false;
  if (poner) feriados[clave] = FIESTAS[clave] ? 1 : titulo;
  else delete feriados[clave];
  const x = poner ? `${titulo} pasa a ser feriado` : `${titulo} deja de ser feriado`;
  W.acts.unshift({ d: W.day, on: poner ? 1 : 0, x });
  W.acts.length = Math.min(W.acts.length, 60);
  anotaNovedad(W, 'gob', `${x}.`, 'regla');
  return true;
}
// ───────── cuánto festeja cada casa ─────────
const suyo = casa => {
  let semilla = 7;
  for (const letra of casa) semilla = (semilla * 31 + letra.charCodeAt(0)) % 997;
  return 0.65 + (0.7 * ((semilla * 37) % 101)) / 100;
}; // hay casas de fiesta grande y casas de fiesta chica
function gana(W, cuenta) {
  // la costumbre de la casa, o lo que quiere cada uno si ya lo dijo; por la regla que se haya tocado
  const deSiempre = suyo(cuenta.id),
    familia = W.cri ? deLaCasa(W, cuenta.id) : [],
    total = sumaDe(familia.map(peso));
  return (
    ((total && familia.some(p => p.cri && p.cri.f !== undefined)
      ? sumaDe(familia.map(p => (p.cri && p.cri.f !== undefined ? p.cri.f / 100 : deSiempre) * peso(p))) / total
      : deSiempre) *
      reglaPara(W, 'fie', cuenta.id)) /
    100
  );
}
const festeja = (W, casa, x) => (!x.fe || vaAMisa(W, casa)) && (!x.chicos || deCasa(W, casa).some(p => p.age < 13)); // las que son solo de fe, solo en las casas de fe
function mesa(W, cuenta) {
  // cuánto más grande es la compra si en los siete días que vienen hay fiesta
  let extra = 0;
  for (let dia = W.day; dia < W.day + 7; dia++)
    for (const fiesta of fiestaDe(dia)) {
      const x = FIESTAS[fiesta];
      if (x.com && festeja(W, cuenta.id, x)) extra += x.com;
    }
  return extra ? 1 + extra * gana(W, cuenta) : 1;
}
const CARNES = [12, 13, 25],
  PEZ = 20;
function vigilia(W, cuenta) {
  // qué parte de la carne de la semana se cambia por otra cosa en Cuaresma
  const desdePascua = fechaDelDia(W.day).ea;
  if (desdePascua < -46 || desdePascua > -1) return 0;
  const fiel = vaAMisa(W, cuenta.id) ? 1 : 0,
    semanaSanta = desdePascua >= -7;
  return (fiel ? (semanaSanta ? 0.5 : 0.2) : semanaSanta ? 0.15 : 0) * Math.min(1, reglaPara(W, 'fie', cuenta.id) / 100);
}
function fiestasDia(W, casas) {
  // lo que pasa los días de fiesta y los anteriores
  for (let faltan = 0; faltan < 6; faltan++)
    for (const fiesta of fiestaDe(W.day + faltan)) {
      const x = FIESTAS[fiesta];
      if (!x.reg) continue;
      for (const casa of casas) {
        // cada casa sale a comprar los regalos un día distinto, entre uno y cinco días antes
        const cuenta = W.a[casa];
        if ((Math.round(suyo(casa) * 1000) % 5) + 1 !== faltan || !festeja(W, casa, x) || !deCasa(W, casa).some(p => !p.away)) continue;
        const B = presupuestoDeCasa(W, cuenta),
          entusiasmo = gana(W, cuenta),
          concepto = fiesta === 'nav' ? 'Regalos de Navidad' : 'Regalos de Reyes';
        vendeAlHogar(W, casa, PAPEL.ropa, Math.min(B.rop * x.reg * entusiasmo, cuenta.dep * 0.15), concepto);
        compraEquiposAfuera(W, vendeAlHogar(W, casa, PAPEL.electro, Math.min(B.tec * x.reg * entusiasmo, cuenta.dep * 0.15), concepto));
      }
    }
  for (const fiesta of fiestaDe(W.day)) {
    const x = FIESTAS[fiesta];
    if (x.sal)
      for (const casa of casas) {
        const cuenta = W.a[casa];
        if (deCasa(W, casa).some(p => !p.away))
          vendeAlHogar(
            W,
            casa,
            PAPEL.bar,
            Math.min(presupuestoDeCasa(W, cuenta).bar * x.sal * gana(W, cuenta), cuenta.dep * 0.15),
            'Bar y salidas'
          );
      }
    if (x.don && elSacerdote(W))
      for (const casa of casas) {
        const cuenta = W.a[casa],
          y = pagaA(
            W,
            casa,
            'igl',
            Math.min(
              ((dona(W, casa) * reglaPara(W, 'sol', casa)) / 100) * cuenta.y * x.don * gana(W, cuenta) * (cuenta.cov < 0.9 ? 0.3 : 1),
              Math.max(0, cuenta.dep - 0.1 * (cuenta.fijo || 400)) * 0.2
            ),
            'Donativo a la iglesia',
            'colecta de ' + x.n
          );
        W.cons += y;
      }
  }
}
const visitas = W => {
  const fecha = fechaDelDia(W.day),
    base = 1;
  let extra = 0;
  for (let dia = 1; dia <= fecha.d + 5 && extra < 1; dia++)
    for (const fiesta of fiestaDe(W.day - fecha.d + dia))
      if (fechaDelDia(W.day - fecha.d + dia).m === fecha.m) extra += ((FIESTAS[fiesta].tur || 0) * W.r.fie) / 100;
  return base + extra;
}; // quienes vienen de afuera ese mes
const deMisa = day => fechaDelDia(day).wd === 0 || fiestaDe(day).some(f => FIESTAS[f].misa); // los domingos y las fiestas de guardar
const seVienen = (W, dias = 45) => {
  const lista = [];
  for (let dia = W.day; dia <= W.day + dias; dia++) for (const fiesta of fiestaDe(dia)) lista.push([fiesta, dia]);
  return lista;
};
