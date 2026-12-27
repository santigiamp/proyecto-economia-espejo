/* Economía Espejo en 3D · Lo que se señala: el lugar o la persona elegida, y lo que cada uno paga o cobra. */
import * as T from 'three';
import { METROS, acota } from './util.js';
const FUENTE_CARTEL = '"Nunito Sans", system-ui, sans-serif';
// el aro de lo señalado va apoyado en el suelo: lo que está delante lo tapa, como a cualquier cosa del pueblo
const PUNTOS_ARO = 4 * 14,
  FRANJAS = [
    [0, 0],
    [0.12, 0.95],
    [0.5, 0.95],
    [0.62, 0.4],
    [1, 0]
  ];

// colores (con su transparencia) y triángulos de la cinta que forma el aro
function pintaAro(color) {
  const franjas = FRANJAS.length,
    colores = new Float32Array((PUNTOS_ARO + 1) * franjas * 4),
    indices = [],
    claro = new T.Color(color),
    oscuro = new T.Color('#0a191e');
  for (let punto = 0; punto <= PUNTOS_ARO; punto++)
    for (let franja = 0; franja < franjas; franja++) {
      const desde = (punto * franjas + franja) * 4,
        tono = franja < 3 ? claro : oscuro;
      colores[desde] = tono.r;
      colores[desde + 1] = tono.g;
      colores[desde + 2] = tono.b;
      colores[desde + 3] = FRANJAS[franja][1];
      if (punto < PUNTOS_ARO && franja < franjas - 1) {
        const este = punto * franjas + franja,
          proximo = este + franjas;
        indices.push(este, este + 1, proximo, proximo, este + 1, proximo + 1);
      }
    }
  return { colores, indices };
}

function creaAro(esc, color) {
  const geometria = new T.BufferGeometry(),
    posiciones = new Float32Array((PUNTOS_ARO + 1) * FRANJAS.length * 3),
    { colores, indices } = pintaAro(color);
  geometria.setAttribute('position', new T.BufferAttribute(posiciones, 3).setUsage(T.DynamicDrawUsage));
  geometria.setAttribute('color', new T.BufferAttribute(colores, 4));
  geometria.setIndex(indices);
  const malla = new T.Mesh(
    geometria,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  );
  malla.frustumCulled = false;
  malla.visible = false;
  malla.renderOrder = 3;
  esc.add(malla);
  return { m: malla, k: '' };
}

// pone el aro alrededor del lugar elegido; solo rehace los puntos cuando cambia algo
function marcaLugar(aro, id, cam, { pueblo, mapa, edificios, punto3 }) {
  aro.m.visible = false;
  if (!id || /^p\d|^auto|^calle/.test(id)) return;
  const lote = /^(lote|vaca)/.test(id) ? pueblo.LOTS[+/\d+/.exec(id)[0]] : null,
    rid = pueblo.real(id),
    parcela = lote || pueblo.PLACES[rid];
  if (!parcela) return;
  const edificio = lote || id === 'plaza' ? null : edificios.E[rid],
    alMundo = lote || id === 'plaza' ? mapa.m3 : (x, y) => mapa.enR(rid, x, y),
    centroX = parcela.x + parcela.w / 2,
    centroY = parcela.y + parcela.d / 2,
    centro = alMundo(centroX, centroY),
    medioAncho = (parcela.w * METROS) / 2,
    medioFondo = (parcela.d * METROS) / 2,
    j = edificio && edificio.caja,
    [desdeX, hastaX, desdeZ, hastaZ] = j || [-medioAncho, medioAncho, -medioFondo, medioFondo],
    sep = lote ? 0 : 0.3;
  const ancho = acota(Math.hypot(centro[0] - cam.position.x, cam.position.y, centro[2] - cam.position.z) * 0.011, 0.4, 3.2),
    clave = [id, ancho.toFixed(2), desdeX, hastaX, desdeZ, hastaZ].join();
  aro.m.visible = true;
  if (clave === aro.k) return;
  aro.k = clave;
  const curva = lote ? 0.4 : 0.9,
    esquinas = [
      [hastaX + sep - curva, hastaZ + sep - curva, 0],
      [desdeX - sep + curva, hastaZ + sep - curva, 1],
      [desdeX - sep + curva, desdeZ - sep + curva, 2],
      [hastaX + sep - curva, desdeZ - sep + curva, 3]
    ];
  trazaAro(aro.m.geometry.attributes.position, { esquinas, curva, ancho, edificio, alMundo, centroX, centroY, punto3 });
}

// cada punto del aro: con edificio se gira con su matriz; sin él se pasa del plano del pueblo al mundo
function trazaAro(puntos, { esquinas, curva, ancho, edificio, alMundo, centroX, centroY, punto3 }) {
  const franjas = FRANJAS.length;
  for (let i = 0; i <= PUNTOS_ARO; i++) {
    const vuelta = i % PUNTOS_ARO,
      [esquinaX, esquinaZ, cuarto] = esquinas[Math.floor(vuelta / 14)],
      angulo = ((cuarto + (vuelta % 14) / 13) * Math.PI) / 2,
      coseno = Math.cos(angulo),
      seno = Math.sin(angulo);
    for (let franja = 0; franja < franjas; franja++) {
      const distancia = curva + FRANJAS[franja][0] * ancho,
        x = esquinaX + coseno * distancia,
        z = esquinaZ + seno * distancia;
      if (edificio) {
        punto3.set(x, 0.2, z).applyMatrix4(edificio.M);
        puntos.setXYZ(i * franjas + franja, punto3.x, 0.2, punto3.z);
      } else {
        const punto = alMundo(centroX + x / METROS, centroY + z / METROS);
        puntos.setXYZ(i * franjas + franja, punto[0], 0.2, punto[2]);
      }
    }
  }
  puntos.needsUpdate = true;
}

function escribeTexto(pincel, texto, x, y, fuente, color, borde) {
  pincel.font = fuente;
  pincel.lineWidth = 4.5;
  pincel.strokeStyle = borde;
  pincel.strokeText(texto, x, y);
  pincel.fillStyle = color;
  pincel.fillText(texto, x, y);
}

// el punto de la pantalla sobre quien paga o cobra
function ubicaCartel(cartel, gente, edificios, pueblo, enP) {
  if (typeof cartel.at === 'object') {
    const persona = gente.donde(cartel.at.id);
    return persona && enP(persona.x, persona.y + 1.95, persona.z);
  }
  const lugar = edificios.donde(pueblo.real(cartel.at === 'stock' ? 'super' : cartel.at));
  const sobreElLugar = lugar && [lugar.x, lugar.alto + 1.2, lugar.z];
  return sobreElLugar && enP(...sobreElLugar);
}

// los montos que se pagan, apilados si son de la misma persona o lugar
function dibujaCarteles(pincel, carteles, gente, edificios, pueblo, enP) {
  const pila = new Map();
  for (const cartel of carteles) {
    if (cartel.u < 0) continue;
    const enPantalla = ubicaCartel(cartel, gente, edificios, pueblo, enP);
    if (!enPantalla || enPantalla[0] < -40 || enPantalla[1] < -40) continue;
    const dueno = typeof cartel.at === 'object' ? 'p' + cartel.at.id : cartel.at,
      apilado = pila.get(dueno) || [0, 1e9],
      altura = Math.min(enPantalla[1] - 6 - cartel.u * 34, apilado[1] - 18);
    if (apilado[0] > 3) continue;
    pila.set(dueno, [apilado[0] + 1, altura]);
    pincel.globalAlpha = cartel.u > 0.75 ? (1 - cartel.u) * 4 : 1;
    const fuente = `800 ${cartel.at === 'stock' ? 13 : 15}px ${FUENTE_CARTEL}`;
    escribeTexto(pincel, cartel.t, enPantalla[0], altura, fuente, cartel.neg ? '#ffb1a3' : '#a9efc4', 'rgba(10,25,30,.8)');
  }
  pincel.globalAlpha = 1;
}

function dibujaFlecha(pincel, x, y) {
  pincel.beginPath();
  pincel.moveTo(x, y);
  pincel.lineTo(x - 10, y - 13);
  pincel.lineTo(x - 4, y - 13);
  pincel.lineTo(x - 4, y - 26);
  pincel.lineTo(x + 4, y - 26);
  pincel.lineTo(x + 4, y - 13);
  pincel.lineTo(x + 10, y - 13);
  pincel.closePath();
  pincel.lineWidth = 4;
  pincel.strokeStyle = '#ffffff';
  pincel.stroke();
  pincel.fillStyle = '#ff4d2e';
  pincel.fill();
}

// flecha que rebota sobre la persona elegida y, al lado, quién es y qué hace
function señalaPersona(pincel, vista, gente, edificios, enP, tiempo) {
  const id = +vista.sel.slice(1),
    andante = vista.walkers.find(o => o.id === id);
  if (!andante || andante.p.away) return;
  const afuera = gente.donde(id),
    donde = afuera || edificios.donde(gente.lugar(id));
  const enPantalla = donde && enP(donde.x, afuera ? donde.y + (donde.auto ? 1.9 : 2.05) : donde.alto + 1, donde.z);
  if (!enPantalla) return;
  const x = enPantalla[0],
    y = enPantalla[1] - 5 - (vista.still ? 0 : Math.abs(Math.sin(tiempo * 2.6)) * 6);
  dibujaFlecha(pincel, x, y);
  const dicho = window.Pueblo.dice ? window.Pueblo.dice(andante.p) : ['', ''];
  pincel.textAlign = 'left';
  escribeTexto(pincel, dicho[0], x + 18, y - 17, `800 15px ${FUENTE_CARTEL}`, '#ffffff', 'rgba(12,28,32,.85)');
  escribeTexto(pincel, dicho[1], x + 18, y - 1, `600 13px ${FUENTE_CARTEL}`, '#ffffff', 'rgba(12,28,32,.85)');
}

export function lazos(esc, pueblo, mapa, sobre) {
  const pincel = sobre.getContext('2d'),
    AROS = [creaAro(esc, '#ffffff'), creaAro(esc, '#ff5a3a')],
    punto3 = new T.Vector3();
  return {
    escala: 1,
    ins: 0,
    cuadro(segundos, vista, cam, gente, edificios, enP, tiempo, calidad) {
      const escala = this.escala;
      pincel.setTransform(escala, 0, 0, escala, 0, 0);
      pincel.clearRect(0, 0, sobre.width, sobre.height);
      pincel.lineJoin = pincel.lineCap = 'round';
      const lugares = { pueblo, mapa, edificios, punto3 };
      marcaLugar(AROS[0], vista.hover === vista.sel ? null : vista.hover, cam, lugares);
      marcaLugar(AROS[1], vista.sel, cam, lugares);
      pincel.textAlign = 'center';
      pincel.textBaseline = 'alphabetic';
      dibujaCarteles(pincel, vista.floats, gente, edificios, pueblo, enP);
      if (/^p\d+$/.test(vista.sel || '')) señalaPersona(pincel, vista, gente, edificios, enP, tiempo);
    }
  };
}
