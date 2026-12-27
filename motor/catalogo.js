/* Economía Espejo · El catálogo de piezas: todo lo que puede cambiar en el pueblo por una ley o por algo que pasa.
   Cada pieza vive en un archivo de `motor/piezas/` y trae todo lo suyo. El motor no conoce ninguna por su nombre: en cada momento pregunta quién tiene algo que hacer (`hacen`), y donde la economía puede cambiar, pregunta si algo la cambia (`junta`, `alguna`).
   Quien arma una pieza (una persona con palabras y una IA, un botón, otro programa) lee `catalogo()`. El motor no sabe quién fue: solo comprueba que se pueda (`revisa`, en libre.js).

   Lo que puede traer una pieza. r es la regla ya revisada, l la ley o el hecho donde está, W el pueblo:
     ia               cómo se pide: la forma en JSON y qué hace, en una o dos oraciones. Es lo único que lee la IA
     limpia(W,r,o,x)  devuelve la regla lista, o por qué no se puede. o: { v, a, si } ya revisados; x: el número pedido
     dice(r,T)        cómo se le cuenta a quien juega. T trae las ayudas para escribir (pantalla/textos)
     falta            qué hay que preguntar si nadie dijo cuánto; sinCuanto(r): esta no lleva cantidad
     soloHecho        sirve para algo que pasa, no para una ley
     sinQuien         no hace falta decir a quién le toca; lugares: solo vale para lugares que trabajan
     deUna(r)         pasa una vez y listo, no dura
     queda: 1         puede quedar para siempre: si la regla trae "queda", sigue aunque el hecho termine (W.queda), hasta que alguien la saque
     toca(W,r,id)     si le llega a ese agente (si no está, le llega a quien nombra r.a)
     llega(W,r,l,id,z) cuánta plata le saca o le da, para contárselo antes de que decida
   Cuándo hace algo:
     empieza, unaVez, cadaMes, termina (W,r,l)
   Qué cambia en la economía mientras dura (los enchufes):
     rinde(W,r,l,f)     cuánto rinde el trabajo de un lugar. 1 es como siempre
     anda(W,r,l,f)      qué parte de lo que hace un lugar puede hacer: ventas, producción y, si es la luz, el agua o el gas, lo que les llega a todos
     cierra(W,r,l,f,d)  si ese día de la semana no abre
     gondola(W,r,l,G,h) cambia lo que esa casa encuentra en el súper; rebaja(W,r,l,g) descuenta por producto
     lleva: 1           la regla dice qué cosas tiene la gente (cosas.js)
     tecnica(W,r,l,id,c) por cuánto se multiplica lo que rinde o lo que usa ese agente. c: rinde, luz, agua, gas, insumos, nafta o genera
     topePx(W,r,l,f)    hasta cuánto puede cobrar; noDespide(W,r,l,f): no puede echar a nadie */
'use strict';

const PIEZAS = {},
  CAMPOS = new Set([
    'ia',
    'limpia',
    'dice',
    'falta',
    'sinCuanto',
    'sinQuien',
    'lugares',
    'soloHecho',
    'deUna',
    'queda',
    'toca',
    'llega',
    'empieza',
    'unaVez',
    'cadaMes',
    'termina',
    'rinde',
    'anda',
    'cierra',
    'gondola',
    'rebaja',
    'lleva',
    'tecnica',
    'topePx',
    'noDespide'
  ]);
function pieza(id, datos) {
  if (PIEZAS[id]) throw new Error(`La pieza «${id}» ya existe.`);
  for (const campo in datos) if (!CAMPOS.has(campo)) throw new Error(`La pieza «${id}» trae «${campo}», que nadie usa.`);
  for (const campo of ['ia', 'limpia', 'dice']) if (!datos[campo]) throw new Error(`A la pieza «${id}» le falta «${campo}».`);
  PIEZAS[id] = { id, ...datos };
}
const catalogo = () => Object.values(PIEZAS),
  suPieza = regla => PIEZAS[regla.v] || {};
const hacen = (W, ley, campo) => {
  for (const regla of ley.reg) if (suPieza(regla)[campo]) suPieza(regla)[campo](W, regla, ley);
};
const rigen = W => (W.queda && W.queda.length ? [...(W.nor || []), ...W.queda] : W.nor || []); // lo que vale hoy: leyes, hechos que duran y lo que quedó
const enchufes = (W, campo) => {
  const puestos = [];
  for (const ley of rigen(W)) for (const regla of ley.reg) if (suPieza(regla)[campo]) puestos.push([suPieza(regla)[campo], regla, ley]);
  return puestos;
};
const junta = (W, campo, x, ...demas) => {
    for (const [cambia, regla, ley] of enchufes(W, campo)) x *= cambia(W, regla, ley, ...demas);
    return x;
  },
  alguna = (W, campo, ...demas) => enchufes(W, campo).some(([f, r, l]) => f(W, r, l, ...demas));
const suman = new WeakMap(),
  tocaHoy = (W, regla, id) => {
    if (regla.a[0] === 'hogares' && regla.a.length < 2 && !regla.si) return W.a[id].k === 'hogar';
    let z = suman.get(regla);
    if (!z || z.W !== W || z.d !== W.day) suman.set(regla, (z = { W, d: W.day, s: new Set(quien(W, regla.a, regla.si)) }));
    return z.s.has(id);
  }; // si hoy le llega a ese agente; se busca una vez por día
const cambiaTec = (W, id, aspecto) => (rigen(W).length ? Math.max(0.05, junta(W, 'tecnica', 1, id, aspecto)) : 1); // por cuánto cambió, por una técnica nueva, lo que ese agente rinde o usa
const deUna = regla => !!regla.queda || !!(suPieza(regla).deUna && suPieza(regla).deUna(regla)),
  enOferta = reg => [
    ...new Set(
      enLista(reg)
        .filter(r => suPieza(r).rebaja)
        .flatMap(r => r.g)
    )
  ];
const productos = pedidos =>
  enLista(pedidos).includes('todos')
    ? PRODUCTOS_DEL_PUEBLO.map((_, i) => i)
    : [
        ...new Set(
          enLista(pedidos)
            .map(aNumero)
            .filter(i => PRODUCTOS_DEL_PUEBLO[i])
        )
      ]; // los números de producto que existen

// ───────── un lugar que anda a medias o que cierra ─────────
// Lo que se cobra o se produce de una vez por mes mira cuánto anduvo en el mes, no cómo está justo ese día
const REDES = { luz: 'luz', agua: 'agua', gas: 'gnl' },
  ABONO = new Set(['Boletos de colectivo', 'Internet y teléfono', 'Prepaga']);
const andaHoy = (W, lugar) =>
  !(W.nor || []).length
    ? 1
    : diasCierra(W, lugar) >= 7
      ? 0
      : junta(W, 'anda', 1, lugar) * (lugar === 'agua' ? 1 - 0.8 * (1 - andaHoy(W, 'luz')) : 1); // qué parte de lo suyo puede hacer hoy. Las bombas del agua andan con luz
const corte = (W, red, mes) => {
  const estado = W[REDES[red]];
  return estado ? 1 - (1 - (estado.cut || 0)) * (mes ? 1 - paro(W, red) : andaHoy(W, red)) : 0;
}; // qué parte de la luz, el agua o el gas no le llega hoy al pueblo (o no le llegó en el mes): lo que falta y lo que está parado
const paro = (W, lugar) =>
  W.cer && W.cer[lugar] ? Math.min(1, sumaDe(W.cer[lugar].filter(z => z[0] > W.day - 30).map(z => z[1])) / 30) : 0; // qué parte del último mes no anduvo
function anotaParo(W) {
  if (!(W.nor || []).length && !W.cer) return;
  for (const empresa of firmas(W)) {
    const x = 1 - andaHoy(W, empresa);
    if (x > 0) ((W.cer = W.cer || {})[empresa] = W.cer[empresa] || []).push([W.day, x]);
  }
  for (const lugar in W.cer || {}) if (!(W.cer[lugar] = W.cer[lugar].filter(z => z[0] > W.day - 30)).length) delete W.cer[lugar];
  if (W.cer && !Object.keys(W.cer).length) delete W.cer;
}
