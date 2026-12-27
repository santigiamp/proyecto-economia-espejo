/* Economía Espejo · pruebas de la calle: corre días enteros y mide, con el lugar, el giro y el tamaño con que se dibuja cada uno, si alguien se toca o se queda trabado.
   Uso: node pruebas/calles.js [semilla] [días] [cuánta gente, para probar también las manzanas que crecen] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  SEMILLA = +process.argv[2] || 7,
  DIAS = +process.argv[3] || 1,
  GENTE = +process.argv[4] || 0,
  informe = juez(`Calle, semilla ${SEMILLA}${GENTE ? ', ' + GENTE + ' personas' : ''}`),
  PASO = 0.05;
const { w: ventana, M: Motor } = abre(SEMILLA, 'pueblo/figuras.js', 'pueblo/pueblo.js'),
  mapa = ventana.Pueblo,
  W = pueblo(Motor, SEMILLA, GENTE ? { gente: GENTE } : undefined);
mapa.world = W;
mapa.speed = 1;
mapa.still = false;
const datos = mapa.datos3(),
  interno = mapa._dbg();
const toca = (uno, otro) => {
  const distancia = [otro.x - uno.x, otro.z - uno.z];
  if (Math.hypot(...distancia) > 14) return 0;
  let menor = 9;
  for (const eje of [uno.u, uno.n, otro.u, otro.n]) {
    const lado = cuerpo =>
      cuerpo.L * Math.abs(cuerpo.u[0] * eje[0] + cuerpo.u[1] * eje[1]) + cuerpo.A * Math.abs(cuerpo.n[0] * eje[0] + cuerpo.n[1] * eje[1]);
    menor = Math.min(menor, lado(uno) + lado(otro) - Math.abs(distancia[0] * eje[0] + distancia[1] * eje[1]));
    if (menor <= 0) return 0;
  }
  return menor;
}; // cuántos metros se meten uno en el otro
const caja = medida => ({ x: medida.x, z: medida.y, u: [medida.c, medida.s], n: [-medida.s, medida.c], L: medida.L, A: medida.A }),
  vivos = new Map(),
  choques = {};
let trabados = 0,
  viajes = 0,
  rapido = 0,
  numerados = 0;
for (let dia = 0; dia < DIAS; dia++) {
  Motor.pasaUnDia(W);
  const pagos = W.ev;
  W.ev = [];
  const cola = pagos
    .map((pago, i) => ({ pago, h: 7 + (12 * ((i * 37) % pagos.length)) / Math.max(1, pagos.length) }))
    .sort((a, b) => a.h - b.h);
  for (let hora = 0; hora < 24; ) {
    hora += PASO / (hora < 5 || hora >= 23.5 ? 7 : mapa.segHora());
    while (cola.length && cola[0].h <= hora) mapa.feed([cola.shift().pago], false, 2.6);
    mapa.hora = hora;
    mapa.frame(PASO);
    const enLaCalle = mapa.vivos3(),
      vehiculos = [],
      presentes = new Set();
    for (const vehiculo of enLaCalle.walkers.concat(enLaCalle.trucks)) {
      if (vehiculo.path && !vehiculo.hold && (vehiculo.car || !vehiculo.p) && !(vehiculo.fade < 1)) {
        const contorno = interno.caja(vehiculo);
        if (vehiculo.x9 && vehiculo.tr === vehiculo.t9)
          rapido = Math.max(rapido, Math.hypot(contorno.x - vehiculo.x9[0], contorno.y - vehiculo.x9[1]) / PASO);
        else if (vehiculo.x9) viajes++;
        vehiculo.x9 = [contorno.x, contorno.y];
        vehiculo.t9 = vehiculo.tr;
        vehiculo.k9 = vehiculo.k9 || 'v' + ++numerados;
        vehiculos.push({ k: vehiculo.k9, t: vehiculo.car ? 'auto' : vehiculo.bus ? 'colectivo' : 'camión', b: caja(contorno) });
      }
      if (vehiculo.fade < 1 && !vehiculo.f9) {
        vehiculo.f9 = 1;
        if (vehiculo.car || !vehiculo.p) trabados++;
      } else if (!(vehiculo.fade < 1)) vehiculo.f9 = 0;
    }
    for (const casa in W.a)
      if (datos.PLACES[casa] && W.a[casa].dur && W.a[casa].dur.auto) {
        const plaza = datos.parked(casa);
        if (plaza) vehiculos.push({ k: 'e' + casa, t: 'estacionado', b: caja(plaza) });
      }
    const A = enLaCalle.walkers
      .concat(enLaCalle.foras)
      .filter(o => o.path && !o.car && !o.hold && o.X !== undefined)
      .map(andante => ({ k: 'p' + andante.id, t: 'gente', b: caja({ x: andante.X, y: andante.Y, c: 1, s: 0, L: 0.2, A: 0.2 }) }));
    const par = (uno, otro) => {
      const solape = toca(uno.b, otro.b);
      if (solape <= 0.02) return;
      const clave = uno.k + '|' + otro.k;
      presentes.add(clave);
      let choque = vivos.get(clave);
      if (!choque) {
        choque = { h: hora, m: 0 };
        vivos.set(clave, choque);
        const tipos = [uno.t, otro.t].sort().join(' con ');
        (choques[tipos] = choques[tipos] || []).push(choque);
      }
      choque.m = Math.max(choque.m, solape);
    };
    for (let i = 0; i < vehiculos.length; i++) {
      for (let j = i + 1; j < vehiculos.length; j++)
        if (vehiculos[i].t !== 'estacionado' || vehiculos[j].t !== 'estacionado') par(vehiculos[i], vehiculos[j]);
      if (vehiculos[i].t !== 'estacionado') for (const solape of A) par(vehiculos[i], solape);
    }
    for (const clave of vivos.keys()) if (!presentes.has(clave)) vivos.delete(clave);
  }
}
{
  const z = interno.zonas(),
    todos = [];
  let estado = 7,
    igual = true;
  const sortea = () => (estado = (estado * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 600; i++) {
    const punto = { i, x: sortea() * 900 - 450, y: sortea() * 600 - 300 };
    todos.push(punto);
    z.pon(punto, punto.x, punto.y);
  }
  for (let i = 0; i < 300; i++) {
    const x = sortea() * 900 - 450,
      y = sortea() * 600 - 300,
      radio = sortea() * 70,
      cerca = punto => Math.abs(punto.x - x) < radio && Math.abs(punto.y - y) < radio;
    if (
      z
        .de(x, y, radio)
        .filter(cerca)
        .map(o => o.i)
        .join() !==
      todos
        .filter(cerca)
        .map(o => o.i)
        .join()
    )
      igual = false;
  }
  informe.ve(igual, 'mirar solo la zona da lo mismo que mirar a todos, y en el mismo orden');
} // la base de que el pueblo pueda crecer: cada uno pregunta por lo que tiene cerca
const resumen = Object.entries(choques).map(
  ([tipo, casos]) => `${tipo} ×${casos.length}, hasta ${Math.max(...casos.map(x => x.m)).toFixed(2)} m`
);
informe.ve(viajes > 0, `hubo ${viajes} viajes en ${DIAS} ${DIAS > 1 ? 'días' : 'día'}`);
informe.ve(!resumen.length, `nadie se toca${resumen.length ? ': ' + resumen.join('; ') : ''}`);
informe.ve(!trabados, `ningún viaje se corta por quedar trabado (${trabados})`);
informe.ve(rapido < 16, `ningún vehículo pega un salto (hasta ${rapido.toFixed(1)} m/s)`);
informe.fin();
