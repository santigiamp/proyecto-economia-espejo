/* Economía Espejo en 3D · El pueblo entero. No decide nada: en cada cuadro lee de `Pueblo` quién va adónde y lo dibuja.
   Partes: suelo.js, verde.js, cielo.js, efectos.js, adornos.js, edificios.js y materiales.js, gente.js, vehiculos.js. */
import * as THREE from 'three';
import { METROS, Malla, acota, lin, mezcla, suave } from './util.js';
import { suelo, calzaSuperficies, texturas, AGUA } from './suelo.js';
import { arboledas } from './arboledas.js';
import { verde } from './verde.js';
import { cielo } from './cielo.js';
import { efectos } from './efectos.js';
import { casas } from './casas.js';
import { andantes } from './andantes.js';
import { lazos } from './lazos.js';
import { luces as faroles } from './luces.js';
import { adornos } from './adornos.js';
import { adentro } from './adentro.js';

// sombra con borde suave y ocho muestras: el filtro que trae la biblioteca usa más del doble
{
  const codigo = THREE.ShaderChunk.shadowmap_pars_fragment,
    desde = codigo.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),
    hasta = codigo.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (desde > 0 && hasta > desde)
    THREE.ShaderChunk.shadowmap_pars_fragment =
      codigo.slice(0, desde) +
      `#if defined( SHADOWMAP_TYPE_PCF )
  vec2 tx=vec2(1.)/shadowMapSize*shadowRadius;float ru=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;shadow=0.;
#ifdef HOJA
const int NM=3;
#else
const int NM=8;
#endif
for(int i=0;i<NM;i++){float g=ru+float(i)*2.39996,q=sqrt((float(i)+.5)/float(NM));shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(g),sin(g))*q*tx,shadowCoord.z);}shadow/=float(NM);
` +
      codigo.slice(hasta);
}
const CADA_CUANTOS_LA_SOMBRA = [4, 3, 3, 1]; // cada cuántos cuadros se rehace la sombra, según el nivel de calidad
const LIMITES = [-420, 590, -250, 260]; // hasta dónde se puede llevar la mirada: x desde y hasta, z desde y hasta
const AL_EMPEZAR = { x: 21, z: 4, y: 5, r: 86, a: 1.42, e: 0.22 }; // al empezar de cero: la iglesia de frente y, adelante, la plaza

function creaRender(lienzo) {
  const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false });
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = THREE.PCFShadowMap;
  ren.shadowMap.autoUpdate = false;
  ren.toneMapping = THREE.NoToneMapping;
  ren.info.autoReset = false;
  return ren;
}

// levanta cada parte del pueblo, de a una, y avisa por dónde va
async function levanta(ren, esc, datos, sobre, opciones) {
  const aire = () => new Promise(sigue => setTimeout(sigue, 30)),
    avisaCarga = opciones.va || (() => {}),
    texturado = texturas();
  avisaCarga(0.15, 'Haciendo el terreno');
  await aire();
  const terreno = suelo(datos, texturado);
  esc.add(terreno.grupo);
  avisaCarga(0.25, 'Plantando los árboles');
  await aire();
  const plantas = verde(datos, terreno),
    cortinas = arboledas(datos, terreno);
  esc.add(plantas.grupo, cortinas);
  await aire();
  const firmamento = cielo(ren, esc),
    pases = efectos(ren);
  pases.F.tN.value = terreno.texturas.olas;
  pases.F.tM.value = terreno.texturas.manchas;
  pases.F.agua.value = AGUA;
  await aire(); // de a partes, para que el juego no se congele mientras carga
  avisaCarga(0.35, 'Levantando las casas');
  const construido = await casas(ren, esc, datos, terreno);
  // después de las casas, para no demorar su descarga, y sin esperar: hasta que llegan se ve el suelo dibujado
  calzaSuperficies(terreno);
  avisaCarga(0.55, 'Llega la gente');
  await aire();
  const genteEnCalle = await andantes(ren, esc, datos, terreno);
  avisaCarga(0.7, 'Amueblando las casas');
  const relaciones = lazos(esc, datos, terreno, sobre),
    farolas = faroles(esc, datos, terreno, pases.F),
    A = adornos(esc, datos, terreno, plantas);
  let interiores = null;
  await aire();
  try {
    interiores = await adentro(ren, pases, genteEnCalle.G, firmamento, sobre, aire, genteEnCalle.V);
  } catch (error) {
    console.warn('adentro', error);
  }
  return {
    terreno: terreno,
    plantas: plantas,
    cortinas,
    firmamento: firmamento,
    efectos: pases,
    construido: construido,
    andantes: genteEnCalle,
    lazos: relaciones,
    faroles: farolas,
    adornos: A,
    interior: interiores,
    aire
  };
}

// ───── calidad ─────
function mide(mundo) {
  const { lienzo, sobre, ren, cam, pantalla } = mundo;
  const marco = lienzo.parentElement.getBoundingClientRect();
  pantalla.ancho = marco.width;
  pantalla.alto = marco.height;
  const { ancho, alto } = pantalla;
  if (!ancho || !alto) return;
  const definicion = Math.min(devicePixelRatio || 1, pantalla.tope);
  ren.setPixelRatio(definicion);
  ren.setSize(ancho, alto, false);
  mundo.efectos.tam(Math.round(ancho * definicion * pantalla.escala), Math.round(alto * definicion * pantalla.escala));
  sobre.width = Math.round(ancho * definicion);
  sobre.height = Math.round(alto * definicion);
  mundo.lazos.escala = definicion;
  cam.aspect = ancho / alto;
  cam.fov = ancho < alto ? 52 : 40;
  cam.updateProjectionMatrix();
  if (mundo.interior) mundo.interior.mide(ancho, alto);
}

// nivel 3 es «cine»: se dibuja más grande de lo que se ve y con todo al máximo. No se elige solo: es para grabar o para una placa potente
function ponCalidad(mundo, nivel) {
  const { pantalla, efectos, firmamento, interior } = mundo;
  pantalla.nivel = nivel;
  if (interior) interior.calidad(nivel);
  efectos.E.ao = nivel > 0;
  efectos.F.ssr.value = nivel > 0 ? 1 : 0;
  pantalla.tope = [1, 1, 1.5, 2][nivel];
  efectos.fino(nivel > 2);
  pantalla.escala = nivel > 2 ? 1.5 : Math.min(pantalla.escala, 1);
  firmamento.sol.shadow.radius = nivel > 2 ? 1.7 : 2.2;
  mundo.plantas.calidad(Math.min(nivel, 2));
  mundo.terreno.calidad(nivel);
  mundo.andantes.G.calidad(nivel);
  const ladoSombra = nivel ? 4096 : 2048;
  if (firmamento.sol.shadow.mapSize.x !== ladoSombra) {
    firmamento.sol.shadow.mapSize.set(ladoSombra, ladoSombra);
    if (firmamento.sol.shadow.map) {
      firmamento.sol.shadow.map.dispose();
      firmamento.sol.shadow.map = null;
    }
  }
  if (pantalla.ancho) mide(mundo);
}

// si no llega a treinta por segundo, primero baja de a poco la definición; si no alcanza, saca efectos.
// Cuando la máquina se desahoga, vuelve todo; si al volver se traba otra vez, espera más antes de probar de nuevo
function cuidaRitmo(mundo) {
  const { pantalla, ritmo } = mundo;
  const ahora = performance.now(),
    tardanza = ahora - ritmo.antes;
  ritmo.antes = ahora;
  if (pantalla.fijo || tardanza > 250) return;
  ritmo.promedio += (tardanza - ritmo.promedio) * 0.05;
  if (++ritmo.vistos < 60) return;
  if (ritmo.promedio > 34) aliviana(mundo, ahora);
  else if (ritmo.promedio < 25 && pantalla.escala < 1 && ++ritmo.holgura > 240) {
    ritmo.holgura = 0;
    ritmo.vistos = 0;
    pantalla.escala = Math.min(1, pantalla.escala + 0.1);
    mide(mundo);
  } else if (ritmo.promedio < 22 && pantalla.escala >= 1 && pantalla.nivel < 2 && ++ritmo.holgura > ritmo.paciencia) {
    ritmo.holgura = 0;
    ritmo.vistos = -60;
    ritmo.subio = ahora;
    ponCalidad(mundo, pantalla.nivel + 1);
  }
}

function aliviana(mundo, ahora) {
  const { pantalla, ritmo } = mundo;
  ritmo.holgura = 0;
  ritmo.vistos = 0;
  if (pantalla.nivel > 2) {
    ritmo.vistos = -60;
    ponCalidad(mundo, 2);
  } else if (pantalla.escala > 0.82) {
    pantalla.escala = Math.max(0.8, pantalla.escala - 0.1);
    mide(mundo);
  } else if (ritmo.promedio > 48 && pantalla.nivel) {
    ritmo.vistos = -60;
    if (ahora - ritmo.subio < 3e4) ritmo.paciencia = Math.min(ritmo.paciencia * 3, 40000);
    ponCalidad(mundo, pantalla.nivel - 1);
  }
}

// ───── cámara: de lejos se gira alrededor de lo que se mira; a la altura de la gente, se mira alrededor ─────
const ojoDe = mira => [
  mira.x + Math.sin(mira.a) * Math.cos(mira.e) * mira.r,
  mira.y + Math.sin(mira.e) * mira.r,
  mira.z + Math.cos(mira.a) * Math.cos(mira.e) * mira.r
];
const chocaCon = (mundo, punto) => mundo.construido.choca(punto);
const estaAPie = mundo => ojoDe(mundo.buscada)[1] < 6 && mundo.buscada.r < 16;

function creaMiradas(terreno, inicial) {
  const plaza = terreno.m3(10.4, 8.4),
    buscada = { x: plaza[0], y: 3, z: plaza[2], r: 165, a: 0.42, e: 0.5 },
    actual = { ...buscada, r: 260, e: 0.8 };
  if (inicial && inicial.r) {
    Object.assign(buscada, inicial);
    Object.assign(actual, inicial);
  }
  return { buscada, actual };
}

function gira(mundo, haciaX, haciaY) {
  const { buscada, actual, seguido } = mundo;
  mundo.viaje = null;
  if (seguido.id !== null) {
    seguido.quieto = 5;
    seguido.giro -= haciaX * 0.0055;
    buscada.a -= haciaX * 0.0055;
    seguido.altura = acota(seguido.altura + haciaY * 0.0045, 0.03, 1.4);
    buscada.e = acota(buscada.e + haciaY * 0.0045, 0.03, 1.4);
  } else if (estaAPie(mundo)) {
    const desde = ojoDe(buscada),
      antes = { ...buscada };
    buscada.a += haciaX * 0.0045;
    buscada.e = acota(buscada.e - haciaY * 0.0035, -0.9, 0.8);
    const plano = Math.cos(buscada.e) * buscada.r;
    buscada.x = desde[0] - Math.sin(buscada.a) * plano;
    buscada.z = desde[2] - Math.cos(buscada.a) * plano;
    buscada.y = desde[1] - Math.sin(buscada.e) * buscada.r;
    for (const i in actual) actual[i] += buscada[i] - antes[i];
  } else {
    buscada.a -= haciaX * 0.0055;
    buscada.e = acota(buscada.e + haciaY * 0.0045, 0.04, 1.45);
  }
}

// el rayo que sale de la cámara por un punto de la pantalla
function tiraRayo(mundo, x, y) {
  const { raton, rayo, pantalla } = mundo;
  raton.set((x / pantalla.ancho) * 2 - 1, 1 - (y / pantalla.alto) * 2);
  rayo.setFromCamera(raton, mundo.cam);
  return rayo.ray;
}

// al acercarse, la mirada va hacia donde está el mouse
function arrimaAlMouse(mundo, parte, mouseX, mouseY) {
  const { buscada, llano, toca, cam } = mundo;
  const rayoMouse = tiraRayo(mundo, mouseX, mouseY);
  llano.constant = -buscada.y;
  if (rayoMouse.intersectPlane(llano, toca) && toca.distanceTo(cam.position) < buscada.r * 4) {
    buscada.x = acota(toca.x + (buscada.x - toca.x) * parte, LIMITES[0], LIMITES[1]);
    buscada.z = acota(toca.z + (buscada.z - toca.z) * parte, LIMITES[2], LIMITES[3]);
  }
}

function acerca(mundo, factor, mouseX, mouseY) {
  const { buscada } = mundo;
  mundo.viaje = null;
  if (mundo.seguido.id !== null) {
    buscada.r = acota(buscada.r * factor, 3, 90);
    return;
  }
  const antes = { ...buscada },
    radio = acota(buscada.r * factor, 6, 520),
    parte = radio / buscada.r;
  if (parte < 1 && mouseX !== undefined) arrimaAlMouse(mundo, parte, mouseX, mouseY);
  buscada.r = radio;
  if (parte !== 1) buscada.y += (1.6 + radio * 0.012 - buscada.y) * acota(Math.abs(1 - parte) * 2.5, 0, 1);
  if (parte < 1 && radio < 60) buscada.e += (0.09 - buscada.e) * acota((1 - parte) * 2.4 * (1 - radio / 75), 0, 1);
  if (parte > 1 && radio > 9) buscada.e = Math.max(buscada.e, acota((radio - 9) * 0.012, 0, 0.48));
  if (ojoDe(buscada)[1] < 1.5) buscada.y += 1.5 - ojoDe(buscada)[1];
  if (chocaCon(mundo, ojoDe(buscada)) && !chocaCon(mundo, ojoDe(antes))) Object.assign(buscada, antes);
}

// si de frente choca, prueba resbalar por cada eje
function mueve(mundo, adelante, costado) {
  const { buscada } = mundo;
  mundo.viaje = null;
  const coseno = Math.cos(buscada.a),
    seno = Math.sin(buscada.a),
    haciaX = costado * coseno - adelante * seno,
    haciaZ = -costado * seno - adelante * coseno,
    yaChocaba = chocaCon(mundo, ojoDe(buscada));
  for (const [x, z] of [
    [haciaX, haciaZ],
    [haciaX, 0],
    [0, haciaZ]
  ]) {
    const antes = { ...buscada };
    buscada.x = acota(buscada.x + x, LIMITES[0], LIMITES[1]);
    buscada.z = acota(buscada.z + z, LIMITES[2], LIMITES[3]);
    if (yaChocaba || !chocaCon(mundo, ojoDe(buscada))) return;
    Object.assign(buscada, antes);
  }
}

function tocaElPiso(mundo, x, y) {
  const { llano, toca } = mundo;
  const rayoMouse = tiraRayo(mundo, x, y);
  llano.constant = 0;
  return rayoMouse.direction.y < -0.12 && rayoMouse.intersectPlane(llano, toca) ? [toca.x, toca.z] : null;
}

/* arrastrar: el lugar que se agarró queda abajo del mouse */
function arrastra(mundo, correX, correY, punto) {
  const { buscada, actual } = mundo;
  if (mundo.seguido.id !== null) {
    if (Math.hypot(correX, correY) < 3) return;
    suelta(mundo);
  }
  const paso = Math.max(buscada.r, 14) * 0.0014,
    antes = punto && tocaElPiso(mundo, punto[0] - correX, punto[1] - correY),
    despues = antes && tocaElPiso(mundo, ...punto);
  if (!despues || Math.hypot(antes[0] - despues[0], antes[1] - despues[1]) > Math.hypot(correX, correY) * paso * 5)
    return mueve(mundo, correY * paso, -correX * paso);
  const x = antes[0] - despues[0],
    z = antes[1] - despues[1],
    coseno = Math.cos(buscada.a),
    seno = Math.sin(buscada.a);
  mueve(mundo, -x * seno - z * coseno, x * coseno - z * seno);
  for (const i of ['x', 'z']) actual[i] = buscada[i];
}

function suelta(mundo) {
  if (mundo.seguido.id === null) return;
  mundo.seguido.id = null;
  mundo.pueblo.sigue = null;
}

// cuánto tapa la vista a la persona si la cámara se pone en ese ángulo
function cuantoTapa(mundo, persona, angulo, altura, radio) {
  let tapado = 0;
  for (let i = 1; i <= 8; i++) {
    const tramo = (i / 8) * radio,
      x = persona.x + Math.sin(angulo) * Math.cos(altura) * tramo,
      y = persona.y + 1.4 + Math.sin(altura) * tramo,
      z = persona.z + Math.cos(angulo) * Math.cos(altura) * tramo;
    if (chocaCon(mundo, [x, y, z])) tapado += 3;
    for (const arbol of mundo.seguido.arboles)
      if ((arbol.x - x) ** 2 + (arbol.y + 5 * arbol.e - y) ** 2 + (arbol.z - z) ** 2 < 6.5 * arbol.e * arbol.e) {
        tapado += 1;
        break;
      }
  }
  return tapado;
}

// busca desde dónde se la ve mejor, sin alejarse de atrás
function eligePlan(mundo, persona, radio) {
  const { seguido } = mundo;
  const { giro, altura, plan } = seguido;
  let mejor =
    cuantoTapa(mundo, persona, persona.rumbo + Math.PI + giro + plan[0], altura + plan[1], radio) * 2 +
    Math.abs(plan[0]) * 1.8 +
    Math.abs(plan[1]) -
    0.6;
  for (const desvio of [0, 0.4, -0.4, 0.8, -0.8])
    for (const subida of [0, -0.2, 0.3, 0.6, 0.9]) {
      const tapado =
        cuantoTapa(mundo, persona, persona.rumbo + Math.PI + giro + desvio, altura + subida, radio) * 2 +
        Math.abs(desvio) * 1.8 +
        Math.abs(subida);
      if (tapado < mejor) {
        mejor = tapado;
        seguido.plan = [desvio, subida];
      }
    }
}

// va con la persona elegida: detrás y un poco por encima
function acompaña(mundo, segundos) {
  const { seguido, buscada } = mundo;
  if (seguido.id === null) return;
  const persona = mundo.andantes.donde(seguido.id) || mundo.construido.donde(mundo.andantes.lugar(seguido.id));
  if (!persona) return;
  const afuera = persona.rumbo !== undefined;
  if (afuera && (seguido.quieto -= segundos) < 0 && !mundo.toque.dedos.size) {
    const paso = Math.min(1, segundos * 0.8);
    seguido.giro -= Math.atan2(Math.sin(seguido.giro), Math.cos(seguido.giro)) * paso;
    seguido.altura += (0.36 - seguido.altura) * paso;
  }
  buscada.x = persona.x;
  buscada.z = persona.z;
  buscada.y = persona.y + (afuera ? 1.4 : 3);
  if (afuera && (buscada.r > 30 || seguido.deLejos)) {
    buscada.r = persona.auto ? 11 : 6.5;
    seguido.deLejos = 0;
  }
  const radio = afuera ? buscada.r : Math.max(buscada.r, 34);
  if ((seguido.proximoPlan -= segundos) <= 0) {
    seguido.proximoPlan = 0.4;
    seguido.arboles = mundo.plantas.lista.filter(o => Math.hypot(o.x - persona.x, o.z - persona.z) < radio + 5);
    if (afuera) eligePlan(mundo, persona, radio);
  }
  if (!afuera) {
    seguido.deLejos = 1;
    buscada.e += (0.62 - buscada.e) * Math.min(1, segundos);
    buscada.r += (radio - buscada.r) * Math.min(1, segundos);
    return;
  }
  let vuelta = persona.rumbo + Math.PI + seguido.giro + seguido.plan[0] - buscada.a;
  vuelta = Math.atan2(Math.sin(vuelta), Math.cos(vuelta));
  buscada.a += vuelta * Math.min(1, segundos * 1.4);
  buscada.e += (acota(seguido.altura + seguido.plan[1], 0.03, 1.4) - buscada.e) * Math.min(1, segundos * 1.7);
}

function viajaHacia(mundo, punto, radio, altura) {
  mundo.viaje = { x: punto.x, z: punto.z, y: Math.min(4, punto.y || 1.6) + 1.4, r: radio, e: altura };
}

function caminaConTeclas(mundo, segundos) {
  const { teclas, buscada } = mundo;
  const adelante = teclas.has('KeyW') - teclas.has('KeyS'),
    costado = teclas.has('KeyD') - teclas.has('KeyA');
  if (!adelante && !costado) return;
  suelta(mundo);
  const alturaOjo = ojoDe(buscada)[1],
    paso =
      (acota(2.6 + (alturaOjo - 2) * 0.62, 2.6, 90) * (teclas.has('ShiftLeft') || teclas.has('ShiftRight') ? 2.5 : 1) * segundos) /
      Math.hypot(adelante, costado);
  mueve(mundo, adelante * paso, costado * paso);
}

// ───── qué hay debajo del mouse ─────
function proyecta(mundo, x, y, z) {
  const { punto, pantalla } = mundo;
  punto.set(x, y, z).project(mundo.cam);
  return punto.z > 1 ? null : [((punto.x + 1) / 2) * pantalla.ancho, ((1 - punto.y) / 2) * pantalla.alto];
}

// la persona o el auto que está más cerca del mouse, sin pasar de `limite` de distancia
function buscaTocado(mundo, x, y, limite) {
  const { cam, pantalla } = mundo;
  let tocado = null,
    mejor = 1e9;
  for (const movil of mundo.andantes.tocables()) {
    const distancia = Math.hypot(movil.x - cam.position.x, movil.y - cam.position.y, movil.z - cam.position.z);
    if (distancia > limite || distancia > 420) continue;
    const enPantalla = proyecta(mundo, movil.x, movil.y + movil.alto * 0.5, movil.z);
    if (!enPantalla) continue;
    const radio = Math.max(9, (movil.alto * 0.62 * pantalla.alto) / 2 / Math.tan((cam.fov * Math.PI) / 360) / distancia),
      separado = Math.hypot(enPantalla[0] - x, enPantalla[1] - y);
    if (separado < radio && separado / radio + distancia * 0.002 < mejor) {
      mejor = separado / radio + distancia * 0.002;
      tocado = movil;
    }
  }
  return tocado;
}

function quien(mundo, x, y) {
  const { llano, toca, cam, avisa } = mundo;
  avisa().toca(null);
  const rayoMouse = tiraRayo(mundo, x, y),
    techo = mundo.construido.rayo(rayoMouse),
    limite = techo ? techo.d + 2 : 1e9;
  const tocado = buscaTocado(mundo, x, y, limite);
  if (tocado) {
    if (tocado.o) avisa().toca(tocado.o);
    return tocado.id;
  }
  if (techo) return techo.id;
  llano.constant = 0;
  if (!rayoMouse.intersectPlane(llano, toca) || toca.distanceTo(cam.position) > 1500) return null;
  const mapaX = toca.x / METROS,
    mapaY = toca.z / METROS;
  return mundo.datos.sueloDe(...mundo.datos.plano(mapaX, mapaY));
}

// ───── mouse, dedos y teclado ─────
function puntoDe(lienzo, evento) {
  const marco = lienzo.getBoundingClientRect();
  return [evento.clientX - marco.left, evento.clientY - marco.top];
}

// escucha y devuelve cómo dejar de escuchar. Adentro de una casa, lo del lienzo lo atiende el interior
function escucha(mundo, elemento, nombre, atiende, opciones) {
  const filtra = evento => {
    if (mundo.estaAdentro && elemento === mundo.lienzo) mundo.interior.ev(nombre, evento, mundo.lienzo);
    else atiende(evento);
  };
  elemento.addEventListener(nombre, filtra, opciones);
  return () => elemento.removeEventListener(nombre, filtra, opciones);
}

function alApretar(mundo, evento) {
  const { lienzo, toque, avisa } = mundo;
  lienzo.focus({ preventScroll: true });
  toque.dedos.set(evento.pointerId, [evento.clientX, evento.clientY]);
  lienzo.setPointerCapture(evento.pointerId);
  toque.junto = 0;
  toque.apretado = toque.dedos.size === 1 ? { x: evento.clientX, y: evento.clientY, b: evento.button } : null;
  if (evento.button === 1) evento.preventDefault();
  clearTimeout(toque.sostenido);
  if (evento.pointerType !== 'mouse')
    toque.sostenido = setTimeout(() => {
      if (toque.apretado) {
        toque.apretado = null;
        avisa().menu(quien(mundo, ...puntoDe(lienzo, evento)), ...puntoDe(lienzo, evento));
      }
    }, 520);
}

// el mouse que pasa sin apretar muestra qué hay debajo
function alPasar(mundo, evento) {
  const { lienzo, toque, avisa, pantalla } = mundo;
  if (evento.pointerType === 'mouse' && evento.timeStamp - toque.ultimoPaso > 50) {
    toque.ultimoPaso = evento.timeStamp;
    const [x, y] = puntoDe(lienzo, evento),
      id = quien(mundo, x, y);
    lienzo.style.cursor = id ? 'pointer' : 'grab';
    avisa().hover3(/^p\d/.test(id || '') ? null : id);
    avisa().hover(id, x, y, pantalla.ancho);
  }
}

function alMover(mundo, evento) {
  const { lienzo, toque, avisa, pantalla } = mundo;
  const previo = toque.dedos.get(evento.pointerId);
  if (!previo) {
    alPasar(mundo, evento);
    return;
  }
  if (toque.apretado) {
    if (Math.hypot(evento.clientX - toque.apretado.x, evento.clientY - toque.apretado.y) < 6) return;
    toque.apretado = null;
    clearTimeout(toque.sostenido);
    avisa().hover3(null);
    avisa().hover(null, 0, 0, pantalla.ancho);
    lienzo.style.cursor = 'grabbing';
  }
  const correX = evento.clientX - previo[0],
    correY = evento.clientY - previo[1];
  toque.dedos.set(evento.pointerId, [evento.clientX, evento.clientY]);
  if (toque.dedos.size === 2) {
    const [uno, otro] = [...toque.dedos.values()],
      separacion = Math.hypot(uno[0] - otro[0], uno[1] - otro[1]);
    if (toque.junto && separacion > 1) acerca(mundo, toque.junto / separacion);
    toque.junto = separacion;
    gira(mundo, correX / 2, correY / 2);
  } else if (evento.buttons & 6 || evento.shiftKey) gira(mundo, correX, correY);
  else arrastra(mundo, correX, correY, puntoDe(lienzo, evento));
}

function alLevantar(mundo, nombre, evento) {
  const { lienzo, toque, avisa } = mundo;
  clearTimeout(toque.sostenido);
  if (nombre === 'pointerup' && toque.apretado) {
    const lugar = puntoDe(lienzo, evento);
    if (toque.apretado.b === 2) avisa().menu(quien(mundo, ...lugar), ...lugar);
    else if (toque.apretado.b === 0) {
      const id = quien(mundo, ...lugar);
      toque.anteriores = [toque.anteriores[1], { id, t: evento.timeStamp }];
      avisa().pick(id, ...lugar);
    }
  }
  toque.apretado = null;
  toque.dedos.delete(evento.pointerId);
  toque.junto = 0;
  lienzo.style.cursor = 'grab';
}

function alDobleClic(mundo, evento) {
  const lugar = puntoDe(mundo.lienzo, evento),
    primero = mundo.toque.anteriores[0],
    id = primero && evento.timeStamp - primero.t < 800 ? primero.id : quien(mundo, ...lugar);
  if (!mundo.avisa().doble(id)) acerca(mundo, 0.55, ...lugar);
}

function alTeclearEnElMapa(mundo, evento) {
  const flecha = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[evento.key];
  if (flecha) gira(mundo, ...flecha);
  else if (evento.key === '+' || evento.key === '=') acerca(mundo, 0.85);
  else if (evento.key === '-') acerca(mundo, 1.18);
  else if (evento.key === '0') mundo.pedidos.whole();
  else if (evento.key === 'Escape') suelta(mundo);
  else return;
  evento.preventDefault();
}

// las teclas de caminar valen en toda la página, salvo mientras se escribe
function anotaTecla(mundo, evento) {
  if (
    evento.ctrlKey ||
    evento.metaKey ||
    evento.altKey ||
    mundo.lienzo.hidden ||
    /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') ||
    (document.activeElement || {}).isContentEditable
  )
    return;
  if (/^(Key[WASD]|Shift(Left|Right))$/.test(evento.code)) mundo.teclas.add(evento.code);
}

function escuchaTodo(mundo) {
  const { lienzo, avisa, teclas } = mundo;
  const oye = (elemento, nombre, atiende, opciones) => escucha(mundo, elemento, nombre, atiende, opciones);
  return [
    oye(lienzo, 'pointerdown', e => alApretar(mundo, e)),
    oye(lienzo, 'pointermove', e => alMover(mundo, e)),
    ...['pointerup', 'pointercancel'].map(n => oye(lienzo, n, e => alLevantar(mundo, n, e))),
    oye(lienzo, 'pointerleave', () => {
      avisa().toca(null);
      avisa().hover3(null);
      avisa().hover(null, 0, 0, mundo.pantalla.ancho);
    }),
    oye(lienzo, 'contextmenu', e => e.preventDefault()),
    oye(
      lienzo,
      'wheel',
      evento => {
        evento.preventDefault();
        acerca(
          mundo,
          Math.exp(acota(evento.deltaMode ? evento.deltaY * 32 : evento.deltaY, -120, 120) * 0.0013),
          ...puntoDe(lienzo, evento)
        );
      },
      { passive: false }
    ),
    oye(lienzo, 'dblclick', e => alDobleClic(mundo, e)),
    oye(lienzo, 'keydown', e => alTeclearEnElMapa(mundo, e)),
    oye(window, 'keydown', e => anotaTecla(mundo, e)),
    oye(window, 'keyup', e => teclas.delete(e.code)),
    oye(window, 'blur', () => teclas.clear())
  ];
}

// ───── lo que cambia de a poco: mes, obras, barrio, luces ─────
function revisaCambios(mundo, vivos) {
  const { datos: datos, terreno, plantas, construido } = mundo;
  const W = vivos.W,
    firma = [
      datos.solo,
      datos.loteo(),
      datos.month(),
      !!(W.shock && W.shock.sequia),
      datos.LOTS.map((_, k) => datos.lotUse(k)).join(),
      W.bar && [W.bar.k, !!W.bar.ob, W.bar.cal].join(),
      W.a.h47 && !!W.a.h47.sin,
      Object.keys(W.a).length,
      Object.keys(datos.PLACES)
        .filter(id => W.a[id] && (W.a[id].obr || W.a[id].lot))
        .map(id => id + W.a[id].lot + !!W.a[id].obr)
        .join()
    ].join('|');
  if (firma !== mundo.firma) {
    mundo.firma = firma;
    terreno.solo(datos.solo);
    plantas.solo(datos.solo);
    mundo.cortinas.visible = !datos.solo; // las plantó la gente del campo: al empezar de cero todavía no están
    mundo.adornos.solo(datos.solo);
    terreno.pinta(W);
    plantas.mascara(W);
    plantas.campos(W);
  }
  construido.revisa(W, datos, mundo.firmamento.noche);
  mundo.faroles.cuadro(datos, mundo.firmamento.noche, construido.puertas());
}

function ajustaLuces(mundo) {
  const { efectos, firmamento, plantas, gris } = mundo;
  const noche = firmamento.noche;
  efectos.F.expo.value = mezcla(1.62, 2.3, noche);
  efectos.brillo.strength = mezcla(0.16, 0.62, noche);
  efectos.F.den.value = 0.0006 * (1 + firmamento.oro * 0.45 + gris * 1.9);
  mundo.construido.noche(noche);
  mundo.construido.hora(mundo.horaPintada);
  plantas.ambiente
    .setRGB(
      mezcla(0.052, 0.5 + 0.22 * firmamento.oro, firmamento.dia),
      mezcla(0.07, 0.56, firmamento.dia),
      mezcla(0.115, 0.6 - 0.1 * firmamento.oro, firmamento.dia)
    )
    .multiplyScalar(1 - gris * 0.2);
}

// la hora y el tiempo que hace cambian el cielo y las luces
function actualizaCielo(mundo, vivos, segundos) {
  const hora = vivos.hora;
  if (vivos.sky !== undefined) mundo.gris = vivos.sky;
  const llueve = vivos.cloud && vivos.cloud.lot === null && /lluv|torm|gran|inun/i.test(vivos.cloud.k) ? 1 : 0;
  mundo.gris += (llueve - mundo.gris) * Math.min(1, segundos);
  if (Math.abs(hora - mundo.horaPintada) > 0.02 || llueve || mundo.gris > 0.01) {
    mundo.horaPintada = hora;
    mundo.firmamento.pone(hora, mundo.datos.month(), mundo.gris);
    ajustaLuces(mundo);
  }
}

// de a poco hasta el lugar al que se pidió ir
function avanzaViaje(mundo, segundos) {
  const { viaje, buscada } = mundo;
  if (!viaje) return;
  const paso = 1 - Math.exp(-segundos * 3);
  for (const eje of ['x', 'y', 'z', 'r', 'e']) buscada[eje] += (viaje[eje] - buscada[eje]) * paso;
  if (Math.abs(viaje.x - buscada.x) + Math.abs(viaje.z - buscada.z) + Math.abs(viaje.r - buscada.r) < 0.5) mundo.viaje = null;
}

// la cámara de verdad sigue con suavidad a la que se busca
function ubicaCamara(mundo, segundos) {
  const { cam, actual, buscada } = mundo;
  const paso = mundo.sinAnimar ? 1 : 1 - Math.exp(-segundos * 4.2),
    pasoPunto = mundo.seguido.id !== null ? 1 - Math.exp(-segundos * 6) : paso;
  for (const eje in actual) actual[eje] += (buscada[eje] - actual[eje]) * (eje === 'x' || eje === 'y' || eje === 'z' ? pasoPunto : paso);
  const coseno = Math.cos(actual.e),
    radio = actual.r;
  cam.position.set(
    actual.x + Math.sin(actual.a) * coseno * radio,
    Math.max(1.05, actual.y + Math.sin(actual.e) * radio),
    actual.z + Math.cos(actual.a) * coseno * radio
  );
  const cercano = acota(radio * 0.02, 0.25, 3);
  if (Math.abs(cam.near - cercano) > 0.02) {
    cam.near = cercano;
    cam.updateProjectionMatrix();
  }
  cam.lookAt(actual.x, actual.y, actual.z);
  cam.updateMatrixWorld();
}

// deja libre el costado que tapa un panel
function corrigeEncuadre(mundo, vivos) {
  const { cam, lazos, pantalla } = mundo;
  const { ancho, alto } = pantalla;
  const margen = vivos.inset[0];
  if (margen !== lazos.ins) {
    lazos.ins = margen;
  }
  if (margen && ancho > 760) cam.setViewOffset(ancho, alto, margen / 2, 0, ancho, alto);
  else if (cam.view) cam.clearViewOffset();
}

function animaPueblo(mundo, vivos, segundos) {
  const { cam, actual, pantalla, firmamento, construido, terreno, reloj } = mundo;
  terreno.agua.material.userData.u.t.value = reloj;
  firmamento.U.t.value = reloj;
  mundo.plantas.cuadro(
    reloj,
    { x: cam.position.x, y: cam.position.y, z: cam.position.z, dx: -Math.sin(actual.a) * 24, dz: -Math.cos(actual.a) * 24 },
    [36, 50, 60, 95][pantalla.nivel]
  );
  construido.cuadro(segundos, cam, reloj);
  mundo.adornos.cuadro(
    reloj,
    segundos,
    mundo.datos,
    firmamento,
    pantalla.alto * pantalla.escala * Math.min(devicePixelRatio || 1, pantalla.tope),
    cam,
    vivos.cloud
  );
  mundo.lazos.cuadro(segundos, vivos, cam, mundo.andantes, construido, mundo.enPant, reloj, firmamento);
}

// la sombra del sol cubre lo que se está mirando, y se rehace cada tantos cuadros
function ubicaSombra(mundo) {
  const { actual, firmamento, pantalla } = mundo;
  const camaraSombra = firmamento.sol.shadow.camera,
    lado = acota(actual.r * 0.78, 38, 185),
    grano = ((lado * 2) / firmamento.sol.shadow.mapSize.x) * 8,
    centroX = actual.x - Math.sin(actual.a) * lado * 0.25,
    centroZ = actual.z - Math.cos(actual.a) * lado * 0.25,
    x = Math.round(centroX / grano) * grano,
    z = Math.round(centroZ / grano) * grano;
  if (pantalla.cuadros++ % CADA_CUANTOS_LA_SOMBRA[pantalla.nivel] !== 0) return;
  firmamento.sol.target.position.set(x, 0, z);
  firmamento.sol.position.copy(firmamento.sol.target.position).addScaledVector(firmamento.luz, 340);
  if (camaraSombra.right !== lado) {
    camaraSombra.left = camaraSombra.bottom = -lado;
    camaraSombra.right = camaraSombra.top = lado;
    camaraSombra.near = 40;
    camaraSombra.far = 700;
    camaraSombra.updateProjectionMatrix();
  }
  mundo.ren.shadowMap.needsUpdate = true;
}

function cargaEfectos(mundo) {
  const { firmamento, actual, pantalla, gris } = mundo;
  const uniformes = mundo.efectos.F;
  {
    let luz = 0;
    if (firmamento.noche > 0.02)
      for (const [x, z, angulo] of mundo.andantes.faros(actual.x, actual.z)) if (luz < 14) uniformes.au.value[luz++].set(x, z, angulo, 1);
    uniformes.nA.value = luz;
  }
  uniformes.t.value = mundo.reloj;
  uniformes.sol.value.copy(firmamento.dir);
  uniformes.nie.value.copy(firmamento.niebla);
  uniformes.oro.value = firmamento.oro;
  uniformes.noc.value = firmamento.noche;
  uniformes.lluvia.value = gris;
  uniformes.dia.value = firmamento.dia;
  uniformes.nub.value = firmamento.U.nub.value;
  uniformes.ray.value =
    pantalla.nivel > 1 ? (0.16 + 0.84 * firmamento.oro) * firmamento.dia * (1 - gris) * acota(firmamento.dir.y * 12, 0, 1) : 0;
}

function dibujaPueblo(mundo, segundos) {
  if (!mundo.pantalla.ancho || !mundo.pantalla.alto) return mide(mundo);
  const vivos = mundo.pueblo.vivos3();
  mundo.datos = mundo.pueblo.datos3();
  mundo.reloj += vivos.still ? 0 : segundos;
  actualizaCielo(mundo, vivos, segundos);
  if ((mundo.proximaRevision -= segundos) <= 0) {
    mundo.proximaRevision = mundo.construido.falta() ? 0.12 : 0.6;
    revisaCambios(mundo, vivos);
  }
  caminaConTeclas(mundo, segundos);
  avanzaViaje(mundo, segundos);
  mundo.andantes.cuadro(segundos, vivos, mundo.cam, mundo.firmamento.noche, mundo.construido.adentro);
  acompaña(mundo, segundos);
  ubicaCamara(mundo, segundos);
  corrigeEncuadre(mundo, vivos);
  animaPueblo(mundo, vivos, segundos);
  ubicaSombra(mundo);
  cargaEfectos(mundo);
  mundo.ren.info.reset();
  mundo.efectos.dibuja(mundo.esc, mundo.cam);
  cuidaRitmo(mundo);
}

// adentro de una casa se dibuja la casa y no el pueblo
function dibujaInterior(mundo, segundos) {
  const { interior, pantalla, toque } = mundo;
  if (!interior || !pantalla.ancho || !pantalla.alto) return;
  if (!mundo.estaAdentro) {
    mundo.estaAdentro = true;
    toque.dedos.clear();
    toque.apretado = null;
    clearTimeout(toque.sostenido);
  }
  const hora = mundo.pueblo.vivos3().hora;
  if (Math.abs(hora - mundo.horaPintada) > 0.02) {
    mundo.horaPintada = hora;
    mundo.firmamento.pone(hora, mundo.datos.month(), mundo.gris);
  }
  if (interior.cuadro(segundos, mundo.teclas, Math.min(devicePixelRatio || 1, pantalla.tope))) cuidaRitmo(mundo);
}

// ───── lo que se le pide desde afuera ─────
function vaAlInicio(mundo, deGolpe) {
  suelta(mundo);
  const iglesia = mundo.construido.donde('igl');
  mundo.viaje = null;
  Object.assign(mundo.buscada, AL_EMPEZAR, { x: iglesia.x + AL_EMPEZAR.x, z: iglesia.z + AL_EMPEZAR.z });
  if (deGolpe) Object.assign(mundo.actual, mundo.buscada);
  mundo.proximaRevision = 0;
}

function sigueA(mundo, id) {
  const { seguido } = mundo;
  if (id === null || id === undefined) {
    seguido.id = null;
    return;
  }
  if (seguido.id === id) return;
  seguido.id = id;
  seguido.giro = 0;
  seguido.altura = 0.36;
  seguido.plan = [0, 0];
  seguido.proximoPlan = 0;
  mundo.viaje = null;
  seguido.quieto = 0;
  seguido.deLejos = 1;
}

// dónde está lo que se quiere mirar y desde qué distancia se ve bien
function ubicaLugar(mundo, id) {
  const { andantes, construido, datos: datos } = mundo;
  let punto = null,
    radio = 42;
  if (/^p\d/.test(id)) {
    punto = andantes.donde(+id.slice(1)) || construido.donde(andantes.lugar(+id.slice(1)));
    radio = 20;
  } else if (/^auto_/.test(id)) {
    punto = andantes.auto(id.slice(5));
    radio = 24;
  } else if (/^(lote|vaca)/.test(id)) {
    const lote = datos.LOTS[+/\d+/.exec(id)[0]],
      centro = mundo.terreno.m3(lote.x + lote.w / 2, lote.y + lote.d / 2);
    punto = { x: centro[0], y: 0, z: centro[2] };
  } else {
    punto = construido.donde(datos.real(id));
    if (punto) radio = Math.max(34, punto.alto * 2.6 + 22);
  }
  return { punto, radio };
}

function mira(mundo, id, cerca) {
  const { seguido, buscada, pantalla } = mundo;
  if (seguido.id !== null && id === 'p' + seguido.id) return;
  suelta(mundo);
  const { punto, radio } = ubicaLugar(mundo, id);
  if (!punto) return;
  const enPantalla = proyecta(mundo, punto.x, punto.y + 1, punto.z),
    libre = pantalla.ancho - mundo.pueblo.inset[0];
  const { alto } = pantalla;
  if (
    !cerca &&
    enPantalla &&
    enPantalla[0] > libre * 0.12 &&
    enPantalla[0] < libre * 0.88 &&
    enPantalla[1] > alto * 0.16 &&
    enPantalla[1] < alto * 0.84 &&
    buscada.r < 230
  )
    return;
  viajaHacia(mundo, punto, cerca ? radio : acota(buscada.r, radio, 150), acota(buscada.e, 0.32, 0.62));
}

function desarma(mundo) {
  mundo.vigia.disconnect();
  mundo.sordos.forEach(f => f());
  mundo.esc.traverse(objeto => {
    if (objeto.geometry) objeto.geometry.dispose();
    if (objeto.material) [].concat(objeto.material).forEach(m => m.dispose());
  });
  mundo.ren.dispose();
}

// lo que miran las pruebas y la consola
function paraRevisar(mundo) {
  return {
    DE: mundo.interior,
    ob: mundo.buscada,
    cu: mundo.actual,
    cam: mundo.cam,
    esc: mundo.esc,
    ren: mundo.ren,
    C: mundo.firmamento,
    S: mundo.terreno,
    V: mundo.plantas,
    K: mundo.construido,
    G: mundo.andantes,
    X: mundo.efectos,
    Z: mundo.lazos,
    get nivel() {
      return mundo.pantalla.nivel;
    },
    get esca() {
      return mundo.pantalla.escala;
    },
    set esca(escala) {
      mundo.pantalla.escala = escala;
      mide(mundo);
    },
    ya: () => Object.assign(mundo.actual, mundo.buscada),
    quien: (x, y) => quien(mundo, x, y),
    enPant: mundo.enPant
  };
}

function creaPedidos(mundo) {
  const pedidos = {
    adentro: segundos => dibujaInterior(mundo, segundos),
    cuadro: segundos => {
      if (mundo.estaAdentro) {
        mundo.estaAdentro = false;
        mundo.interior.vuelve(mundo.esc);
        mundo.horaPintada = -9;
      }
      dibujaPueblo(mundo, segundos);
    },
    zoom: factor => acerca(mundo, 1 / factor),
    inicio: deGolpe => vaAlInicio(mundo, deGolpe),
    whole: () => {
      suelta(mundo);
      if (mundo.pueblo.solo) return pedidos.inicio();
      const centro = mundo.terreno.m3(10, 9);
      viajaHacia(mundo, { x: centro[0], z: centro[2], y: 1 }, 330, 0.78);
    },
    sigue: id => sigueA(mundo, id),
    look: (id, cerca) => mira(mundo, id, cerca),
    get cam() {
      return { ...mundo.buscada };
    },
    calidad: nivel => {
      mundo.pantalla.fijo = true;
      ponCalidad(mundo, nivel);
    },
    cierra: () => desarma(mundo),
    _g: paraRevisar(mundo)
  };
  return pedidos;
}

function creaEstadoDeCamara() {
  return {
    viaje: null,
    // a quién se sigue y cómo: giro y altura elegidos a mano, segundos quieto antes de volver atrás, desvío para que no lo tapen
    seguido: { id: null, giro: 0, altura: 0.36, quieto: 0, plan: [0, 0], proximoPlan: 0, arboles: [], deLejos: 0 }, // deLejos: hay que acercarse
    rayo: new THREE.Raycaster(),
    llano: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    toca: new THREE.Vector3(),
    raton: new THREE.Vector2(),
    punto: new THREE.Vector3()
  };
}

export async function abre(lienzo, sobre, pueblo, opciones = {}) {
  const ren = creaRender(lienzo);
  const esc = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(40, 1, 0.4, 2600),
    sinAnimar = matchMedia('(prefers-reduced-motion: reduce)').matches,
    avisa = pueblo.avisos3;
  const datos = pueblo.datos3();
  const partes = await levanta(ren, esc, datos, sobre, opciones);
  const { aire, ...levantado } = partes;
  const mundo = {
    lienzo,
    sobre,
    pueblo,
    ren,
    esc,
    cam,
    sinAnimar,
    avisa,
    datos,
    ...levantado,
    estaAdentro: false,
    pantalla: { ancho: 0, alto: 0, escala: 1, nivel: 2, fijo: false, tope: 1.5, cuadros: 0 },
    ritmo: { promedio: 24, vistos: 0, antes: 0, holgura: 0, subio: -1e9, paciencia: 480 },
    ...creaEstadoDeCamara(),
    toque: { dedos: new Map(), junto: 0, apretado: null, sostenido: 0, ultimoPaso: 0, anteriores: [] },
    teclas: new Set(),
    firma: '',
    reloj: 0,
    proximaRevision: 0,
    horaPintada: -9,
    gris: 0
  };
  mundo.enPant = (x, y, z) => proyecta(mundo, x, y, z);
  mundo.vigia = new ResizeObserver(() => mide(mundo));
  mundo.vigia.observe(lienzo.parentElement);
  ponCalidad(mundo, 2);
  Object.assign(mundo, creaMiradas(mundo.terreno, opciones.cam));
  mundo.sordos = escuchaTodo(mundo);
  const pedidos = (mundo.pedidos = creaPedidos(mundo));
  if (/[?&]cine\b/.test(location.search)) pedidos.calidad(3); // para grabar: la dirección con ?cine abre en la calidad más alta
  if (pueblo.solo) pedidos.inicio(true);
  mide(mundo);
  await aire();
  revisaCambios(mundo, pueblo.vivos3());
  mundo.firmamento.pone(pueblo.vivos3().hora, mundo.datos.month(), 0);
  ajustaLuces(mundo);
  await aire();
  return pedidos;
}
