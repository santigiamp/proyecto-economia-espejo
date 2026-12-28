/* Economía Espejo en 3D · Todo lo que se mueve: lee dónde está cada uno en `Pueblo` y se lo pasa a gente.js y vehiculos.js en metros. */
import * as T from 'three';
import { METROS, acota } from './util.js';
import { AGUA } from './suelo.js';
import { ALTO_EN_LA_PUERTA, avanceHaciaLaPuerta, frentesDeComercios } from './frentes.js';

const MEDIA_VUELTA = Math.PI,
  gira = (desde, hasta, parte) => {
    const giro = hasta - desde;
    return desde + Math.atan2(Math.sin(giro), Math.cos(giro)) * parte;
  };
const ALTO_VEREDA = 0.14;
let contadorFletes = 0;

function mideCalzada(pueblo, calle) {
  return pueblo.desde(calle, pueblo.corte(calle).as);
}

// a qué altura se pisa: plaza, calzada, vereda o tierra
function alturaDelPiso(pueblo, frentes, x, y) {
  if (x > pueblo.PZR[0] && x < pueblo.PZR[2] && y > pueblo.PZR[1] && y < pueblo.PZR[3]) return ALTO_VEREDA;
  const red = pueblo.red(),
    calleX = red.XL.find(q => Math.abs(q - x) < 0.5),
    calleY = red.YL.find(q => Math.abs(q - y) < 0.5),
    enVertical = calleX !== undefined && y > red.rx[calleX][0] - 0.5 && y < red.rx[calleX][1],
    enHorizontal = calleY !== undefined && x > red.ry[calleY][0] - 0.5 && x < Math.max(red.ry[calleY][1], calleY === 9 ? 1e3 : 0),
    enBorde = Math.abs(y - pueblo.CAL);
  if (
    (enVertical && Math.abs(calleX - x) < mideCalzada(pueblo, calleX)) ||
    (calleY !== undefined && (enHorizontal || calleY === 9) && Math.abs(calleY - y) < mideCalzada(pueblo, calleY))
  )
    return 0.02;
  if (enVertical || enHorizontal || (enBorde < 0.5 && x > 24 && x < 20.8 + pueblo.QX)) return ALTO_VEREDA;
  const avance = avanceHaciaLaPuerta(frentes, x, y);
  return avance === null ? ALTO_EN_LA_PUERTA : ALTO_VEREDA + (ALTO_EN_LA_PUERTA - ALTO_VEREDA) * avance;
}

// rumbo y velocidad salen de lo que se movió de verdad; el giro va suave
function sigueCaminando(memoria, clave, x, y, z, segundos, rumboFijo, tau = 7) {
  let previo = memoria.previos.get(clave);
  if (!previo || Math.hypot(previo.x - x, previo.z - z) > 14) {
    previo = { x, y, z, r: rumboFijo === undefined ? (previo ? previo.r : 0) : rumboFijo, v: 0, g: 0 };
    memoria.previos.set(clave, previo);
    previo.n = memoria.cuadros;
    return previo;
  }
  const pasoX = x - previo.x,
    pasoZ = z - previo.z,
    paso = Math.hypot(pasoX, pasoZ),
    rapidez = segundos > 0 ? paso / segundos : 0,
    parte = Math.min(1, segundos * tau),
    rumboAntes = previo.r;
  if (paso > 0.004 && rapidez > 0.12) previo.r = gira(previo.r, Math.atan2(pasoX, pasoZ), parte);
  else if (rumboFijo !== undefined && rapidez < 0.05) previo.r = gira(previo.r, rumboFijo, parte * 0.5);
  previo.g =
    segundos > 0
      ? previo.g +
        (acota(Math.atan2(Math.sin(previo.r - rumboAntes), Math.cos(previo.r - rumboAntes)) / segundos, -2, 2) - previo.g) *
          Math.min(1, segundos * 6)
      : 0;
  previo.v += (rapidez - previo.v) * Math.min(1, segundos * 6);
  previo.x = x;
  previo.y += (y - previo.y) * Math.min(1, segundos * 9);
  previo.z = z;
  previo.n = memoria.cuadros;
  return previo;
}

// los vehículos ya vienen con su lugar y su giro: acá no se suaviza nada, así lo que se ve es lo que se mide
function sigueRodando(memoria, clave, andante, segundos) {
  const rumbo = MEDIA_VUELTA / 2 - andante.r,
    z = memoria.previos.get(clave),
    previo = z || { r: rumbo, v: 0, g: 0 };
  if (!z) memoria.previos.set(clave, previo);
  if (segundos > 0) {
    previo.g +=
      (acota(Math.atan2(Math.sin(rumbo - previo.r), Math.cos(rumbo - previo.r)) / segundos, -2, 2) - previo.g) * Math.min(1, segundos * 6);
    previo.v += ((andante.sp || 0) - previo.v) * Math.min(1, segundos * 6);
  }
  previo.r = rumbo;
  previo.n = memoria.cuadros;
  return previo;
}

// el aspecto de cada persona se calcula una vez por mes de juego
function recuerdaAspectos() {
  const aspectos = new Map();
  let mesAnotado = -1;
  return (pueblo, persona) => {
    const mesHoy = pueblo.month();
    if (mesHoy !== mesAnotado) {
      mesAnotado = mesHoy;
      aspectos.clear();
    }
    const clave = persona.id + '|' + persona.age + '|' + persona.t;
    let aspecto = aspectos.get(clave);
    if (!aspecto) {
      aspecto = window.Figuras.aspecto(persona, mesHoy);
      aspectos.set(clave, aspecto);
    }
    return aspecto;
  };
}

// lo que se puede tocar con un clic. `toma` junta todo lo de un cuadro
function anotaTocable(toma, id, dato, pieza, alto) {
  toma.toca.push({ id, o: dato, x: pieza.x, y: pieza.y, z: pieza.z, alto });
}

function ponePersona(toma, andante, clave) {
  const { pueblo, mapa, vista } = toma,
    W = vista.W,
    [x, y] = andante.pos,
    donde = andante.X === undefined ? mapa.m3(x, y) : [andante.X, 0, andante.Y],
    mov = !!andante.path && !andante.hold,
    previo = sigueCaminando(toma.memoria, clave, donde[0], alturaDelPiso(pueblo, toma.frentes, x, y), donde[2], toma.segundos),
    i = andante.id;
  const persona = {
    id: clave,
    x: previo.x,
    y: previo.y,
    z: previo.z,
    rumbo: previo.r,
    v: mov ? previo.v : 0,
    pose: mov && previo.v > 0.1 ? 'camina' : andante.at === 'igl' || (andante.at === 'plaza' && i % 3 === 0) ? 'charla' : 'parado',
    oficio:
      andante.p.job && W.a[andante.p.job]
        ? `${window.Figuras.oficio ? window.Figuras.oficio(andante.p) || '' : ''} ${andante.p.puesto || ''} ${W.a[andante.p.job].n}`
        : '',
    mochila: andante.p.t === 'menor' && andante.p.age > 5 && andante.to === 'esc',
    casa: andante.p.h,
    bolsa: !!andante.bag,
    valija: !!andante.val,
    asp: toma.aspectoDe(pueblo, andante.p),
    edad: andante.p.age,
    fade: andante.fade
  };
  toma.personas.push(persona);
  return persona;
}

function poneAutoEnMarcha(toma, andante) {
  const casa = andante.p.h,
    previo = sigueRodando(toma.memoria, 'a' + casa, andante, toma.segundos),
    auto = {
      id: 'a' + casa,
      tipo: 'auto',
      color: toma.pueblo.KOL(casa),
      semilla: +casa.slice(1),
      x: andante.X,
      y: 0.02,
      z: andante.Y,
      rumbo: previo.r,
      v: previo.v,
      giro: previo.g,
      luces: toma.noche > 0.25
    };
  toma.rodados.push(auto);
  anotaTocable(toma, 'auto_' + casa, andante, auto, 1.6);
  toma.autos.set(casa, auto);
  toma.lugares.set(andante.id, { ...auto, auto: 1 });
}

// la gente del pueblo: en su auto o a pie, salvo la que está dentro de un edificio
function poneCaminantes(toma) {
  const { pueblo, vista, dentro } = toma;
  for (const andante of vista.walkers) {
    if (!pueblo.headOf(andante) || (andante.fade !== undefined && andante.fade < 0.3)) continue;
    if (andante.car && andante.path) {
      poneAutoEnMarcha(toma, andante);
      continue;
    }
    const persona = ponePersona(toma, andante, andante.id);
    if (dentro && [andante.at, andante.to].some(id => id && id !== 'plaza' && dentro(id, persona.x, persona.z))) {
      toma.personas.pop();
      continue;
    }
    anotaTocable(toma, 'p' + andante.id, andante, persona, 1.8);
    toma.lugares.set(andante.id, persona);
  }
}

function poneForasteros(toma) {
  for (const andante of toma.vista.foras) if (toma.pueblo.headOf(andante)) ponePersona(toma, andante, 'f' + andante.id);
}

function poneAutosEstacionados(toma) {
  const { pueblo, autos } = toma,
    W = toma.vista.W;
  for (const casa in W.a)
    if (pueblo.PLACES[casa] && W.a[casa].dur && W.a[casa].dur.auto && !autos.has(casa)) {
      const sitio = pueblo.parked(casa);
      if (!sitio) continue;
      const auto = {
        id: 'a' + casa,
        tipo: 'auto',
        color: pueblo.KOL(casa),
        semilla: +casa.slice(1),
        x: sitio.x,
        y: 0.02,
        z: sitio.y,
        rumbo: MEDIA_VUELTA / 2 - sitio.r,
        v: 0,
        giro: 0,
        luces: false
      };
      toma.rodados.push(auto);
      anotaTocable(toma, 'auto_' + casa, null, auto, 1.6);
      autos.set(casa, auto);
    }
}

function poneFlete(toma, flete) {
  if (!flete.path || flete.hold || flete.fade < 0.3) return;
  if (!flete.k3) flete.k3 = 't' + ++contadorFletes;
  const previo = sigueRodando(toma.memoria, flete.k3, flete, toma.segundos),
    rodado = {
      id: flete.k3,
      tipo: toma.pueblo.tipoDe(flete),
      carga: flete.carga,
      color: flete.bus ? '#c9a23a' : flete.c || '#7a8a8c',
      semilla: +flete.k3.slice(1),
      x: flete.X,
      y: 0.02,
      z: flete.Y,
      rumbo: previo.r,
      v: previo.v,
      giro: previo.g,
      luces: toma.noche > 0.25
    };
  toma.rodados.push(rodado);
  anotaTocable(toma, flete.own, null, rodado, 3);
}

function poneBarco(toma, viaje) {
  const { pueblo, mapa } = toma,
    [x, y] = pueblo.RUTA(viaje.u),
    [sigueX, sigueY] = pueblo.RUTA(Math.min(1, viaje.u + 0.004)),
    aca = mapa.m3(x, y),
    luego = mapa.m3(sigueX, sigueY),
    ang = pueblo.RUTA(viaje.u)[2],
    frente = mapa.m3(x + Math.cos(ang), y + Math.sin(ang));
  toma.rodados.push({
    id: 'barco',
    tipo: 'barco',
    x: aca[0],
    y: AGUA,
    z: aca[2],
    rumbo: Math.atan2(frente[0] - aca[0], frente[2] - aca[2]),
    v: Math.hypot(luego[0] - aca[0], luego[2] - aca[2]),
    giro: 0,
    luces: toma.noche > 0.25
  });
  anotaTocable(toma, 'puerto', null, { x: aca[0], y: 0, z: aca[2] }, 8);
}

function poneAvion(toma, avion) {
  if (avion.f === 'cola') return;
  const aca = toma.mapa.enR('aero', avion.x, avion.y),
    frente = toma.mapa.enR('aero', avion.x + Math.cos(avion.a), avion.y + Math.sin(avion.a));
  toma.rodados.push({
    id: 'v' + avion.s,
    tipo: 'avion',
    x: aca[0],
    y: 0.05 + avion.z * 5,
    z: aca[2],
    rumbo: Math.atan2(frente[0] - aca[0], frente[2] - aca[2]),
    cabeceo: avion.inc || 0,
    v: avion.f === 'pie' ? 0 : 6,
    vuela: avion.z > 0.05,
    luces: toma.noche > 0.1 || avion.f !== 'pie'
  });
}

function poneVacas(toma) {
  for (const [x, y, lote, i] of toma.vista.cows) {
    const previo = sigueCaminando(toma.memoria, 'c' + i, ...toma.mapa.m3(x, y, 0), toma.segundos, i * 1.7, 2),
      vaca = {
        id: 'c' + i,
        tipo: 'vaca',
        semilla: i,
        x: previo.x,
        y: 0,
        z: previo.z,
        rumbo: previo.r,
        v: previo.v,
        pose: previo.v > 0.15 ? 'camina' : 'pasta'
      };
    toma.rodados.push(vaca);
    anotaTocable(toma, 'vaca' + lote + '_' + i, null, vaca, 1.6);
  }
}

// las vacas que se mueren caen de costado y se hunden
function poneVacasCaidas(toma) {
  for (const caida of toma.vista.fallen) {
    const donde = toma.mapa.m3(caida.x, caida.y);
    toma.rodados.push({
      id: 'c' + caida.i,
      tipo: 'vaca',
      semilla: caida.i,
      x: donde[0],
      y: 0.34 * Math.min(1, (caida.u || 0) * 1.4) - Math.max(0, (caida.u || 0) - 8) * 1.4,
      z: donde[2],
      rumbo: caida.i,
      v: 0,
      pose: 'parada',
      alabeo: 1.5 * Math.min(1, (caida.u || 0) * 1.4) ** 2
    });
  }
}

// junta en `toma` todo lo que se ve en este cuadro
function juntaLoQueSeMueve(toma) {
  poneCaminantes(toma);
  poneForasteros(toma);
  poneAutosEstacionados(toma);
  toma.vista.trucks.forEach(flete => poneFlete(toma, flete));
  for (const viaje of toma.vista.rides) if (viaje.t === 'barco') poneBarco(toma, viaje);
  toma.vista.aviones.forEach(avion => poneAvion(toma, avion));
  poneVacas(toma);
  poneVacasCaidas(toma);
}

// gente.js y vehiculos.js usan el rumbo medido al revés
function dibujaLoQueSeMueve(gente, vehiculos, toma, cam) {
  const { vista, noche, segundos } = toma;
  gente.pon(toma.personas.map(r => ({ ...r, rumbo: MEDIA_VUELTA / 2 - r.rumbo })));
  vehiculos.pon(toma.rodados.map(r => ({ ...r, rumbo: MEDIA_VUELTA / 2 - r.rumbo })));
  if (vehiculos.noche) vehiculos.noche(noche);
  gente.cuadro(vista.still ? 0 : segundos, cam, noche);
  vehiculos.cuadro(vista.still ? 0 : segundos, cam, noche);
}

// gente.js y vehiculos.js; si alguno no carga, el pueblo sigue sin eso
async function abreModelos(ren) {
  const nada = () => ({ grupo: new T.Group(), pon() {}, cuadro() {}, calidad() {}, cambiaDeLugar() {} });
  const [modGente, modVehiculos] = await Promise.all([
    import('./gente.js').catch(e => (console.warn('gente', e.message), null)),
    import('./vehiculos.js').catch(e => (console.warn('vehiculos', e.message), null))
  ]);
  const gente = modGente ? await modGente.gente(T, { max: 260, ren }) : nada(),
    vehiculos = modVehiculos ? await modVehiculos.vehiculos(T, { max: 170, ren }) : nada();
  return { gente, vehiculos };
}

export async function andantes(ren, esc, puebloInicial, mapa) {
  let pueblo = puebloInicial,
    lugares = new Map(),
    toca = [],
    faros = [],
    autos = new Map(),
    vistaActual = null;
  const { gente, vehiculos } = await abreModelos(ren);
  esc.add(gente.grupo, vehiculos.grupo);
  const memoria = { previos: new Map(), cuadros: 0 },
    aspectoDe = recuerdaAspectos();
  return {
    G: gente,
    V: vehiculos,
    lugar: id => {
      const andante = vistaActual && vistaActual.walkers.find(o => o.id === id);
      return andante ? (pueblo.PLACES[andante.at] ? andante.at : andante.p.h) : null;
    },
    donde: id => lugares.get(id),
    auto: casa => autos.get(casa),
    tocables: () => toca,
    faros: (x, z) => faros.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)),
    cuadro(segundos, vista, cam, noche, dentro) {
      pueblo = window.Pueblo.datos3();
      vistaActual = vista;
      memoria.cuadros++;
      toca = [];
      lugares = new Map();
      autos = new Map();
      const frentes = frentesDeComercios(pueblo),
        toma = { pueblo, mapa, vista, memoria, aspectoDe, segundos, noche, dentro, toca, lugares, autos, personas: [], rodados: [], frentes };
      juntaLoQueSeMueve(toma);
      faros = toma.rodados.filter(r => r.luces && r.tipo !== 'avion' && r.tipo !== 'barco').map(r => [r.x, r.z, r.rumbo]);
      dibujaLoQueSeMueve(gente, vehiculos, toma, cam);
      const { cuadros, previos } = memoria;
      if (cuadros % 600 === 0) for (const [clave, previo] of previos) if (cuadros - previo.n > 500) previos.delete(clave);
    }
  };
}
