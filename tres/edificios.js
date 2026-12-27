/* Economía Espejo · edificios del pueblo en 3D.
   edificio(id, b, o) arma un lugar de PLACES y devuelve sus piezas, una por material: { piezas: [{ geo, mat }], alto, puerta: [x, z] }.
   mat es el nombre de un material de materiales.js. Todo en metros, con el origen en el centro de la planta y el frente hacia +z
   (la iglesia mira a la plaza: su frente y su puerta dan a +x). Con o.vacia, la casa queda con todo cerrado y sin luces.
   Cada edificio se escribe una sola vez: con detalle 0, el mismo dibujo se queda solo con los volúmenes. */
import * as T from 'three';
import { azar, cartelUV } from './materiales.js';
export const METROS = 6;
const { PI, sin: seno, cos: coseno, abs, min, max, floor, round, hypot, sqrt } = Math;

// ───── color ─────
const LINEALES = new Map(),
  conversor = new T.Color();
const aLineal = color => {
  if (color === undefined) return [1, 1, 1];
  if (Array.isArray(color)) return color;
  let rgb = LINEALES.get(color);
  if (!rgb) {
    conversor.set(color);
    LINEALES.set(color, (rgb = [conversor.r, conversor.g, conversor.b]));
  }
  return rgb;
};
const tono = (color, factor) => aLineal(color).map(v => v * factor);
const natural = (color, saturacion = 0.55, claridad = 1) => {
  const clave = 'n' + color + saturacion + claridad;
  if (!LINEALES.has(clave)) {
    conversor.set(color);
    const hsl = {};
    conversor.getHSL(hsl, T.SRGBColorSpace);
    conversor.setHSL(hsl.h, hsl.s * saturacion, min(0.93, hsl.l * claridad), T.SRGBColorSpace);
    LINEALES.set(clave, [conversor.r, conversor.g, conversor.b]);
  }
  return LINEALES.get(clave);
}; // los colores del mapa 2D, menos saturados
const BLANCO = '#e6e2d8',
  HUESO = '#d9d2c2',
  GRIS = '#8d9092',
  OSCURO = '#33383b',
  HIERRO = '#2b2f31',
  PIEDRA = '#d8cdb8',
  TEJA = ['#a65b3f', '#94503a', '#b0694a', '#87493a', '#9d5f47'],
  BRONCE = '#8a6a3c';

// ───── contornos de abertura: de abajo a la izquierda, por arriba, hasta abajo a la derecha ─────
const contorno = (ancho, alto, arco, cantidad = 6) => {
  const medio = ancho / 2,
    puntos = [[-medio, 0]];
  if (!arco) {
    puntos.push([-medio, alto], [medio, alto]);
  } else if (arco === 'medio') {
    for (let i = 0; i <= cantidad; i++)
      puntos.push([-medio * coseno((PI * i) / cantidad), alto - medio + medio * seno((PI * i) / cantidad)]);
  } else if (arco === 'ojiva') {
    const arranque = alto - ancho * 0.866,
      mitad = cantidad / 2;
    for (let i = 0; i <= mitad; i++)
      puntos.push([medio - ancho * coseno(((PI / 3) * i) / mitad), arranque + ancho * seno(((PI / 3) * i) / mitad)]);
    for (let i = mitad - 1; i >= 0; i--)
      puntos.push([-medio + ancho * coseno(((PI / 3) * i) / mitad), arranque + ancho * seno(((PI / 3) * i) / mitad)]);
  } else {
    const flecha = ancho * 0.16;
    for (let i = 0; i <= cantidad; i++) {
      const lado = -1 + (2 * i) / cantidad;
      puntos.push([medio * lado, alto - flecha * lado * lado]);
    }
  }
  puntos.push([medio, 0]);
  return puntos;
};

// ───── taller: junta caras por material ─────
class Taller {
  constructor(detalle, semilla) {
    this.d = detalle;
    this.R = azar(semilla);
    this.B = {};
    this.M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    this.alto = 0;
    this.puerta = null;
    this.du = floor(this.R() * 30) * 0.2;
    this.oscuras = false;
  }
  entre(desde, hasta) {
    return desde + (hasta - desde) * this.R();
  }
  uno(lista) {
    return lista[floor(this.R() * lista.length)];
  }
  en(x, y, z, giroY, dibuja, giroX = 0, giroZ = 0) {
    // dibuja fn en un marco corrido y girado
    const anterior = this.M,
      cosY = coseno(giroY),
      senY = seno(giroY),
      cosX = coseno(giroX),
      senX = seno(giroX),
      cosZ = coseno(giroZ),
      senZ = seno(giroZ),
      propio = [
        cosY * cosZ + senY * senX * senZ,
        -cosY * senZ + senY * senX * cosZ,
        senY * cosX,
        x,
        cosX * senZ,
        cosX * cosZ,
        -senX,
        y,
        -senY * cosZ + cosY * senX * senZ,
        senY * senZ + cosY * senX * cosZ,
        cosY * cosX,
        z
      ],
      junto = [];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++)
        junto.push(
          anterior[i * 4] * propio[j] +
            anterior[i * 4 + 1] * propio[4 + j] +
            anterior[i * 4 + 2] * propio[8 + j] +
            (j === 3 ? anterior[i * 4 + 3] : 0)
        );
    this.M = junto;
    dibuja();
    this.M = anterior;
  }
  lado(cara, ancho, fondo, dibuja, y = 0, x = 0, z = 0) {
    const [correX, correZ, angulo] = {
      s: [0, fondo / 2, 0],
      e: [ancho / 2, 0, PI / 2],
      n: [0, -fondo / 2, PI],
      o: [-ancho / 2, 0, -PI / 2]
    }[cara];
    this.en(x + correX, y, z + correZ, angulo, dibuja);
  } // marco apoyado en una pared: x a la derecha mirándola de afuera, z hacia afuera
  bolsa(nombre) {
    return this.B[nombre] || (this.B[nombre] = { p: [], n: [], u: [], c: [], i: [], l: [], h: [] });
  }
  vert(bolsa, punto, normal, texturaU, texturaV, color, luz = 1) {
    const matriz = this.M,
      y = matriz[4] * punto[0] + matriz[5] * punto[1] + matriz[6] * punto[2] + matriz[7];
    bolsa.p.push(
      matriz[0] * punto[0] + matriz[1] * punto[1] + matriz[2] * punto[2] + matriz[3],
      y,
      matriz[8] * punto[0] + matriz[9] * punto[1] + matriz[10] * punto[2] + matriz[11]
    );
    if (y > this.alto) this.alto = y;
    bolsa.n.push(
      matriz[0] * normal[0] + matriz[1] * normal[1] + matriz[2] * normal[2],
      matriz[4] * normal[0] + matriz[5] * normal[1] + matriz[6] * normal[2],
      matriz[8] * normal[0] + matriz[9] * normal[1] + matriz[10] * normal[2]
    );
    bolsa.u.push(texturaU, texturaV);
    bolsa.c.push(color[0] * luz, color[1] * luz, color[2] * luz);
    return bolsa.p.length / 3 - 1;
  }
  poli(nombre, puntos, opciones = {}) {
    // cara plana y convexa, en sentido antihorario vista de afuera. El uv sale solo: u a lo largo, v hacia arriba, en metros
    const bolsa = this.bolsa(nombre),
      color = aLineal(opciones.col);
    let normal = opciones.n;
    if (!normal) {
      let x = 0,
        y = 0,
        z = 0;
      for (let i = 0; i < puntos.length; i++) {
        const punto = puntos[i],
          otro = puntos[(i + 1) % puntos.length];
        x += (punto[1] - otro[1]) * (punto[2] + otro[2]);
        y += (punto[2] - otro[2]) * (punto[0] + otro[0]);
        z += (punto[0] - otro[0]) * (punto[1] + otro[1]);
      }
      const largo = hypot(x, y, z);
      if (largo < 1e-7) return;
      normal = [x / largo, y / largo, z / largo];
    }
    let haciaX = normal[2],
      haciaZ = -normal[0];
    const largo = hypot(haciaX, haciaZ);
    let calculaUV;
    if (largo < 0.02) calculaUV = punto => [punto[0], -punto[2] * (normal[1] > 0 ? 1 : -1)];
    else {
      haciaX /= largo;
      haciaZ /= largo;
      const arribaX = normal[1] * haciaZ,
        arribaY = normal[2] * haciaX - normal[0] * haciaZ,
        arribaZ = -normal[1] * haciaX;
      calculaUV = punto => [punto[0] * haciaX + punto[2] * haciaZ, punto[0] * arribaX + punto[1] * arribaY + punto[2] * arribaZ];
    }
    const primero = bolsa.p.length / 3;
    puntos.forEach((punto, i) => {
      let [texturaU, texturaV] = opciones.uv ? opciones.uv[i] : calculaUV(punto);
      if (!opciones.uv) {
        if (opciones.giro) [texturaU, texturaV] = [texturaV, texturaU];
        texturaU += this.du;
      }
      this.vert(
        bolsa,
        punto,
        normal,
        texturaU,
        texturaV,
        color,
        opciones.f === undefined ? 1 : opciones.f.length ? opciones.f[i] : opciones.f
      );
      if (nombre === 'vidrio') {
        bolsa.l.push(opciones.luz);
        bolsa.h.push(...opciones.hoja);
      }
    });
    for (let i = 1; i + 1 < puntos.length; i++) bolsa.i.push(primero, primero + i, primero + i + 1);
  }
  caja(nombre, x, y, z, ancho, alto, fondo, opciones = {}) {
    // apoyada en y, centrada en x, z. sin: caras que no se ven (s n e o t); piso: 1 dibuja la de abajo
    if (!this.d && !opciones.fijo) {
      const medidas = [ancho, alto, fondo].sort((a, b) => b - a);
      if (medidas[0] * medidas[1] < 1.3 || medidas[1] < 0.28) return;
    }
    const medioX = ancho / 2,
      medioZ = fondo / 2,
      techo = y + alto,
      ocultas = opciones.sin || '',
      veteada = nombre === 'madera' || opciones.veta,
      vetaX = veteada && ancho >= alto && ancho >= fondo,
      vetaZ = veteada && !vetaX && fondo >= alto,
      base = { col: opciones.col, f: opciones.f },
      conGiro = girada => ({ ...base, giro: opciones.giro ? !girada : girada });
    if (!ocultas.includes('s'))
      this.poli(
        nombre,
        [
          [x - medioX, y, z + medioZ],
          [x + medioX, y, z + medioZ],
          [x + medioX, techo, z + medioZ],
          [x - medioX, techo, z + medioZ]
        ],
        conGiro(vetaX)
      );
    if (!ocultas.includes('n'))
      this.poli(
        nombre,
        [
          [x + medioX, y, z - medioZ],
          [x - medioX, y, z - medioZ],
          [x - medioX, techo, z - medioZ],
          [x + medioX, techo, z - medioZ]
        ],
        conGiro(vetaX)
      );
    if (!ocultas.includes('e'))
      this.poli(
        nombre,
        [
          [x + medioX, y, z + medioZ],
          [x + medioX, y, z - medioZ],
          [x + medioX, techo, z - medioZ],
          [x + medioX, techo, z + medioZ]
        ],
        conGiro(vetaZ)
      );
    if (!ocultas.includes('o'))
      this.poli(
        nombre,
        [
          [x - medioX, y, z - medioZ],
          [x - medioX, y, z + medioZ],
          [x - medioX, techo, z + medioZ],
          [x - medioX, techo, z - medioZ]
        ],
        conGiro(vetaZ)
      );
    if (!ocultas.includes('t'))
      this.poli(
        nombre,
        [
          [x - medioX, techo, z + medioZ],
          [x + medioX, techo, z + medioZ],
          [x + medioX, techo, z - medioZ],
          [x - medioX, techo, z - medioZ]
        ],
        conGiro(vetaX)
      );
    if (opciones.piso && this.d)
      this.poli(
        nombre,
        [
          [x - medioX, y, z - medioZ],
          [x + medioX, y, z - medioZ],
          [x + medioX, y, z + medioZ],
          [x - medioX, y, z + medioZ]
        ],
        { ...conGiro(vetaX), f: 0.6 }
      );
  }
  agregaTiraDelTorno({
    x,
    y,
    z,
    gajos,
    opciones,
    bolsa,
    color,
    desdeAng,
    hastaAng,
    recorrido,
    j,
    radio0,
    altura0,
    radio1,
    altura1,
    largo,
    primero,
    normal0,
    normal1
  }) {
    for (let i = 0; i <= gajos; i++) {
      const angulo = desdeAng + ((hastaAng - desdeAng) * i) / gajos,
        seno1 = seno(angulo),
        coseno1 = coseno(angulo),
        aLoLargo = opciones.giro ? 0 : (angulo - desdeAng) * max(radio0, radio1, 0.05);
      for (const [radio, altura, normalP, alturaUV, luz] of [
        [radio0, altura0, normal0, recorrido, opciones.f ? opciones.f[j] : 1],
        [radio1, altura1, normal1, recorrido + largo, opciones.f ? opciones.f[j + 1] : 1]
      ]) {
        const coordenadas = opciones.giro ? [alturaUV, (angulo - desdeAng) * max(radio0, radio1)] : [aLoLargo, alturaUV];
        this.vert(
          bolsa,
          [x + seno1 * radio, y + altura, z + coseno1 * radio],
          [seno1 * normalP[0], normalP[1], coseno1 * normalP[0]],
          coordenadas[0],
          coordenadas[1],
          color,
          luz
        );
      }
    }
    for (let i = 0; i < gajos; i++) {
      const base = primero + i * 2;
      if (radio0 > 1e-4) bolsa.i.push(base, base + 2, base + 3);
      if (radio1 > 1e-4) bolsa.i.push(base, base + 3, base + 1);
    }
  }

  torno(nombre, x, y, z, perfil, gajos = 12, opciones = {}) {
    // perfil [radio, altura] girado alrededor de un eje vertical; de abajo hacia arriba
    if (!this.d) {
      const radio = max(...perfil.map(p => p[0])),
        alto = abs(perfil[perfil.length - 1][1] - perfil[0][1]);
      if (radio * alto < 0.5 && !opciones.fijo) return;
      gajos = max(6, round(gajos * 0.45));
      if (perfil.length > 4) {
        const paso = opciones.fijo && (opciones.suave || opciones.perfil) ? max(1, floor((perfil.length - 1) / 5)) : 3;
        perfil = perfil.filter((_, i) => i % paso === 0 || i === perfil.length - 1);
      }
    }
    const bolsa = this.bolsa(nombre),
      color = aLineal(opciones.col),
      desdeAng = opciones.a0 || 0,
      hastaAng = opciones.a1 === undefined ? 2 * PI : opciones.a1;
    let recorrido = 0;
    for (let j = 0; j + 1 < perfil.length; j++) {
      const [radio0, altura0] = perfil[j],
        [radio1, altura1] = perfil[j + 1],
        largo = hypot(radio1 - radio0, altura1 - altura0);
      if (largo < 1e-6) continue;
      const normalR = (altura1 - altura0) / largo,
        normalY = (radio0 - radio1) / largo,
        primero = bolsa.p.length / 3;
      const normalEn = punto => {
          if (!opciones.suave) return [normalR, normalY];
          const A = perfil[max(0, punto - 1)],
            B = perfil[min(perfil.length - 1, punto + 1)],
            largo = hypot(B[0] - A[0], B[1] - A[1]) || 1;
          return [(B[1] - A[1]) / largo, (A[0] - B[0]) / largo];
        },
        normal0 = normalEn(j),
        normal1 = normalEn(j + 1);
      this.agregaTiraDelTorno({
        x,
        y,
        z,
        gajos,
        opciones,
        bolsa,
        color,
        desdeAng,
        hastaAng,
        recorrido,
        j,
        radio0,
        altura0,
        radio1,
        altura1,
        largo,
        primero,
        normal0,
        normal1
      });
      recorrido += largo;
    }
  }
  cil(nombre, x, y, z, radio, alto, gajos = 10, opciones = {}) {
    const radioArriba = opciones.r1 === undefined ? radio : opciones.r1;
    this.torno(
      nombre,
      x,
      y,
      z,
      opciones.tapa === 0
        ? [
            [radio, 0],
            [radioArriba, alto]
          ]
        : [
            [radio, 0],
            [radioArriba, alto],
            [0, alto]
          ],
      gajos,
      opciones
    );
  }
  tubo(nombre, puntos, radio, gajos = 6, opciones = {}) {
    // caño que pasa por varios puntos
    if (!this.d) {
      if (radio < 0.12) return;
      gajos = 5;
    }
    const bolsa = this.bolsa(nombre),
      color = aLineal(opciones.col);
    for (let j = 0; j + 1 < puntos.length; j++) {
      const A = puntos[j],
        B = puntos[j + 1],
        rumbo = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
        largo = hypot(...rumbo);
      if (largo < 1e-5) continue;
      rumbo[0] /= largo;
      rumbo[1] /= largo;
      rumbo[2] /= largo;
      const ayuda = abs(rumbo[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let costado = [
        rumbo[1] * ayuda[2] - rumbo[2] * ayuda[1],
        rumbo[2] * ayuda[0] - rumbo[0] * ayuda[2],
        rumbo[0] * ayuda[1] - rumbo[1] * ayuda[0]
      ];
      const largoCostado = hypot(...costado);
      costado = costado.map(v => v / largoCostado);
      const otroCostado = [
          rumbo[1] * costado[2] - rumbo[2] * costado[1],
          rumbo[2] * costado[0] - rumbo[0] * costado[2],
          rumbo[0] * costado[1] - rumbo[1] * costado[0]
        ],
        primero = bolsa.p.length / 3,
        x = j ? radio * 0.4 : 0;
      for (let i = 0; i <= gajos; i++) {
        const angulo = (2 * PI * i) / gajos,
          seno1 = seno(angulo),
          coseno1 = coseno(angulo),
          normal = [
            costado[0] * coseno1 + otroCostado[0] * seno1,
            costado[1] * coseno1 + otroCostado[1] * seno1,
            costado[2] * coseno1 + otroCostado[2] * seno1
          ];
        this.vert(
          bolsa,
          [A[0] + normal[0] * radio - rumbo[0] * x, A[1] + normal[1] * radio - rumbo[1] * x, A[2] + normal[2] * radio - rumbo[2] * x],
          normal,
          angulo * radio,
          0,
          color
        );
        this.vert(
          bolsa,
          [B[0] + normal[0] * radio, B[1] + normal[1] * radio, B[2] + normal[2] * radio],
          normal,
          angulo * radio,
          largo,
          color
        );
      }
      for (let i = 0; i < gajos; i++) {
        const base = primero + i * 2;
        bolsa.i.push(base, base + 2, base + 3, base, base + 3, base + 1);
      }
    }
  }
  viga(nombre, A, B, ancho, alto, opciones = {}) {
    // barra de sección rectangular entre dos puntos
    const rumbo = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      largo = hypot(...rumbo);
    if (!this.d && !opciones.fijo && largo * max(ancho, alto) < 1.2) return;
    const giroY = Math.atan2(rumbo[0], rumbo[2]),
      giroX = -Math.asin(rumbo[1] / largo),
      color = opciones.col,
      medioAncho = ancho / 2,
      medioAlto = alto / 2,
      veta = { col: color, giro: 1 };
    this.en(
      A[0],
      A[1],
      A[2],
      giroY,
      () => {
        this.poli(
          nombre,
          [
            [medioAncho, -medioAlto, 0],
            [medioAncho, -medioAlto, largo],
            [medioAncho, medioAlto, largo],
            [medioAncho, medioAlto, 0]
          ].reverse(),
          veta
        );
        this.poli(
          nombre,
          [
            [-medioAncho, -medioAlto, 0],
            [-medioAncho, -medioAlto, largo],
            [-medioAncho, medioAlto, largo],
            [-medioAncho, medioAlto, 0]
          ],
          veta
        );
        this.poli(
          nombre,
          [
            [-medioAncho, medioAlto, 0],
            [-medioAncho, medioAlto, largo],
            [medioAncho, medioAlto, largo],
            [medioAncho, medioAlto, 0]
          ],
          { col: color }
        );
        this.poli(
          nombre,
          [
            [medioAncho, -medioAlto, 0],
            [medioAncho, -medioAlto, largo],
            [-medioAncho, -medioAlto, largo],
            [-medioAncho, -medioAlto, 0]
          ],
          { col: color }
        );
        if (opciones.puntas) {
          this.poli(
            nombre,
            [
              [-medioAncho, -medioAlto, largo],
              [medioAncho, -medioAlto, largo],
              [medioAncho, medioAlto, largo],
              [-medioAncho, medioAlto, largo]
            ],
            veta
          );
          this.poli(
            nombre,
            [
              [medioAncho, -medioAlto, 0],
              [-medioAncho, -medioAlto, 0],
              [-medioAncho, medioAlto, 0],
              [medioAncho, medioAlto, 0]
            ],
            veta
          );
        }
      },
      giroX
    );
  }
  cornisa(ancho, fondo, y, perfil, opciones = {}) {
    // moldura que da la vuelta al edificio. Perfil [sale, sube], de abajo hacia arriba
    const x = opciones.x || 0,
      z = opciones.z || 0,
      nombre = opciones.mat || 'liso',
      pintura = { col: opciones.col || BLANCO };
    if (!this.d) {
      const sale = max(...perfil.map(p => p[0])),
        desdeY = perfil[0][1],
        hastaY = perfil[perfil.length - 1][1];
      perfil = [
        [sale, desdeY],
        [sale, hastaY],
        [0, hastaY]
      ];
    }
    for (let j = 0; j + 1 < perfil.length; j++) {
      const [sale0, sube0] = perfil[j],
        [sale1, sube1] = perfil[j + 1],
        A = ancho / 2 + sale0,
        B = ancho / 2 + sale1,
        fondo0 = fondo / 2 + sale0,
        fondo1 = fondo / 2 + sale1,
        alto0 = y + sube0,
        alto1 = y + sube1,
        pinta = { ...pintura, f: sale1 > sale0 && sube1 - sube0 < 0.02 ? 0.6 : 1 };
      if (opciones.lados === undefined || opciones.lados.includes('s'))
        this.poli(
          nombre,
          [
            [x - A, alto0, z + fondo0],
            [x + A, alto0, z + fondo0],
            [x + B, alto1, z + fondo1],
            [x - B, alto1, z + fondo1]
          ],
          pinta
        );
      if (opciones.lados === undefined || opciones.lados.includes('e'))
        this.poli(
          nombre,
          [
            [x + A, alto0, z + fondo0],
            [x + A, alto0, z - fondo0],
            [x + B, alto1, z - fondo1],
            [x + B, alto1, z + fondo1]
          ],
          pinta
        );
      if (opciones.lados === undefined || opciones.lados.includes('n'))
        this.poli(
          nombre,
          [
            [x + A, alto0, z - fondo0],
            [x - A, alto0, z - fondo0],
            [x - B, alto1, z - fondo1],
            [x + B, alto1, z - fondo1]
          ],
          pinta
        );
      if (opciones.lados === undefined || opciones.lados.includes('o'))
        this.poli(
          nombre,
          [
            [x - A, alto0, z - fondo0],
            [x - A, alto0, z + fondo0],
            [x - B, alto1, z + fondo1],
            [x - B, alto1, z - fondo1]
          ],
          pinta
        );
    }
  }
  banda(nombre, A, B, atras, adelante, opciones = {}) {
    // aro entre dos contornos con los mismos puntos: A el de afuera, B el de adentro
    const pintura = { col: opciones.col };
    for (let i = 0; i + 1 < A.length; i++) {
      const fuera0 = A[i],
        fuera1 = A[i + 1],
        dentro0 = B[i],
        dentro1 = B[i + 1];
      this.poli(
        nombre,
        [
          [dentro0[0], dentro0[1], adelante],
          [dentro1[0], dentro1[1], adelante],
          [fuera1[0], fuera1[1], adelante],
          [fuera0[0], fuera0[1], adelante]
        ],
        pintura
      );
      if (atras < adelante) {
        if (opciones.dentro !== 0)
          this.poli(
            nombre,
            [
              [dentro0[0], dentro0[1], adelante],
              [dentro0[0], dentro0[1], atras],
              [dentro1[0], dentro1[1], atras],
              [dentro1[0], dentro1[1], adelante]
            ],
            { ...pintura, f: 0.85 }
          );
        if (opciones.fuera)
          this.poli(
            nombre,
            [
              [fuera0[0], fuera0[1], atras],
              [fuera0[0], fuera0[1], adelante],
              [fuera1[0], fuera1[1], adelante],
              [fuera1[0], fuera1[1], atras]
            ],
            pintura
          );
      }
    }
  }
  paredEnPanos({ huecos, opciones, nombre, col, base, zocalo, cortesX, cortesY, sombraEn }) {
    for (let j = 0; j + 1 < cortesY.length; j++) {
      const abajo = cortesY[j],
        arriba = cortesY[j + 1],
        medioY = (abajo + arriba) / 2,
        z = zocalo && medioY < base + zocalo.h,
        nombreMat = (z && zocalo.mat) || nombre,
        pintura = (z && zocalo.col) || col,
        luzAbajo = sombraEn(abajo),
        luzArriba = sombraEn(arriba);
      for (let i = 0; i + 1 < cortesX.length; i++) {
        const izq = cortesX[i],
          der = cortesX[i + 1],
          medioX = (izq + der) / 2;
        if (huecos.some(u => abs(medioX - u.x) < u.w / 2 && medioY > u.y && medioY < u.y + u.h)) continue;
        this.poli(
          nombreMat,
          [
            [izq, abajo, 0],
            [der, abajo, 0],
            [der, arriba, 0],
            [izq, arriba, 0]
          ],
          { col: pintura, f: [luzAbajo, luzAbajo, luzArriba, luzArriba], giro: opciones.giro }
        );
      }
    }
  }

  vanosDelMuro({ huecos, opciones, nombre, col, base }) {
    for (const hueco of huecos) {
      const borde = contorno(hueco.w, hueco.h, hueco.arco, hueco.n).map(p => [p[0] + hueco.x, p[1] + hueco.y]),
        hondo = hueco.prof === undefined ? 0.17 : hueco.prof,
        dintel = hueco.y + hueco.h;
      if (hueco.arco)
        for (let i = 1; i + 2 < borde.length; i++) {
          const punto = borde[i],
            proximo = borde[i + 1];
          if (proximo[0] - punto[0] > 1e-4)
            this.poli(
              nombre,
              [
                [punto[0], punto[1], 0],
                [proximo[0], proximo[1], 0],
                [proximo[0], dintel, 0],
                [punto[0], dintel, 0]
              ],
              { col, giro: opciones.giro }
            );
        }
      borde.push(borde[0]);
      for (let i = 0; i + 1 < borde.length; i++) {
        const punto = borde[i],
          proximo = borde[i + 1];
        if (i === borde.length - 2 && hueco.y <= base + 0.02) continue;
        this.poli(
          hueco.jamba || nombre,
          [
            [punto[0], punto[1], 0],
            [punto[0], punto[1], -hondo],
            [proximo[0], proximo[1], -hondo],
            [proximo[0], proximo[1], 0]
          ],
          { col: hueco.cjamba || col, f: [0.95, 0.6, 0.6, 0.95] }
        );
      }
    }
  }

  muro(ancho, alto, huecos, opciones = {}) {
    // pared en el marco de su cara, con aberturas de verdad: huecos = [{ x, y, w, h, arco, prof }]
    const nombre = opciones.mat || 'revoque',
      col = opciones.col || BLANCO,
      base = opciones.y0 || 0,
      zocalo = opciones.zoc,
      pie = opciones.pie === undefined ? 0.8 : opciones.pie,
      tope = opciones.tope === undefined ? 0.8 : opciones.tope,
      corrido = opciones.x || 0;
    if (!this.d) {
      const pone = (desdeY, hastaY, nombreMat, pintura) =>
        this.poli(
          nombreMat,
          [
            [corrido - ancho / 2, desdeY, 0],
            [corrido + ancho / 2, desdeY, 0],
            [corrido + ancho / 2, hastaY, 0],
            [corrido - ancho / 2, hastaY, 0]
          ],
          { col: pintura, giro: opciones.giro }
        );
      if (zocalo && zocalo.h > 0.8) {
        pone(base, base + zocalo.h, zocalo.mat || nombre, zocalo.col || col);
        pone(base + zocalo.h, base + alto, nombre, col);
      } else pone(base, base + alto, nombre, col);
      return;
    }
    const uni = lista => lista.sort((a, b) => a - b).filter((v, i, q) => !i || v - q[i - 1] > 0.004),
      cortesX = uni([corrido - ancho / 2, corrido + ancho / 2, ...huecos.flatMap(q => [q.x - q.w / 2, q.x + q.w / 2])]).filter(
        v => v >= corrido - ancho / 2 - 0.001 && v <= corrido + ancho / 2 + 0.001
      ),
      cortesY = uni([
        base,
        base + alto,
        ...(pie < 1 ? [base + 0.3] : []),
        ...(tope < 1 && alto > 1.4 ? [base + alto - 0.4] : []),
        ...(zocalo ? [base + zocalo.h] : []),
        ...huecos.flatMap(q => [q.y, q.y + q.h])
      ]).filter(v => v >= base - 0.001 && v <= base + alto + 0.001);
    const sombraEn = y =>
      min(1, pie + (1 - pie) * min(1, (y - base) / 0.3), alto > 1.4 ? tope + (1 - tope) * min(1, (base + alto - y) / 0.4) : 1);
    this.paredEnPanos({ huecos, opciones, nombre, col, base, zocalo, cortesX, cortesY, sombraEn });
    this.vanosDelMuro({ huecos, opciones, nombre, col, base });
  }
  cristal(x, y, ancho, alto, z, opciones = {}) {
    const borde = contorno(ancho, alto, opciones.arco, opciones.n).reverse(),
      tipo = this.oscuras && !(opciones.tipo > 0) ? 4 : opciones.tipo || 0;
    this.poli(
      opciones.mat || 'vidrio',
      borde.map(p => [p[0] + x, p[1] + y, z]),
      {
        uv: borde.map(p => [p[0] + ancho / 2, p[1]]),
        luz: opciones.luz === undefined ? this.R() : opciones.luz,
        hoja: [ancho, alto, tipo + (this.d ? 0 : 10), this.R()],
        col: opciones.cv
      }
    );
  }
  guardaYDintelDeVentana({ vano, x, y, ancho, alto, corre }) {
    if (vano.guarda) {
      const ancha = vano.eg || 0.12;
      this.banda(
        vano.gmat || 'liso',
        corre(contorno(ancho + 2 * ancha, alto + ancha, vano.arco, vano.n)),
        corre(contorno(ancho, alto, vano.arco, vano.n)),
        0,
        0.045,
        { col: vano.guarda, fuera: 1, dentro: 0 }
      );
      if (vano.clave) this.caja(vano.gmat || 'liso', x, y + alto - 0.05, 0.05, 0.2, ancha + 0.16, 0.09, { col: vano.guarda, sin: 'n' });
    }
    if (vano.dintel) {
      this.caja('liso', x, y + alto + 0.16, 0.07, ancho + 0.5, 0.07, 0.2, { col: vano.dintel, sin: 'n', piso: 1 });
      this.caja('liso', x, y + alto + 0.08, 0.04, ancho + 0.34, 0.08, 0.1, { col: vano.dintel, sin: 'nt' });
    }
  }

  postigosYRejaDeVentana({ vano, x, y, ancho, alto }) {
    if (vano.postigos)
      for (const lado of [-1, 1]) {
        const corrido = ancho / 2 + ancho / 4 + 0.03;
        this.caja('madera', x + lado * corrido, y - 0.02, 0.035, ancho / 2, alto + 0.04, 0.045, { col: vano.postigos, sin: 'n' });
        for (const parte of [0.8])
          this.caja('madera', x + lado * corrido, y + alto * parte, 0.068, ancho / 2 - 0.05, 0.08, 0.025, {
            col: tono(vano.postigos, 0.85),
            sin: 'n'
          });
      }
    if (vano.reja) {
      const barrotes = max(3, round(ancho / 0.16));
      for (let i = 0; i <= barrotes; i++)
        this.tubo(
          'metal',
          [
            [x - ancho / 2 + (ancho * i) / barrotes, y - 0.02, 0.05],
            [x - ancho / 2 + (ancho * i) / barrotes, y + alto + 0.02, 0.05]
          ],
          0.011,
          3,
          { col: vano.reja }
        );
      for (const parte of [0.06, 0.5, 0.94])
        this.caja('metal', x, y + alto * parte, 0.05, ancho + 0.06, 0.03, 0.012, { col: vano.reja, sin: 'eon' });
    }
  }

  ventana(vano) {
    // marco, hojas, vidrio, alféizar y lo que lleve: guarda, postigos, reja, cantero
    const { x, y, w: ancho, h: alto } = vano,
      hondo = vano.prof === undefined ? 0.17 : vano.prof,
      colorMarco = vano.marco || BLANCO,
      matMarco = vano.mmat || 'liso';
    if (!this.d) return this.cristal(x, y, ancho, alto, 0.035, { ...vano, n: 4 });
    const grosor = vano.g || 0.055,
      z = -hondo + 0.07,
      corre = puntos => puntos.map(p => [p[0] + x, p[1] + y]);
    this.cristal(x, y, ancho, alto, -hondo + 0.025, vano);
    if (!vano.sinMarco)
      this.banda(
        matMarco,
        corre([...contorno(ancho, alto, vano.arco, vano.n), [-ancho / 2, 0]]),
        corre([
          ...contorno(ancho - 2 * grosor, alto - 2 * grosor, vano.arco, vano.n).map(p => [p[0], p[1] + grosor]),
          [-ancho / 2 + grosor, grosor]
        ]),
        vano.arco ? z : z - 0.05,
        z,
        { col: colorMarco }
      );
    const hojas = vano.hojas === undefined ? (ancho > 0.75 ? max(2, round(ancho / 0.85)) : 1) : vano.hojas;
    for (let i = 1; i < hojas; i++) {
      const centro = x - ancho / 2 + (ancho * i) / hojas,
        grosorMedio = vano.gm || 0.045,
        tope = vano.arco
          ? y +
            alto -
            (vano.arco === 'ojiva'
              ? ancho * 0.866 * abs((2 * i) / hojas - 1)
              : ancho * 0.5 * (1 - sqrt(max(0, 1 - ((2 * i) / hojas - 1) ** 2)))) -
            grosor
          : y + alto - grosor;
      this.caja(matMarco, centro, y + grosor, z - 0.03, grosorMedio, tope - y - grosor, 0.05, { col: colorMarco, sin: 'nt' });
    }
    for (const parte of vano.trav || [])
      this.caja(matMarco, x, y + alto * parte - 0.022, z - 0.032, ancho - 2 * grosor, 0.045, 0.045, { col: colorMarco, sin: 'neo' });
    if (vano.alf !== 0)
      this.caja(vano.amat || 'liso', x, y - 0.06, 0.02 - hondo / 2, ancho + 0.16, 0.06, hondo + 0.14, {
        col: vano.alf || HUESO,
        sin: 'n',
        piso: 1
      });
    this.guardaYDintelDeVentana({ vano, x, y, ancho, alto, corre });
    this.postigosYRejaDeVentana({ vano, x, y, ancho, alto });
    if (vano.cantero) {
      this.caja('madera', x, y - 0.3, 0.2, ancho * 0.95, 0.2, 0.24, { col: '#7a5236', piso: 1 });
      this.mata(x, y - 0.12, 0.2, ancho * 0.42, 0.34, this.uno(['#b4584c', '#c99a3e', '#a85a7c', '#5f7f43']), 5, 0.13);
    }
  }
  hojaDeVidrio({ puerta, x, y, z, W, altoHoja }) {
    this.cristal(x, y, W, altoHoja, z - 0.03, {
      tipo: puerta.piso === undefined ? 1 : puerta.piso,
      arco: puerta.arco,
      n: puerta.n,
      luz: puerta.luz
    });
    const paneles = puerta.hojas || 2;
    for (let i = 0; i <= paneles; i++)
      this.caja('metal', x - W / 2 + (W * i) / paneles, y, z, 0.06, puerta.arco ? altoHoja - W * 0.3 : altoHoja, 0.05, {
        col: puerta.marco || OSCURO,
        sin: 'nt'
      });
    for (const parte of [0, 0.02, puerta.arco ? 0.7 : 0.97])
      this.caja('metal', x, y + altoHoja * parte, z, W, parte ? 0.06 : 0.12, 0.045, { col: puerta.marco || OSCURO, sin: 'neo' });
    for (const lado of paneles > 1 ? [-1, 1] : [1])
      this.tubo(
        'metal',
        [
          [x + lado * 0.1, y + 0.9, z + 0.08],
          [x + lado * 0.1, y + 1.45, z + 0.08]
        ],
        0.016,
        5,
        { col: '#b9bcbc' }
      );
  }

  hojaDePorton({ puerta, x, y, col, z, nombre, W, altoHoja }) {
    this.poli(
      nombre,
      [
        [x - W / 2, y, z],
        [x + W / 2, y, z],
        [x + W / 2, y + altoHoja, z],
        [x - W / 2, y + altoHoja, z]
      ],
      { col, giro: puerta.giro === undefined ? 1 : puerta.giro }
    );
    const filas = puerta.filas || 5,
      columnas = puerta.cols || 1,
      pintura = tono(col, 0.94);
    for (let i = 0; i < filas; i++)
      for (let j = 0; j < columnas; j++)
        this.tablero(
          nombre,
          x - W / 2 + (W * (j + 0.5)) / columnas,
          y + (altoHoja * i) / filas + 0.05,
          W / columnas - 0.12,
          altoHoja / filas - 0.1,
          z,
          pintura,
          0.02
        );
    this.caja('metal', x, y + altoHoja * 0.42, z + 0.03, 0.16, 0.03, 0.03, { col: '#a9acad' });
  }

  cortinaDeEnrollar({ x, y, col, z, W, altoHoja }) {
    this.poli(
      'chapa',
      [
        [x - W / 2, y, z],
        [x + W / 2, y, z],
        [x + W / 2, y + altoHoja, z],
        [x - W / 2, y + altoHoja, z]
      ],
      { col, giro: 1 }
    );
    this.caja('metal', x, y, z + 0.02, W, 0.1, 0.05, { col: tono(col, 0.7), sin: 'neo' });
  }

  marcoDePuerta({ puerta, ancho, alto, hondo, z, corre, grosor }) {
    this.banda(
      puerta.mm || 'liso',
      corre(contorno(ancho, alto, puerta.arco, puerta.n)),
      corre(contorno(ancho - 2 * grosor, alto - grosor, puerta.arco, puerta.n)),
      -hondo,
      z + 0.04,
      { col: puerta.marco || BLANCO }
    );
  }

  hoja(puerta) {
    // puerta con su marco: tablero, chapa, vidrio, portón de cochera o cortina de enrollar
    const { x, w: ancho, h: alto } = puerta,
      y = puerta.y || 0,
      hondo = puerta.prof === undefined ? 0.17 : puerta.prof,
      col = puerta.col || '#5d4230',
      z = -hondo + 0.05,
      nombre = puerta.mat || 'madera',
      tipo = puerta.tipo || 'tablero';
    if (!this.d) {
      if (tipo === 'vidrio') return this.cristal(x, y, ancho, alto, 0.035, { tipo: puerta.piso || 1, arco: puerta.arco, n: 4 });
      return this.poli(
        nombre === 'chapa' ? 'metal' : nombre,
        contorno(ancho, alto, puerta.arco, 4)
          .reverse()
          .map(p => [p[0] + x, p[1] + y, 0.03]),
        { col }
      );
    }
    const corre = puntos => puntos.map(p => [p[0] + x, p[1] + y]),
      grosor = puerta.gp || 0.07;
    this.marcoDePuerta({ puerta, ancho, alto, hondo, z, corre, grosor });
    const W = ancho - 2 * grosor,
      altoHoja = alto - grosor;
    if (tipo === 'vidrio') {
      this.hojaDeVidrio({ puerta, x, y, z, W, altoHoja });
      return;
    }
    if (tipo === 'porton') {
      this.hojaDePorton({ puerta, x, y, col, z, nombre, W, altoHoja });
      return;
    }
    if (tipo === 'enrollar') {
      this.cortinaDeEnrollar({ x, y, col, z, W, altoHoja });
      return;
    }
    this.poli(
      nombre,
      contorno(W, altoHoja, puerta.arco, puerta.n)
        .reverse()
        .map(p => [p[0] + x, p[1] + y, z]),
      { col }
    );
    const hojas = puerta.hojas || 1,
      altoRecto = puerta.arco ? altoHoja - W * 0.52 : altoHoja,
      filas = puerta.filas || 3;
    for (let j = 0; j < hojas; j++) {
      const centro = x - W / 2 + (W * (j + 0.5)) / hojas;
      for (let i = 0; i < filas; i++)
        this.tablero(
          nombre,
          centro,
          y + 0.12 + ((altoRecto - 0.16) * i) / filas,
          W / hojas - 0.16,
          (altoRecto - 0.16) / filas - 0.1,
          z,
          tono(col, 0.92),
          0.025
        );
      this.cil('metal', centro + (hojas > 1 && !j ? 1 : hojas > 1 ? -1 : 1) * (W / hojas / 2 - 0.09), y + 1.0, z + 0.05, 0.03, 0.035, 6, {
        col: '#b08d4c'
      });
    }
    for (let j = 1; j < hojas; j++)
      this.caja(nombre, x - W / 2 + (W * j) / hojas, y, z, 0.05, altoRecto, 0.03, { col: tono(col, 0.7), sin: 'nt' });
  }
  tablero(nombre, x, y, ancho, alto, z, color, sale) {
    const medio = ancho / 2,
      bisel = 0.035,
      frente = z + sale;
    this.poli(
      nombre,
      [
        [x - medio + bisel, y + bisel, frente],
        [x + medio - bisel, y + bisel, frente],
        [x + medio - bisel, y + alto - bisel, frente],
        [x - medio + bisel, y + alto - bisel, frente]
      ],
      { col: color }
    );
    for (const [puntaA, puntaB, puntaC, puntaD] of [
      [
        [-medio, 0],
        [medio, 0],
        [medio - bisel, bisel],
        [-medio + bisel, bisel]
      ],
      [
        [medio, 0],
        [medio, alto],
        [medio - bisel, alto - bisel],
        [medio - bisel, bisel]
      ],
      [
        [medio, alto],
        [-medio, alto],
        [-medio + bisel, alto - bisel],
        [medio - bisel, alto - bisel]
      ],
      [
        [-medio, alto],
        [-medio, 0],
        [-medio + bisel, bisel],
        [-medio + bisel, alto - bisel]
      ]
    ])
      this.poli(
        nombre,
        [
          [x + puntaA[0], y + puntaA[1], z],
          [x + puntaB[0], y + puntaB[1], z],
          [x + puntaC[0], y + puntaC[1], frente],
          [x + puntaD[0], y + puntaD[1], frente]
        ],
        { col: color, f: 0.8 }
      );
  }
  letras(clave, x, y, z, alto, col, opciones = {}) {
    const celda = cartelUV(clave);
    if (!celda || (!this.d && alto < 0.5)) return;
    const ancho = opciones.w || alto * 4;
    this.poli(
      'cartel',
      [
        [x - ancho / 2, y, z],
        [x + ancho / 2, y, z],
        [x + ancho / 2, y + alto, z],
        [x - ancho / 2, y + alto, z]
      ],
      {
        col: col || '#ffffff',
        uv: [
          [celda[0], celda[1]],
          [celda[2], celda[1]],
          [celda[2], celda[3]],
          [celda[0], celda[3]]
        ]
      }
    );
  }
  dibujo(clave, x, y, z, tamaño, col) {
    const celda = cartelUV(clave),
      medioU = (celda[0] + celda[2]) / 2,
      octavo = (celda[2] - celda[0]) / 8,
      medio = tamaño / 2;
    if (!this.d && tamaño < 0.9) return;
    this.poli(
      'cartel',
      [
        [x - medio, y - medio, z],
        [x + medio, y - medio, z],
        [x + medio, y + medio, z],
        [x - medio, y + medio, z]
      ],
      {
        col: col || '#ffffff',
        uv: [
          [medioU - octavo, celda[1]],
          [medioU + octavo, celda[1]],
          [medioU + octavo, celda[3]],
          [medioU - octavo, celda[3]]
        ]
      }
    );
  } // la parte cuadrada del medio de una celda
  mata(x, y, z, radio, alto, col, cantidad = 9, fondo = radio) {
    // arbusto o flores: hojas cruzadas, con la luz como si fuera un bulto redondo
    if (!this.d) cantidad = 2;
    const bolsa = this.bolsa('hoja'),
      color = aLineal(col);
    for (let i = 0; i < cantidad; i++) {
      const angulo = i * 2.4 + this.R(),
        apartado = i ? 0.55 : 0,
        centroX = x + coseno(angulo) * radio * apartado,
        centroZ = z + seno(angulo) * fondo * apartado,
        escala = (i ? 0.62 : 1) * this.entre(0.85, 1.15),
        giro = this.R() * PI,
        brazoX = coseno(giro) * radio * escala,
        brazoZ = seno(giro) * fondo * escala,
        abajo = y - 0.04 + (i ? alto * 0.22 * this.R() : 0),
        arriba = abajo + alto * (i ? 0.8 : 1),
        primero = bolsa.p.length / 3,
        brillo = this.entre(1.5, 2.2);
      for (const [lado, punta] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1]
      ]) {
        const esquinaX = centroX + brazoX * lado,
          esquinaZ = centroZ + brazoZ * lado,
          normalX = (esquinaX - x) / (radio + 0.01),
          normalZ = (esquinaZ - z) / (fondo + 0.01),
          largo = hypot(normalX, 0.9, normalZ);
        this.vert(
          bolsa,
          [esquinaX, punta ? arriba : abajo, esquinaZ],
          [normalX / largo, 0.9 / largo, normalZ / largo],
          (lado + 1) / 2,
          punta,
          color,
          brillo * (punta ? 1.05 : 0.55)
        );
      }
      bolsa.i.push(primero, primero + 1, primero + 2, primero, primero + 2, primero + 3);
    }
  }
  salida() {
    const Atributo = T.Float32BufferAttribute;
    return Object.entries(this.B)
      .filter(([, b]) => b.i.length)
      .map(([mat, bolsa]) => {
        const geometria = new T.BufferGeometry();
        geometria.setAttribute('position', new Atributo(bolsa.p, 3));
        geometria.setAttribute('normal', new Atributo(bolsa.n, 3));
        geometria.setAttribute('uv', new Atributo(bolsa.u, 2));
        geometria.setAttribute('color', new Atributo(bolsa.c, 3));
        if (mat === 'vidrio') {
          geometria.setAttribute('aLuz', new Atributo(bolsa.l, 1));
          geometria.setAttribute('aHoja', new Atributo(bolsa.h, 4));
        }
        geometria.setIndex(bolsa.i);
        return { geo: geometria, mat };
      });
  }
}

// ───── techos ─────
const puntas = (taller, desdeX, hastaX, y, z, col) => {
  if (!taller.d) return;
  const cantidad = floor((hastaX - desdeX) / 0.4),
    primera = (desdeX + hastaX) / 2 - cantidad * 0.2 + 0.2;
  for (let i = 0; i < cantidad; i++) {
    const x = primera + i * 0.4;
    taller.poli(
      'liso',
      [
        [x - 0.16, y - 0.03, z],
        [x + 0.16, y - 0.03, z],
        [x + 0.12, y + 0.055, z],
        [x - 0.12, y + 0.055, z]
      ],
      { col: tono(col, taller.entre(0.55, 0.85)) }
    );
  }
}; // las bocas de las tejas, en el borde del alero
const canaleta = (taller, desdeX, hastaX, y, z, col = '#b9b4a8') => {
  if (!taller.d) return;
  const radio = 0.075,
    media = [
      [-radio, 0],
      [-radio * 0.5, -radio * 0.87],
      [radio * 0.5, -radio * 0.87],
      [radio, 0]
    ];
  for (let i = 0; i < 3; i++) {
    const punto = media[i],
      proximo = media[i + 1];
    taller.poli(
      'metal',
      [
        [desdeX, y + punto[1], z + punto[0]],
        [hastaX, y + punto[1], z + punto[0]],
        [hastaX, y + proximo[1], z + proximo[0]],
        [desdeX, y + proximo[1], z + proximo[0]]
      ],
      { col }
    );
  }
  taller.poli(
    'metal',
    [
      [desdeX, y - 0.015, z + radio],
      [hastaX, y - 0.015, z + radio],
      [hastaX, y - 0.015, z - radio],
      [desdeX, y - 0.015, z - radio]
    ],
    { col: tono(col, 0.35) }
  );
  for (const [x, lado] of [
    [desdeX, -1],
    [hastaX, 1]
  ])
    taller.poli(
      'metal',
      (lado < 0 ? media : [...media].reverse()).map(q => [x, y + q[1], z + q[0]]),
      { col }
    );
};
const bajada = (taller, x, z, altura, saca, col = '#b9b4a8') =>
  taller.tubo(
    'metal',
    [
      [x, altura, z + saca],
      [x, altura - 0.25, z + saca * 0.9],
      [x, altura - 0.6, z + 0.07],
      [x, 0.25, z + 0.07],
      [x, 0.1, z + 0.2]
    ],
    0.042,
    5,
    { col }
  );
const faldonDeDosAguas = (
  taller,
  { ancho, fondo, y, alto, opciones, alero, grueso, matTeja, col, aleroZ, yAlero, puntaX, colorBorde, giro }
) => {
  taller.poli(
    matTeja,
    [
      [-puntaX, yAlero + grueso, aleroZ],
      [puntaX, yAlero + grueso, aleroZ],
      [puntaX, y + alto + grueso, 0],
      [-puntaX, y + alto + grueso, 0]
    ],
    { col }
  );
  taller.poli(
    'liso',
    [
      [-puntaX, yAlero, aleroZ],
      [puntaX, yAlero, aleroZ],
      [puntaX, yAlero + grueso, aleroZ],
      [-puntaX, yAlero + grueso, aleroZ]
    ],
    { col: colorBorde }
  );
  if (taller.d) {
    taller.poli(
      'madera',
      [
        [-puntaX, y + alto, 0],
        [puntaX, y + alto, 0],
        [puntaX, yAlero, aleroZ],
        [-puntaX, yAlero, aleroZ]
      ],
      { col: opciones.cielo || '#c9b698', f: [0.7, 0.7, 0.62, 0.62] }
    );
    if (matTeja === 'teja') puntas(taller, -puntaX, puntaX, yAlero + grueso, aleroZ + 0.012, col);
    if (opciones.canaleta !== 0) {
      canaleta(taller, -puntaX - 0.02, puntaX + 0.02, yAlero + grueso - 0.03, aleroZ + 0.085, opciones.zinc);
      if (!giro || !opciones.unaBajada)
        bajada(taller, (giro ? -1 : 1) * (ancho / 2 - 0.12), fondo / 2, yAlero + 0.05, alero + 0.06, opciones.zinc);
    }
  }
};

const caballeteDeDosAguas = (taller, { y, alto, grueso, matTeja, col, aleroZ, yAlero, puntaX }) => {
  if (taller.d) {
    taller.tubo(
      matTeja === 'teja' ? 'revoque' : 'metal',
      [
        [-puntaX - 0.03, y + alto + grueso - 0.015, 0],
        [puntaX + 0.03, y + alto + grueso - 0.015, 0]
      ],
      matTeja === 'teja' ? 0.1 : 0.07,
      6,
      { col: tono(col, matTeja === 'teja' ? 0.8 : 0.9) }
    );
    if (matTeja === 'teja')
      for (const lado of [1, -1])
        for (const ala of [1, -1])
          taller.viga(
            'revoque',
            [lado * (puntaX - 0.04), yAlero + grueso + 0.03, ala * aleroZ],
            [lado * (puntaX - 0.04), y + alto + grueso + 0.03, 0],
            0.16,
            0.08,
            { col: tono(col, 0.8) }
          );
  }
};

const hastialesDeDosAguas = (taller, { ancho, fondo, y, alto, opciones }) => {
  if (opciones.muro !== 0)
    for (const costado of ['e', 'o'])
      taller.lado(
        costado,
        ancho,
        fondo,
        () => {
          const datosMuro = opciones.muro || {};
          taller.poli(
            datosMuro.mat || 'revoque',
            [
              [-fondo / 2, 0, 0],
              [fondo / 2, 0, 0],
              [0, alto, 0]
            ],
            { col: datosMuro.col || BLANCO, f: [0.85, 0.85, 0.7], giro: datosMuro.giro }
          );
          if (taller.d && opciones.ojo !== 0) {
            taller.caja('liso', 0, alto * 0.32, 0.02, 0.5, 0.4, 0.05, { col: BLANCO });
            for (let i = 0; i < 4; i++)
              taller.caja('liso', 0, alto * 0.32 + 0.05 + i * 0.08, 0.05, 0.4, 0.035, 0.03, { col: '#8d8576', sin: 'neo' });
          }
        },
        y
      );
};

const dosAguas = (taller, ancho, fondo, y, alto, opciones = {}) => {
  // cumbrera a lo largo de x
  const alero = opciones.al === undefined ? 0.5 : opciones.al,
    vuelo = opciones.av === undefined ? 0.35 : opciones.av,
    grueso = 0.13,
    matTeja = opciones.mat || 'teja',
    col = aLineal(opciones.col || TEJA[0]),
    pendiente = alto / (fondo / 2),
    aleroZ = fondo / 2 + alero,
    yAlero = y - pendiente * alero,
    puntaX = ancho / 2 + vuelo,
    colorBorde = opciones.borde || '#8b6a4c';
  for (const giro of [0, PI])
    taller.en(0, 0, 0, giro, () => {
      faldonDeDosAguas(taller, { ancho, fondo, y, alto, opciones, alero, grueso, matTeja, col, aleroZ, yAlero, puntaX, colorBorde, giro });
    });
  for (const lado of [1, -1]) {
    const frontal = [
        [lado * puntaX, yAlero, aleroZ],
        [lado * puntaX, y + alto, 0],
        [lado * puntaX, y + alto + grueso, 0],
        [lado * puntaX, yAlero + grueso, aleroZ]
      ],
      trasera = [
        [lado * puntaX, y + alto, 0],
        [lado * puntaX, yAlero, -aleroZ],
        [lado * puntaX, yAlero + grueso, -aleroZ],
        [lado * puntaX, y + alto + grueso, 0]
      ];
    for (const tira of [frontal, trasera]) taller.poli('liso', lado > 0 ? tira : tira.reverse(), { col: colorBorde });
  }
  caballeteDeDosAguas(taller, { y, alto, grueso, matTeja, col, aleroZ, yAlero, puntaX });
  hastialesDeDosAguas(taller, { ancho, fondo, y, alto, opciones });
};
const faldonDeCuatroAguas = (
  taller,
  { ancho, fondo, opciones, alero, grueso, matTeja, col, A, yAlero, cumbrera, yCumbre, colorBorde, giro, medioLado, afuera, punta }
) => {
  const z = punta || medioLado === A ? 0 : cumbrera;
  taller.poli(
    matTeja,
    punta
      ? [
          [-medioLado, yAlero + grueso, afuera],
          [medioLado, yAlero + grueso, afuera],
          [punta, yCumbre, z],
          [-punta, yCumbre, z]
        ]
      : [
          [-medioLado, yAlero + grueso, afuera],
          [medioLado, yAlero + grueso, afuera],
          [0, yCumbre, z]
        ],
    { col }
  );
  taller.poli(
    'liso',
    [
      [-medioLado, yAlero, afuera],
      [medioLado, yAlero, afuera],
      [medioLado, yAlero + grueso, afuera],
      [-medioLado, yAlero + grueso, afuera]
    ],
    { col: colorBorde }
  );
  if (taller.d) {
    taller.poli(
      'madera',
      [
        [-medioLado + alero, yAlero, afuera - alero],
        [medioLado - alero, yAlero, afuera - alero],
        [medioLado, yAlero, afuera],
        [-medioLado, yAlero, afuera]
      ],
      { col: opciones.cielo || '#c9b698', f: 0.62 }
    );
    if (matTeja === 'teja') puntas(taller, -medioLado, medioLado, yAlero + grueso, afuera + 0.012, col);
    if (opciones.canaleta !== 0) {
      canaleta(taller, -medioLado - 0.1, medioLado + 0.1, yAlero + grueso - 0.03, afuera + 0.085);
      if (medioLado === A) bajada(taller, (giro ? -1 : 1) * (ancho / 2 - 0.12), fondo / 2, yAlero + 0.05, alero + 0.06);
    }
  }
};

const cuatroAguas = (taller, ancho, fondo, y, alto, opciones = {}) => {
  const alero = opciones.al === undefined ? 0.5 : opciones.al,
    grueso = 0.13,
    matTeja = opciones.mat || 'teja',
    col = aLineal(opciones.col || TEJA[0]),
    pendiente = alto / (fondo / 2),
    A = ancho / 2 + alero,
    aleroZ = fondo / 2 + alero,
    yAlero = y - pendiente * alero,
    cumbrera = max(0, (ancho - fondo) / 2),
    yCumbre = y + alto + grueso,
    colorBorde = opciones.borde || '#8b6a4c';
  for (const [giro, medioLado, afuera, punta] of [
    [0, A, aleroZ, cumbrera],
    [PI / 2, aleroZ, A, 0],
    [PI, A, aleroZ, cumbrera],
    [-PI / 2, aleroZ, A, 0]
  ])
    taller.en(0, 0, 0, giro, () => {
      faldonDeCuatroAguas(taller, {
        ancho,
        fondo,
        opciones,
        alero,
        grueso,
        matTeja,
        col,
        A,
        yAlero,
        cumbrera,
        yCumbre,
        colorBorde,
        giro,
        medioLado,
        afuera,
        punta
      });
    });
  if (taller.d) {
    const matCaballete = matTeja === 'teja' ? 'revoque' : 'metal',
      color = tono(col, 0.8);
    if (cumbrera)
      taller.tubo(
        matCaballete,
        [
          [-cumbrera, yCumbre - 0.01, 0],
          [cumbrera, yCumbre - 0.01, 0]
        ],
        0.1,
        6,
        { col: color }
      );
    for (const ladoX of [1, -1])
      for (const ladoZ of [1, -1])
        taller.tubo(
          matCaballete,
          [
            [ladoX * A, yAlero + grueso, ladoZ * aleroZ],
            [ladoX * cumbrera, yCumbre, 0]
          ],
          0.09,
          5,
          { col: color }
        );
  }
};
const murosDeUnAgua = (taller, { ancho, fondo, y, alto, opciones }) => {
  if (opciones.muro !== 0) {
    const datosMuro = opciones.muro || {},
      pintura = { col: datosMuro.col || BLANCO },
      matMuro = datosMuro.mat || 'revoque',
      medioAncho = ancho / 2,
      medioFondo = fondo / 2;
    taller.poli(
      matMuro,
      [
        [medioAncho, y, medioFondo],
        [medioAncho, y, -medioFondo],
        [medioAncho, y + alto, -medioFondo]
      ],
      pintura
    );
    taller.poli(
      matMuro,
      [
        [-medioAncho, y, -medioFondo],
        [-medioAncho, y, medioFondo],
        [-medioAncho, y + alto, -medioFondo]
      ],
      pintura
    );
    taller.poli(
      matMuro,
      [
        [medioAncho, y, -medioFondo],
        [-medioAncho, y, -medioFondo],
        [-medioAncho, y + alto, -medioFondo],
        [medioAncho, y + alto, -medioFondo]
      ],
      pintura
    );
  }
};

const unAgua = (taller, ancho, fondo, y, alto, opciones = {}) => {
  // más alto atrás; alto: cuánto sube
  const alero = opciones.al === undefined ? 0.3 : opciones.al,
    grueso = opciones.g || 0.07,
    pendiente = alto / fondo,
    puntaX = ancho / 2 + (opciones.av === undefined ? 0.25 : opciones.av),
    yBajo = y - pendiente * alero,
    yAlto = y + alto + pendiente * alero,
    zFrente = fondo / 2 + alero,
    zAtras = -fondo / 2 - alero,
    col = opciones.col || '#9aa0a0',
    colorBorde = opciones.borde || tono(col, 0.6);
  taller.poli(
    opciones.mat || 'chapa',
    [
      [-puntaX, yBajo + grueso, zFrente],
      [puntaX, yBajo + grueso, zFrente],
      [puntaX, yAlto + grueso, zAtras],
      [-puntaX, yAlto + grueso, zAtras]
    ],
    { col }
  );
  taller.poli(
    'metal',
    [
      [-puntaX, yBajo, zFrente],
      [puntaX, yBajo, zFrente],
      [puntaX, yBajo + grueso, zFrente],
      [-puntaX, yBajo + grueso, zFrente]
    ],
    { col: colorBorde }
  );
  taller.poli(
    'metal',
    [
      [puntaX, yAlto, zAtras],
      [-puntaX, yAlto, zAtras],
      [-puntaX, yAlto + grueso, zAtras],
      [puntaX, yAlto + grueso, zAtras]
    ],
    { col: colorBorde }
  );
  taller.poli(
    'metal',
    [
      [puntaX, yBajo, zFrente],
      [puntaX, yAlto, zAtras],
      [puntaX, yAlto + grueso, zAtras],
      [puntaX, yBajo + grueso, zFrente]
    ],
    { col: colorBorde }
  );
  taller.poli(
    'metal',
    [
      [-puntaX, yAlto, zAtras],
      [-puntaX, yBajo, zFrente],
      [-puntaX, yBajo + grueso, zFrente],
      [-puntaX, yAlto + grueso, zAtras]
    ],
    { col: colorBorde }
  );
  if (taller.d)
    taller.poli(
      'chapa',
      [
        [-puntaX, yAlto, zAtras],
        [puntaX, yAlto, zAtras],
        [puntaX, yBajo, zFrente],
        [-puntaX, yBajo, zFrente]
      ],
      { col: tono(col, 0.5) }
    );
  murosDeUnAgua(taller, { ancho, fondo, y, alto, opciones });
};
const paredDelPretil = (taller, { pretil, espesor, nombreMat, col, colorTapa, largo }) => {
  taller.poli(
    nombreMat,
    [
      [-largo / 2, 0, 0],
      [largo / 2, 0, 0],
      [largo / 2, pretil, 0],
      [-largo / 2, pretil, 0]
    ],
    { col }
  );
  taller.poli(
    nombreMat,
    [
      [largo / 2 - espesor, 0.04, -espesor],
      [-largo / 2 + espesor, 0.04, -espesor],
      [-largo / 2 + espesor, pretil, -espesor],
      [largo / 2 - espesor, pretil, -espesor]
    ],
    { col, f: [0.6, 0.6, 0.9, 0.9] }
  );
  taller.poli(
    'hormigon',
    [
      [-largo / 2 - 0.04, pretil + 0.06, 0.04],
      [largo / 2 + 0.04, pretil + 0.06, 0.04],
      [largo / 2 - espesor - 0.04, pretil + 0.06, -espesor - 0.04],
      [-largo / 2 + espesor + 0.04, pretil + 0.06, -espesor - 0.04]
    ],
    { col: colorTapa }
  );
};

const azotea = (taller, ancho, fondo, y, opciones = {}) => {
  // techo plano con su pretil, su babeta y su desagüe
  const pretil = opciones.p === undefined ? 0.6 : opciones.p,
    espesor = 0.2,
    x = opciones.x || 0,
    z = opciones.z || 0,
    nombreMat = opciones.mat || 'revoque',
    col = opciones.col || BLANCO,
    colorTapa = opciones.cop || HUESO;
  taller.poli(
    opciones.piso || 'losa',
    [
      [x - ancho / 2, y + 0.04, z + fondo / 2],
      [x + ancho / 2, y + 0.04, z + fondo / 2],
      [x + ancho / 2, y + 0.04, z - fondo / 2],
      [x - ancho / 2, y + 0.04, z - fondo / 2]
    ],
    { col: opciones.cpiso || '#a39a8d' }
  );
  if (!pretil) return;
  for (const [cara, largo, hondo] of [
    ['s', ancho, fondo],
    ['e', fondo, ancho],
    ['n', ancho, fondo],
    ['o', fondo, ancho]
  ])
    taller.lado(
      cara,
      ancho,
      fondo,
      () => {
        paredDelPretil(taller, { pretil, espesor, nombreMat, col, colorTapa, largo });
        if (taller.d) {
          taller.poli(
            'hormigon',
            [
              [-largo / 2 - 0.04, pretil - 0.02, 0],
              [largo / 2 + 0.04, pretil - 0.02, 0],
              [largo / 2 + 0.04, pretil + 0.06, 0.04],
              [-largo / 2 - 0.04, pretil + 0.06, 0.04]
            ],
            { col: colorTapa }
          );
          taller.poli(
            'hormigon',
            [
              [largo / 2 - espesor - 0.04, pretil, -espesor - 0.04],
              [-largo / 2 + espesor + 0.04, pretil, -espesor - 0.04],
              [-largo / 2 + espesor + 0.04, pretil + 0.06, -espesor - 0.04],
              [largo / 2 - espesor - 0.04, pretil + 0.06, -espesor - 0.04]
            ],
            { col: colorTapa }
          );
        }
      },
      y,
      x,
      z
    );
};

// ───── cosas sueltas que hacen creíble un edificio ─────
const chimenea = (taller, x, y, z, alto, opciones = {}) => {
  const lado = opciones.s || 0.62;
  taller.caja(opciones.mat || 'ladrillo', x, y, z, lado, alto, lado, { col: opciones.col, fijo: 1 });
  taller.caja('hormigon', x, y + alto, z, lado + 0.16, 0.09, lado + 0.16, { col: '#b5aea2', piso: 1 });
  for (const boca of [-1, 1]) taller.cil('revoque', x + boca * lado * 0.22, y + alto + 0.09, z, 0.1, 0.28, 7, { r1: 0.08, col: '#9b5b42' });
};
const tanque = (taller, x, y, z, radio = 0.55, col = '#3c4a55') => {
  taller.caja('hormigon', x, y, z, radio * 2.1, 0.16, radio * 2.1, { col: '#a8a49a' });
  taller.torno(
    'liso',
    x,
    y + 0.16,
    z,
    [
      [radio * 0.94, 0],
      [radio, 0.06],
      [radio, 0.4],
      [radio * 0.96, 0.44],
      [radio, 0.48],
      [radio, 0.9],
      [radio * 0.96, 0.94],
      [radio, 0.98],
      [radio * 0.97, 1.2],
      [radio * 0.6, 1.38],
      [radio * 0.3, 1.42],
      [radio * 0.3, 1.5],
      [0, 1.5]
    ],
    12,
    { col }
  );
  taller.tubo(
    'metal',
    [
      [x + radio * 0.7, y + 0.3, z + radio * 0.8],
      [x + radio * 0.7, y - 0.3, z + radio * 0.8]
    ],
    0.03,
    5,
    { col: '#7d8486' }
  );
};
const aire = (taller, x, y, z = 0.02) => {
  if (!taller.d) return;
  taller.caja('liso', x, y, z + 0.19, 0.8, 0.55, 0.3, { col: '#dedcd4', piso: 1, sin: 'n' });
  taller.poli(
    'liso',
    Array.from({ length: 10 }, (_, i) => [x - 0.12 + coseno((i * PI) / 5) * 0.21, y + 0.275 + seno((i * PI) / 5) * 0.21, z + 0.345]),
    { col: '#3a3f42' }
  );
  for (const corre of [-0.11, 0, 0.11])
    taller.caja('liso', x - 0.12, y + 0.27 + corre, z + 0.35, 0.42, 0.014, 0.01, { col: '#c9c7bf', sin: 'neotb' });
  for (const corre of [-0.3, 0.3]) taller.caja('metal', x + corre, y - 0.05, z + 0.16, 0.04, 0.05, 0.32, { col: GRIS });
  taller.tubo(
    'liso',
    [
      [x + 0.42, y + 0.15, z + 0.12],
      [x + 0.5, y + 0.15, z + 0.05],
      [x + 0.5, y + 1.1, z + 0.05]
    ],
    0.025,
    4,
    { col: '#d8d6cf' }
  );
}; // en el marco de una pared
const equipo = (taller, x, y, z, ancho, alto, fondo, cantidad = 1) => {
  taller.caja('metal', x, y + 0.15, z, ancho, alto, fondo, { col: '#b4b8b6', fijo: 1 });
  if (!taller.d) return;
  for (const lado of [-1, 1]) taller.caja('metal', x + lado * ancho * 0.38, y, z, 0.12, 0.15, fondo, { col: '#6a6f70' });
  for (let i = 0; i < 5; i++)
    taller.caja('metal', x, y + 0.3 + (i * (alto - 0.3)) / 5, z + fondo / 2 + 0.012, ancho * 0.86, 0.05, 0.03, {
      col: '#7c8283',
      sin: 'neo'
    });
  for (let i = 0; i < cantidad; i++) {
    const centro = x - ancho / 2 + (ancho * (i + 0.5)) / cantidad,
      radio = min(fondo, ancho / cantidad) * 0.36;
    taller.torno(
      'metal',
      centro,
      y + alto + 0.15,
      z,
      [
        [radio, 0],
        [radio, 0.12],
        [radio - 0.05, 0.12],
        [radio - 0.05, 0.03],
        [0, 0.03]
      ],
      10,
      { col: '#5a6062' }
    );
    taller.caja('metal', centro, y + alto + 0.24, z, radio * 1.9, 0.02, 0.05, { col: '#c5c8c6' });
    taller.caja('metal', centro, y + alto + 0.24, z, 0.05, 0.02, radio * 1.9, { col: '#c5c8c6' });
  }
};
const eolico = (taller, x, y, z) => {
  taller.cil('metal', x, y, z, 0.16, 0.35, 8, { col: '#b9bdbb' });
  taller.torno(
    'metal',
    x,
    y + 0.35,
    z,
    [
      [0.16, 0],
      [0.3, 0.1],
      [0.33, 0.22],
      [0.26, 0.36],
      [0.1, 0.44],
      [0, 0.45]
    ],
    10,
    { col: '#cdd0ce' }
  );
};
const antena = (taller, x, y, z, alto = 1.8) => {
  if (!taller.d) return;
  taller.tubo(
    'metal',
    [
      [x, y, z],
      [x, y + alto, z]
    ],
    0.02,
    4,
    { col: '#8f9698' }
  );
  taller.viga('metal', [x - 0.5, y + alto - 0.1, z], [x + 0.5, y + alto - 0.1, z], 0.02, 0.02, { col: '#a9afb0' });
  for (let i = 0; i < 5; i++)
    taller.viga(
      'metal',
      [x - 0.42 + i * 0.2, y + alto - 0.1, z - 0.3 + i * 0.03],
      [x - 0.42 + i * 0.2, y + alto - 0.1, z + 0.3 - i * 0.03],
      0.012,
      0.012,
      { col: '#a9afb0' }
    );
};
const solar = (taller, x, y, z, ancho = 1.7, fondo = 1, inclina = 0.4) =>
  taller.en(
    x,
    y,
    z,
    0,
    () => {
      taller.caja('metal', 0, 0, 0, ancho, 0.045, fondo, { col: '#b9bdbe', fijo: 1 });
      taller.poli(
        'vidrio',
        [
          [-ancho / 2 + 0.03, 0.05, fondo / 2 - 0.03],
          [ancho / 2 - 0.03, 0.05, fondo / 2 - 0.03],
          [ancho / 2 - 0.03, 0.05, -fondo / 2 + 0.03],
          [-ancho / 2 + 0.03, 0.05, -fondo / 2 + 0.03]
        ],
        {
          uv: [
            [0, 0],
            [0, 0],
            [0, 0],
            [0, 0]
          ],
          luz: 1,
          hoja: [0.01, 0.01, 3, 0.2]
        }
      );
      if (taller.d)
        for (let i = 1; i < 4; i++)
          taller.caja('liso', -ancho / 2 + (ancho * i) / 4, 0.05, 0, 0.012, 0.004, fondo - 0.06, { col: '#8f9aa3', sin: 'nseo' });
    },
    inclina
  );
const bandera = (taller, x, y, z, alto = 6, escala = 1) => {
  if (!taller.d) taller.viga('metal', [x, y, z], [x, y + alto, z], 0.08, 0.08, { col: '#c4c6c2', fijo: 1 });
  taller.tubo(
    'metal',
    [
      [x, y, z],
      [x, y + alto, z]
    ],
    0.035,
    6,
    { col: '#c4c6c2' }
  );
  taller.torno(
    'metal',
    x,
    y + alto,
    z,
    [
      [0, -0.05],
      [0.07, 0],
      [0.07, 0.05],
      [0, 0.12]
    ],
    6,
    { col: BRONCE }
  );
  const W = 1.8 * escala,
    altoPaño = 1.1 * escala,
    tramos = taller.d ? 9 : 2,
    franjas = ['#3b6b4c', '#d8b04a', '#3b6b4c'],
    ondaEn = parte => [x + 0.04 + W * parte * 0.96, 0.13 * seno(parte * 8 + 0.5) * parte + 0.05 * parte];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < tramos; i++) {
      const [x0Paño, z0Paño] = ondaEn(i / tramos),
        [x1Paño, z1Paño] = ondaEn((i + 1) / tramos),
        yFranja = y + alto - 0.12 - altoPaño + (altoPaño * j) / 3,
        caidaEn = parte => -0.1 * parte * parte;
      taller.poli(
        'tela',
        [
          [x0Paño, yFranja + caidaEn(i / tramos), z + z0Paño],
          [x1Paño, yFranja + caidaEn((i + 1) / tramos), z + z1Paño],
          [x1Paño, yFranja + altoPaño / 3 + caidaEn((i + 1) / tramos), z + z1Paño],
          [x0Paño, yFranja + altoPaño / 3 + caidaEn(i / tramos), z + z0Paño]
        ],
        { col: franjas[j] }
      );
    }
};
const farol = (taller, x, y, z = 0) => {
  if (!taller.d) return;
  taller.caja('metal', x, y - 0.06, z + 0.02, 0.09, 0.26, 0.04, { col: HIERRO });
  taller.tubo(
    'metal',
    [
      [x, y + 0.1, z + 0.03],
      [x, y + 0.16, z + 0.18]
    ],
    0.014,
    4,
    { col: HIERRO }
  );
  taller.torno(
    'lampara',
    x,
    y - 0.12,
    z + 0.18,
    [
      [0.045, 0],
      [0.075, 0.2]
    ],
    6,
    { col: '#f0e6cc' }
  );
  taller.torno(
    'metal',
    x,
    y + 0.08,
    z + 0.18,
    [
      [0.1, 0],
      [0.03, 0.09],
      [0, 0.12]
    ],
    6,
    { col: HIERRO }
  );
}; // de pared
const globo = (taller, x, y, z, alto = 3) => {
  taller.torno(
    'metal',
    x,
    y,
    z,
    [
      [0.16, 0],
      [0.16, 0.12],
      [0.08, 0.3],
      [0.05, 0.5],
      [0.045, alto]
    ],
    8,
    { col: HIERRO }
  );
  taller.torno(
    'lampara',
    x,
    y + alto,
    z,
    [
      [0.05, 0],
      [0.17, 0.1],
      [0.2, 0.22],
      [0.15, 0.36],
      [0, 0.42]
    ],
    10,
    { col: '#f4eedd', suave: 1 }
  );
};
const maceta = (taller, x, y, z, radio = 0.28, col = '#a5623f', planta = '#5c7a42') => {
  taller.torno(
    'revoque',
    x,
    y,
    z,
    [
      [radio * 0.7, 0],
      [radio, radio * 1.5],
      [radio * 1.08, radio * 1.5],
      [radio * 1.08, radio * 1.75],
      [radio * 0.9, radio * 1.75],
      [radio * 0.9, radio * 1.6],
      [0, radio * 1.6]
    ],
    9,
    { col }
  );
  taller.mata(x, y + radio * 1.7, z, radio * 1.25, radio * 3, planta, 7);
};
const cantero = (taller, x, y, z, ancho, fondo, col, plantas, alto = 0.3) => {
  taller.caja('hormigon', x, y, z, ancho, alto, fondo, { col: col || '#b9b3a6' });
  const matas = max(1, round(ancho / 0.55));
  for (let i = 0; i < matas; i++)
    taller.mata(
      x - ancho / 2 + (ancho * (i + 0.5)) / matas,
      y + alto,
      z,
      (ancho / matas) * 0.7,
      taller.entre(0.4, 0.7),
      taller.uno(plantas || ['#5d7a43', '#6d8a4a', '#4f6d3d']),
      taller.d ? 5 : 2,
      fondo * 0.5
    );
};
const banco = (taller, x, y, z, giro = 0) =>
  taller.en(x, y, z, giro, () => {
    for (let i = 0; i < 4; i++) taller.caja('madera', 0, 0.43, -0.18 + i * 0.12, 1.7, 0.035, 0.1, { col: '#8a5f3c', piso: 1 });
    for (let i = 0; i < 3; i++) taller.caja('madera', 0, 0.56 + i * 0.13, -0.27 - i * 0.03, 1.7, 0.1, 0.03, { col: '#8a5f3c' });
    for (const lado of [-0.7, 0.7]) {
      taller.caja('metal', lado, 0, 0, 0.05, 0.43, 0.4, { col: HIERRO });
      taller.caja('metal', lado, 0.43, -0.27, 0.05, 0.5, 0.04, { col: HIERRO });
    }
  });
const columna = (taller, x, y, z, radio, alto, opciones = {}) => {
  const pintura = { col: opciones.col || PIEDRA },
    nombreMat = opciones.mat || 'liso',
    gajos = opciones.n || 12,
    medioBase = radio * 1.45;
  taller.caja(nombreMat, x, y, z, medioBase * 2, radio * 0.4, medioBase * 2, pintura);
  if (taller.d)
    taller.torno(
      nombreMat,
      x,
      y + radio * 0.4,
      z,
      [
        [medioBase, 0],
        [medioBase, radio * 0.3],
        [radio * 1.1, radio * 0.6]
      ],
      gajos,
      pintura
    );
  taller.torno(
    nombreMat,
    x,
    y + radio,
    z,
    [
      [radio, 0],
      [radio * 0.99, (alto - 2.6 * radio) * 0.4],
      [radio * 0.85, alto - 2.6 * radio]
    ],
    gajos,
    { ...pintura, suave: 1, f: [0.85, 1, 0.85], fijo: 1 }
  );
  if (taller.d)
    taller.torno(
      nombreMat,
      x,
      y + alto - 1.6 * radio,
      z,
      [
        [radio * 0.85, 0],
        [radio * 0.95, radio * 0.15],
        [radio * 0.85, radio * 0.3],
        [radio * 1.05, radio * 0.7],
        [radio * 1.4, radio * 1.15]
      ],
      gajos,
      pintura
    );
  taller.caja(nombreMat, x, y + alto - radio * 0.45, z, medioBase * 2, radio * 0.45, medioBase * 2, { ...pintura, piso: 1 });
};
const balaustrada = (taller, desdeX, hastaX, y, z, opciones = {}) => {
  const alto = opciones.h || 0.8,
    pintura = { col: opciones.col || BLANCO },
    largo = hastaX - desdeX,
    cantidad = max(2, round(largo / (opciones.paso || 0.36))),
    centro = (desdeX + hastaX) / 2;
  taller.caja('liso', centro, y, z, largo, 0.12, 0.24, { ...pintura, fijo: 1, sin: 'eo' });
  taller.caja('liso', centro, y + alto - 0.12, z, largo, 0.12, 0.26, { ...pintura, fijo: 1, piso: 1, sin: 'eo' });
  if (!taller.d) return;
  for (let i = 0; i < cantidad; i++) {
    const x = desdeX + (largo * (i + 0.5)) / cantidad;
    taller.torno(
      'liso',
      x,
      y + 0.12,
      z,
      [
        [0.055, 0],
        [0.095, (alto - 0.24) * 0.32],
        [0.045, alto - 0.24]
      ],
      4,
      pintura
    );
  }
  for (const x of opciones.pilares === 0 ? [] : [desdeX, hastaX]) taller.caja('liso', x, y, z, 0.3, alto + 0.06, 0.3, pintura);
};
const baranda = (taller, desdeX, hastaX, y, z, opciones = {}) => {
  if (!taller.d) return;
  const alto = opciones.h || 1,
    pintura = { col: opciones.col || HIERRO },
    cantidad = round((hastaX - desdeX) / (opciones.paso || 0.19));
  taller.caja('metal', (desdeX + hastaX) / 2, y + alto - 0.04, z, hastaX - desdeX, 0.04, 0.05, { ...pintura, piso: 1 });
  taller.caja('metal', (desdeX + hastaX) / 2, y + 0.06, z, hastaX - desdeX, 0.03, 0.03, pintura);
  for (let i = 0; i <= cantidad; i++)
    taller.tubo(
      'metal',
      [
        [desdeX + ((hastaX - desdeX) * i) / cantidad, y + 0.06, z],
        [desdeX + ((hastaX - desdeX) * i) / cantidad, y + alto - 0.04, z]
      ],
      0.011,
      3,
      pintura
    );
};
const toldo = (taller, x, y, ancho, opciones = {}) => {
  // de lona a rayas, con su faldón y sus brazos
  const salida = opciones.s || 1.3,
    caida = opciones.c || 0.55,
    franjas = opciones.liso ? 1 : max(2, round(ancho / 0.42)),
    colorLona = aLineal(opciones.col || '#8f3d33'),
    colorRaya = aLineal(opciones.col2 || '#ddd6c6');
  if (!taller.d) {
    taller.poli(
      'tela',
      [
        [x - ancho / 2, y - caida, salida],
        [x + ancho / 2, y - caida, salida],
        [x + ancho / 2, y, 0.02],
        [x - ancho / 2, y, 0.02]
      ],
      { col: colorLona.map((v, i) => (opciones.liso ? v : (v + colorRaya[i]) / 2)) }
    );
    return;
  }
  for (let i = 0; i < franjas; i++) {
    const izq = x - ancho / 2 + (ancho * i) / franjas,
      der = izq + ancho / franjas,
      colorPaño = i % 2 ? colorRaya : colorLona,
      medioX = (izq + der) / 2;
    taller.poli(
      'tela',
      [
        [izq, y - caida, salida],
        [der, y - caida, salida],
        [der, y - caida * 0.42, salida * 0.5],
        [izq, y - caida * 0.42, salida * 0.5]
      ],
      { col: colorPaño }
    );
    taller.poli(
      'tela',
      [
        [izq, y - caida * 0.42, salida * 0.5],
        [der, y - caida * 0.42, salida * 0.5],
        [der, y, 0.02],
        [izq, y, 0.02]
      ],
      { col: colorPaño }
    );
    taller.poli(
      'tela',
      [
        [izq, y - caida - 0.18, salida + 0.01],
        [medioX, y - caida - 0.24, salida + 0.02],
        [der, y - caida - 0.18, salida + 0.01],
        [der, y - caida, salida],
        [izq, y - caida, salida]
      ],
      { col: colorPaño, f: 0.92 }
    );
  }
  for (const lado of [-1, 1]) {
    const punta = x + (lado * ancho) / 2;
    taller.poli(
      'tela',
      [
        [punta, y, 0.02],
        [punta, y - caida, 0.02],
        [punta, y - caida, salida],
        [punta, y - caida * 0.42, salida * 0.5]
      ],
      { col: colorLona, f: 0.8 }
    );
    taller.tubo(
      'metal',
      [
        [punta - lado * 0.1, y - caida - 0.5, 0.02],
        [punta - lado * 0.1, y - caida + 0.02, salida - 0.05]
      ],
      0.018,
      4,
      { col: '#d0cec6' }
    );
  }
  taller.tubo(
    'metal',
    [
      [x - ancho / 2, y - caida, salida],
      [x + ancho / 2, y - caida, salida]
    ],
    0.02,
    4,
    { col: '#d0cec6' }
  );
};
const escalones = (taller, x, z, ancho, cantidad, alzada, pisada, opciones = {}) => {
  for (let i = 0; i < cantidad; i++)
    taller.caja(opciones.mat || 'hormigon', x, i * alzada, z - (i * pisada) / 2, ancho, alzada, pisada * (cantidad - i), {
      col: opciones.col || '#bdb6a8',
      fijo: cantidad > 3 && !i
    });
}; // z: el medio del escalón de abajo
const conteiner = (taller, x, y, z, col, giro = 0, largo = 6.05) =>
  taller.en(x, y, z, giro, () => {
    const pintura = { col };
    taller.caja('chapa', 0, 0.06, 0, largo - 0.1, 2.44, 2.34, { ...pintura, fijo: 1, sin: 'eo' });
    taller.poli(
      'chapa',
      [
        [largo / 2 - 0.05, 0.06, 1.17],
        [largo / 2 - 0.05, 0.06, -1.17],
        [largo / 2 - 0.05, 2.5, -1.17],
        [largo / 2 - 0.05, 2.5, 1.17]
      ],
      { ...pintura, f: 0.95 }
    );
    taller.poli(
      'metal',
      [
        [-largo / 2 + 0.05, 0.06, -1.17],
        [-largo / 2 + 0.05, 0.06, 1.17],
        [-largo / 2 + 0.05, 2.5, 1.17],
        [-largo / 2 + 0.05, 2.5, -1.17]
      ],
      pintura
    );
    if (!taller.d) return;
    const marcos = { col: tono(col, 0.82) };
    for (const punta of [-1, 1]) {
      for (const borde of [-1, 1]) taller.caja('metal', punta * (largo / 2 - 0.07), 0, borde * 1.15, 0.15, 2.59, 0.15, marcos);
      for (const altura of [0, 2.47]) taller.caja('metal', 0, altura, punta * 1.17, largo - 0.25, 0.12, 0.1, marcos);
    }
    for (const corre of [-0.75, -0.3, 0.3, 0.75])
      taller.tubo(
        'metal',
        [
          [-largo / 2 + 0.02, 0.15, corre],
          [-largo / 2 + 0.02, 2.4, corre]
        ],
        0.02,
        4,
        { col: '#c0c2be' }
      );
  });
const silo = (taller, x, z, radio, alto, opciones = {}) => {
  // de chapa acanalada, con techo cónico, escalera y boca
  const y = opciones.y || 0,
    col = opciones.col || '#c3c7c5';
  taller.cil('hormigon', x, 0, z, radio + 0.2, 0.25 + y, taller.d ? 18 : 6, { col: '#a9a59b' });
  taller.torno(
    'chapa',
    x,
    y + 0.25,
    z,
    [
      [radio, 0],
      [radio, alto]
    ],
    20,
    { col, giro: 1, fijo: 1 }
  );
  for (let i = 1; i < alto / 1.2 && taller.d; i++)
    taller.torno(
      'metal',
      x,
      y + 0.25 + i * 1.2,
      z,
      [
        [radio + 0.03, 0],
        [radio + 0.03, 0.05]
      ],
      16,
      { col: tono(col, 0.8) }
    );
  taller.torno(
    'metal',
    x,
    y + 0.25 + alto,
    z,
    [
      [radio + 0.12, -0.06],
      [radio + 0.12, 0],
      [radio * 0.22, radio * 0.5],
      [radio * 0.22, radio * 0.5 + 0.25],
      [radio * 0.28, radio * 0.5 + 0.25],
      [0, radio * 0.5 + 0.45]
    ],
    18,
    { col: tono(col, 0.95), fijo: 1 }
  );
  if (taller.d) {
    for (const lado of [-0.2, 0.2])
      taller.tubo(
        'metal',
        [
          [x + lado, 0.4, z + radio + 0.1],
          [x + lado, y + alto + 0.3, z + radio + 0.1]
        ],
        0.02,
        4,
        { col: '#8a9092' }
      );
    for (let i = 0; i < alto / 0.45; i++)
      taller.caja('metal', x, 0.6 + i * 0.45, z + radio + 0.1, 0.4, 0.025, 0.025, { col: '#8a9092', sin: 'eo' });
    for (let i = 0; i < 8; i++) {
      const angulo = (i * PI) / 4 + 0.2;
      taller.caja('metal', x + seno(angulo) * (radio + 0.03), y + 0.25, z + coseno(angulo) * (radio + 0.03), 0.07, alto, 0.07, {
        col: tono(col, 0.85),
        sin: 't'
      });
    }
  }
};
const cisterna = (taller, x, z, radio, alto, opciones = {}) => {
  const col = opciones.col || '#dcdad2',
    gajos = 24;
  taller.cil('hormigon', x, 0, z, radio + 0.3, 0.2, 16, { col: '#a9a59b' });
  taller.torno(
    'metal',
    x,
    0.2,
    z,
    [
      [radio, 0],
      [radio, alto],
      [radio * 0.5, alto + radio * 0.12],
      [0, alto + radio * 0.16]
    ],
    gajos,
    { col, fijo: 1 }
  );
  if (!taller.d) return;
  for (const parte of [0.33, 0.66, 1])
    taller.torno(
      'metal',
      x,
      0.2 + alto * parte,
      z,
      [
        [radio + 0.02, -0.06],
        [radio + 0.04, -0.03],
        [radio + 0.02, 0]
      ],
      gajos,
      { col: tono(col, 0.85) }
    );
  if (opciones.faja)
    taller.torno(
      'liso',
      x,
      0.2 + alto * 0.74,
      z,
      [
        [radio + 0.012, 0],
        [radio + 0.012, 0.55]
      ],
      gajos,
      { col: opciones.faja }
    );
  const puntos = [];
  for (let i = 0; i <= 14; i++) {
    const angulo = -0.5 + i * 0.17;
    puntos.push([x + seno(angulo) * (radio + 0.35), 0.3 + (alto * i) / 14, z + coseno(angulo) * (radio + 0.35)]);
  }
  for (let i = 0; i < 14; i++) taller.viga('metal', puntos[i], puntos[i + 1], 0.5, 0.05, { col: '#7f8688' });
  taller.tubo(
    'metal',
    puntos.map(p => [p[0], p[1] + 1, p[2]]),
    0.02,
    4,
    { col: '#c9a23c' }
  );
  taller.torno(
    'metal',
    x,
    0.2 + alto + 0.9,
    z,
    [
      [radio, 0],
      [radio, 0.04]
    ],
    gajos,
    { col: '#c9a23c' }
  );
  for (let i = 0; i < 12; i++) {
    const angulo = (i * PI) / 6;
    taller.tubo(
      'metal',
      [
        [x + seno(angulo) * radio, alto + 0.2, z + coseno(angulo) * radio],
        [x + seno(angulo) * radio, alto + 1.1, z + coseno(angulo) * radio]
      ],
      0.015,
      3,
      { col: '#c9a23c' }
    );
  }
};
const montana = (taller, nombreMat, x, z, radio, alto, col, gajos = 11) => {
  const rugosidad = Array.from({ length: gajos }, () => taller.entre(0.85, 1.15)),
    bolsa = taller.bolsa(nombreMat),
    color = aLineal(col),
    A = taller.d ? 4 : 2,
    primero = bolsa.p.length / 3;
  for (let j = 0; j <= A; j++)
    for (let i = 0; i <= gajos; i++) {
      const parte = j / A,
        angulo = (i / gajos) * 2 * PI,
        radioAca = radio * (1 - parte * 0.96) * (1 + (rugosidad[i % gajos] - 1) * (1 - parte * 0.6)),
        altura = alto * (1 - (1 - parte) ** 1.25);
      taller.vert(
        bolsa,
        [x + seno(angulo) * radioAca, altura, z + coseno(angulo) * radioAca],
        [seno(angulo) * 0.55, 0.83, coseno(angulo) * 0.55],
        x + seno(angulo) * radioAca,
        z + coseno(angulo) * radioAca,
        color,
        0.75 + 0.25 * parte
      );
    }
  for (let j = 0; j < A; j++)
    for (let i = 0; i < gajos; i++) {
      const desde = primero + j * (gajos + 1) + i;
      bolsa.i.push(desde, desde + 1, desde + gajos + 2, desde, desde + gajos + 2, desde + gajos + 1);
    }
}; // pila de arena, piedra o tierra
const pallet = (taller, x, y, z, ancho, alto, fondo, mat, col, giro = 0) =>
  taller.en(x, y, z, giro, () => {
    for (const lado of [-1, 0, 1]) taller.caja('madera', lado * ancho * 0.42, 0, 0, 0.1, 0.1, fondo, { col: '#a98556' });
    taller.caja('madera', 0, 0.1, 0, ancho, 0.03, fondo, { col: '#a98556' });
    taller.caja(mat, 0, 0.13, 0, ancho * 0.96, alto, fondo * 0.96, { col });
  });
const cerco = (taller, puntos, alto = 2, opciones = {}) => {
  for (let j = 0; j + 1 < puntos.length; j++) {
    const [desdeX, desdeZ] = puntos[j],
      [hastaX, hastaZ] = puntos[j + 1],
      largo = hypot(hastaX - desdeX, hastaZ - desdeZ);
    taller.en((desdeX + hastaX) / 2, 0, (desdeZ + hastaZ) / 2, -Math.atan2(hastaZ - desdeZ, hastaX - desdeX), () => {
      const postes = max(1, round(largo / 2.4));
      for (let i = 0; i <= postes; i++)
        taller.caja(opciones.mat || 'hormigon', -largo / 2 + (largo * i) / postes, 0, 0, 0.1, alto, 0.1, {
          col: opciones.col || '#a9a59b'
        });
      if (opciones.tablas) taller.caja('madera', 0, 0.1, 0, largo, alto - 0.2, 0.04, { col: opciones.tablas, giro: 1 });
      else
        for (const parte of [0.2, 0.5, 0.8, 0.97])
          taller.tubo(
            'metal',
            [
              [-largo / 2, alto * parte, 0],
              [largo / 2, alto * parte, 0]
            ],
            0.012,
            3,
            { col: '#8a9092' }
          );
    });
  }
};
const reticula = (taller, A, B, medioIni, medioFin, tramos, col, radio = 0.05) => {
  // viga o torre de caños cruzados entre dos puntos; medioIni, medioFin: medio ancho al empezar y al terminar
  const rumbo = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
    largo = hypot(...rumbo),
    parada = abs(rumbo[1]) / largo > 0.7,
    ejeU = parada ? [1, 0, 0] : [0, 1, 0],
    ejeV = parada ? [0, 0, 1] : hypot(rumbo[0]) > hypot(rumbo[2]) ? [0, 0, 1] : [1, 0, 0],
    puntoEn = (parte, i) => {
      const medio = medioIni + (medioFin - medioIni) * parte,
        x = i === 0 || i === 3 ? -medio : medio,
        y = i < 2 ? -medio : medio;
      return [0, 1, 2].map(k => A[k] + rumbo[k] * parte + ejeU[k] * x + ejeV[k] * y);
    };
  if (!taller.d) {
    for (let i = 0; i < 4; i += 2) taller.viga('metal', puntoEn(0, i), puntoEn(1, i), radio * 3, radio * 3, { col, fijo: 1 });
    return;
  }
  for (let i = 0; i < 4; i++) taller.viga('metal', puntoEn(0, i), puntoEn(1, i), radio * 1.6, radio * 1.6, { col });
  for (let j = 0; j < tramos; j++)
    for (let i = 0; i < 4; i++)
      taller.viga('metal', puntoEn((j + ((i + j) % 2)) / tramos, i), puntoEn((j + 1 - ((i + j) % 2)) / tramos, (i + 1) % 4), radio, radio, {
        col
      });
};
const excavadora = (taller, x, z, giro, col = '#c98f2b') =>
  taller.en(x, 0, z, giro, () => {
    // mira hacia +x
    for (const lado of [-1, 1]) {
      taller.caja('metal', 0, 0.12, lado * 0.95, 2.9, 0.6, 0.5, { col: '#2c2e2f', fijo: 1 });
      for (const punta of [-1, 1])
        taller.en(punta * 1.45, 0.42, lado * 0.95, 0, () => taller.cil('metal', 0, -0.25, 0, 0.3, 0.5, 10, { col: '#3a3c3d' }), PI / 2);
      for (let i = 0; i < 8; i++) taller.caja('metal', -1.25 + i * 0.36, 0.72, lado * 0.95, 0.16, 0.04, 0.54, { col: '#1f2122' });
    }
    taller.caja('metal', 0, 0.6, 0, 1.4, 0.3, 1.2, { col: '#2c2e2f' });
    taller.caja('metal', -0.35, 0.9, 0, 2.6, 0.95, 2.3, { col, fijo: 1 });
    taller.caja('metal', -1.45, 0.85, 0, 0.6, 1.15, 2.2, { col: tono(col, 0.8) });
    taller.caja('metal', 0.45, 1.85, 0.62, 1.3, 1.15, 0.95, { col: '#2f3335', fijo: 1 });
    for (const [cara, ancho] of [
      ['s', 1.1],
      ['e', 0.75],
      ['n', 1.1]
    ])
      taller.lado(cara, 1.3, 0.95, () => taller.cristal(0, 0, ancho, 0.85, 0.015, { tipo: 3, luz: 1 }), 2, 0.45, 0.62);
    taller.cil('metal', -1.2, 1.85, -0.6, 0.06, 0.5, 6, { col: '#2c2e2f' });
    const pluma0 = [0.7, 1.3, -0.2],
      pluma1 = [2.9, 3.5, -0.2],
      pluma2 = [4.6, 2.2, -0.2],
      pluma3 = [4.2, 0.9, -0.2];
    taller.viga('metal', pluma0, pluma1, 0.36, 0.5, { col, puntas: 1 });
    taller.viga('metal', pluma1, pluma2, 0.3, 0.4, { col, puntas: 1 });
    taller.viga('metal', pluma2, pluma3, 0.2, 0.22, { col: '#2f3335' });
    taller.tubo(
      'metal',
      [
        [1.1, 1.2, 0.1],
        [2.3, 2.5, 0.1]
      ],
      0.07,
      6,
      { col: '#c8caca' }
    );
    taller.tubo(
      'metal',
      [
        [2.6, 3.7, -0.2],
        [4.3, 2.8, -0.2]
      ],
      0.06,
      6,
      { col: '#c8caca' }
    );
    taller.caja('metal', 4.05, 0.15, -0.2, 0.8, 0.7, 1.1, { col: '#4a4d4e' });
  });
const vigia = (taller, x, y, z, col = '#a8402f') => {
  taller.torno(
    'lampara',
    x,
    y,
    z,
    [
      [0.09, 0],
      [0.12, 0.12],
      [0.06, 0.26],
      [0, 0.28]
    ],
    6,
    { col }
  );
}; // luz de altura

// ───── un cuerpo de cuatro paredes con sus aberturas ─────
const datosVentana = (x, y, ancho, alto, opciones = {}) => ({ k: 'ventana', x, y, w: ancho, h: alto, ...opciones }),
  datosPuerta = (x, ancho, alto, opciones = {}) => ({ k: 'hoja', x, y: opciones.y || 0, w: ancho, h: alto, ...opciones });
const cuerpo = (taller, opciones) => {
  const { w: ancho, d: fondo, h: alto } = opciones,
    y = opciones.y || 0;
  for (const cara of 'seno') {
    if (opciones.sin && opciones.sin.includes(cara)) continue;
    const aberturas = opciones[cara] || [],
      largo = cara === 's' || cara === 'n' ? ancho : fondo;
    taller.lado(
      cara,
      ancho,
      fondo,
      () => {
        taller.muro(
          largo,
          alto,
          aberturas.filter(q => !q.sobre),
          { ...opciones, ...(opciones['m' + cara] || {}), x: 0 }
        );
        for (const abertura of aberturas) taller[abertura.k](abertura);
      },
      y,
      opciones.x || 0,
      opciones.z || 0
    );
  }
};
const fila = (cantidad, desdeX, hastaX, arma) =>
  Array.from({ length: cantidad }, (_, i) => arma(desdeX + (hastaX - desdeX) * (cantidad > 1 ? i / (cantidad - 1) : 0.5), i))
    .flat()
    .filter(Boolean);

// ───── casas ─────
const PUERTAS = ['#5a3d2b', '#39524d', '#6b3129', '#3b4d61', '#4a3a2c', '#54603f'],
  MUROS = ['#dccfb4', '#d9c1a8', '#e2dccf', '#c9cfcb', '#e4dcc9', '#cfc9b2', '#d8c6b6', '#d2c7ae'];
const medidas = lote => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS;
  return { w: ancho, d: fondo, i: lote.i || 0, px: (lote.w * 0.42 + 0.15 - lote.w / 2) * METROS, gx: (lote.w / 2 - 0.33) * METROS };
};
const pileta = (taller, x, z, ancho, fondo) => {
  const pintura = { col: '#d3c9b6' };
  taller.poli(
    'vereda',
    [
      [x - ancho / 2 - 1.1, 0.05, z + fondo / 2 + 1],
      [x + ancho / 2 + 1.1, 0.05, z + fondo / 2 + 1],
      [x + ancho / 2 + 1.1, 0.05, z - fondo / 2 - 1],
      [x - ancho / 2 - 1.1, 0.05, z - fondo / 2 - 1]
    ],
    pintura
  );
  taller.poli(
    'agua',
    [
      [x - ancho / 2, 0.07, z + fondo / 2],
      [x + ancho / 2, 0.07, z + fondo / 2],
      [x + ancho / 2, 0.07, z - fondo / 2],
      [x - ancho / 2, 0.07, z - fondo / 2]
    ],
    { col: '#3f8fa3' }
  );
  if (!taller.d) return;
  for (const lado of [-1, 1]) {
    taller.caja('hormigon', x + lado * (ancho / 2 + 0.15), 0.03, z, 0.34, 0.11, fondo + 0.6, { col: '#e0d9ca' });
    taller.caja('hormigon', x, 0.03, z + lado * (fondo / 2 + 0.15), ancho, 0.11, 0.34, { col: '#e0d9ca' });
  }
  for (const lado of [-0.22, 0.22])
    taller.tubo(
      'metal',
      [
        [x - ancho / 2 + 0.5, 0.1, z - fondo / 2 - 0.3 + 0],
        [x - ancho / 2 + 0.5 + lado, 0.75, z - fondo / 2 - 0.2],
        [x - ancho / 2 + 0.5 + lado, 0.8, z - fondo / 2 + 0.15],
        [x - ancho / 2 + 0.5 + lado, 0.05, z - fondo / 2 + 0.3]
      ],
      0.02,
      5,
      { col: '#c9cdcc' }
    );
  for (const corre of [0, 1.5]) {
    taller.caja('madera', x + ancho / 2 + 0.75, 0.2, z - 0.6 + corre, 0.6, 0.07, 1.7, { col: '#b89468', piso: 1 });
    taller.caja('tela', x + ancho / 2 + 0.75, 0.27, z - 0.6 + corre, 0.55, 0.05, 1.6, { col: '#dfd9c9' });
  }
};
const galeria = (taller, x, z, ancho, salida, y, opciones = {}) => {
  // alero sobre la puerta, con postes
  const col = opciones.col || TEJA[0],
    borde = salida + 0.1,
    medio = ancho / 2 + 0.15,
    matTecho = opciones.mat || 'teja',
    caida = opciones.c || 0.45;
  taller.poli(
    matTecho,
    [
      [x - medio, y - caida + 0.1, z + borde],
      [x + medio, y - caida + 0.1, z + borde],
      [x + medio, y + 0.1, z],
      [x - medio, y + 0.1, z]
    ],
    { col }
  );
  taller.poli(
    'liso',
    [
      [x - medio, y - caida, z + borde],
      [x + medio, y - caida, z + borde],
      [x + medio, y - caida + 0.1, z + borde],
      [x - medio, y - caida + 0.1, z + borde]
    ],
    { col: '#8b6a4c' }
  );
  if (!taller.d) return;
  taller.poli(
    'madera',
    [
      [x - medio, y, z],
      [x + medio, y, z],
      [x + medio, y - caida, z + borde],
      [x - medio, y - caida, z + borde]
    ],
    { col: '#b99f7b', f: 0.65 }
  );
  for (const lado of [1, -1]) {
    const punta = [
      [x + lado * medio, y - caida, z + borde],
      [x + lado * medio, y, z],
      [x + lado * medio, y + 0.1, z],
      [x + lado * medio, y - caida + 0.1, z + borde]
    ];
    taller.poli('liso', lado > 0 ? punta : punta.reverse(), { col: '#8b6a4c' });
  }
  if (matTecho === 'teja') puntas(taller, x - medio, x + medio, y - caida + 0.1, z + borde + 0.01, col);
  const postes = opciones.n || 2;
  for (let i = 0; i < postes; i++) {
    const centro = x - ancho / 2 + 0.1 + ((ancho - 0.2) * i) / (postes - 1),
      alto = y - caida * 0.9 - 0.16;
    if (opciones.poste === 'ladrillo') {
      taller.caja('ladrillo', centro, 0, z + salida - 0.1, 0.36, 1, 0.36);
      taller.caja('hormigon', centro, 1, z + salida - 0.1, 0.44, 0.06, 0.44, { col: HUESO, piso: 1 });
      taller.caja('madera', centro, 1.06, z + salida - 0.1, 0.16, alto - 1.06, 0.16, { col: '#6e4d33' });
    } else if (opciones.poste === 'columna') columna(taller, centro, 0, z + salida - 0.1, 0.12, alto, { col: BLANCO, n: 9 });
    else taller.caja('madera', centro, 0, z + salida - 0.1, 0.15, alto, 0.15, { col: opciones.cposte || '#6e4d33' });
  }
  taller.caja('madera', x, y - caida * 0.9 - 0.17, z + salida - 0.1, ancho, 0.16, 0.14, { col: opciones.cposte || '#6e4d33', piso: 1 });
};
const patioCasa = (taller, ancho, fondo, alto, opciones) => {
  // lo que toda casa tiene afuera: medidor, luces, aire, plantas, umbral
  if (!taller.d) return;
  const { px: puertaX, gx: cocheraX } = opciones;
  taller.lado('s', ancho, fondo, () => {
    farol(taller, puertaX + 0.85, 2.05);
    taller.caja('metal', cocheraX + 1.72, 1.2, 0.06, 0.26, 0.42, 0.12, { col: '#9aa09f' });
  });
  taller.caja('vereda', puertaX, 0, fondo / 2 + 0.7, 1.7, 0.1, 1.3, { col: '#cfc3b0' });
  taller.caja('hormigon', cocheraX, 0, fondo / 2 + 0.35, 3, 0.04, 0.8, { col: '#aaa59a' });
  const FLORES = ['#5d7a43', '#6f8c4c', '#a55f68', '#c2934a', '#56743f', '#8c6a94'];
  for (let x = -ancho / 2 + 0.5; x < puertaX - 1.1; x += 0.8)
    if (taller.R() < 0.85) taller.mata(x, 0, fondo / 2 + 0.5, 0.42, taller.entre(0.45, 0.95), taller.uno(FLORES), 6, 0.3);
  if (cocheraX - 1.7 - (puertaX + 1.1) > 0.5)
    taller.mata((cocheraX + puertaX - 0.6) / 2, 0, fondo / 2 + 0.45, 0.3, 0.7, taller.uno(FLORES), 6);
  taller.lado('e', ancho, fondo, () => {
    aire(taller, taller.entre(-1.5, 1.5), 0.5);
    for (let i = 0; i < 3; i++) taller.mata(-fondo / 2 + 0.8 + i * 0.9, 0, 0.35, 0.4, taller.entre(0.4, 0.9), taller.uno(FLORES), 5, 0.28);
  });
  taller.lado('n', ancho, fondo, () => {
    aire(taller, -ancho * 0.3, 0.4);
    taller.caja('metal', ancho * 0.12, 0, 0.3, 0.5, 1.05, 0.45, { col: '#d9d7cf' });
  });
};
// lo que distingue a cada casa de barrio sale de su número de lote
const rasgosDeCasaMedia = (taller, lote, opciones) => {
  const { w: ancho, d: fondo, i, px: puertaX, gx: cocheraX } = medidas(lote),
    alto = 3,
    estilo = (i * 7 + ((i / 3) | 0)) % 6,
    color = opciones.color ? aLineal(opciones.color) : aLineal(MUROS[(i * 3 + 1) % 8]),
    colorTecho = natural(lote.roof || '#a7552f', 0.62, 0.92),
    altoTecho = taller.entre(1.9, 2.4),
    colorMarco = i % 3 ? BLANCO : '#5a4636',
    colorPuerta = PUERTAS[i % 6],
    colorPorton = ['#d8d2c4', '#6a4c36', '#8e9494', '#c9bda6'][i % 4],
    colorPostigo = i % 2 ? undefined : PUERTAS[(i * 5 + 2) % 6];
  return {
    ancho,
    fondo,
    i,
    puertaX,
    cocheraX,
    alto,
    estilo,
    color,
    colorTecho,
    altoTecho,
    colorMarco,
    colorPuerta,
    colorPorton,
    colorPostigo
  };
};
const paredesDeCasaMedia = (taller, casa) => {
  const { ancho, fondo, i, puertaX, cocheraX, alto, estilo, color } = casa,
    { colorMarco, colorPuerta, colorPorton, colorPostigo } = casa;
  const W = (x, y, anchoVentana, altoVentana, extras = {}) =>
      datosVentana(x, y, anchoVentana, altoVentana, { marco: colorMarco, ...extras }),
    puerta = datosPuerta(puertaX, 1.02, 2.2, { col: colorPuerta, marco: colorMarco }),
    porton = datosPuerta(cocheraX, 2.9, 2.35, {
      tipo: 'porton',
      col: colorPorton,
      mat: i % 4 === 1 ? 'madera' : 'liso',
      filas: 4,
      cols: i % 4 === 1 ? 1 : 4,
      marco: colorMarco
    }),
    ventanalX = (-ancho / 2 + puertaX - 0.6) / 2 - 0.1;
  taller.puerta = [puertaX, fondo / 2 + 0.15];
  const zocalo = [
      { h: 0.9, mat: 'ladrillo', col: '#ffffff' },
      { h: 0.55, mat: 'piedra', col: '#b8ab98' },
      { h: 0.35, col: tono(color, 0.62) }
    ][i % 3],
    lados = {
      s: [
        W(ventanalX, 0.95, 1.7, 1.25, { postigos: colorPostigo, cantero: i % 4 === 1, guarda: i % 3 === 0 && !colorPostigo ? BLANCO : 0 }),
        puerta,
        porton
      ],
      e: [W(fondo * 0.22, 1.0, 1.1, 1.1, { reja: i % 5 === 0 ? HIERRO : 0 }), W(-fondo * 0.2, 1.0, 1.1, 1.1)],
      o: [W(-fondo * 0.24, 0.95, 1.4, 1.2, { postigos: colorPostigo }), W(fondo * 0.2, 1.45, 0.7, 0.6)],
      n: [
        W(-ancho * 0.3, 0.95, 1.4, 1.2),
        datosPuerta(ancho * 0.02, 0.9, 2.1, { col: '#8a8f8c', mat: 'liso', filas: 2 }),
        W(ancho * 0.3, 1.35, 0.9, 0.7)
      ]
    };
  const datosMuro = estilo === 3 ? { mat: 'ladrillo', col: '#ffffff' } : { col: color };
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    zoc: estilo === 3 ? { h: 0.3, mat: 'hormigon', col: '#a8a297' } : zocalo,
    ...datosMuro,
    ...lados
  });
  return datosMuro;
};
const hastialSobreLaCochera = (taller, casa, datosTecho) => {
  const { ancho, fondo, puertaX, cocheraX, alto, altoTecho, colorTecho } = casa,
    datosMuro = datosTecho.muro;
  // hastial al frente sobre la cochera
  dosAguas(taller, ancho, fondo, alto, altoTecho, datosTecho);
  const largo = 3.9,
    frente = fondo / 2 + 0.5,
    altoHastial = altoTecho * 0.72;
  taller.en(cocheraX, 0, frente - 1.2, PI / 2, () =>
    dosAguas(taller, 2.6, largo, alto - 0.05, altoHastial, { ...datosTecho, al: 0.3, av: 0.32, canaleta: 0, ojo: 0 })
  );
  taller.lado('s', ancho, fondo, () => {
    if (taller.d) {
      taller.torno(
        'liso',
        cocheraX,
        alto + altoHastial * 0.36,
        0.15,
        [
          [0, 0],
          [0, 0]
        ],
        3
      );
    }
  });
  for (const lado of [-1, 1])
    taller.caja(datosMuro.mat || 'revoque', cocheraX + lado * 1.85, 0, fondo / 2 + 0.3, 0.3, alto - 0.1, 0.6, {
      col: datosMuro.col,
      sin: 'n'
    });
  taller.caja('madera', cocheraX, 2.5, fondo / 2 + 0.3, 3.5, 0.42, 0.5, { col: '#6e4d33', piso: 1 });
  galeria(taller, puertaX - 0.35, fondo / 2, 2.0, 1.0, 2.9, { col: colorTecho, mat: 'teja' });
};
const techoDePizarra = (taller, lote, casa, datosTecho) => {
  const { ancho, fondo, puertaX, alto, altoTecho } = casa;
  dosAguas(taller, ancho, fondo, alto, altoTecho, {
    ...datosTecho,
    mat: 'pizarra',
    col: natural(lote.roof || '#5d6f86', 0.35, 0.95),
    zinc: '#6d7476'
  });
  taller.caja('hormigon', puertaX, 2.55, fondo / 2 + 0.6, 2.6, 0.14, 1.2, { col: '#c8c2b5', piso: 1, fijo: 1 });
  taller.tubo(
    'metal',
    [
      [puertaX + 1.1, 0.1, fondo / 2 + 1.05],
      [puertaX + 1.1, 2.55, fondo / 2 + 1.05]
    ],
    0.05,
    8,
    { col: OSCURO }
  );
  taller.tubo(
    'metal',
    [
      [puertaX + 0.9, 0.1, fondo / 2 + 1.05],
      [puertaX + 0.9, 2.55, fondo / 2 + 1.05]
    ],
    0.05,
    8,
    { col: OSCURO }
  );
};
const frenteViejoConCornisa = (taller, casa) => {
  const { ancho, fondo, puertaX, alto, color } = casa;
  // casa vieja de pueblo: frente alto con cornisa y techo de chapa atrás
  const altoFrente = alto + 0.95;
  taller.lado('s', ancho, fondo, () => {
    taller.muro(ancho, altoFrente - alto, [], { col: color, y0: alto, pie: 1, tope: 1 });
    taller.muro(ancho, altoFrente - alto, [], { col: color, y0: alto, pie: 1, tope: 1 });
  });
  taller.poli(
    'revoque',
    [
      [ancho / 2, alto, fondo / 2 - 0.28],
      [-ancho / 2, alto, fondo / 2 - 0.28],
      [-ancho / 2, altoFrente, fondo / 2 - 0.28],
      [ancho / 2, altoFrente, fondo / 2 - 0.28]
    ],
    { col: color }
  );
  taller.caja('hormigon', 0, altoFrente, fondo / 2 - 0.1, ancho + 0.1, 0.08, 0.5, { col: HUESO, piso: 1, fijo: 1 });
  for (const lado of [1, -1])
    taller.poli(
      'revoque',
      [
        [(lado * ancho) / 2, alto, fondo / 2 - (lado > 0 ? 0 : 0.28)],
        [(lado * ancho) / 2, alto, fondo / 2 - (lado > 0 ? 0.28 : 0)],
        [(lado * ancho) / 2, altoFrente, fondo / 2 - (lado > 0 ? 0.28 : 0)],
        [(lado * ancho) / 2, altoFrente, fondo / 2 - (lado > 0 ? 0 : 0.28)]
      ],
      { col: color }
    );
  const z = fondo / 2;
  taller.cornisa(
    ancho,
    0.01,
    alto + 0.15,
    [
      [0, 0],
      [0.05, 0.02],
      [0.08, 0.1],
      [0.2, 0.16],
      [0.24, 0.24],
      [0.24, 0.3],
      [0, 0.34]
    ],
    { z: z - 0.005, col: BLANCO, lados: 's' }
  );
  taller.cornisa(
    ancho,
    0.01,
    0.0,
    [
      [0.05, 0],
      [0.05, 0.5],
      [0, 0.55]
    ],
    { z: z - 0.005, col: tono(color, 0.62), lados: 'x' }
  );
  if (taller.d)
    for (const x of [-ancho / 2 + 0.2, puertaX - 0.95, puertaX + 0.95, ancho / 2 - 0.2])
      taller.caja('liso', x, 0, z + 0.03, 0.32, alto + 0.15, 0.1, { col: BLANCO, sin: 'n' });
  taller.en(0, 0, -0.15, 0, () =>
    unAgua(taller, ancho - 0.1, fondo - 0.3, alto - 0.05, 0.7, { al: 0, av: 0, col: '#9b9f9d', muro: { col: color } })
  );
};
const faldonesDesparejos = (taller, casa, datosMuro) => {
  const { ancho, fondo, puertaX, alto } = casa;
  // dos faldones a distinta altura, con ventiluces
  taller.en(0, 0, -fondo * 0.14, 0, () => unAgua(taller, ancho, fondo * 0.72, alto, 1.15, { col: '#7d8584', al: 0.5, muro: datosMuro }));
  taller.en(0, 0, fondo * 0.36, PI, () =>
    unAgua(taller, ancho, fondo * 0.28, alto, 0.75, { col: '#7d8584', al: 0.1, av: 0.25, muro: { ...datosMuro } })
  );
  taller.caja('madera', puertaX, 2.55, fondo / 2 + 0.55, 2.8, 0.16, 1.1, { col: '#7a5839', piso: 1, fijo: 1 });
  for (const lado of [-1.2, 1.2]) taller.caja('madera', puertaX + lado, 0, fondo / 2 + 0.95, 0.14, 2.55, 0.14, { col: '#7a5839' });
};
const techoDeCasaMedia = (taller, lote, casa, datosMuro) => {
  const { ancho, fondo, puertaX, alto, estilo, altoTecho, colorTecho } = casa,
    datosTecho = { muro: datosMuro, col: colorTecho };
  if (estilo === 0) {
    dosAguas(taller, ancho, fondo, alto, altoTecho, datosTecho);
    galeria(taller, puertaX, fondo / 2, 2.5, 1.15, 2.95, { col: colorTecho, poste: 'ladrillo' });
  } else if (estilo === 1) hastialSobreLaCochera(taller, casa, datosTecho);
  else if (estilo === 2) {
    cuatroAguas(taller, ancho, fondo, alto, altoTecho, { col: colorTecho });
    galeria(taller, puertaX, fondo / 2, 2.4, 1.15, 2.95, { col: colorTecho, poste: 'columna' });
  } else if (estilo === 3) techoDePizarra(taller, lote, casa, datosTecho);
  else if (estilo === 4) frenteViejoConCornisa(taller, casa);
  else faldonesDesparejos(taller, casa, datosMuro);
};
// chimenea, panel solar, tanque y antena
const remateDeCasaMedia = (taller, casa) => {
  const { ancho, fondo, i, alto, estilo, altoTecho } = casa;
  if (estilo < 4) {
    chimenea(taller, -ancho * 0.3, alto + 0.5, -fondo * 0.2, altoTecho + 0.55);
    if (i % 2)
      taller.en(
        ancho * 0.22,
        alto + altoTecho * 0.42 + 0.16,
        fondo * 0.29,
        0,
        () => solar(taller, 0, 0.12, 0, 1.9, 1.1, 0),
        Math.atan2(altoTecho, fondo / 2)
      );
  }
  if (i % 3 !== 1)
    tanque(
      taller,
      ancho * 0.28,
      alto + (estilo === 4 ? 0.9 : estilo < 4 ? altoTecho * 0.35 : 1.0),
      -fondo * 0.3,
      0.5,
      ['#33506b', '#4a4f52', '#b9b3a4'][i % 3]
    );
  antena(taller, -ancho * 0.1, alto + (estilo < 4 ? altoTecho : 1.2), -0.2, 1.7);
};
const casaMedia = (taller, lote, opciones) => {
  const casa = rasgosDeCasaMedia(taller, lote, opciones),
    { ancho, fondo, puertaX, cocheraX, alto } = casa;
  const datosMuro = paredesDeCasaMedia(taller, casa);
  techoDeCasaMedia(taller, lote, casa, datosMuro);
  remateDeCasaMedia(taller, casa);
  patioCasa(taller, ancho, fondo, alto, { px: puertaX, gx: cocheraX });
  if (lote.pil) pileta(taller, ancho / 2 + 2.6, -0.3, 2.9, 6);
};

const rasgosDeCasaAlta = (lote, opciones) => {
  const { w: ancho, d: fondo, i, px: puertaX, gx: cocheraX } = medidas(lote),
    alto = 5.9,
    color = opciones.color ? aLineal(opciones.color) : aLineal(MUROS[(i * 3 + 1) % 8]),
    colorTecho = natural(lote.roof || '#8c4a34', 0.62, 0.92),
    variante = i % 3,
    colorMarco = variante === 1 ? '#5a4636' : BLANCO,
    datosAlta = variante === 1 ? { mat: 'ladrillo', col: '#ffffff' } : { col: color },
    marcos = { marco: colorMarco, guarda: variante === 1 ? 0 : BLANCO, postigos: variante === 2 ? PUERTAS[i % 6] : 0 };
  return { ancho, fondo, i, puertaX, cocheraX, alto, color, colorTecho, variante, colorMarco, datosAlta, marcos };
};
const plantaBajaDeCasaAlta = (taller, casa) => {
  const { ancho, fondo, i, puertaX, cocheraX, color, variante, colorMarco, datosAlta, marcos } = casa;
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: 3,
    ...(variante === 1 ? { col: color } : datosAlta),
    zoc: { h: 0.5, mat: 'piedra', col: '#b8ab98' },
    tope: 1,
    s: [
      datosVentana(-4.6, 0.8, 2, 1.5, { marco: colorMarco, reja: variante === 0 ? HIERRO : 0 }),
      datosVentana(-2.1, 0.8, 1.1, 1.5, { marco: colorMarco }),
      datosPuerta(puertaX, 1.2, 2.35, { col: PUERTAS[(i + 2) % 6], marco: colorMarco }),
      datosVentana(1.9, 0.8, 1.1, 1.5, { marco: colorMarco }),
      datosPuerta(cocheraX, 2.9, 2.35, { tipo: 'porton', col: '#6f5138', filas: 5, marco: colorMarco })
    ],
    e: [datosVentana(-2.6, 0.9, 1.4, 1.3, marcos), datosVentana(2.4, 0.9, 1.4, 1.3, marcos)],
    o: [datosVentana(-2.4, 0.9, 1.4, 1.3, marcos), datosVentana(2.2, 1.4, 0.8, 0.7, { marco: colorMarco })],
    n: [
      datosPuerta(-3.6, 2.6, 2.2, { tipo: 'vidrio', piso: 0, marco: colorMarco }),
      datosVentana(1.4, 1.1, 1.4, 1.1, marcos),
      datosVentana(4.6, 1.1, 1, 1.1, marcos)
    ]
  });
};
const plantaAltaDeCasaAlta = (taller, casa) => {
  const { ancho, fondo, alto, colorMarco, datosAlta, marcos } = casa;
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto - 3,
    y: 3,
    ...datosAlta,
    pie: 1,
    s: [
      datosVentana(-4.6, 0.75, 1.5, 1.4, marcos),
      datosPuerta(-0.95 + 0.0, 2.4, 2.15, { tipo: 'vidrio', piso: 0, marco: colorMarco }),
      datosVentana(2.2, 0.75, 0.9, 1.4, marcos),
      datosVentana(4.7, 0.75, 1.5, 1.4, marcos)
    ],
    e: [datosVentana(-2.4, 0.8, 1.3, 1.3, marcos), datosVentana(2.2, 0.8, 1.3, 1.3, marcos)],
    o: [datosVentana(-2.4, 0.8, 1.3, 1.3, marcos), datosVentana(2.2, 1.2, 0.8, 0.8, { marco: colorMarco })],
    n: [
      datosVentana(-4.4, 0.8, 1.4, 1.3, marcos),
      datosVentana(0, 1.2, 0.8, 0.8, { marco: colorMarco }),
      datosVentana(4.4, 0.8, 1.4, 1.3, marcos)
    ]
  });
};
const balconDeCasaAlta = (taller, casa) => {
  const { ancho, fondo, variante } = casa;
  taller.cornisa(
    ancho,
    fondo,
    2.95,
    [
      [0, 0],
      [0.07, 0.04],
      [0.07, 0.18],
      [0, 0.24]
    ],
    { col: BLANCO }
  );
  taller.caja('hormigon', -0.95, 2.82, fondo / 2 + 0.65, 3.6, 0.18, 1.3, { col: '#cfc8ba', piso: 1, fijo: 1 });
  taller.en(0, 3, fondo / 2 + 1.24, 0, () => baranda(taller, -2.7, 0.8, 0, 0));
  for (const lado of [-2.72, 0.82]) taller.en(lado, 3, fondo / 2 + 0.62, PI / 2, () => baranda(taller, -0.62, 0.62, 0, 0));
  for (const corre of [-2.6, 0.7])
    taller.caja(variante === 1 ? 'madera' : 'liso', corre, 0, fondo / 2 + 1.15, 0.2, 2.82, 0.2, {
      col: variante === 1 ? '#6e4d33' : BLANCO
    });
};
const techoDeCasaAlta = (taller, casa) => {
  const { ancho, fondo, alto, color, colorTecho, variante, datosAlta } = casa;
  if (variante === 2) cuatroAguas(taller, ancho, fondo, alto, 2.2, { col: colorTecho, al: 0.6 });
  else dosAguas(taller, ancho, fondo, alto, 2.5, { col: colorTecho, muro: datosAlta, al: 0.6 });
  if (variante === 0)
    taller.en(3.6, 0, fondo / 2 - 0.3, PI / 2, () => {
      dosAguas(taller, 1.6, 3.6, alto - 0.1, 1.35, { col: colorTecho, muro: datosAlta, al: 0.3, av: 0.25, canaleta: 0, ojo: 0 });
    });
  chimenea(taller, -ancho * 0.32, alto + 0.4, -fondo * 0.2, 2.7, {
    mat: variante === 2 ? 'revoque' : 'ladrillo',
    col: variante === 2 ? color : undefined,
    s: 0.75
  });
  tanque(taller, ancho * 0.24, alto + 0.75, -fondo * 0.3, 0.55, '#b9b3a4');
  antena(taller, 0.6, alto + 2.2, -0.3, 1.6);
};
const casaAlta = (taller, lote, opciones) => {
  // dos plantas
  const casa = rasgosDeCasaAlta(lote, opciones),
    { ancho, fondo, i, puertaX, cocheraX, alto, variante } = casa;
  taller.puerta = [puertaX, fondo / 2 + 0.15];
  plantaBajaDeCasaAlta(taller, casa);
  plantaAltaDeCasaAlta(taller, casa);
  balconDeCasaAlta(taller, casa);
  techoDeCasaAlta(taller, casa);
  patioCasa(taller, ancho, fondo, alto, { px: puertaX, gx: cocheraX });
  if (i % 2)
    taller.en(
      -1.4,
      alto + 1.12,
      fondo * 0.27,
      0,
      () => {
        for (const corre of [0, 1.8]) solar(taller, corre, 0.1, 0, 1.7, 1.1, 0);
      },
      Math.atan2(variante === 2 ? 2.2 : 2.5, fondo / 2)
    );
  if (lote.pil) pileta(taller, ancho / 2 + 2.6, -0.3, 2.9, 6);
};

// sin terminar arriba: losa con hierros en espera, el cuarto a medio hacer, el tanque y la ropa tendida
const azoteaConHierros = (taller, ancho, fondo, alto, ladrillo) => {
  azotea(taller, ancho, fondo, alto, { p: 0.35, mat: 'bloque', col: ladrillo.col, piso: 'hormigon', cpiso: '#a5a197' });
  for (const [x, z] of [
    [-ancho / 2 + 0.2, fondo / 2 - 0.2],
    [ancho / 2 - 0.2, fondo / 2 - 0.2],
    [0.3, fondo / 2 - 0.2],
    [-ancho / 2 + 0.2, -fondo / 2 + 0.2],
    [ancho / 2 - 0.2, -fondo / 2 + 0.2]
  ]) {
    taller.caja('hormigon', x, alto + 0.3, z, 0.26, 0.35, 0.26, { col: '#a5a197' });
    for (const correX of [-0.07, 0.07])
      for (const correZ of [-0.07, 0.07])
        taller.tubo(
          'metal',
          [
            [x + correX, alto + 0.6, z + correZ],
            [x + correX * 1.2, alto + 1.25, z + correZ]
          ],
          0.009,
          3,
          { col: '#7a4a35' }
        );
  }
  taller.caja('bloque', -ancho * 0.2, alto + 0.05, -fondo * 0.22, 2.6, 1.0, 2, { col: ladrillo.col, fijo: 1 });
  taller.caja('hormigon', -ancho * 0.2, alto + 1.05, -fondo * 0.22, 2.8, 0.12, 2.2, { col: '#a5a197', piso: 1 });
  tanque(taller, -ancho * 0.2, alto + 1.17, -fondo * 0.22, 0.6, '#33506b');
  if (taller.d) {
    const z = 1.2,
      ROPA = ['#b9c4cc', '#a5564a', '#d9cda8', '#6d8597'];
    for (const x of [0.8, 3.8])
      taller.tubo(
        'metal',
        [
          [x, alto, z],
          [x, alto + 1.7, z]
        ],
        0.02,
        4,
        { col: GRIS }
      );
    taller.tubo(
      'metal',
      [
        [0.8, alto + 1.65, z],
        [3.8, alto + 1.65, z]
      ],
      0.008,
      3,
      { col: '#d9d6cc' }
    );
    for (let j = 0; j < 4; j++)
      taller.poli(
        'tela',
        [
          [1.05 + j * 0.66, alto + 0.85, z + 0.03],
          [1.55 + j * 0.66, alto + 0.85, z + 0.05],
          [1.55 + j * 0.66, alto + 1.64, z],
          [1.05 + j * 0.66, alto + 1.64, z]
        ],
        { col: ROPA[j] }
      );
  }
};
const chapaConTanque = (taller, ancho, fondo, alto, ladrillo) => {
  unAgua(taller, ancho, fondo, alto, 0.85, { col: '#a3a7a4', muro: ladrillo });
  if (taller.d)
    for (let j = 0; j < 6; j++)
      taller.caja(j % 2 ? 'ladrillo' : 'bloque', taller.entre(-3.5, 3.5), alto + 0.5 + 0.05 * j, taller.entre(-1.5, 0), 0.3, 0.12, 0.2, {
        col: '#b9a898'
      });
  taller.caja('hormigon', ancho * 0.28, alto, -fondo * 0.36, 1.4, 1.35, 1.2, { col: '#aaa69c', fijo: 1 });
  tanque(taller, ancho * 0.28, alto + 1.35, -fondo * 0.36, 0.52, '#33506b');
};
const casaBaja = (taller, lote, opciones) => {
  // de material sin terminar: bloque a la vista a los costados, frente revocado a medias, chapa y hierros en espera
  const { w: ancho, d: fondo, i, px: puertaX, gx: cocheraX } = medidas(lote),
    alto = 2.75,
    color = opciones.color ? aLineal(opciones.color) : natural(lote.wall || '#d5c0a6', 0.8),
    ladrillo = { mat: 'bloque', col: i % 2 ? '#c08463' : '#b5b2aa' },
    colorMarco = i % 2 ? '#8b8f8e' : BLANCO,
    colorReja = i % 3 === 0 ? '#e0ddd2' : HIERRO;
  taller.puerta = [puertaX, fondo / 2 + 0.15];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    ...ladrillo,
    ms: i % 3 === 1 ? {} : { mat: 'revoque', col: color, zoc: { h: 0.4, col: tono(color, 0.6) } },
    s: [
      datosVentana(-ancho * 0.29, 0.95, 1.4, 1.15, { marco: colorMarco, reja: colorReja }),
      datosPuerta(puertaX, 0.95, 2.1, {
        col: ['#6d7a78', '#5b4632', '#7b3a30'][i % 3],
        mat: i % 3 === 1 ? 'madera' : 'liso',
        marco: colorMarco
      }),
      datosPuerta(cocheraX, 2.8, 2.3, { tipo: 'enrollar', col: '#8f999a', marco: '#7b8283' })
    ],
    e: [datosVentana(1.8, 1, 1.1, 1, { marco: colorMarco, reja: colorReja })],
    o: [datosVentana(-1.6, 1, 1.1, 1, { marco: colorMarco }), datosVentana(1.6, 1.4, 0.6, 0.5, { marco: colorMarco })],
    n: [datosVentana(-2.4, 1, 1.2, 1, { marco: colorMarco }), datosPuerta(1.4, 0.85, 2, { col: '#7d8583', mat: 'liso' })]
  });
  taller.cornisa(
    ancho,
    fondo,
    alto - 0.28,
    [
      [0, 0],
      [0.025, 0],
      [0.025, 0.28],
      [0, 0.28]
    ],
    { mat: 'hormigon', col: '#aaa69c' }
  );
  if (i % 2) azoteaConHierros(taller, ancho, fondo, alto, ladrillo);
  else chapaConTanque(taller, ancho, fondo, alto, ladrillo);
  taller.caja('chapa', puertaX, 2.3, fondo / 2 + 0.5, 1.7, 0.05, 1, { col: '#9aa0a0', piso: 1 });
  antena(taller, 1.4, alto + 0.6, 0, 1.6);
  patioCasa(taller, ancho, fondo, alto, { px: puertaX, gx: cocheraX });
};

// el tanque de agua sobre su torre de hierro
const torreDelTanque = (taller, ancho, fondo) => {
  const x = ancho / 2 + 1.2,
    z = -fondo / 2 + 0.6;
  for (const correX of [-0.55, 0.55])
    for (const correZ of [-0.55, 0.55])
      taller.viga('metal', [x + correX * 1.2, 0, z + correZ * 1.2], [x + correX, 3.9, z + correZ], 0.08, 0.08, { col: '#7f8688' });
  taller.caja('madera', x, 3.9, z, 1.5, 0.08, 1.5, { col: '#8a6a4a', piso: 1 });
  tanque(taller, x, 3.98, z, 0.62, '#b9b3a4');
  taller.tubo(
    'metal',
    [
      [x, 0, z],
      [x, 4, z]
    ],
    0.04,
    5,
    { col: '#8a9092' }
  );
};
const leñeraAlCostado = (taller, ancho, fondo) => {
  taller.lado('o', ancho, fondo, () => {
    for (let j = 0; j < 5; j++)
      for (let leño = 0; leño < 9 - j; leño++)
        taller.tubo(
          'madera',
          [
            [-1.2 + leño * 0.16 + j * 0.08, 0.08 + j * 0.14, 0.1],
            [-1.2 + leño * 0.16 + j * 0.08, 0.08 + j * 0.14, 0.6]
          ],
          0.075,
          5,
          { col: '#a5825c' }
        );
  });
};
const casaCampo = (taller, lote, opciones) => {
  // casa de campo: techo de chapa a cuatro aguas y galería a todo el frente
  const { w: ancho, d: fondo, i, px: puertaX, gx: cocheraX } = medidas(lote),
    alto = 3.2,
    color = opciones.color ? aLineal(opciones.color) : aLineal(['#e0d6c0', '#d8b9a4', '#dcd9cc'][i % 3]),
    colorTecho = ['#7d3f34', '#6f7a78', '#8a8f8c'][i % 3],
    verde = ['#3f5a4a', '#5a3d2b', '#3b4d61'][i % 3],
    marcos = { marco: BLANCO, postigos: verde };
  taller.puerta = [puertaX, fondo / 2 + 0.15];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: color,
    zoc: { h: 0.7, col: tono(color, 0.66) },
    s: [
      datosVentana(-3.2, 0.7, 1.1, 1.75, marcos),
      datosPuerta(puertaX, 1.1, 2.45, { col: verde, marco: BLANCO, hojas: 2 }),
      datosPuerta(cocheraX, 2.9, 2.4, { tipo: 'porton', col: '#7a5b3f', filas: 1, cols: 3, giro: 0 })
    ],
    e: [datosVentana(-2, 0.7, 1.1, 1.6, marcos), datosVentana(2, 0.7, 1.1, 1.6, marcos)],
    o: [datosVentana(-2, 0.7, 1.1, 1.6, marcos), datosVentana(2, 0.7, 1.1, 1.6, marcos)],
    n: [datosVentana(-3, 0.7, 1.1, 1.6, marcos), datosPuerta(0.4, 1, 2.3, { col: verde }), datosVentana(3.2, 0.7, 1.1, 1.6, marcos)]
  });
  cuatroAguas(taller, ancho, fondo, alto, 1.7, { mat: 'chapa', col: colorTecho, al: 0.35 });
  const salida = 1.15,
    desdeX = -ancho / 2,
    hastaX = cocheraX - 1.6;
  galeria(taller, (desdeX + hastaX) / 2, fondo / 2 + 0.02, hastaX - desdeX, salida, 3.05, {
    mat: 'chapa',
    col: colorTecho,
    n: 4,
    c: 0.35,
    cposte: BLANCO
  });
  taller.caja('losa', (desdeX + hastaX) / 2, 0, fondo / 2 + 0.6, hastaX - desdeX, 0.13, 1.2, { col: '#a65e45' });
  chimenea(taller, -ancho * 0.28, alto + 0.5, -0.6, 1.9);
  maceta(taller, -1.4, 0.13, fondo / 2 + 0.7, 0.22);
  maceta(taller, 1.35, 0.13, fondo / 2 + 0.8, 0.2);
  torreDelTanque(taller, ancho, fondo);
  if (taller.d) {
    leñeraAlCostado(taller, ancho, fondo);
    patioCasa(taller, ancho, fondo, alto, { px: puertaX, gx: cocheraX });
  }
};
const rasgosDeQuinta = (lote, opciones) => {
  const { w: ancho, d: fondo, i, px: puertaX, gx: cocheraX } = medidas(lote),
    alto = 3.1,
    colorMuro = opciones.color ? aLineal(opciones.color) : aLineal(['#e8e5dd', '#e0dbcf', '#e6e4df', '#dcd6c9'][i % 4]),
    colorMadera = ['#9a6f49', '#7f5f45', '#a77f57', '#74604e'][i % 4],
    negro = '#33383b',
    metales = { marco: negro, mmat: 'metal', g: 0.05 };
  return { ancho, fondo, i, puertaX, cocheraX, alto, colorMuro, colorMadera, negro, metales };
};
const plantaBajaDeQuinta = (taller, casa) => {
  const { ancho, fondo, puertaX, cocheraX, alto, colorMuro, colorMadera, negro, metales } = casa;
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: colorMuro,
    pie: 0.9,
    s: [
      datosVentana(-ancho / 2 + 3, 0.08, 4.6, 2.65, { ...metales, hojas: 4, alf: 0 }),
      datosPuerta(puertaX, 1.3, 2.6, { col: colorMadera, marco: negro, filas: 1 }),
      datosVentana(puertaX + 1.35, 0.1, 0.5, 2.6, { ...metales, hojas: 1, alf: 0 }),
      datosVentana(3.6, 1.7, 2, 0.8, { ...metales, hojas: 2 }),
      datosPuerta(cocheraX, 2.9, 2.5, { tipo: 'porton', col: '#4c5457', mat: 'liso', filas: 5, marco: negro })
    ],
    e: [
      datosVentana(2.6, 0.1, 3.4, 2.6, { ...metales, hojas: 3, alf: 0 }),
      datosVentana(-2.4, 0.1, 3, 2.6, { ...metales, hojas: 3, alf: 0 })
    ],
    o: [datosVentana(-2, 0.9, 1.6, 1.4, metales), datosVentana(2.4, 0.9, 1.6, 1.4, metales)],
    n: [datosVentana(-4.6, 0.1, 4.8, 2.5, { ...metales, hojas: 4, alf: 0 }), datosVentana(2.8, 1, 2.4, 1.3, metales)]
  });
  azotea(taller, ancho + 0.7, fondo + 0.5, alto, {
    p: 0.28,
    mat: 'revoque',
    col: colorMuro,
    piso: 'grava',
    cpiso: '#cfc9bc',
    cop: '#5d6467'
  });
  taller.poli(
    'hormigon',
    [
      [-ancho / 2 - 0.35, alto, -fondo / 2 - 0.25],
      [ancho / 2 + 0.35, alto, -fondo / 2 - 0.25],
      [ancho / 2 + 0.35, alto, fondo / 2 + 0.25],
      [-ancho / 2 - 0.35, alto, fondo / 2 + 0.25]
    ],
    { col: '#c9c4b8', f: 0.7 }
  );
};
// el volumen de madera corrido hacia un costado, con su baranda
const plantaAltaDeQuinta = (taller, casa) => {
  const { ancho, fondo, alto, colorMuro, colorMadera, metales } = casa;
  const anchoArriba = ancho * 0.6,
    fondoAlto = fondo - 2.2,
    centroX = -ancho / 2 + anchoArriba / 2 + 0.9,
    centroZ = -0.3,
    y = alto + 0.04;
  cuerpo(taller, {
    w: anchoArriba,
    d: fondoAlto,
    h: 2.95,
    y,
    x: centroX,
    z: centroZ,
    mat: 'madera',
    col: colorMadera,
    pie: 0.9,
    giro: 0,
    s: [
      datosVentana(-2.9, 0.25, 3.4, 2.3, { ...metales, hojas: 3, alf: 0 }),
      datosVentana(1.6, 0.25, 2.4, 2.3, { ...metales, hojas: 2, alf: 0 }),
      datosVentana(4.2, 0.25, 0.7, 2.3, { ...metales, hojas: 1, alf: 0 })
    ],
    e: [datosVentana(0, 0.5, 3.4, 1.9, { ...metales, hojas: 3 })],
    o: [datosVentana(1, 0.6, 2, 1.6, metales)],
    n: [datosVentana(-3, 0.9, 1.8, 1.2, metales), datosVentana(2.4, 0.9, 1.8, 1.2, metales)]
  });
  azotea(taller, anchoArriba + 0.8, fondoAlto + 1, y + 2.95, {
    x: centroX,
    z: centroZ + 0.1,
    p: 0.24,
    col: colorMuro,
    piso: 'grava',
    cpiso: '#cfc9bc',
    cop: '#5d6467'
  });
  taller.poli(
    'madera',
    [
      [centroX - anchoArriba / 2 - 0.4, y + 2.95, centroZ - fondoAlto / 2 - 0.4],
      [centroX + anchoArriba / 2 + 0.4, y + 2.95, centroZ - fondoAlto / 2 - 0.4],
      [centroX + anchoArriba / 2 + 0.4, y + 2.95, centroZ + fondoAlto / 2 + 0.6],
      [centroX - anchoArriba / 2 - 0.4, y + 2.95, centroZ + fondoAlto / 2 + 0.6]
    ],
    { col: '#a98560', f: 0.65 }
  );
  taller.en(0, y + 0.28, fondo / 2 + 0.12, 0, () =>
    baranda(taller, centroX - anchoArriba / 2, centroX + anchoArriba / 2, 0, 0, { h: 0.8, paso: 0.3 })
  );
};
const casaQuinta = (taller, lote, opciones) => {
  // de barrio cerrado: dos volúmenes blancos corridos, madera, ventanales, pérgola y pileta
  const casa = rasgosDeQuinta(lote, opciones),
    { ancho, fondo, puertaX, cocheraX, alto, negro } = casa;
  taller.puerta = [puertaX, fondo / 2 + 0.15];
  plantaBajaDeQuinta(taller, casa);
  plantaAltaDeQuinta(taller, casa);
  taller.caja('hormigon', puertaX + 0.4, 2.75, fondo / 2 + 0.75, 4, 0.16, 1.3, { col: '#5d6467', piso: 1, fijo: 1 });
  taller.caja('metal', puertaX + 2.25, 0, fondo / 2 + 1.25, 0.1, 2.75, 0.1, { col: negro });
  taller.caja('piedra', -0.0 + puertaX - 1.15, 0, fondo / 2 + 0.2, 0.5, 3.4, 0.5, { col: '#b3a793', fijo: 1 });
  for (let j = 0; j < 6; j++)
    taller.en(ancho * 0.36 + ((j % 3) - 1) * 1.75, alto + 0.32, -2.6 + floor(j / 3) * 2.6, 0, () =>
      solar(taller, 0, 0, 0, 1.65, 1.9, 0.28)
    );
  equipo(taller, ancho * 0.4, alto + 0.05, -fondo / 2 + 1, 1.1, 0.8, 0.8);
  if (taller.d) {
    cantero(taller, -ancho / 2 + 3, 0, fondo / 2 + 0.55, 5, 0.7, '#6b7072', ['#5f7a45', '#7b9355', '#8a6f8e', '#6d8a4a']);
    taller.caja('hormigon', puertaX, 0, fondo / 2 + 0.8, 2, 0.08, 1.5, { col: '#c4beb1' });
    taller.caja('hormigon', cocheraX, 0, fondo / 2 + 0.4, 3.1, 0.05, 0.8, { col: '#b1aca1' });
    taller.lado('s', ancho, fondo, () => {
      for (const x of [puertaX + 0.85, cocheraX - 1.7]) {
        taller.caja('metal', x, 1.8, 0.06, 0.09, 0.3, 0.1, { col: negro });
        taller.caja('lampara', x, 1.77, 0.06, 0.07, 0.03, 0.08, { col: '#f4eedd', piso: 1 });
      }
    });
  }
  pileta(taller, ancho / 2 + 3.5, 0.1 - 0.7, 3.2, 7.2);
};

const rasgosDeCasilla = (lote, opciones) => {
  const { w: ancho, d: fondo, i } = medidas(lote),
    alto = 2.35,
    arreglada = opciones.urbanizada,
    variante = i % 3,
    daAlSur = lote.y < 22.98,
    datosMuro = arreglada
      ? { mat: 'revoque', col: natural(['#f1d9a8', '#cfe0df', '#f0cfc0', '#dfe3c4', '#e9dcc8', '#d5dcea'][i % 6], 0.8) }
      : [
          { mat: 'bloque', col: '#bd7a58' },
          { mat: 'madera', col: '#8f7354' },
          { mat: 'bloque', col: '#b0aea6' }
        ][variante],
    colorMarco = arreglada ? BLANCO : ['#6b5138', '#7d8485', '#6b5138'][variante],
    colorPuerta = ['#58705c', '#66503a', '#4d6a80'][variante],
    puertaX = (0.45 - 0.5) * ancho,
    colorReja = i % 2 ? '#d8d4c8' : 0;
  return { ancho, fondo, i, alto, arreglada, variante, daAlSur, datosMuro, colorMarco, colorPuerta, puertaX, colorReja };
};
const paredesDeCasilla = (taller, casa) => {
  const { ancho, fondo, alto, arreglada, variante, daAlSur, datosMuro, colorMarco, colorPuerta, puertaX, colorReja } = casa;
  const ponePuerta = corrido =>
      datosPuerta(corrido, 0.85, 1.95, { col: colorPuerta, mat: variante === 1 ? 'madera' : 'liso', marco: colorMarco, filas: 2 }),
    poneVentana = (x, anchoVentana = 1, altoVentana = 0.9) =>
      datosVentana(x, 1, anchoVentana, altoVentana, { marco: colorMarco, reja: colorReja, g: 0.05, alf: arreglada ? HUESO : '#8d8576' });
  taller.puerta = daAlSur ? [puertaX, fondo / 2 + 0.3] : [ancho / 2 + 0.35, 0];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    ...datosMuro,
    s: daAlSur
      ? [poneVentana(-ancho * 0.35), ponePuerta(puertaX), poneVentana(ancho * 0.3)]
      : [poneVentana(-ancho * 0.3), poneVentana(ancho * 0.06, 0.9), poneVentana(ancho * 0.35)],
    e: daAlSur ? [poneVentana(-0.6)] : [ponePuerta(0), poneVentana(2, 0.7)],
    o: [poneVentana(0.8, 0.8)],
    n: [poneVentana(-1.5, 0.7, 0.6)]
  });
};
// sin arreglar: las columnas a la vista o el revoque a medias
const remiendosDeCasilla = (taller, casa) => {
  const { ancho, fondo, alto, arreglada, variante, puertaX } = casa;
  if (!arreglada && variante !== 1)
    for (const lado of [-1, 1])
      for (const z of [-1, 1])
        taller.caja('hormigon', lado * (ancho / 2 - 0.08), 0, z * (fondo / 2 - 0.08), 0.22, alto, 0.22, { col: '#a19d93', sin: 't' });
  if (!arreglada && variante === 0)
    taller.lado('s', ancho, fondo, () =>
      taller.poli(
        'revoque',
        [
          [puertaX + 0.5, 0, 0.012],
          [ancho / 2 - 0.2, 0, 0.012],
          [ancho / 2 - 0.5, 1.2, 0.012],
          [ancho * 0.2, 1.7, 0.012],
          [puertaX + 0.6, 1.5, 0.012]
        ],
        { col: '#b5aea0' }
      )
    );
};
const techoDeCasilla = (taller, casa) => {
  const { ancho, fondo, i, alto, arreglada, variante, datosMuro } = casa;
  const colorTecho = arreglada ? '#8b9699' : ['#8f9490', '#93705a', '#858d8e'][i % 3];
  unAgua(taller, ancho, fondo, alto, 0.55, { col: colorTecho, muro: datosMuro, av: 0.3, al: 0.45, g: 0.04 });
  const alturaTecho = z => alto + (0.55 * (fondo / 2 - z)) / fondo + 0.05,
    inclina = Math.atan2(0.55, fondo);
  if (!arreglada) {
    const centro = -ancho / 2 + 0.9 + variante * 1.5;
    taller.en(
      centro + 1,
      alturaTecho(-0.6),
      -0.6,
      0,
      () => taller.caja('chapa', 0, 0, 0, 2.4, 0.03, 2.6, { col: ['#6d8b96', '#a5835a', '#b9b4a6'][variante] }),
      inclina
    );
    if (taller.d) {
      for (const [x, z] of [
        [-2.4, 1.6],
        [0.8, -0.6],
        [2.6, 1.4],
        [-1, 2.2],
        [3, -2]
      ])
        taller.caja('ladrillo', x, alturaTecho(z), z, 0.3, 0.14, 0.22, { col: '#c9b8a8' });
      taller.en(
        -2.6,
        alturaTecho(-1.4),
        -1.4,
        0,
        () =>
          taller.torno(
            'liso',
            0,
            0,
            0,
            [
              [0.2, 0],
              [0.33, 0.03],
              [0.33, 0.14],
              [0.2, 0.18],
              [0.19, 0.02]
            ],
            12,
            { col: '#26282a' }
          ),
        inclina
      );
    }
  }
  tanque(taller, ancho / 2 - 1.4, alturaTecho(-fondo / 2 + 1.1) - 0.1, -fondo / 2 + 1.1, 0.48, arreglada ? '#cfcabd' : '#33506b');
};
// poste, soga con ropa, cajón, maceta y caño del costado
const fondoDeCasilla = (taller, casa) => {
  const { ancho, fondo, alto, arreglada } = casa;
  const x = -ancho / 2 - 0.7;
  for (const z of [fondo / 2 + 0.8, -fondo / 2 + 0.5])
    taller.tubo(
      'madera',
      [
        [x, 0, z],
        [x + 0.05, 2.1, z]
      ],
      0.045,
      5,
      { col: '#7d6952' }
    );
  taller.tubo(
    'liso',
    [
      [x + 0.05, 2, fondo / 2 + 0.8],
      [x + 0.05, 1.85, 0],
      [x + 0.05, 2, -fondo / 2 + 0.5]
    ],
    0.008,
    3,
    { col: '#d8d4c8' }
  );
  for (let j = 0; j < 6; j++) {
    const z = fondo / 2 + 0.2 - j * 0.85,
      color = taller.uno(['#a84a3c', '#d9d4c4', '#4a6f96', '#c79a45', '#7d5a70', '#5f7d66']),
      largo = taller.entre(0.45, 0.75),
      y = 1.93 - 0.08 * seno((j / 5) * PI);
    taller.poli(
      'tela',
      [
        [x + 0.04, y - largo, z],
        [x + 0.1, y - largo, z - 0.5],
        [x + 0.05, y, z - 0.5],
        [x + 0.05, y, z]
      ],
      { col: color }
    );
  }
  taller.caja('madera', ancho * 0.1, 0, fondo / 2 + 0.5, 0.9, 0.4, 0.4, { col: '#9b7c58' });
  maceta(taller, ancho * 0.1 + 0.7, 0, fondo / 2 + 0.45, 0.16, '#cfcabd');
  if (!arreglada && taller.d) {
    taller.caja('bloque', ancho / 2 + 0.5, 0, -1.6, 0.8, 0.75, 1.2, { col: '#bd7a58' });
    taller.tubo(
      'metal',
      [
        [ancho / 2 - 0.2, 0, -fondo / 2 - 0.1],
        [ancho / 2 - 0.2, alto + 1.4, -fondo / 2 - 0.1]
      ],
      0.03,
      5,
      { col: '#8a9092' }
    );
  }
};
const casaVilla = (taller, lote, opciones) => {
  // casilla: ladrillo sin revocar, madera o bloque, chapa con piedras encima. Con o.urbanizada queda revocada y pintada
  const casa = rasgosDeCasilla(lote, opciones),
    { ancho, fondo, alto } = casa;
  paredesDeCasilla(taller, casa);
  remiendosDeCasilla(taller, casa);
  techoDeCasilla(taller, casa);
  if (!taller.d) return;
  fondoDeCasilla(taller, casa);
  antena(taller, -ancho * 0.2, alto + 0.4, -0.4, 1.4);
  taller.cil('chapa', -ancho / 2 + 0.5, 0, fondo / 2 + 0.6, 0.29, 0.85, 12, { col: '#46708a' });
};

// ───── casa en obra: sube a medida que se paga. avance va de 0 a 1 ─────
const GRIS_OBRA = '#b1ada3',
  MADERA_OBRA = '#b08a5a';
const medidasDeObra = (lote, avance) => {
  const { w: ancho, d: fondo, px: puertaX, gx: cocheraX } = medidas(lote),
    alto = lote.k === 'villa' ? 2.35 : 3,
    dosPisos = lote.k === 'alto' || lote.k === 'country',
    altoTotal = dosPisos ? 5.9 : alto,
    tramo = (desde, hasta) => max(0, min(1, (avance - desde) / (hasta - desde))),
    ladrillo = { mat: lote.k === 'country' ? 'bloque' : 'ladrillo', col: lote.k === 'country' ? '#b5b2aa' : '#ffffff' };
  return { ancho, fondo, puertaX, cocheraX, alto, dosPisos, altoTotal, tramo, ladrillo, avance };
};
// la tierra removida y, encima, las zanjas o la platea
const terrenoDeObra = (taller, obra) => {
  const { ancho, fondo, avance } = obra;
  taller.poli(
    'tierra',
    [
      [-ancho / 2 - 1, 0.03, fondo / 2 + 1.6],
      [ancho / 2 + 1, 0.03, fondo / 2 + 1.6],
      [ancho / 2 + 1, 0.03, -fondo / 2 - 0.8],
      [-ancho / 2 - 1, 0.03, -fondo / 2 - 0.8]
    ],
    { col: '#b9a486' }
  );
  if (avance < 0.1) {
    for (const z of [-fondo / 2, fondo / 2, 0]) taller.caja('tierra', 0, 0, z, ancho + 0.6, 0.28, 0.5, { col: '#8a7458', fijo: 1 });
    for (const x of [-ancho / 2, ancho / 2, 0.5]) taller.caja('tierra', x, 0, 0, 0.5, 0.28, fondo + 0.6, { col: '#8a7458', fijo: 1 });
  } else taller.caja('hormigon', 0, 0, 0, ancho + 0.2, 0.18, fondo + 0.2, { col: GRIS_OBRA, fijo: 1 });
};
const columnasDeObra = (taller, obra) => {
  const { ancho, fondo, altoTotal, tramo, avance } = obra;
  const columnasX = [-ancho / 2 + 0.13, -ancho / 6, ancho / 6 + 0.4, ancho / 2 - 0.13],
    columnasZ = [-fondo / 2 + 0.13, fondo / 2 - 0.13],
    altoColumna = tramo(0.08, 0.3) * altoTotal;
  if (avance >= 0.1)
    for (const x of columnasX)
      for (const z of columnasZ) {
        taller.caja('hormigon', x, 0.18, z, 0.26, max(0.4, altoColumna), 0.26, { col: GRIS_OBRA, fijo: 1 });
        if (avance < 0.62)
          for (const correX of [-0.07, 0.07])
            for (const correZ of [-0.07, 0.07])
              taller.tubo(
                'metal',
                [
                  [x + correX, altoColumna, z + correZ],
                  [x + correX, altoColumna + 0.75, z + correZ]
                ],
                0.008,
                3,
                { col: '#7a4a35' }
              );
      }
};
// las cuatro paredes de un piso, hasta donde llegaron, con su cara de adentro
const levantaPisoDeObra = (taller, obra, revoque, y, altoPiso, { frente, este, oeste, contra }) => {
  const { ancho, fondo, ladrillo } = obra;
  if (altoPiso < 0.15) return;
  const corta = huecos =>
      huecos.filter(q => q[1] < altoPiso - 0.1).map(q => ({ x: q[0], y: q[1], w: q[2], h: min(q[3], altoPiso - q[1]), prof: 0.2 })),
    levantaMuro = (cara, huecos) =>
      taller.lado(
        cara,
        ancho,
        fondo,
        () => {
          taller.muro(cara === 's' || cara === 'n' ? ancho : fondo, altoPiso, corta(huecos), {
            ...(cara === 's' ? revoque : ladrillo),
            pie: 0.9,
            tope: 1
          });
          if (taller.d)
            for (const hueco of huecos)
              if (altoPiso > hueco[1] + hueco[3] + 0.2)
                taller.caja('hormigon', hueco[0], hueco[1] + hueco[3], 0.01, hueco[2] + 0.5, 0.18, 0.04, { col: GRIS_OBRA });
        },
        y + 0.18
      );
  levantaMuro('s', frente);
  levantaMuro('e', este);
  levantaMuro('o', oeste);
  levantaMuro('n', contra);
  for (const cara of ['s', 'n', 'e', 'o']) {
    const largo = cara === 's' || cara === 'n' ? ancho : fondo;
    taller.lado(
      cara,
      ancho,
      fondo,
      () => {
        taller.poli(
          'ladrillo',
          [
            [-largo / 2, altoPiso, 0],
            [largo / 2, altoPiso, 0],
            [largo / 2, altoPiso, -0.2],
            [-largo / 2, altoPiso, -0.2]
          ],
          { col: '#d8cfc4' }
        );
        taller.en(0, 0, -0.2, PI, () =>
          taller.muro(
            largo - 0.4,
            altoPiso,
            corta({ s: frente, e: este, o: oeste, n: contra }[cara]).map(q => ({ ...q, x: -q.x, prof: 0 })),
            { ...ladrillo, pie: 0.85, tope: 1 }
          )
        );
      },
      y + 0.18
    );
  }
};
const paredesDeObra = (taller, obra, altoMuros) => {
  const { ancho, fondo, puertaX, cocheraX, alto, dosPisos, tramo, ladrillo } = obra;
  const revoque = tramo(0.88, 1) > 0.4 ? { mat: 'revoque', col: '#bdb7a9' } : ladrillo;
  const huecosFrente = [
      [(-ancho / 2 + puertaX) / 2 - 0.2, 0.95, 1.6, 1.25],
      [puertaX, 0, 1, 2.2],
      [cocheraX, 0, 2.9, 2.35]
    ],
    huecosLado = [
      [-fondo * 0.22, 1, 1.2, 1.2],
      [fondo * 0.22, 1, 1.2, 1.2]
    ];
  levantaPisoDeObra(taller, obra, revoque, 0, min(altoMuros, alto - 0.2), {
    frente: huecosFrente,
    este: huecosLado,
    oeste: huecosLado,
    contra: [
      [-ancho * 0.28, 1, 1.4, 1.2],
      [ancho * 0.2, 0, 0.9, 2.1]
    ]
  });
  if (dosPisos && altoMuros > 3) {
    taller.caja('hormigon', 0, 2.95, 0, ancho + 0.1, 0.2, fondo + 0.1, { col: GRIS_OBRA, fijo: 1, piso: 1 });
    levantaPisoDeObra(taller, obra, revoque, 2.97, min(altoMuros - 3, 2.6), {
      frente: [
        [-ancho * 0.33, 0.8, 1.5, 1.4],
        [0, 0.8, 1.5, 1.4],
        [ancho * 0.33, 0.8, 1.5, 1.4]
      ],
      este: huecosLado,
      oeste: huecosLado,
      contra: huecosLado
    });
  }
};
const tirantesDeObra = (taller, obra, altoTecho) => {
  const { ancho, fondo, altoTotal, avance } = obra,
    pendiente = altoTecho / (fondo / 2),
    aleroZ = fondo / 2 + 0.45;
  taller.cornisa(
    ancho,
    fondo,
    altoTotal - 0.1,
    [
      [0, 0],
      [0.03, 0],
      [0.03, 0.28],
      [0, 0.28]
    ],
    { mat: 'hormigon', col: GRIS_OBRA }
  );
  const tirantes = round(ancho / 0.8);
  if (avance < 0.97)
    for (let j = 0; j <= tirantes; j++)
      for (const lado of [-1, 1]) {
        const x = -ancho / 2 + (ancho * j) / tirantes;
        taller.viga('madera', [x, altoTotal - pendiente * 0.45 + 0.15, lado * aleroZ], [x, altoTotal + altoTecho + 0.1, 0], 0.07, 0.15, {
          col: MADERA_OBRA
        });
      }
  taller.viga('madera', [-ancho / 2 - 0.3, altoTotal + altoTecho + 0.1, 0], [ancho / 2 + 0.3, altoTotal + altoTecho + 0.1, 0], 0.08, 0.18, {
    col: MADERA_OBRA,
    fijo: 1
  });
};
const tejasDeObra = (taller, lote, obra, altoTecho) => {
  const { ancho, fondo, altoTotal, tramo } = obra,
    pendiente = altoTecho / (fondo / 2),
    aleroZ = fondo / 2 + 0.45;
  const puesto = tramo(0.72, 0.95),
    largoTeja = (ancho + 0.6) * puesto;
  if (puesto > 0.02)
    for (const giro of [0, PI])
      taller.en(0, 0, 0, giro, () => {
        const desde = giro ? ancho / 2 + 0.3 - largoTeja : -ancho / 2 - 0.3;
        taller.poli(
          'teja',
          [
            [desde, altoTotal - pendiente * 0.45 + 0.28, aleroZ],
            [desde + largoTeja, altoTotal - pendiente * 0.45 + 0.28, aleroZ],
            [desde + largoTeja, altoTotal + altoTecho + 0.24, 0],
            [desde, altoTotal + altoTecho + 0.24, 0]
          ],
          { col: natural(lote.roof || TEJA[0], 0.62, 0.92) }
        );
        taller.poli(
          'madera',
          [
            [desde, altoTotal + altoTecho + 0.2, 0],
            [desde + largoTeja, altoTotal + altoTecho + 0.2, 0],
            [desde + largoTeja, altoTotal - pendiente * 0.45 + 0.24, aleroZ],
            [desde, altoTotal - pendiente * 0.45 + 0.24, aleroZ]
          ],
          { col: MADERA_OBRA, f: 0.6 }
        );
        puntas(
          taller,
          desde,
          desde + largoTeja,
          altoTotal - pendiente * 0.45 + 0.28,
          aleroZ + 0.01,
          natural(lote.roof || TEJA[0], 0.62, 0.92)
        );
      });
};
const hastialesDeObra = (taller, obra, altoTecho) => {
  const { ancho, fondo, altoTotal, ladrillo } = obra;
  for (const cara of ['e', 'o'])
    taller.lado(
      cara,
      ancho,
      fondo,
      () =>
        taller.poli(
          ladrillo.mat,
          [
            [(-fondo / 2) * 0.96, 0, -0.02],
            [(fondo / 2) * 0.96, 0, -0.02],
            [0, altoTecho * 0.96, -0.02]
          ],
          { col: ladrillo.col }
        ),
      altoTotal + 0.1
    );
};
const techoDeObra = (taller, lote, obra) => {
  const { ancho, fondo, altoTotal } = obra;
  if (lote.k === 'country' || lote.k === 'villa' || lote.k === 'bajo') {
    taller.caja('hormigon', 0, altoTotal, 0, ancho + 0.5, 0.2, fondo + 0.5, { col: GRIS_OBRA, fijo: 1, piso: 1 });
  } else {
    const altoTecho = 2.1;
    tirantesDeObra(taller, obra, altoTecho);
    tejasDeObra(taller, lote, obra, altoTecho);
    hastialesDeObra(taller, obra, altoTecho);
  }
};
const andamioDeObra = (taller, obra, altoMuros) => {
  const { ancho, fondo, altoTotal } = obra;
  const zAdentro = fondo / 2 + 0.35,
    zAfuera = fondo / 2 + 1.2,
    paños = 4,
    altoAndamio = min(altoTotal + 1, max(2.2, altoMuros + 1.2));
  for (let j = 0; j <= paños; j++)
    for (const z of [zAdentro, zAfuera])
      taller.tubo(
        'metal',
        [
          [-ancho / 2 + (ancho * j) / paños, 0, z],
          [-ancho / 2 + (ancho * j) / paños, altoAndamio, z]
        ],
        0.025,
        5,
        { col: '#b08a35' }
      );
  for (let y = 1.7; y < altoAndamio; y += 1.9) {
    for (const z of [zAdentro, zAfuera])
      taller.tubo(
        'metal',
        [
          [-ancho / 2, y, z],
          [ancho / 2, y, z]
        ],
        0.022,
        4,
        { col: '#b08a35' }
      );
    for (const tablon of [0, 0.28, 0.56])
      taller.caja('madera', 0, y + 0.03, zAdentro + 0.14 + tablon, ancho + 0.3, 0.04, 0.26, { col: MADERA_OBRA, piso: 1 });
    taller.tubo(
      'metal',
      [
        [-ancho / 2, y + 0.95, zAfuera],
        [ancho / 2, y + 0.95, zAfuera]
      ],
      0.02,
      4,
      { col: '#b08a35' }
    );
  }
  for (const j of [0, 2])
    taller.tubo(
      'metal',
      [
        [-ancho / 2 + (ancho * j) / paños, 0.1, zAfuera],
        [-ancho / 2 + (ancho * (j + 1)) / paños, altoAndamio - 0.3, zAfuera]
      ],
      0.02,
      4,
      { col: '#b08a35' }
    );
};
// la arena, la piedra y los pallets que esperan al costado
const acopioDeObra = (taller, obra) => {
  const { ancho, fondo, avance } = obra;
  montana(taller, 'arena', ancho / 2 + 1.3, fondo / 2 - 0.4, 1.15, 0.95, '#e6d9bd');
  montana(taller, 'grava', ancho / 2 + 1.3, fondo / 2 - 3, 1, 0.8, '#cfccc4');
  if (avance < 0.9) {
    pallet(taller, -ancho / 2 - 0.9, 0, fondo / 2 - 0.5, 1.1, 1.0 * (1 - avance * 0.6), 1.1, 'ladrillo', '#ffffff', 0.1);
    pallet(taller, -ancho / 2 - 0.9, 0, fondo / 2 - 2.2, 1, 0.55, 0.8, 'hormigon', '#cfccc4', -0.1);
  }
};
// la hormigonera, las tablas y el cartel
const herramientasDeObra = (taller, obra) => {
  const { ancho, fondo } = obra;
  taller.en(ancho / 2 + 0.9, 0, fondo / 2 + 1.1, 0.5, () => {
    taller.en(
      0,
      0.85,
      0,
      0,
      () =>
        taller.torno(
          'metal',
          0,
          0,
          0,
          [
            [0.16, -0.35],
            [0.38, -0.1],
            [0.38, 0.15],
            [0.2, 0.5],
            [0.22, 0.52],
            [0.17, 0.3]
          ],
          12,
          { col: '#b5552f' }
        ),
      0,
      0.5
    );
    for (const lado of [-0.35, 0.35]) {
      taller.viga('metal', [-0.35, 0, lado], [0, 0.8, lado], 0.05, 0.05, { col: '#3b4042' });
      taller.viga('metal', [0.35, 0, lado], [0, 0.8, lado], 0.05, 0.05, { col: '#3b4042' });
    }
  });
  for (let j = 0; j < 7; j++)
    taller.caja('madera', -ancho * 0.2, 0.05 + j * 0.05, fondo / 2 + 1.7 + (j % 3) * 0.04, 3, 0.045, 0.2, { col: MADERA_OBRA });
  taller.lado('s', ancho, fondo, () => {
    taller.caja('madera', -ancho / 2 + 1, 0.6, 1.75, 1.7, 0.9, 0.04, { col: '#d9d2bf' });
    taller.letras('OBRA', -ancho / 2 + 1, 0.85, 1.775, 0.38, '#8a3b2e');
    for (const lado of [-0.7, 0.7]) taller.caja('madera', -ancho / 2 + 1 + lado, 0, 1.72, 0.07, 1.5, 0.05, { col: MADERA_OBRA });
  });
};
const obraCasa = (taller, lote, avance) => {
  const obra = medidasDeObra(lote, avance),
    { fondo, puertaX, altoTotal, tramo } = obra;
  taller.puerta = [puertaX, fondo / 2 + 0.3];
  terrenoDeObra(taller, obra);
  const altoMuros = (altoTotal + 0.4) * tramo(0.1, 0.62);
  columnasDeObra(taller, obra);
  paredesDeObra(taller, obra, altoMuros);
  if (avance > 0.62) techoDeObra(taller, lote, obra);
  if (avance > 0.2 && avance < 0.97 && taller.d) andamioDeObra(taller, obra, altoMuros);
  acopioDeObra(taller, obra);
  if (taller.d) herramientasDeObra(taller, obra);
};

const loteLibre = (taller, lote) => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    esquinas = [
      [-ancho / 2, -fondo / 2],
      [ancho / 2, -fondo / 2],
      [ancho / 2, fondo / 2],
      [-ancho / 2, fondo / 2]
    ];
  taller.poli(
    'pasto',
    [
      [-ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, -fondo / 2],
      [-ancho / 2, 0.03, -fondo / 2]
    ],
    { col: '#d8d2a8' }
  );
  for (const [x, z] of esquinas) {
    taller.caja('madera', x, 0, z, 0.07, 1, 0.07, { col: '#b08a5a' });
    taller.caja('liso', x, 0.92, z, 0.08, 0.12, 0.08, { col: '#a5463a' });
  }
  for (let i = 0; i < 4; i++) {
    const punto = esquinas[i],
      proximo = esquinas[(i + 1) % 4];
    taller.tubo(
      'liso',
      [
        [punto[0], 0.7, punto[1]],
        [proximo[0], 0.7, proximo[1]]
      ],
      0.008,
      3,
      { col: '#e6e2d8' }
    );
  }
  for (let i = 0; i < 14; i++)
    taller.mata(
      taller.entre(-ancho / 2 + 0.5, ancho / 2 - 0.5),
      0,
      taller.entre(-fondo / 2 + 0.5, fondo / 2 - 0.5),
      taller.entre(0.2, 0.5),
      taller.entre(0.3, 0.8),
      taller.uno(['#8a9a52', '#a19a58', '#6f8a48']),
      4
    );
  taller.lado('s', ancho, fondo, () => {
    const x = ancho * 0.1;
    for (const lado of [-0.75, 0.75]) taller.caja('madera', x + lado, 0, -0.6, 0.08, 1.7, 0.08, { col: '#8a6a4a' });
    taller.caja('liso', x, 0.95, -0.55, 1.9, 0.75, 0.04, { col: '#e8e5da', fijo: 1 });
    taller.letras('LIBRE', x, 1.12, -0.52, 0.42, '#2d5f44');
  });
  taller.puerta = [0, fondo / 2];
};

// ───── edificios públicos ─────
const TIPO = {};
const circulo = (radio, cantidad = 20) =>
  Array.from({ length: cantidad + 1 }, (_, i) => [-radio * coseno((i / cantidad) * 2 * PI), radio * seno((i / cantidad) * 2 * PI)]);
const roseton = (taller, x, y, z, radio, opciones = {}) => {
  const puntos = taller.d ? 20 : 8,
    corre = puntos => puntos.map(p => [p[0] + x, p[1] + y]),
    aroGrande = circulo(radio * 1.22, puntos),
    aroChico = circulo(radio, puntos),
    piedra = { col: opciones.col || PIEDRA };
  taller.poli(
    'vitral',
    aroChico
      .slice(0, -1)
      .reverse()
      .map(p => [p[0] + x, p[1] + y, z + 0.02])
  );
  if (!taller.d) return;
  taller.banda('liso', corre(aroGrande), corre(aroChico), z, z + 0.14, { ...piedra, fuera: 1 });
  taller.banda('liso', corre(circulo(radio * 0.32, 12)), corre(circulo(radio * 0.2, 12)), z + 0.02, z + 0.09, { ...piedra, fuera: 1 });
  for (let i = 0; i < 8; i++) {
    const angulo = (i * PI) / 4;
    taller.viga(
      'liso',
      [x + coseno(angulo) * radio * 0.3, y + seno(angulo) * radio * 0.3, z + 0.05],
      [x + coseno(angulo) * radio, y + seno(angulo) * radio, z + 0.05],
      radio * 0.07,
      0.07,
      piedra
    );
    const centro = [coseno(angulo + PI / 8) * radio * 0.78 + x, seno(angulo + PI / 8) * radio * 0.78 + y];
    taller.banda(
      'liso',
      circulo(radio * 0.2, 8).map(p => [p[0] + centro[0], p[1] + centro[1]]),
      circulo(radio * 0.14, 8).map(p => [p[0] + centro[0], p[1] + centro[1]]),
      z + 0.02,
      z + 0.07,
      piedra
    );
  }
};
const piramide = (taller, nombreMat, x, y, z, medio, alto, col, caras = 4) => {
  for (let i = 0; i < caras; i++) {
    const angulo = PI / caras + (i * 2 * PI) / caras,
      proximo = angulo + (2 * PI) / caras,
      radio = medio / coseno(PI / caras);
    taller.poli(
      nombreMat,
      [
        [x + seno(angulo) * radio, y, z + coseno(angulo) * radio],
        [x + seno(proximo) * radio, y, z + coseno(proximo) * radio],
        [x, y + alto, z]
      ],
      { col }
    );
  }
};
const fronton = (taller, desdeX, hastaX, y, z, alto, fondo, opciones = {}) => {
  // triángulo clásico con su moldura, sobre un pórtico
  const pintura = { col: opciones.col || BLANCO },
    centro = (desdeX + hastaX) / 2,
    medio = (hastaX - desdeX) / 2,
    marco = 0.22;
  taller.poli(
    'liso',
    [
      [desdeX + marco, y, z],
      [hastaX - marco, y, z],
      [centro, y + alto - marco * 0.6, z]
    ],
    { col: opciones.timpano || tono(pintura.col, 0.86), f: 0.85 }
  );
  taller.poli(
    'chapa',
    [
      [hastaX + 0.15, y - 0.02, z + 0.3],
      [hastaX + 0.15, y - 0.02, z - fondo],
      [centro, y + alto + 0.12, z - fondo],
      [centro, y + alto + 0.12, z + 0.3]
    ],
    { col: opciones.techo || '#8b908c' }
  );
  taller.poli(
    'chapa',
    [
      [desdeX - 0.15, y - 0.02, z - fondo],
      [desdeX - 0.15, y - 0.02, z + 0.3],
      [centro, y + alto + 0.12, z + 0.3],
      [centro, y + alto + 0.12, z - fondo]
    ],
    { col: opciones.techo || '#8b908c' }
  );
  for (const lado of [-1, 1]) {
    const puntos = [
      [centro + lado * (medio + 0.15), y - 0.02],
      [centro, y + alto + 0.12],
      [centro, y + alto - marco],
      [centro + lado * (medio - marco * 1.6), y]
    ];
    taller.poli(
      'liso',
      (lado < 0 ? puntos : puntos)
        .slice()
        [lado < 0 ? 'reverse' : 'slice']()
        .map(p => [p[0], p[1], z + 0.3]),
      pintura
    );
    taller.poli(
      'liso',
      [
        [puntos[2][0], puntos[2][1], z + 0.3],
        [puntos[3][0], puntos[3][1], z + 0.3],
        [puntos[3][0], puntos[3][1], z],
        [puntos[2][0], puntos[2][1], z]
      ][lado < 0 ? 'slice' : 'reverse'](),
      { ...pintura, f: 0.6 }
    );
  }
  if (taller.d) {
    const cantidad = round((medio * 2) / 0.45);
    for (let i = 1; i < cantidad; i++)
      taller.caja('liso', desdeX + ((hastaX - desdeX) * i) / cantidad, y - 0.13, z + 0.16, 0.15, 0.13, 0.2, { ...pintura, piso: 1 });
  }
};
const pisoVereda = (taller, ancho, fondo, col = '#cfc7b6', y = 0.06, nombreMat = 'vereda') =>
  taller.caja(nombreMat, 0, 0, 0, ancho, y, fondo, { col, fijo: 1 });
const panoDeMansarda = (taller, { alto, opciones, perfil, cara, largo }) => {
  for (let j = 0; j < 2; j++) {
    const [metidaDesde, alturaDesde] = perfil[j],
      [metidaHasta, alturaHasta] = perfil[j + 1];
    taller.poli(
      'pizarra',
      [
        [-largo / 2 + metidaDesde, alturaDesde, -metidaDesde],
        [largo / 2 - metidaDesde, alturaDesde, -metidaDesde],
        [largo / 2 - metidaHasta, alturaHasta, -metidaHasta],
        [-largo / 2 + metidaHasta, alturaHasta, -metidaHasta]
      ],
      { col: opciones.pz || '#6d757c' }
    );
  }
  if (opciones.oculo !== 0 && (cara === 's' || largo > 2.4)) {
    taller.caja('liso', 0, 0.15, -0.32, 1.05, alto * 0.68, 0.5, { col: opciones.col || BLANCO, fijo: 1 });
    taller.cristal(0, 0.35, 0.62, alto * 0.42, -0.05, { arco: 'medio' });
    if (taller.d) taller.caja('liso', 0, 0.15 + alto * 0.68, -0.26, 1.25, 0.1, 0.7, { col: opciones.col || BLANCO, piso: 1 });
  }
};

const mansarda = (taller, x, y, z, ancho, fondo, alto, opciones = {}) => {
  // pizarra empinada con óculo y crestería
  taller.en(x, y, z, 0, () => {
    taller.cornisa(
      ancho,
      fondo,
      0,
      [
        [0, 0],
        [0.1, 0.05],
        [0.22, 0.2],
        [0.22, 0.32],
        [0, 0.36]
      ],
      { col: opciones.col || BLANCO }
    );
    const inclina = min(ancho, fondo) * 0.2,
      perfil = [
        [0, 0],
        [inclina * 0.55, alto * 0.5],
        [inclina, alto]
      ];
    for (const [cara, largo, hondo] of [
      ['s', ancho, fondo],
      ['e', fondo, ancho],
      ['n', ancho, fondo],
      ['o', fondo, ancho]
    ])
      taller.lado(
        cara,
        ancho,
        fondo,
        () => {
          panoDeMansarda(taller, { alto, opciones, perfil, cara, largo });
        },
        0.36
      );
    taller.poli(
      'metal',
      [
        [-ancho / 2 + inclina, alto + 0.36, fondo / 2 - inclina],
        [ancho / 2 - inclina, alto + 0.36, fondo / 2 - inclina],
        [ancho / 2 - inclina, alto + 0.36, -fondo / 2 + inclina],
        [-ancho / 2 + inclina, alto + 0.36, -fondo / 2 + inclina]
      ],
      { col: '#7d8588' }
    );
    if (taller.d) {
      taller.cornisa(
        ancho - 2 * inclina,
        fondo - 2 * inclina,
        alto + 0.34,
        [
          [0, 0],
          [0.07, 0.02],
          [0.07, 0.12],
          [0, 0.14]
        ],
        { col: '#5c6468' }
      );
      for (const ladoX of [-1, 1])
        for (const ladoZ of [-1, 1])
          taller.torno(
            'metal',
            ladoX * (ancho / 2 - inclina),
            alto + 0.45,
            ladoZ * (fondo / 2 - inclina),
            [
              [0.09, 0],
              [0.05, 0.2],
              [0.1, 0.32],
              [0.03, 0.45],
              [0, 0.85]
            ],
            6,
            { col: '#5c6468' }
          );
    }
  });
};
const palmera = (taller, x, y, z, alto, escala = 1) => {
  taller.torno(
    'hormigon',
    x,
    y,
    z,
    [
      [0.24 * escala, 0],
      [0.17 * escala, alto * 0.3],
      [0.15 * escala, alto]
    ],
    7,
    { col: '#8a765c' }
  );
  const bolsa = taller.bolsa('hoja'),
    hojas = taller.d ? 13 : 5,
    color = aLineal('#5d7a44');
  for (let i = 0; i < hojas; i++) {
    const angulo = i * 2.4,
      caida = (i % 3) * 0.35,
      seno1 = seno(angulo),
      coseno1 = coseno(angulo);
    let previo = -1;
    for (let j = 0; j <= 3; j++) {
      const parte = j / 3,
        lejos = parte * 1.9 * escala,
        altura = y + alto + (0.75 - caida) * lejos - parte * parte * 1.35 * escala,
        medioAncho = 0.34 * escala * (1 - parte * 0.5);
      for (const borde of [-1, 1])
        taller.vert(
          bolsa,
          [x + seno1 * lejos + coseno1 * medioAncho * borde, altura - 0.12, z + coseno1 * lejos - seno1 * medioAncho * borde],
          [seno1 * 0.3, 0.9, coseno1 * 0.3],
          0.3 + 0.2 * borde,
          0.5 + (parte - 0.5) * 0.4,
          color,
          1.6 - parte * 0.3
        );
      const ultimo = bolsa.p.length / 3 - 2;
      if (previo >= 0) bolsa.i.push(previo, previo + 1, ultimo + 1, previo, ultimo + 1, ultimo);
      previo = ultimo;
    }
  }
};

// ───── casa de gobierno ─────
const ROSADO = '#cf9a8c',
  ROSADO_OSCURO = '#b98275',
  BLANCO_GOB = '#e6ddcd';
const medidasDelGobierno = lote => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    altoBajo = 4.3,
    alto = 8.5,
    frenteZ = fondo / 2 - 1.4;
  const ventanaArco = (x, guarda = BLANCO_GOB) => datosVentana(x, 0.9, 1.15, 2.5, { arco: 'medio', guarda: guarda, tipo: 2, clave: 1 }),
    ventanaRecta = (x, y = 5.3) => datosVentana(x, y, 1.05, 2.0, { guarda: BLANCO_GOB, tipo: 2, dintel: BLANCO_GOB }),
    zocalo = { h: altoBajo - 0.2, mat: 'hormigon', col: ROSADO_OSCURO };
  return { ancho, fondo, altoBajo, alto, frenteZ, ventanaArco, ventanaRecta, zocalo };
};
const cuerpoDelGobierno = (taller, gob) => {
  const { ancho, fondo, alto, ventanaArco, ventanaRecta, zocalo } = gob;
  cuerpo(taller, {
    w: ancho,
    d: fondo - 1.4,
    z: -0.7,
    h: alto,
    col: ROSADO,
    zoc: zocalo,
    tope: 0.7,
    s: [...fila(3, -7.1, -3.4, x => ventanaArco(x)), ...fila(3, 3.4, 7.1, x => ventanaArco(x))],
    e: fila(4, -3.4, 3.4, x => [ventanaArco(x), ventanaRecta(x)]),
    o: fila(4, -3.4, 3.4, x => [ventanaArco(x), ventanaRecta(x)]),
    n: fila(7, -8.4, 8.4, (x, i) => [i === 3 ? datosPuerta(x, 1.6, 3, { hojas: 2, marco: BLANCO_GOB }) : ventanaArco(x), ventanaRecta(x)])
  });
};
// las galerías altas con columnas, a los dos lados de la torre
const galeriasDelGobierno = (taller, gob) => {
  const { altoBajo, frenteZ } = gob;
  for (const lado of [-1, 1]) {
    const desdeX = lado > 0 ? 2.5 : -8,
      hastaX = lado > 0 ? 8 : -2.5,
      centro = (desdeX + hastaX) / 2;
    for (const x of fila(3, centro - 1.85, centro + 1.85, x => x)) {
      taller.en(0, 0, frenteZ, 0, () => {
        taller.cristal(x, 4.75, 1.1, 2.5, 0.03, { arco: 'medio', tipo: 2 });
        if (taller.d)
          taller.banda(
            'liso',
            contorno(1.4, 2.65, 'medio').map(p => [p[0] + x, p[1] + 4.75]),
            contorno(1.1, 2.5, 'medio').map(p => [p[0] + x, p[1] + 4.75]),
            0,
            0.1,
            { col: BLANCO_GOB, fuera: 1 }
          );
      });
    } // galería alta con columnas
    taller.caja('hormigon', centro, altoBajo, frenteZ + 0.55, hastaX - desdeX, 0.22, 1.3, { col: BLANCO_GOB, piso: 1, fijo: 1 });
    taller.en(0, altoBajo + 0.22, frenteZ + 1.05, 0, () =>
      balaustrada(taller, desdeX + 0.1, hastaX - 0.1, 0, 0, { col: BLANCO_GOB, paso: 0.34, pilares: 0 })
    );
    for (let i = 0; i <= 3; i++)
      columna(taller, desdeX + 0.25 + ((hastaX - desdeX - 0.5) * i) / 3, altoBajo + 0.2, frenteZ + 0.98, 0.16, 3.15, {
        col: BLANCO_GOB,
        n: 9
      });
    taller.caja('revoque', centro, 7.55, frenteZ + 0.55, hastaX - desdeX, 0.95, 1.1, { col: ROSADO, piso: 1, fijo: 1 });
    for (let i = 0; i <= 3 && taller.d; i++)
      taller.caja('hormigon', desdeX + 0.25 + ((hastaX - desdeX - 0.5) * i) / 3, 0, frenteZ + 1, 0.5, altoBajo, 0.4, {
        col: ROSADO_OSCURO
      });
  }
};
const cornisasYAzoteaDelGobierno = (taller, gob) => {
  const { ancho, fondo, altoBajo, alto, frenteZ } = gob;
  taller.cornisa(
    ancho,
    fondo - 1.4,
    alto - 0.1,
    [
      [0, 0],
      [0.12, 0.06],
      [0.12, 0.2],
      [0.35, 0.36],
      [0.42, 0.5],
      [0.42, 0.62],
      [0, 0.7]
    ],
    { z: -0.7, col: BLANCO_GOB }
  );
  taller.cornisa(
    ancho,
    fondo - 1.4,
    altoBajo - 0.15,
    [
      [0, 0],
      [0.12, 0.06],
      [0.12, 0.2],
      [0, 0.28]
    ],
    { z: -0.7, col: BLANCO_GOB }
  );
  taller.poli(
    'losa',
    [
      [-ancho / 2, alto + 0.3, frenteZ],
      [ancho / 2, alto + 0.3, frenteZ],
      [ancho / 2, alto + 0.3, -fondo / 2],
      [-ancho / 2, alto + 0.3, -fondo / 2]
    ],
    { col: '#a08f80' }
  );
  for (const [cara, largo, z] of [
    ['s', ancho, -0.7],
    ['n', ancho, -0.7],
    ['e', fondo - 1.4, -0.7],
    ['o', fondo - 1.4, -0.7]
  ])
    taller.lado(
      cara,
      ancho,
      fondo - 1.4,
      () =>
        cara === 'n'
          ? taller.caja('liso', 0, 0, -0.1, largo, 0.85, 0.24, { col: BLANCO_GOB, fijo: 1 })
          : balaustrada(taller, -largo / 2, largo / 2, 0, -0.1, { col: BLANCO_GOB, paso: 0.8, h: 0.85 }),
      alto + 0.6,
      0,
      z
    );
};
const pabellonesDelGobierno = (taller, gob) => {
  const { ancho, fondo, altoBajo, alto, ventanaArco, ventanaRecta, zocalo } = gob;
  for (const lado of [-1, 1]) {
    const x = lado * (ancho / 2 - 1.75),
      anchoPab = 3.7,
      fondoPab = 3.6,
      z = fondo / 2 - fondoPab / 2 + 0.3;
    cuerpo(taller, {
      w: anchoPab,
      d: fondoPab,
      x,
      z,
      h: alto + 0.5,
      col: ROSADO,
      zoc: zocalo,
      tope: 0.7,
      s: [
        datosVentana(0, 0.9, 1.4, 2.7, { arco: 'medio', guarda: BLANCO_GOB, tipo: 2, clave: 1 }),
        datosPuerta(0, 1.3, 2.7, { y: 4.7, tipo: 'vidrio', piso: 2, marco: BLANCO_GOB, arco: 'medio' })
      ],
      [lado > 0 ? 'e' : 'o']: [ventanaArco(0), ventanaRecta(0)]
    });
    taller.lado(
      's',
      anchoPab,
      fondoPab,
      () => {
        for (const corrido of [-1.6, 1.6]) taller.caja('liso', corrido, altoBajo, 0.05, 0.4, 4.2, 0.14, { col: BLANCO_GOB, sin: 'nt' });
        fronton(taller, -1, 1, 7.6, 0.06, 0.5, 0.1, { col: BLANCO_GOB });
        taller.caja('liso', 0, 4.52, 0.4, 2, 0.16, 0.9, { col: BLANCO_GOB, piso: 1 });
        taller.en(0, 4.68, 0.72, 0, () => balaustrada(taller, -0.95, 0.95, 0, 0, { col: BLANCO_GOB, h: 0.75, paso: 0.3 }));
      },
      0,
      x,
      z
    );
    taller.cornisa(
      anchoPab,
      fondoPab,
      altoBajo - 0.15,
      [
        [0, 0],
        [0.12, 0.06],
        [0.12, 0.2],
        [0, 0.28]
      ],
      { x, z, col: BLANCO_GOB }
    );
    mansarda(taller, x, alto + 0.5, z, anchoPab, fondoPab, 2.6, { col: BLANCO_GOB });
  }
};
const torreDelGobierno = (taller, gob) => {
  const { fondo, altoBajo } = gob;
  const anchoTorre = 5,
    z = fondo / 2 - 1.6 + 0.5,
    altoTorre = 10.6;
  cuerpo(taller, {
    w: anchoTorre,
    d: 3.2,
    z,
    h: altoTorre,
    col: ROSADO,
    zoc: { h: altoBajo - 0.2, mat: 'hormigon', col: ROSADO_OSCURO },
    tope: 0.75,
    n: [],
    s: [
      {
        k: 'hoja',
        x: 0,
        y: 0,
        w: 2.9,
        h: 6.7,
        arco: 'medio',
        prof: 1.1,
        tipo: 'vidrio',
        piso: 2,
        hojas: 4,
        marco: '#4a332a',
        gp: 0.12,
        n: 14
      },
      ...fila(3, -1.2, 1.2, x => datosVentana(x, 7.6, 0.8, 1.9, { arco: 'medio', guarda: BLANCO_GOB, tipo: 2 }))
    ],
    e: [datosVentana(0, 7.6, 0.8, 1.9, { arco: 'medio', guarda: BLANCO_GOB, tipo: 2 })],
    o: [datosVentana(0, 7.6, 0.8, 1.9, { arco: 'medio', guarda: BLANCO_GOB, tipo: 2 })]
  });
  taller.lado(
    's',
    anchoTorre,
    3.2,
    () => {
      if (taller.d) {
        taller.banda('liso', contorno(3.7, 7.1, 'medio', 14), contorno(2.9, 6.7, 'medio', 14), 0, 0.14, { col: BLANCO_GOB, fuera: 1 });
        taller.caja('liso', 0, 6.55, 0.1, 0.5, 0.95, 0.3, { col: BLANCO_GOB, sin: 'n' });
      }
      for (const corrido of [-2.2, 2.2])
        taller.caja('liso', corrido, 0, 0.05, 0.5, altoTorre, 0.18, { col: BLANCO_GOB, sin: 'nt', fijo: 1 });
      taller.caja('liso', 0, 7.28, 0.35, anchoTorre - 0.2, 0.16, 0.8, { col: BLANCO_GOB, piso: 1 });
      taller.en(0, 7.44, 0.65, 0, () => balaustrada(taller, -2.3, 2.3, 0, 0, { col: BLANCO_GOB, h: 0.75 }));
    },
    0,
    0,
    z
  );
  taller.cornisa(
    anchoTorre,
    3.2,
    altoTorre - 0.1,
    [
      [0, 0],
      [0.12, 0.06],
      [0.35, 0.36],
      [0.42, 0.5],
      [0.42, 0.62],
      [0, 0.7]
    ],
    { z, col: BLANCO_GOB }
  );
  taller.en(0, altoTorre + 0.55, z + 1.6, 0, () => {
    fronton(taller, -2.6, 2.6, 0, 0.05, 1.5, 3.2, { col: BLANCO_GOB, timpano: ROSADO, techo: '#6d757c' });
    taller.banda(
      'metal',
      circulo(0.42, taller.d ? 16 : 8).map(p => [p[0], p[1] + 0.55]),
      circulo(0.3, taller.d ? 16 : 8).map(p => [p[0], p[1] + 0.55]),
      0.06,
      0.14,
      { col: BRONCE, fuera: 1 }
    );
  });
  bandera(taller, 0, altoTorre + 2, z, 4.6, 1.2);
  escalones(taller, 0, fondo / 2 + 1.0, 4.4, 3, 0.13, 0.36, { col: '#cbbfae' });
};
// los patios con palmeras sobre la azotea y el lucernario del medio
const patiosDelGobierno = (taller, gob) => {
  const { alto } = gob;
  for (const x of [-4.6, 4.6]) {
    taller.caja('revoque', x, alto + 0.3, -1.7, 4, 0.55, 3.2, { col: BLANCO_GOB, fijo: 1 });
    taller.poli(
      'pasto',
      [
        [x - 1.75, alto + 0.87, -0.35],
        [x + 1.75, alto + 0.87, -0.35],
        [x + 1.75, alto + 0.87, -3.05],
        [x - 1.75, alto + 0.87, -3.05]
      ],
      { col: '#c9cfae' }
    );
    palmera(taller, x - 0.7, alto + 0.5, -1.5, 2.2, 0.9);
    palmera(taller, x + 0.8, alto + 0.5, -2.1, 1.7, 0.8);
  }
  {
    taller.caja('revoque', 0, alto + 0.3, -1.8, 2.8, 0.7, 2.6, { col: BLANCO_GOB, fijo: 1 });
    for (const giro of [0, PI])
      taller.en(0, alto + 1, -1.8, giro, () => {
        taller.poli(
          'vidrio',
          [
            [-1.3, 0, 1.2],
            [1.3, 0, 1.2],
            [1.3, 1, 0],
            [-1.3, 1, 0]
          ],
          {
            uv: [
              [0, 0],
              [2.6, 0],
              [2.6, 1.5],
              [0, 1.5]
            ],
            luz: 0.3,
            hoja: [2.6, 1.5, 12, 0.3]
          }
        );
      });
  }
};
const jardinDelGobierno = (taller, fondo) => {
  for (const x of [-9.6, -6.6, -4.2, 4.2, 6.6, 9.6]) taller.mata(x, 0, fondo / 2 + 0.6, 0.55, 0.8, '#4f7040', 8);
  for (const x of [-3, 3]) globo(taller, x, 0, fondo / 2 + 0.8, 2.9);
};
TIPO.gob = (taller, lote) => {
  // de revoque rosado, con arco central, galerías, pabellones con mansarda y dos patios
  const gob = medidasDelGobierno(lote),
    { ancho, fondo } = gob;
  pisoVereda(taller, ancho + 1, fondo + 1.6);
  taller.puerta = [0, fondo / 2 + 0.9];
  cuerpoDelGobierno(taller, gob);
  galeriasDelGobierno(taller, gob);
  cornisasYAzoteaDelGobierno(taller, gob);
  pabellonesDelGobierno(taller, gob);
  torreDelGobierno(taller, gob);
  patiosDelGobierno(taller, gob);
  if (taller.d) jardinDelGobierno(taller, fondo);
};

// ───── congreso ─────
const PIEDRA_CONG = '#cfc6b3',
  MOLDURA = '#e2dac8',
  BASAMENTO = '#b5ab98',
  COBRE = '#6f9a8d';
const CORNISA_CONG = [
  [0, 0],
  [0.12, 0.06],
  [0.12, 0.2],
  [0.36, 0.36],
  [0.44, 0.5],
  [0.44, 0.62],
  [0, 0.7]
];
const ventanaAltaDelCongreso = x => datosVentana(x, 3.7, 1.05, 2.5, { arco: 'medio', guarda: MOLDURA, tipo: 2, clave: 1 });
const ventanaBajaDelCongreso = x => datosVentana(x, 0.9, 0.95, 1.3, { tipo: 2, guarda: MOLDURA });
const ventanaChicaDelCongreso = x => datosVentana(x, 6.75, 0.85, 0.95, { tipo: 2, guarda: MOLDURA });
const tresVentanasDelCongreso = x => [ventanaAltaDelCongreso(x), ventanaBajaDelCongreso(x), ventanaChicaDelCongreso(x)];
const cuerpoDelCongreso = (taller, { ancho, fondo, alto, frenteZ, fondoAlas, zocalo }) => {
  cuerpo(taller, {
    w: ancho,
    d: fondoAlas,
    z: -0.75,
    h: alto,
    mat: 'piedra',
    col: PIEDRA_CONG,
    zoc: zocalo,
    s: [...fila(2, -7, -5, tresVentanasDelCongreso), ...fila(2, 5, 7, tresVentanasDelCongreso)],
    e: fila(4, -3.3, 3.3, tresVentanasDelCongreso),
    o: fila(4, -3.3, 3.3, tresVentanasDelCongreso),
    n: fila(6, -8.6, 8.6, tresVentanasDelCongreso)
  });
  taller.cornisa(ancho, fondoAlas, alto - 0.1, CORNISA_CONG, { z: -0.75, col: MOLDURA });
  taller.cornisa(
    ancho,
    fondoAlas,
    2.5,
    [
      [0, 0],
      [0.12, 0.04],
      [0.12, 0.2],
      [0, 0.28]
    ],
    { z: -0.75, col: MOLDURA }
  );
  taller.poli(
    'losa',
    [
      [-ancho / 2, alto + 0.4, frenteZ],
      [ancho / 2, alto + 0.4, frenteZ],
      [ancho / 2, alto + 0.4, -fondo / 2],
      [-ancho / 2, alto + 0.4, -fondo / 2]
    ],
    { col: '#aaa191' }
  );
  for (const [cara, largo] of [
    ['s', ancho],
    ['n', ancho],
    ['e', fondoAlas],
    ['o', fondoAlas]
  ])
    taller.lado(
      cara,
      ancho,
      fondoAlas,
      () =>
        cara === 'n'
          ? taller.caja('liso', 0, 0, -0.1, largo, 0.85, 0.24, { col: MOLDURA, fijo: 1 })
          : balaustrada(taller, -largo / 2, largo / 2, 0, -0.1, { col: MOLDURA, paso: 0.8, h: 0.85 }),
      alto + 0.6,
      0,
      -0.75
    );
};
const pilastrasDelCongreso = (taller, ancho, fondoAlas) => {
  for (const [cara, puestos] of [
    ['s', [-8, -6, -4, 4, 6, 8]],
    ['e', [-4.3, -2.2, 0, 2.2, 4.3]],
    ['o', [-4.3, -2.2, 0, 2.2, 4.3]]
  ])
    taller.lado(
      cara,
      ancho,
      fondoAlas,
      () => {
        for (const x of puestos) taller.caja('liso', x, 2.8, 0.04, 0.42, 5.7, 0.12, { col: MOLDURA, sin: 'nt' });
      },
      0,
      0,
      -0.75
    );
};
const torresDelCongreso = (taller, { ancho, fondo, alto, zocalo }) => {
  for (const lado of [-1, 1]) {
    const x = lado * (ancho / 2 - 1.5),
      anchoTorre = 3.3,
      z = fondo / 2 - 1.6;
    cuerpo(taller, {
      w: anchoTorre,
      d: 3.2,
      x,
      z,
      h: alto + 0.8,
      mat: 'piedra',
      col: PIEDRA_CONG,
      zoc: zocalo,
      s: [
        datosVentana(0, 3.7, 1.35, 2.9, { arco: 'medio', guarda: MOLDURA, tipo: 2, clave: 1 }),
        ventanaBajaDelCongreso(0),
        datosVentana(0, 7.3, 1, 1, { tipo: 2, guarda: MOLDURA })
      ],
      [lado > 0 ? 'e' : 'o']: tresVentanasDelCongreso(0)
    });
    taller.lado(
      's',
      anchoTorre,
      3.2,
      () => {
        for (const corrido of [-1.35, 1.35]) taller.caja('liso', corrido, 2.8, 0.04, 0.45, 6.3, 0.16, { col: MOLDURA, sin: 'nt' });
      },
      0,
      x,
      z
    );
    taller.cornisa(
      anchoTorre,
      3.2,
      2.5,
      [
        [0, 0],
        [0.12, 0.04],
        [0.12, 0.2],
        [0, 0.28]
      ],
      { x, z, col: MOLDURA }
    );
    taller.cornisa(anchoTorre, 3.2, alto + 0.7, CORNISA_CONG, { x, z, col: MOLDURA });
    taller.caja('piedra', x, alto + 1.3, z, anchoTorre - 0.4, 0.8, 2.8, { col: PIEDRA_CONG, fijo: 1 });
    if (taller.d)
      for (const corrido of [-1.2, 1.2])
        taller.torno(
          'metal',
          x + corrido,
          alto + 1.3,
          z + 1.4,
          [
            [0.24, 0],
            [0.24, 0.3],
            [0.12, 0.4],
            [0.3, 0.8],
            [0.26, 1],
            [0.1, 1.15],
            [0.1, 1.35],
            [0, 1.5]
          ],
          9,
          { col: '#5d7f76', suave: 1 }
        );
  }
};
const porticoDelCongreso = (taller, { fondo, zocalo }) => {
  const anchoPortico = 9.4,
    z = fondo / 2 - 1.9,
    altoPortico = 9.8,
    altoPodio = 2.4,
    altoColumna = 5.9,
    frenteZ = fondo / 2 + 0.1;
  cuerpo(taller, {
    w: anchoPortico,
    d: 3.8,
    z: z + 0.1,
    h: altoPortico,
    mat: 'piedra',
    col: PIEDRA_CONG,
    zoc: zocalo,
    s: fila(5, -3.2, 3.2, (x, i) => [
      i % 2
        ? datosVentana(x, altoPodio + 0.6, 1.05, 3, { arco: 'medio', guarda: MOLDURA, tipo: 2 })
        : datosPuerta(x, 1.3, 3.7, { y: altoPodio, arco: 'medio', hojas: 2, col: '#5a4030', marco: MOLDURA }),
      datosVentana(x, 6.7, 0.8, 0.8, { tipo: 2, guarda: MOLDURA })
    ])
  });
  taller.cornisa(anchoPortico, 3.8, altoPortico - 0.1, CORNISA_CONG, { z: z + 0.1, col: MOLDURA });
  taller.caja('piedra', 0, altoPortico + 0.5, z, 4.4, 1, 2.6, { col: PIEDRA_CONG, fijo: 1 });
  taller.caja('piedra', 0, 0, frenteZ + 0.7, anchoPortico, altoPodio, 1.6, { col: BASAMENTO, fijo: 1 });
  const columnasZ = frenteZ + 1.15;
  for (let i = 0; i < 6; i++) columna(taller, -4.1 + (8.2 * i) / 5, altoPodio, columnasZ, 0.36, altoColumna, { col: MOLDURA, n: 14 });
  taller.caja('liso', 0, altoPodio + altoColumna, frenteZ + 0.6, anchoPortico, 0.95, 1.8, { col: MOLDURA, piso: 1, fijo: 1 });
  if (taller.d) {
    taller.en(0, altoPodio + altoColumna + 0.28, frenteZ + 1.505, 0, () => {
      taller.letras('CONGRESO', 0, 0, 0.01, 0.5, '#6b5a3c');
    });
  }
  taller.en(0, altoPodio + altoColumna + 0.95, frenteZ + 1.5, 0, () => {
    taller.caja('liso', 0, 0, -0.6, anchoPortico + 0.5, 0.16, 2, { col: MOLDURA, piso: 1, fijo: 1 });
    fronton(taller, -anchoPortico / 2 - 0.1, anchoPortico / 2 + 0.1, 0.18, 0.05, 1.9, 3.6, {
      col: MOLDURA,
      timpano: '#bfb49c',
      techo: '#8f9893'
    });
    if (taller.d)
      for (let i = -4; i <= 4; i++) {
        const caida = 1 - abs(i) / 5.6;
        taller.torno(
          'liso',
          i * 0.62,
          0.2,
          0.12,
          [
            [0.17, 0],
            [0.13, caida * 0.6],
            [0.17, caida * 0.85],
            [0.07, caida * 1.0],
            [0.1, caida * 1.12],
            [0, caida * 1.28]
          ],
          6,
          { col: MOLDURA, suave: 1 }
        );
      }
  });
};
const escalinataDelCongreso = (taller, { fondo }) => {
  const anchoPortico = 9.4,
    altoPodio = 2.4,
    altoColumna = 5.9,
    frenteZ = fondo / 2 + 0.1;
  const escaleraZ = frenteZ + 1.5;
  for (let i = 0; i < 9; i++)
    taller.caja('piedra', 0, (i * altoPodio) / 9, escaleraZ + ((9 - i) * 0.28) / 2, anchoPortico - 1.2, altoPodio / 9, (9 - i) * 0.28, {
      col: i % 2 ? '#c5bcaa' : '#cdc4b2',
      fijo: i === 0 || i === 4 || i === 8,
      sin: 'n'
    });
  if (!taller.d)
    taller.poli(
      'piedra',
      [
        [-4.1, 0, escaleraZ + 2.5],
        [4.1, 0, escaleraZ + 2.5],
        [4.1, altoPodio, escaleraZ],
        [-4.1, altoPodio, escaleraZ]
      ],
      { col: '#c5bcaa' }
    );
  for (const lado of [-1, 1]) {
    taller.caja('piedra', lado * (anchoPortico / 2 - 0.3), 0, escaleraZ + 1, 0.7, 1.7, 2.1, { col: BASAMENTO, fijo: 1 });
    globo(taller, lado * (anchoPortico / 2 - 0.3), 1.7, escaleraZ + 1.5, 2.2);
  }
  bandera(taller, 0, altoPodio + altoColumna + 2.9, frenteZ + 0.5, 3.4, 1.1);
};
// el bloque sobre el que se apoya la cúpula, con sus cuatro torrecitas
const basamentoDeLaCupula = (taller, y, z) => {
  taller.caja('piedra', 0, y, z, 7.6, 1.9, 7.6, { col: PIEDRA_CONG, fijo: 1 });
  taller.cornisa(
    7.6,
    7.6,
    y + 1.7,
    [
      [0, 0],
      [0.14, 0.05],
      [0.3, 0.22],
      [0.3, 0.36],
      [0, 0.42]
    ],
    { z, col: MOLDURA }
  );
  if (taller.d)
    for (const ladoX of [-1, 1])
      for (const ladoZ of [-1, 1]) {
        taller.cil('piedra', ladoX * 3.2, y + 2.1, z + ladoZ * 3.2, 0.55, 0.9, 10, { col: PIEDRA_CONG });
        taller.torno(
          'metal',
          ladoX * 3.2,
          y + 3,
          z + ladoZ * 3.2,
          [
            [0.68, 0],
            [0.66, 0.3],
            [0.5, 0.65],
            [0.2, 0.9],
            [0.06, 1],
            [0.04, 1.4],
            [0, 1.5]
          ],
          10,
          { col: COBRE, suave: 1 }
        );
      }
};
const tamborDeLaCupula = (taller, z, yTambor, radio, gajos) => {
  taller.torno(
    'piedra',
    0,
    yTambor,
    z,
    [
      [radio + 0.75, 0],
      [radio + 0.75, 0.5],
      [radio + 0.05, 0.5],
      [radio + 0.05, 3.6]
    ],
    gajos,
    { col: PIEDRA_CONG, fijo: 1 }
  );
  const columnitas = taller.d ? 16 : 0;
  for (let i = 0; i < 16; i++)
    taller.en(0, yTambor + 0.5, z, (i * PI) / 8 + PI / 16, () => {
      if (taller.d) {
        taller.cristal(0, 0.5, 0.62, 2.1, radio + 0.09, { arco: 'medio', tipo: 2, n: 6 });
        taller.banda(
          'liso',
          contorno(0.86, 2.22, 'medio', 6).map(p => [p[0], p[1] + 0.5]),
          contorno(0.62, 2.1, 'medio', 6).map(p => [p[0], p[1] + 0.5]),
          radio,
          radio + 0.14,
          { col: MOLDURA }
        );
      } else if (i % 2) taller.cristal(0, 0.5, 0.9, 2.1, radio + 0.12, { tipo: 2 });
    });
  for (let i = 0; i < columnitas; i++) {
    const angulo = (i * PI) / 8;
    taller.torno(
      'liso',
      seno(angulo) * (radio + 0.5),
      yTambor + 0.5,
      z + coseno(angulo) * (radio + 0.5),
      [
        [0.22, 0],
        [0.15, 0.16],
        [0.13, 2.8],
        [0.23, 3.1]
      ],
      7,
      { col: MOLDURA }
    );
  }
  taller.torno(
    'liso',
    0,
    yTambor + 3.6,
    z,
    [
      [radio, 0],
      [radio + 0.72, 0],
      [radio + 0.72, 0.18],
      [radio + 0.88, 0.34],
      [radio + 0.88, 0.5],
      [radio + 0.1, 0.55]
    ],
    gajos,
    { col: MOLDURA, fijo: 1 }
  );
  taller.torno(
    'piedra',
    0,
    yTambor + 4.1,
    z,
    [
      [radio + 0.1, 0],
      [radio + 0.1, 0.95],
      [radio + 0.3, 1.05],
      [radio + 0.3, 1.2],
      [radio, 1.25]
    ],
    gajos,
    { col: PIEDRA_CONG }
  );
};
const cobreDeLaCupula = (taller, z, yCupula, altoCupula, radio, gajos) => {
  const perfil = Array.from({ length: 11 }, (_, i) => {
    const angulo = (i / 10) * 1.4;
    return [(radio + 0.02) * coseno(angulo) ** 0.92, (altoCupula * seno(angulo)) / seno(1.4)];
  });
  taller.torno('metal', 0, yCupula, z, perfil, gajos, { col: COBRE, suave: 1, fijo: 1 });
  if (taller.d) {
    for (let i = 0; i < 16; i++) {
      const angulo = (i * PI) / 8;
      for (let j = 0; j < 10; j += 2) {
        const [radio0, altura0] = perfil[j],
          [radio1, altura1] = perfil[j + 2] || perfil[10];
        taller.viga(
          'metal',
          [seno(angulo) * radio0, yCupula + altura0, z + coseno(angulo) * radio0],
          [seno(angulo) * radio1, yCupula + altura1, z + coseno(angulo) * radio1],
          0.11,
          0.1,
          { col: tono(COBRE, 1.25) }
        );
      }
    }
    for (let i = 0; i < 8; i++)
      taller.en(0, yCupula + 1.15, z, (i * PI) / 4 + PI / 8, () => {
        taller.caja('liso', 0, -0.1, radio - 0.3, 0.62, 0.85, 0.5, { col: MOLDURA });
        taller.cristal(0, 0.02, 0.36, 0.6, radio - 0.03, { arco: 'medio', tipo: 2, n: 6 });
      });
  }
};
const linternaDeLaCupula = (taller, z, yLinterna) => {
  taller.torno(
    'liso',
    0,
    yLinterna - 0.05,
    z,
    [
      [0.95, 0],
      [0.95, 0.3],
      [0.6, 0.34],
      [0.6, 0.5]
    ],
    14,
    { col: MOLDURA, fijo: 1 }
  );
  taller.torno(
    'lampara',
    0,
    yLinterna + 0.4,
    z,
    [
      [0.42, 0],
      [0.42, 1.5]
    ],
    10,
    { col: '#c9c4ae', fijo: 1 }
  );
  for (let i = 0; i < 8 && taller.d; i++)
    taller.cil('liso', seno((i * PI) / 4) * 0.6, yLinterna + 0.4, z + coseno((i * PI) / 4) * 0.6, 0.07, 1.5, 5, { col: MOLDURA });
  taller.torno(
    'metal',
    0,
    yLinterna + 1.9,
    z,
    [
      [0.82, 0],
      [0.82, 0.16],
      [0.66, 0.22],
      [0.6, 0.5],
      [0.35, 0.85],
      [0.12, 1.05],
      [0.07, 1.3],
      [0.13, 1.42],
      [0.05, 1.55],
      [0.025, 2.9],
      [0, 2.95]
    ],
    12,
    { col: COBRE, fijo: 1, suave: 1 }
  );
};
const cupulaDelCongreso = (taller, alto) => {
  const z = -0.9,
    y = alto + 0.4,
    yTambor = y + 2.1,
    gajos = taller.d ? 24 : 12,
    radio = 2.75,
    yCupula = yTambor + 5.3,
    altoCupula = 4.3;
  basamentoDeLaCupula(taller, y, z);
  tamborDeLaCupula(taller, z, yTambor, radio, gajos);
  cobreDeLaCupula(taller, z, yCupula, altoCupula, radio, gajos);
  linternaDeLaCupula(taller, z, yCupula + altoCupula);
};
TIPO.cong = (taller, lote) => {
  // escalinata, pórtico con frontón, alas simétricas y gran cúpula de cobre
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    alto = 8.6,
    frenteZ = fondo / 2 - 1.5,
    fondoAlas = fondo - 1.5;
  pisoVereda(taller, ancho + 0.8, fondo + 1.2);
  taller.puerta = [0, fondo / 2 + 2.2];
  const zocalo = { h: 2.6, col: BASAMENTO, mat: 'piedra' },
    congreso = { ancho, fondo, alto, frenteZ, fondoAlas, zocalo };
  cuerpoDelCongreso(taller, congreso);
  if (taller.d) pilastrasDelCongreso(taller, ancho, fondoAlas);
  torresDelCongreso(taller, congreso);
  porticoDelCongreso(taller, congreso);
  escalinataDelCongreso(taller, congreso);
  cupulaDelCongreso(taller, alto);
};

// ───── banco central ─────
const PIEDRA_BC = '#d2c8b2',
  MOLDURA_BC = '#e3dbc8';
// el bloque ático con la cúpula rebajada
const cupulaDelBancoCentral = (taller, ancho, fondo) => {
  taller.caja('piedra', 0, 10, -0.1, ancho - 0.8, 1.3, fondo - 0.2, { col: PIEDRA_BC, fijo: 1 });
  taller.cornisa(
    ancho - 0.8,
    fondo - 0.2,
    11.2,
    [
      [0, 0],
      [0.12, 0.06],
      [0.18, 0.2],
      [0, 0.26]
    ],
    { z: -0.1, col: MOLDURA_BC }
  );
  taller.torno(
    'piedra',
    0,
    11.35,
    -0.1,
    [
      [3.4, 0],
      [3.4, 0.9],
      [3.55, 1],
      [3.55, 1.15],
      [3.3, 1.2]
    ],
    28,
    { col: PIEDRA_BC, fijo: 1 }
  );
  taller.torno(
    'metal',
    0,
    12.5,
    -0.1,
    Array.from({ length: 8 }, (_, i) => [3.3 * coseno((((i / 7) * PI) / 2) * 0.97), 1.7 * seno(((i / 7) * PI) / 2)]),
    28,
    { col: '#a88a4e', suave: 1, fijo: 1 }
  );
  taller.torno(
    'lampara',
    0,
    14.15,
    -0.1,
    [
      [0.55, 0],
      [0.55, 0.5],
      [0, 0.8]
    ],
    10,
    { col: '#cdbd92' }
  );
};
const columnataDelBancoCentral = (taller, { ancho, fondo }) => {
  const columnasZ = fondo / 2 + 0.75;
  taller.caja('piedra', 0, 0, fondo / 2 + 0.6, ancho + 0.5, 0.7, 2, { col: '#b3a993', fijo: 1 });
  for (let i = 0; i < 6; i++)
    columna(taller, -ancho / 2 + 0.75 + ((ancho - 1.5) * i) / 5, 0.7, columnasZ, 0.46, 6.7, { col: MOLDURA_BC, n: 16 });
  taller.caja('liso', 0, 7.4, fondo / 2 + 0.25, ancho + 0.1, 1.9, 2.1, { col: MOLDURA_BC, piso: 1, fijo: 1 });
  taller.letras('BANCO CENTRAL', 0, 7.85, fondo / 2 + 1.33, 0.85, '#5c4c32', { w: 6.4 });
  taller.cornisa(
    ancho + 0.1,
    fondo + 1.4,
    9.2,
    [
      [0, 0],
      [0.12, 0.05],
      [0.2, 0.25],
      [0.5, 0.42],
      [0.58, 0.6],
      [0.58, 0.74],
      [0, 0.85]
    ],
    { z: 0.3 - 0.05 + 0.0, col: MOLDURA_BC }
  );
  if (taller.d) {
    const cantidad = 26;
    for (let i = 0; i < cantidad; i++)
      taller.caja('liso', -ancho / 2 + ((i + 0.5) * ancho) / cantidad, 9.32, fondo / 2 + 1.42, 0.2, 0.16, 0.26, {
        col: MOLDURA_BC,
        piso: 1
      });
  }
};

TIPO.bc = (taller, lote) => {
  // templo de la moneda: gran columnata, bloque ático y cúpula rebajada
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS - 1.6,
    alto = 8.6;
  pisoVereda(taller, ancho + 1, fondo + 3, '#c5bdac', 0.08);
  taller.caja('piedra', 0, 0, 0, ancho + 0.5, 0.7, fondo + 0.3, { col: '#b3a993', fijo: 1 });
  taller.puerta = [0, fondo / 2 + 2.6];
  cuerpo(taller, {
    w: ancho - 0.4,
    d: fondo,
    y: 0.7,
    z: -0.4,
    h: alto,
    mat: 'piedra',
    col: PIEDRA_BC,
    s: [
      datosPuerta(0, 2.2, 4.6, { hojas: 2, filas: 4, col: BRONCE, mat: 'metal', marco: MOLDURA_BC }),
      ...[-3.9, -2.4, 2.4, 3.9].map(x => datosVentana(x, 1.3, 0.9, 3.6, { tipo: 2, marco: BRONCE, trav: [0.33, 0.66] }))
    ],
    e: fila(3, -3.1, 3.1, x =>
      datosVentana(x, 1.4, 1.5, 4.6, { tipo: 2, marco: BRONCE, guarda: MOLDURA_BC, trav: [0.25, 0.5, 0.75], reja: HIERRO })
    ),
    o: fila(3, -3.1, 3.1, x => datosVentana(x, 1.4, 1.5, 4.6, { tipo: 2, marco: BRONCE, guarda: MOLDURA_BC, trav: [0.25, 0.5, 0.75] })),
    n: fila(3, -3.5, 3.5, x => datosVentana(x, 2.4, 1.1, 2.6, { tipo: 2, guarda: MOLDURA_BC, reja: HIERRO }))
  });
  columnataDelBancoCentral(taller, { ancho, fondo });
  cupulaDelBancoCentral(taller, ancho, fondo);
  for (let i = 0; i < 4; i++)
    taller.caja('piedra', 0, i * 0.17, fondo / 2 + 1.6 + (4 - i) * 0.17, ancho - 2, 0.17, (4 - i) * 0.34, {
      col: '#c5bcaa',
      fijo: !i,
      sin: 'n'
    });
  for (const lado of [-1, 1]) globo(taller, lado * (ancho / 2 - 0.5), 0.7, fondo / 2 + 1.5, 2.4);
  if (taller.d) for (const lado of [-1, 1]) cantero(taller, lado * (ancho / 2 - 0.1), 0, fondo / 2 + 2.3, 1.6, 0.8, '#b3a993', ['#4f7040']);
};

// sur: aleros y parasoles; norte: parantes y franja de vidrio
const fachadaDeSucursal = (taller, ancho, fondo, norte, colorFirma) => {
  if (!norte) {
    for (const y of [6.45, 9.05])
      for (const cara of ['s', 'e'])
        taller.lado(cara, ancho, fondo, () =>
          taller.caja('hormigon', 0, y, 0.4, ancho - 0.4, 0.1, 0.8, { col: '#bfa593', piso: 1, fijo: 1 })
        );
    if (taller.d)
      for (let i = 0; i < 7; i++)
        taller.lado('s', ancho, fondo, () =>
          taller.caja('liso', -ancho / 2 + 0.55 + (i * (ancho - 1.1)) / 6, 4.5, 0.35, 0.08, 4.6, 0.6, { col: '#8a4636' })
        );
  } else if (taller.d) {
    for (const cara of ['s', 'e', 'o'])
      taller.lado(cara, ancho, fondo, () => {
        for (const x of [-ancho / 2 + 0.1, ancho / 2 - 0.1])
          taller.caja('metal', x, 4.3, 0.03, 0.3, 5.3, 0.08, { col: colorFirma, sin: 'n' });
        taller.caja('metal', 0, 6.62, 0.03, ancho - 0.6, 0.3, 0.06, { col: '#8fa3a6', sin: 'n' });
      });
  }
};
const azoteaDeSucursal = (taller, ancho, fondo, alto, matMuro, color, colorFirma) => {
  azotea(taller, ancho, fondo, alto, { p: 0.7, mat: matMuro, col: color, cop: colorFirma, piso: 'hormigon', cpiso: '#a9a69e' });
  taller.caja('liso', -1.2, alto, -0.8, 3.1, 2.2, 2.8, { col: colorFirma, fijo: 1 });
  taller.caja('metal', -1.2, alto + 2.2, -0.8, 3.3, 0.1, 3, { col: '#8d9392', piso: 1 });
  equipo(taller, 2.2, alto + 0.05, -1.6, 1.5, 1, 1.1);
  equipo(taller, 2.2, alto + 0.05, 0.6, 1.5, 1, 1.1);
};
TIPO.banco = (taller, lote) => {
  // sucursal moderna: norte, vidrio y panel azulado; sur, piedra rojiza y parasoles
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    norte = lote.s === '#1c6b74',
    colorFirma = norte ? '#2b5d66' : '#8a4636',
    alto = 9.6,
    matMuro = norte ? 'liso' : 'piedra',
    color = norte ? '#b9c4c6' : '#c9ad97',
    marcos = { marco: norte ? '#c3c8c8' : '#4a4240', mmat: 'metal' };
  pisoVereda(taller, ancho + 0.8, fondo + 1.6);
  taller.puerta = [ancho * 0.27, fondo / 2 + 0.4];
  const nombre = norte ? 'BANCO NORTE' : 'BANCO SUR';
  const ventanasCorridas = y => ({
    s: datosVentana(0, y, ancho - 1.1, 1.75, { ...marcos, tipo: 2, hojas: 6, alf: 0 }),
    l: datosVentana(0, y, fondo - 1.5, 1.75, { ...marcos, tipo: 2, hojas: 6, alf: 0 })
  });
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    mat: matMuro,
    col: color,
    tope: 1,
    zoc: { h: 0.5, mat: 'piedra', col: '#6d6a66' },
    s: [
      datosVentana(-ancho * 0.17, 0.5, ancho * 0.52, 2.7, { ...marcos, tipo: 2, hojas: 3, alf: 0 }),
      datosPuerta(ancho * 0.27, 2, 3.1, { tipo: 'vidrio', piso: 2, marco: '#4a5254' }),
      ventanasCorridas(4.6).s,
      ventanasCorridas(7.2).s
    ],
    e: [datosVentana(-1, 0.5, 4.4, 2.7, { ...marcos, tipo: 2, hojas: 3, alf: 0 }), ventanasCorridas(4.6).l, ventanasCorridas(7.2).l],
    o: [ventanasCorridas(4.6).l, ventanasCorridas(7.2).l],
    n: [datosPuerta(1.5, 1, 2.2, { col: '#5a6164', mat: 'liso' }), ventanasCorridas(4.6).s, ventanasCorridas(7.2).s]
  });
  taller.caja('metal', 0, 3.45, 0.1, ancho + 0.5, 0.85, fondo + 0.6, { col: colorFirma, piso: 1, fijo: 1 });
  taller.letras(nombre, -0.0, 3.6, fondo / 2 + 0.41, 0.55, '#f0ede2', { w: 3.6 });
  taller.lado('e', ancho, fondo, () => taller.letras(nombre, 0, 3.6, 0.27, 0.55, '#f0ede2', { w: 3.6 }));
  fachadaDeSucursal(taller, ancho, fondo, norte, colorFirma);
  azoteaDeSucursal(taller, ancho, fondo, alto, matMuro, color, colorFirma);
  if (taller.d) {
    taller.caja('metal', -ancho * 0.43, 1.1, fondo / 2 + 0.05, 0.75, 1.1, 0.22, { col: '#3c4345' });
    taller.caja('lampara', -ancho * 0.43, 1.65, fondo / 2 + 0.17, 0.5, 0.36, 0.01, { col: '#7fa3ad' });
    for (const x of [-3, -1.6, -0.2]) taller.cil('metal', x, 0.06, fondo / 2 + 0.7, 0.06, 0.85, 8, { col: '#b9bdbb' });
    maceta(taller, ancho * 0.43, 0.06, fondo / 2 + 0.5, 0.3, '#5b6062');
  }
};

// ───── bolsa de comercio ─────
const PIEDRA_BOLSA = '#d6cab0',
  MOLDURA_BOLSA = '#e6dec9';
// una pared con sus aberturas y los balconcitos de las plantas altas
const paredDeLaBolsa = (taller, alto, datosMuro, largo, x, z, giro, huecos) =>
  taller.en(x, 0, z, giro, () => {
    taller.muro(largo, alto, huecos, datosMuro);
    for (const hueco of huecos) taller[hueco.k](hueco);
    if (taller.d)
      for (const y of [5, 8.2])
        for (const hueco of huecos)
          if (hueco.y > 4.9 && abs(hueco.y - y - 0.0) < 0.9) {
            taller.caja('liso', hueco.x, y - 0.02, 0.3, 1.7, 0.12, 0.6, { col: MOLDURA_BOLSA, piso: 1 });
            taller.en(hueco.x, y + 0.1, 0.55, 0, () => baranda(taller, -0.8, 0.8, 0, 0, { h: 0.75, paso: 0.2 }));
          }
  });
const carasDeLaBolsa = (taller, { ancho, fondo, alto, zocalo, ochava, medioAncho, medioFondo }) => {
  const datosMuro = { mat: 'piedra', col: PIEDRA_BOLSA, zoc: zocalo },
    ventanaArco = x => datosVentana(x, 0.9, 1.35, 3, { arco: 'medio', guarda: MOLDURA_BOLSA, tipo: 2, clave: 1, marco: '#4a3a2c' }),
    ventanasPiso = (x, y) => [datosVentana(x, y, 1.05, 2.1, { guarda: MOLDURA_BOLSA, dintel: MOLDURA_BOLSA, tipo: 2, marco: '#4a3a2c' })];
  const paredBolsa = (largo, x, z, giro, huecos) => paredDeLaBolsa(taller, alto, datosMuro, largo, x, z, giro, huecos);
  paredBolsa(ancho - ochava, -ochava / 2, medioFondo, 0, [
    ...[-2.1, 0, 2.1].map(x => ventanaArco(x)),
    ...[-2.1, 0, 2.1].flatMap(x => [...ventanasPiso(x, 5), ...ventanasPiso(x, 8.2)])
  ]);
  paredBolsa(fondo - ochava, medioAncho, -ochava / 2, PI / 2, [
    ...[-3.1, -1, 1.1, 3.2].map(x => ventanaArco(-x)),
    ...[-3.1, -1, 1.1, 3.2].flatMap(x => [...ventanasPiso(-x, 5), ...ventanasPiso(-x, 8.2)])
  ]);
  paredBolsa(
    ancho,
    0,
    -medioFondo,
    PI,
    fila(3, -2.6, 2.6, x => [ventanaArco(x), ...ventanasPiso(x, 5), ...ventanasPiso(x, 8.2)])
  );
  paredBolsa(
    fondo,
    -medioAncho,
    0,
    -PI / 2,
    fila(4, -3.8, 3.8, x => [ventanaArco(x), ...ventanasPiso(x, 5), ...ventanasPiso(x, 8.2)])
  );
  paredBolsa(ochava * 1.414, medioAncho - ochava / 2, medioFondo - ochava / 2, PI / 4, [
    datosPuerta(0, 1.7, 3.9, { arco: 'medio', hojas: 2, col: '#4f3626', marco: MOLDURA_BOLSA }),
    ...ventanasPiso(0, 5),
    ...ventanasPiso(0, 8.2)
  ]);
};
// una moldura que da la vuelta a la manzana, siguiendo la ochava
const anilloDeLaBolsa = (taller, { ochava, medioAncho, medioFondo }, y, perfil, color = MOLDURA_BOLSA) => {
  const esquinas = [
      [-medioAncho, medioFondo],
      [medioAncho - ochava, medioFondo],
      [medioAncho, medioFondo - ochava],
      [medioAncho, -medioFondo],
      [-medioAncho, -medioFondo]
    ],
    cantidad = esquinas.length,
    bisectrices = esquinas.map((esquina, i) => {
      const anterior = esquinas[(i + cantidad - 1) % cantidad],
        siguiente = esquinas[(i + 1) % cantidad],
        llega = [esquina[0] - anterior[0], esquina[1] - anterior[1]],
        sale = [siguiente[0] - esquina[0], siguiente[1] - esquina[1]],
        largoLlega = hypot(...llega),
        largoSale = hypot(...sale),
        normalLlega = [-llega[1] / largoLlega, llega[0] / largoLlega],
        normalSale = [-sale[1] / largoSale, sale[0] / largoSale],
        divisor = 1 + normalLlega[0] * normalSale[0] + normalLlega[1] * normalSale[1];
      return [(normalLlega[0] + normalSale[0]) / divisor, (normalLlega[1] + normalSale[1]) / divisor];
    });
  const puntos = taller.d
    ? perfil
    : [
        [perfil.reduce((m, p) => max(m, p[0]), 0), perfil[0][1]],
        [perfil.reduce((m, p) => max(m, p[0]), 0), perfil[perfil.length - 1][1]],
        [0, perfil[perfil.length - 1][1]]
      ];
  for (let j = 0; j + 1 < puntos.length; j++)
    for (let i = 0; i < cantidad; i++) {
      const proxima = (i + 1) % cantidad,
        puntoEn = (esquina, paso) => [
          esquinas[esquina][0] + bisectrices[esquina][0] * puntos[paso][0],
          y + puntos[paso][1],
          esquinas[esquina][1] + bisectrices[esquina][1] * puntos[paso][0]
        ];
      taller.poli('liso', [puntoEn(i, j), puntoEn(proxima, j), puntoEn(proxima, j + 1), puntoEn(i, j + 1)], {
        col: color,
        f: puntos[j + 1][0] > puntos[j][0] && puntos[j + 1][1] - puntos[j][1] < 0.03 ? 0.6 : 1
      });
    }
};
const moldurasDeLaBolsa = (taller, bolsa) => {
  const { alto } = bolsa,
    anillo = (y, perfil) => anilloDeLaBolsa(taller, bolsa, y, perfil);
  anillo(4.35, [
    [0, 0],
    [0.1, 0.05],
    [0.26, 0.2],
    [0.26, 0.34],
    [0, 0.4]
  ]);
  anillo(7.75, [
    [0, 0],
    [0.1, 0.04],
    [0.1, 0.16],
    [0, 0.2]
  ]);
  anillo(alto - 0.35, [
    [0, 0],
    [0.12, 0.05],
    [0.18, 0.3],
    [0.55, 0.5],
    [0.62, 0.7],
    [0.62, 0.85],
    [0, 0.95]
  ]);
};
const azoteaDeLaBolsa = (taller, { ancho, fondo, alto, ochava, medioAncho, medioFondo }) => {
  taller.poli(
    'losa',
    [
      [-medioAncho, alto + 0.5, medioFondo],
      [medioAncho - ochava, alto + 0.5, medioFondo],
      [medioAncho, alto + 0.5, medioFondo - ochava],
      [medioAncho, alto + 0.5, -medioFondo],
      [-medioAncho, alto + 0.5, -medioFondo]
    ],
    { col: '#a89d8c' }
  );
  for (const [largo, x, z, giro] of [
    [ancho - ochava, -ochava / 2, medioFondo, 0],
    [fondo - ochava, medioAncho, -ochava / 2, PI / 2],
    [ancho, 0, -medioFondo, PI],
    [fondo, -medioAncho, 0, -PI / 2]
  ])
    taller.en(x, alto + 0.6, z, giro, () => balaustrada(taller, -largo / 2, largo / 2, 0, -0.1, { col: MOLDURA_BOLSA, paso: 0.8 }));
  taller.en(medioAncho - ochava / 2, 4.0, medioFondo - ochava / 2, PI / 4, () => {
    taller.letras('BOLSA DE COMERCIO', 0, 0.04, 0.05, 0.28, '#5c4c32', { w: 2.4 });
  });
};
const cupulaDeLaBolsa = (taller, { alto, medioAncho, medioFondo }) => {
  const domoX = medioAncho - 2,
    domoZ = medioFondo - 2;
  taller.torno(
    'piedra',
    domoX,
    alto + 0.5,
    domoZ,
    [
      [2, 0],
      [2, 2.6],
      [2.25, 2.75],
      [2.25, 3],
      [1.95, 3.05]
    ],
    16,
    { col: PIEDRA_BOLSA, fijo: 1 }
  );
  for (let i = 0; i < 8; i++)
    taller.en(domoX, alto + 0.5, domoZ, (i * PI) / 4, () => {
      taller.cristal(0, 0.7, 0.8, 1.6, 2.04, { arco: 'medio', tipo: 2, n: 6 });
      if (taller.d)
        taller.banda(
          'liso',
          contorno(1.06, 1.72, 'medio', 6).map(p => [p[0], p[1] + 0.7]),
          contorno(0.8, 1.6, 'medio', 6).map(p => [p[0], p[1] + 0.7]),
          1.95,
          2.1,
          { col: MOLDURA_BOLSA }
        );
    });
  const perfil = Array.from({ length: 9 }, (_, i) => {
    const angulo = (i / 8) * 1.42;
    return [2.0 * coseno(angulo) ** 0.85, 2.9 * seno(angulo)];
  });
  taller.torno('metal', domoX, alto + 3.5, domoZ, perfil, 16, { col: '#5f8a80', suave: 1, fijo: 1 });
  if (taller.d)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 7; j++) {
        const angulo = (i * PI) / 4 + PI / 8;
        taller.viga(
          'metal',
          [domoX + seno(angulo) * perfil[j][0], alto + 3.5 + perfil[j][1], domoZ + coseno(angulo) * perfil[j][0]],
          [domoX + seno(angulo) * perfil[j + 1][0], alto + 3.5 + perfil[j + 1][1], domoZ + coseno(angulo) * perfil[j + 1][0]],
          0.1,
          0.1,
          { col: '#7ea59b' }
        );
      }
  taller.torno(
    'metal',
    domoX,
    alto + 6.3,
    domoZ,
    [
      [0.4, 0],
      [0.4, 0.2],
      [0.22, 0.3],
      [0.22, 0.9],
      [0.36, 1],
      [0.1, 1.4],
      [0.03, 1.6],
      [0.02, 2.9],
      [0, 2.95]
    ],
    8,
    { col: BRONCE }
  );
  equipo(taller, -1.8, alto + 0.55, -2.5, 1.5, 1, 1.1);
};
TIPO.bolsa = (taller, lote) => {
  // esquina con ochava, tres plantas y cúpula sobre el ángulo
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    alto = 11.2,
    zocalo = { h: 0.9, mat: 'piedra', col: '#a89d86' };
  pisoVereda(taller, ancho + 0.8, fondo + 1.2);
  taller.puerta = [ancho / 2 - 0.5, fondo / 2 - 0.1];
  const bolsa = { ancho, fondo, alto, zocalo, ochava: 1.9, medioAncho: ancho / 2, medioFondo: fondo / 2 };
  carasDeLaBolsa(taller, bolsa);
  moldurasDeLaBolsa(taller, bolsa);
  azoteaDeLaBolsa(taller, bolsa);
  cupulaDeLaBolsa(taller, bolsa);
};

// ───── iglesia ─────
const PIEDRA_IGL = '#d6cab2',
  TALLADO = '#e3d9c4',
  PIZARRA_IGL = '#8b949b',
  AGUJA = '#b4bec3';
const ventanaGotica = (x, y, ancho, alto, opciones = {}) =>
  datosVentana(x, y, ancho, alto, {
    arco: 'ojiva',
    mat: 'vitral',
    marco: TALLADO,
    guarda: TALLADO,
    eg: 0.16,
    hojas: ancho > 0.9 ? 2 : 1,
    prof: 0.3,
    alf: TALLADO,
    amat: 'liso',
    n: 8,
    ...opciones
  });
const medidasDeLaIglesia = (lote, escala) => {
  const largo = (lote.w * METROS) / escala,
    anchoTotal = (lote.d * METROS) / escala,
    frenteZ = largo / 2,
    anchoNave = 6.2,
    altoNave = 9.2,
    altoTecho = 4.6,
    altoLateral = 4.4,
    anchoLateral = (anchoTotal - anchoNave) / 2,
    bordeX = anchoNave / 2 + anchoLateral,
    cruceroZ = -largo / 2 + 5.2,
    torreZ = frenteZ - 1.75,
    ladoTorre = 3.9;
  return { largo, anchoTotal, frenteZ, anchoNave, altoNave, altoTecho, altoLateral, anchoLateral, bordeX, cruceroZ, torreZ, ladoTorre };
};
const ponCruzDeIglesia = (taller, x, y, z, tamaño, col = '#8a6238') => {
  taller.caja('metal', x, y, z, tamaño * 0.1, tamaño, tamaño * 0.1, { col, fijo: 1 });
  taller.caja('metal', x, y + tamaño * 0.6, z, tamaño * 0.62, tamaño * 0.1, tamaño * 0.1, { col, fijo: 1, piso: 1 });
};
const techoDeDosAguasDeIglesia = (taller, ancho, y, alto, desdeZ, hastaZ, alero = 0.3) => {
  const pendiente = alto / (ancho / 2),
    bordeX = ancho / 2 + alero,
    yAlero = y - pendiente * alero;
  for (const lado of [-1, 1]) {
    const puntos = [
      [lado * bordeX, yAlero + 0.15, desdeZ],
      [lado * bordeX, yAlero + 0.15, hastaZ],
      [0, y + alto + 0.15, hastaZ],
      [0, y + alto + 0.15, desdeZ]
    ];
    taller.poli('pizarra', lado > 0 ? puntos : puntos.reverse(), { col: PIZARRA_IGL });
    if (taller.d)
      taller.poli(
        'liso',
        lado > 0
          ? [
              [bordeX, yAlero, desdeZ],
              [bordeX, yAlero, hastaZ],
              [bordeX, yAlero + 0.15, hastaZ],
              [bordeX, yAlero + 0.15, desdeZ]
            ]
          : [
              [-bordeX, yAlero, hastaZ],
              [-bordeX, yAlero, desdeZ],
              [-bordeX, yAlero + 0.15, desdeZ],
              [-bordeX, yAlero + 0.15, hastaZ]
            ],
        { col: '#7a8186' }
      );
  }
  if (taller.d) {
    taller.tubo(
      'metal',
      [
        [0, y + alto + 0.16, desdeZ],
        [0, y + alto + 0.16, hastaZ]
      ],
      0.09,
      6,
      { col: '#767e84' }
    );
    for (let z = hastaZ + 0.5; z < desdeZ; z += 0.55)
      taller.torno(
        'metal',
        0,
        y + alto + 0.2,
        z,
        [
          [0.05, 0],
          [0.09, 0.12],
          [0, 0.32]
        ],
        4,
        { col: '#767e84' }
      );
  }
};
// las vigas de piedra que rematan cada frente triangular, con sus ganchos
const copeteDelHastial = (taller, ancho, y, alto, z, opciones = {}) => {
  for (const lado of [-1, 1])
    taller.viga('piedra', [lado * (ancho / 2 + 0.15), y - 0.25, z], [0, y + alto + 0.25, z], 0.5, 0.32, { col: TALLADO, fijo: 1 });
  if (taller.d && !opciones.liso)
    for (const lado of [-1, 1])
      for (let i = 1; i < 6; i++) {
        const parte = i / 6;
        taller.torno(
          'liso',
          lado * (ancho / 2 + 0.1) * (1 - parte),
          y + (alto + 0.3) * parte + 0.1,
          z,
          [
            [0.1, 0],
            [0.17, 0.12],
            [0.06, 0.24],
            [0, 0.3]
          ],
          5,
          { col: TALLADO }
        );
      }
};
const naveDeLaIglesia = (taller, { largo, anchoNave, altoNave, altoTecho, torreZ }, ventanasZ) => {
  const naveZ = torreZ,
    fondoZ = -largo / 2 + 0.2,
    centroNave = (naveZ + fondoZ) / 2,
    largoNave = naveZ - fondoZ;
  for (const lado of [1, -1])
    taller.lado(
      lado > 0 ? 'e' : 'o',
      anchoNave,
      largoNave,
      () => {
        const huecos = ventanasZ.flatMap(z => {
          const corrido = lado > 0 ? -(z - centroNave) : z - centroNave;
          return [ventanaGotica(corrido - 0.42, 6.2, 0.62, 2.3, { eg: 0.1 }), ventanaGotica(corrido + 0.42, 6.2, 0.62, 2.3, { eg: 0.1 })];
        });
        taller.muro(largoNave, altoNave, huecos, { mat: 'piedra', col: PIEDRA_IGL });
        for (const hueco of huecos) taller.ventana(hueco);
      },
      0,
      0,
      centroNave
    );
  taller.lado(
    'n',
    anchoNave,
    largoNave,
    () => {
      const huecos = [ventanaGotica(0, 3.4, 2.4, 5.2, { hojas: 3 })];
      taller.muro(anchoNave, altoNave, huecos, { mat: 'piedra', col: PIEDRA_IGL });
      taller.ventana(huecos[0]);
      taller.poli(
        'piedra',
        [
          [-anchoNave / 2, altoNave, 0],
          [anchoNave / 2, altoNave, 0],
          [0, altoNave + altoTecho, 0]
        ],
        { col: PIEDRA_IGL }
      );
    },
    0,
    0,
    centroNave
  );
  taller.lado(
    's',
    anchoNave,
    largoNave,
    () =>
      taller.poli(
        'piedra',
        [
          [-anchoNave / 2, 0, 0],
          [anchoNave / 2, 0, 0],
          [anchoNave / 2, altoNave, 0],
          [0, altoNave + altoTecho, 0],
          [-anchoNave / 2, altoNave, 0]
        ],
        { col: PIEDRA_IGL }
      ),
    0,
    0,
    centroNave
  );
  techoDeLaNave(taller, anchoNave, altoNave, altoTecho, naveZ, fondoZ);
};
const techoDeLaNave = (taller, anchoNave, altoNave, altoTecho, naveZ, fondoZ) => {
  techoDeDosAguasDeIglesia(taller, anchoNave, altoNave, altoTecho, naveZ, fondoZ - 0.1);
  taller.en(0, 0, naveZ + 0.1, 0, () => copeteDelHastial(taller, anchoNave, altoNave, altoTecho, 0));
  taller.en(0, 0, fondoZ - 0.1, 0, () => copeteDelHastial(taller, anchoNave, altoNave, altoTecho, 0));
};
const portadaLateral = (taller, { anchoNave, altoLateral, anchoLateral }, lado, yAlto, hastaZ) => {
  taller.en(lado * (anchoNave / 2 + anchoLateral / 2), 0, hastaZ, 0, () => {
    const puerta = { k: 'hoja', x: 0, y: 0.45, w: 1.35, h: 2.7, arco: 'ojiva', hojas: 2, col: '#5d4330', marco: TALLADO, prof: 0.35 };
    taller.muro(anchoLateral, altoLateral, [puerta], { mat: 'piedra', col: PIEDRA_IGL });
    taller.hoja(puerta);
    taller.banda(
      'liso',
      contorno(1.9, 3.05, 'ojiva').map(p => [p[0], p[1] + 0.45]),
      contorno(1.35, 2.7, 'ojiva').map(p => [p[0], p[1] + 0.45]),
      0,
      0.16,
      { col: TALLADO, fuera: 1 }
    );
    const borde = (lado * anchoLateral) / 2;
    taller.poli(
      'piedra',
      lado > 0
        ? [
            [-borde, altoLateral, 0],
            [borde, altoLateral, 0],
            [-borde, yAlto, 0]
          ]
        : [
            [borde, altoLateral, 0],
            [-borde, altoLateral, 0],
            [-borde, yAlto, 0]
          ],
      { col: PIEDRA_IGL }
    );
    roseton(taller, -lado * 0.25, 4.15, 0.02, 0.42, { col: TALLADO });
    taller.viga('piedra', [borde + lado * 0.15, altoLateral + 0.05, 0.1], [-borde, yAlto + 0.25, 0.1], 0.45, 0.26, {
      col: TALLADO,
      fijo: 1
    });
  });
};
const contrafuertesDeLaNave = (taller, { anchoNave, bordeX }, lado, ventanasZ, desdeZ, hastaZ) => {
  for (const z of [desdeZ + 0.3, ...ventanasZ.slice(1).map((v, i) => (v + ventanasZ[i]) / 2), hastaZ - 0.35]) {
    taller.caja('piedra', lado * (bordeX + 0.35), 0, z, 0.95, 3.3, 0.7, { col: PIEDRA_IGL, fijo: 1 });
    taller.caja('piedra', lado * (bordeX + 0.2), 3.3, z, 0.65, 2.6, 0.62, { col: PIEDRA_IGL, fijo: 1 });
    if (taller.d) {
      taller.poli(
        'piedra',
        lado > 0
          ? [
              [bordeX + 0.82, 3.3, z + 0.35],
              [bordeX + 0.82, 3.3, z - 0.35],
              [bordeX + 0.4, 3.95, z - 0.35],
              [bordeX + 0.4, 3.95, z + 0.35]
            ]
          : [
              [-bordeX - 0.82, 3.3, z - 0.35],
              [-bordeX - 0.82, 3.3, z + 0.35],
              [-bordeX - 0.4, 3.95, z + 0.35],
              [-bordeX - 0.4, 3.95, z - 0.35]
            ],
        { col: TALLADO }
      );
    }
    piramide(taller, 'piedra', lado * (bordeX + 0.2), 5.9, z, 0.38, 1.5, TALLADO);
    if (taller.d) {
      taller.torno(
        'liso',
        lado * (bordeX + 0.2),
        7.3,
        z,
        [
          [0.05, 0],
          [0.13, 0.12],
          [0.05, 0.22],
          [0, 0.34]
        ],
        5,
        { col: TALLADO }
      );
      let previo = [lado * bordeX, 5.35, z];
      for (let i = 1; i <= 4; i++) {
        const parte = i / 4,
          proximo = [lado * (bordeX - (bordeX - anchoNave / 2) * parte), 5.35 + 2.75 * seno((parte * PI) / 2) ** 0.9, z];
        taller.viga('piedra', previo, proximo, 0.34, 0.46, { col: TALLADO });
        previo = proximo;
      }
    } else taller.viga('piedra', [lado * bordeX, 5.4, z], [(lado * anchoNave) / 2, 8, z], 0.34, 0.46, { col: TALLADO, fijo: 1 });
  }
};
const navesLateralesDeLaIglesia = (taller, iglesia, ventanasZ) => {
  const { anchoNave, altoLateral, anchoLateral, bordeX, cruceroZ, torreZ } = iglesia;
  // naves laterales con contrafuertes y arbotantes
  const desdeZ = cruceroZ + 2.6,
    hastaZ = torreZ + 0.3,
    centroZ = (desdeZ + hastaZ) / 2,
    largoLateral = hastaZ - desdeZ;
  for (const lado of [1, -1]) {
    taller.lado(
      lado > 0 ? 'e' : 'o',
      2 * bordeX,
      largoLateral,
      () => {
        const huecos = ventanasZ
          .filter(z => z < hastaZ - 1)
          .map(z => ventanaGotica(lado > 0 ? -(z - centroZ) : z - centroZ, 1.3, 1.05, 2.6));
        taller.muro(largoLateral, altoLateral, huecos, { mat: 'piedra', col: PIEDRA_IGL });
        for (const hueco of huecos) taller.ventana(hueco);
        taller.caja('piedra', 0, altoLateral - 0.2, 0.1, largoLateral, 0.3, 0.3, { col: TALLADO, sin: 'n', piso: 1, fijo: 1 });
      },
      0,
      0,
      centroZ
    );
    const yBajo = altoLateral + 0.1,
      yAlto = altoLateral + 1.75,
      puntos = [
        [lado * (bordeX + 0.2), yBajo, desdeZ],
        [lado * (bordeX + 0.2), yBajo, hastaZ],
        [(lado * anchoNave) / 2, yAlto, hastaZ],
        [(lado * anchoNave) / 2, yAlto, desdeZ]
      ];
    taller.poli('pizarra', lado < 0 ? puntos : puntos.reverse(), { col: PIZARRA_IGL });
    portadaLateral(taller, iglesia, lado, yAlto, hastaZ);
    contrafuertesDeLaNave(taller, iglesia, lado, ventanasZ, desdeZ, hastaZ);
  }
};
// crucero con sus dos rosetones y la aguja chica sobre el cruce
const cruceroDeLaIglesia = (taller, { anchoTotal, anchoNave, altoNave, altoTecho, cruceroZ }) => {
  const anchoCrucero = 5.4,
    anchoBrazos = anchoTotal + 0.9;
  for (const lado of [1, -1]) {
    taller.lado(
      lado > 0 ? 'e' : 'o',
      anchoBrazos,
      anchoCrucero,
      () => {
        const huecos = [...[-1.4, 0, 1.4].map(x => ventanaGotica(x, 1.4, 0.85, 2.9))];
        taller.muro(anchoCrucero, altoNave, huecos, { mat: 'piedra', col: PIEDRA_IGL });
        for (const hueco of huecos) taller.ventana(hueco);
        taller.poli(
          'piedra',
          [
            [-anchoCrucero / 2, altoNave, 0],
            [anchoCrucero / 2, altoNave, 0],
            [0, altoNave + 3.9, 0]
          ],
          { col: PIEDRA_IGL }
        );
        roseton(taller, 0, 7.4, 0.02, 1.35, { col: TALLADO });
        taller.caja('piedra', 0, 5, 0.08, anchoCrucero, 0.22, 0.2, { col: TALLADO, sin: 'n', piso: 1 });
        copeteDelHastial(taller, anchoCrucero, altoNave, 3.9, 0.05);
        for (const esquina of [-1, 1]) {
          taller.caja('piedra', esquina * (anchoCrucero / 2 - 0.1), 0, 0.3, 0.75, altoNave - 0.6, 0.8, { col: PIEDRA_IGL, fijo: 1 });
          piramide(taller, 'piedra', esquina * (anchoCrucero / 2 - 0.1), altoNave - 0.6, 0.3, 0.42, 2.1, TALLADO);
        }
      },
      0,
      0,
      cruceroZ
    );
  }
  for (const [cara, z] of [
    ['n', cruceroZ - anchoCrucero / 2],
    ['s', cruceroZ + anchoCrucero / 2]
  ])
    taller.en(0, 0, z, cara === 's' ? 0 : PI, () => {
      for (const lado of [-1, 1])
        taller.poli(
          'piedra',
          [
            [lado > 0 ? anchoNave / 2 : -anchoBrazos / 2, 0, 0],
            [lado > 0 ? anchoBrazos / 2 : -anchoNave / 2, 0, 0],
            [lado > 0 ? anchoBrazos / 2 : -anchoNave / 2, altoNave, 0],
            [lado > 0 ? anchoNave / 2 : -anchoBrazos / 2, altoNave, 0]
          ],
          { col: PIEDRA_IGL }
        );
    });
  taller.en(0, 0, cruceroZ, PI / 2, () => techoDeDosAguasDeIglesia(taller, anchoCrucero, altoNave, 3.9, anchoBrazos / 2, -anchoBrazos / 2));
  taller.caja('metal', 0, altoNave + altoTecho - 0.3, cruceroZ, 0.9, 1.2, 0.9, { col: AGUJA, fijo: 1 });
  piramide(taller, 'metal', 0, altoNave + altoTecho + 0.9, cruceroZ, 0.6, 4.2, AGUJA, 8);
  taller.en(0, 0, cruceroZ, 0, () => ponCruzDeIglesia(taller, 0, altoNave + altoTecho + 5, 0, 0.9));
};
// el hueco oscuro del campanario, con sus tablas inclinadas y su moldura
const persianaDelCampanario = (taller, hueco) => {
  taller.poli(
    'liso',
    contorno(hueco.w, hueco.h, 'ojiva', taller.d ? 8 : 4)
      .reverse()
      .map(p => [p[0] + hueco.x, p[1] + hueco.y, taller.d ? -0.42 : 0.03]),
    { col: '#2a2521' }
  );
  if (!taller.d) return;
  for (let i = 0; i < 9; i++)
    taller.caja('madera', hueco.x, hueco.y + 0.15 + i * 0.42, -0.26, hueco.w - 0.02, 0.05, 0.3, { col: '#6f6457', piso: 1, sin: 'neo' });
  taller.banda(
    'liso',
    contorno(hueco.w + 0.3, hueco.h + 0.2, 'ojiva', 8).map(p => [p[0] + hueco.x, p[1] + hueco.y]),
    contorno(hueco.w, hueco.h, 'ojiva', 8).map(p => [p[0] + hueco.x, p[1] + hueco.y]),
    0,
    0.12,
    { col: TALLADO, fuera: 1 }
  );
};
const cuerpoDeLaTorre = (taller, { torreZ, ladoTorre }, altoTorre) => {
  const arquitos = y =>
      fila(4, -1.05, 1.05, x => ({
        k: 'ventana',
        x,
        y,
        w: 0.44,
        h: 1.5,
        arco: 'ojiva',
        prof: 0.35,
        marco: '#3a3029',
        guarda: TALLADO,
        eg: 0.07,
        alf: 0,
        hojas: 1,
        tipo: 3,
        luz: 1
      })),
    campanario = [-0.78, 0.78].map(x => ({ k: 'louver', x, y: 11.2, w: 1.0, h: 4.3, arco: 'ojiva', prof: 0.45, n: 8 }));
  taller.louver = hueco => persianaDelCampanario(taller, hueco);
  const portada = {
    k: 'hoja',
    x: 0,
    y: 0.45,
    w: 1.9,
    h: 3.9,
    arco: 'ojiva',
    hojas: 2,
    filas: 4,
    col: '#5d4330',
    marco: '#4a3527',
    prof: 0.75,
    n: 8
  };
  cuerpo(taller, {
    w: ladoTorre,
    d: ladoTorre,
    z: torreZ,
    h: altoTorre,
    mat: 'piedra',
    col: PIEDRA_IGL,
    tope: 1,
    sin: 'n',
    s: [portada, ...arquitos(5.3), ...campanario],
    e: [...arquitos(5.3), ...campanario],
    o: [...arquitos(5.3), ...campanario]
  });
  taller.lado(
    'n',
    ladoTorre,
    ladoTorre,
    () => {
      taller.muro(ladoTorre, altoTorre - 9, campanario, { mat: 'piedra', col: PIEDRA_IGL, y0: 9, tope: 1, pie: 1 });
      for (const hueco of campanario) taller.louver(hueco);
    },
    0,
    0,
    torreZ
  );
};
const portadaDeLaTorre = (taller, { torreZ, ladoTorre }) => {
  taller.lado(
    's',
    ladoTorre,
    ladoTorre,
    () => {
      for (let i = 0; i < (taller.d ? 3 : 0); i++)
        taller.banda(
          'liso',
          contorno(2.5 + i * 0.42, 4.25 + i * 0.32, 'ojiva', 8).map(p => [p[0], p[1] + 0.45]),
          contorno(2.05 + i * 0.42, 3.95 + i * 0.32, 'ojiva', 8).map(p => [p[0], p[1] + 0.45]),
          0,
          0.34 - i * 0.1,
          { col: i % 2 ? '#c4b698' : TALLADO, fuera: 1 }
        );
      if (taller.d) {
        for (const lado of [-1, 1]) {
          taller.viga('liso', [lado * 1.85, 3.7, 0.2], [0, 6.0 - 0.55, 0.2], 0.3, 0.18, { col: TALLADO });
          for (const corrido of [1.15, 1.42])
            taller.tubo(
              'liso',
              [
                [lado * corrido, 0.45, 0.16],
                [lado * corrido, 2.7, 0.16]
              ],
              0.07,
              6,
              { col: TALLADO }
            );
        }
        ponCruzDeIglesia(taller, 0, 5.3, 0.22, 0.55, TALLADO);
      }
    },
    0,
    0,
    torreZ
  );
};
// el remate triangular de cada cara de la torre, con su reloj
const gableteConReloj = taller => {
  taller.poli(
    'liso',
    [
      [-1.2, -1.05, 0.02],
      [1.2, -1.05, 0.02],
      [1.35, 0.2, 0.02],
      [0, 2.9, 0.02],
      [-1.35, 0.2, 0.02]
    ],
    { col: TALLADO }
  );
  if (taller.d) {
    taller.poli(
      'liso',
      [
        [1.35, 0.2, 0.02],
        [1.35, 0.2, -0.9],
        [0, 2.9, -0.9],
        [0, 2.9, 0.02]
      ],
      { col: TALLADO }
    );
    taller.poli(
      'liso',
      [
        [-1.35, 0.2, -0.9],
        [-1.35, 0.2, 0.02],
        [0, 2.9, 0.02],
        [0, 2.9, -0.9]
      ],
      { col: TALLADO }
    );
    taller.torno(
      'liso',
      0,
      2.85,
      -0.1,
      [
        [0.06, 0],
        [0.16, 0.14],
        [0.05, 0.3],
        [0, 0.46]
      ],
      5,
      { col: TALLADO }
    );
  }
  const aroDeAfuera = circulo(1.02, taller.d ? 24 : 8),
    aroDeAdentro = circulo(0.86, taller.d ? 24 : 8);
  if (taller.d)
    taller.banda(
      'liso',
      aroDeAfuera.map(p => [p[0], p[1] + 0.2]),
      aroDeAdentro.map(p => [p[0], p[1] + 0.2]),
      0.02,
      0.16,
      { col: '#5d676d', fuera: 1 }
    );
  taller.dibujo('reloj', 0, 0.2, taller.d ? 0.07 : 0.05, 1.78);
};
const relojesDeLaTorre = (taller, { torreZ, ladoTorre }) => {
  for (const cara of ['s', 'e', 'o', 'n'])
    taller.lado(
      cara,
      ladoTorre,
      ladoTorre,
      () => {
        if (cara !== 'n') roseton(taller, 0, 8.9, 0.02, 0.92, { col: TALLADO });
        taller.en(0, 18.55, 0.03, 0, () => gableteConReloj(taller));
      },
      0,
      0,
      torreZ
    );
};
const cornisasDeLaTorre = (taller, { torreZ, ladoTorre }, altoTorre) => {
  for (const y of [4.95 + 0.0, 7.35, 10.45])
    taller.cornisa(
      ladoTorre,
      ladoTorre,
      y,
      [
        [0, 0],
        [0.1, 0.05],
        [0.16, 0.14],
        [0.1, 0.24],
        [0, 0.3]
      ],
      { z: torreZ, mat: 'liso', col: TALLADO }
    );
  taller.cornisa(
    ladoTorre,
    ladoTorre,
    altoTorre - 0.15,
    [
      [0, 0],
      [0.16, 0.08],
      [0.4, 0.3],
      [0.4, 0.5],
      [0.1, 0.6],
      [0, 0.62]
    ],
    { z: torreZ, col: TALLADO }
  );
};
const pinaculosDeLaTorre = (taller, { torreZ, ladoTorre }, altoTorre) => {
  taller.caja('piedra', 0, altoTorre, torreZ, ladoTorre - 0.1, 1.75, ladoTorre - 0.1, { col: PIEDRA_IGL, fijo: 1 });
  for (const ladoX of [-1, 1])
    for (const ladoZ of [-1, 1]) {
      const x = ladoX * (ladoTorre / 2 - 0.08),
        z = torreZ + ladoZ * (ladoTorre / 2 - 0.08);
      taller.caja('piedra', x, 0, z, 0.92, 10.4, 0.92, { col: PIEDRA_IGL, fijo: 1 });
      taller.caja('piedra', x, 10.4, z, 0.72, 6.5, 0.72, { col: PIEDRA_IGL, fijo: 1 });
      taller.caja('piedra', x, altoTorre + 0.4, z, 0.74, 1.9, 0.74, { col: TALLADO, fijo: 1 });
      piramide(taller, 'piedra', x, altoTorre + 2.3, z, 0.42, 2.5, AGUJA, taller.d ? 8 : 4);
      if (taller.d) {
        taller.torno(
          'liso',
          x,
          altoTorre + 4.65,
          z,
          [
            [0.05, 0],
            [0.14, 0.12],
            [0.05, 0.26],
            [0, 0.42]
          ],
          5,
          { col: AGUJA }
        );
        for (const [correX, correZ] of [
          [0, 0.38],
          [0.38, 0],
          [0, -0.38],
          [-0.38, 0]
        ])
          taller.poli(
            'liso',
            [
              [-0.34, 0],
              [0.34, 0],
              [0, 0.75]
            ].map(punto =>
              correX
                ? [x + correX, altoTorre + 2.0 + punto[1], z - punto[0] * Math.sign(correX)]
                : [x + punto[0] * Math.sign(correZ), altoTorre + 2.0 + punto[1], z + correZ]
            ),
            { col: TALLADO }
          );
      }
    }
};
const agujaDeLaIglesia = (taller, { torreZ }, altoTorre) => {
  const yAguja = altoTorre + 1.6,
    altoAguja = 9.2,
    radioAguja = 1.62;
  piramide(taller, 'pizarra', 0, yAguja, torreZ, radioAguja, altoAguja, AGUJA, taller.d ? 8 : 4);
  if (taller.d)
    for (let i = 0; i < 8; i++) {
      const angulo = PI / 8 + (i * PI) / 4,
        radioEsquina = radioAguja / coseno(PI / 8);
      taller.viga(
        'liso',
        [seno(angulo) * radioEsquina, yAguja, torreZ + coseno(angulo) * radioEsquina],
        [0, yAguja + altoAguja, torreZ],
        0.1,
        0.1,
        { col: '#ccd3d5' }
      );
      for (let j = 1; j < 9; j++) {
        const parte = j / 10,
          radio = radioEsquina * (1 - parte) + 0.06;
        taller.torno(
          'liso',
          seno(angulo) * radio,
          yAguja + altoAguja * parte,
          torreZ + coseno(angulo) * radio,
          [
            [0.03, -0.08],
            [0.13, 0.06],
            [0, 0.2]
          ],
          3,
          { col: '#ccd3d5' }
        );
      }
    }
  taller.torno(
    'metal',
    0,
    yAguja + altoAguja - 0.35,
    torreZ,
    [
      [0.1, 0],
      [0.2, 0.15],
      [0.1, 0.32],
      [0.06, 0.4],
      [0, 0.42]
    ],
    8,
    { col: BRONCE }
  );
  taller.en(0, 0, torreZ, 0, () => ponCruzDeIglesia(taller, 0, yAguja + altoAguja, 0, 1.3));
};
const escalinataDeLaIglesia = (taller, { frenteZ, torreZ, anchoNave, anchoLateral }) => {
  const hastaZ = torreZ + 0.3;
  for (let i = 0; i < 3; i++)
    taller.caja('piedra', 0, i * 0.15, frenteZ + 0.2 + (3 - i) * 0.19 + 0.0, 5.4 - i * 0.3, 0.15, (3 - i) * 0.38, {
      col: i % 2 ? '#c4b99f' : '#cdc2aa',
      fijo: !i
    });
  for (const lado of [-1, 1]) {
    farol(taller, lado * 1.45, 3.1, frenteZ + 0.42);
    for (let i = 0; i < 2; i++)
      taller.caja('piedra', lado * (anchoNave / 2 + anchoLateral / 2), i * 0.22, hastaZ + 0.5 - i * 0.15, 2.2, 0.22, 0.9 - i * 0.3, {
        col: '#c4b99f'
      });
  }
};
TIPO.igl = (taller, lote) => {
  // de piedra: torre única al frente con arcada, rosetón, campanario, reloj y aguja; nave alta con arbotantes, naves laterales y crucero. El frente mira al este (+x)
  const escala = lote.esc || 1,
    iglesia = medidasDeLaIglesia(lote, escala),
    { largo, anchoTotal, cruceroZ, torreZ } = iglesia;
  taller.puerta = [(largo / 2 + 1.6) * escala, 0];
  taller.M = taller.M.map((v, i) =>
    i % 4 === 3 ? v : v * escala
  ); /* lote.esc: el templo entero, más grande, con las mismas proporciones */
  taller.en(0, 0, 0, PI / 2, () => {
    pisoVereda(taller, anchoTotal + 0.8, largo + 1.6, '#c9bfab', 0.08);
    taller.caja('piedra', 0, 0, 0, anchoTotal + 0.3, 0.45, largo + 0.2, { col: '#b5a98f', fijo: 1 });
    const ventanasZ = fila(6, cruceroZ + 4.2, torreZ - 3.1, z => z),
      altoTorre = 17;
    naveDeLaIglesia(taller, iglesia, ventanasZ);
    navesLateralesDeLaIglesia(taller, iglesia, ventanasZ);
    cruceroDeLaIglesia(taller, iglesia);
    cuerpoDeLaTorre(taller, iglesia, altoTorre);
    portadaDeLaTorre(taller, iglesia);
    relojesDeLaTorre(taller, iglesia);
    cornisasDeLaTorre(taller, iglesia, altoTorre);
    pinaculosDeLaTorre(taller, iglesia, altoTorre);
    agujaDeLaIglesia(taller, iglesia, altoTorre);
    escalinataDeLaIglesia(taller, iglesia);
  });
};

const paredesDelComercio = (
  taller,
  { rubro, ancho, fondo, dosPisos, altoBajo, alto, col, colorMarco, puertaX, anchoVidriera, vidrieraX }
) => {
  const frente = [
    datosVentana(vidrieraX, rubro.antepecho || 0.45, anchoVidriera, 2.9 - (rubro.antepecho || 0.45), {
      tipo: rubro.tv === undefined ? 1 : rubro.tv,
      hojas: rubro.hojas || 3,
      marco: colorMarco,
      mmat: 'metal',
      alf: '#8f8a80',
      arco: rubro.arcoV
    }),
    datosPuerta(puertaX, 1.25, 2.75, {
      tipo: rubro.puerta || 'vidrio',
      piso: rubro.tv === undefined ? 1 : rubro.tv,
      hojas: 1,
      marco: colorMarco,
      col: rubro.cp,
      arco: rubro.arcoP
    })
  ];
  if (dosPisos)
    frente.push(
      ...fila(rubro.altas || 3, -ancho * 0.32, ancho * 0.32, x =>
        datosVentana(x, altoBajo + 1, rubro.wa || 1.35, rubro.ha || 1.65, { tipo: 2, guarda: rubro.guarda, marco: colorMarco, ...rubro.va })
      )
    );
  const lat = dosPisos
    ? [
        datosVentana(-fondo * 0.22, altoBajo + 1, 1.2, 1.5, { tipo: 2, guarda: rubro.guarda, marco: colorMarco }),
        datosVentana(fondo * 0.22, altoBajo + 1, 1.2, 1.5, { tipo: 2, guarda: rubro.guarda, marco: colorMarco })
      ]
    : [];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col,
    mat: rubro.mat,
    zoc: rubro.zoc || { h: 0.45, mat: 'piedra', col: '#8f887c' },
    tope: 1,
    s: frente,
    e: [
      datosVentana(-fondo * 0.1, 1.1, fondo * 0.42, 1.5, { tipo: rubro.tv === undefined ? 1 : rubro.tv, marco: colorMarco, hojas: 2 }),
      ...lat
    ],
    o: lat,
    n: [
      datosPuerta(-ancho * 0.25, 1, 2.2, { col: '#6b7072', mat: 'liso' }),
      datosVentana(ancho * 0.2, 1.7, 1.2, 0.8, { marco: colorMarco, reja: HIERRO }),
      ...(dosPisos
        ? [
            datosVentana(-ancho * 0.2, altoBajo + 1.2, 1, 1.2, { marco: colorMarco }),
            datosVentana(ancho * 0.2, altoBajo + 1.2, 1, 1.2, { marco: colorMarco })
          ]
        : [])
    ]
  });
};

const cartelDelComercio = (taller, { rubro, ancho, fondo, colorCartel }) => {
  if (rubro.faja !== 0) {
    taller.caja(rubro.mfaja || 'metal', 0, 3.12, fondo / 2 + 0.06, ancho * 0.96, 0.72, 0.14, {
      col: colorCartel,
      sin: 'n',
      piso: 1,
      fijo: 1
    });
    taller.letras(rubro.tx, rubro.lx || 0, 3.2, fondo / 2 + 0.14, 0.56, rubro.ct || '#efeadc', { w: rubro.lw || min(4.4, ancho * 0.6) });
    if (taller.d)
      for (const x of [-ancho * 0.3, ancho * 0.3]) {
        taller.tubo(
          'metal',
          [
            [x, 3.95, fondo / 2 + 0.05],
            [x, 4.02, fondo / 2 + 0.5]
          ],
          0.015,
          4,
          { col: HIERRO }
        );
        taller.caja('lampara', x, 3.96, fondo / 2 + 0.5, 0.2, 0.05, 0.1, { col: '#f0e8d2', piso: 1 });
      }
  }
};

const equiposDelComercio = (taller, { ancho, fondo, alto }) => {
  equipo(taller, ancho * 0.18, alto + 0.05, -fondo * 0.22, 1.3, 0.8, 0.9);
  tanque(taller, -ancho * 0.3, alto + 0.05, -fondo * 0.28, 0.5, '#b9b3a4');
  if (taller.d) {
    taller.lado('o', ancho, fondo, () => {
      aire(taller, -fondo * 0.2, 2.6);
      taller.caja('metal', fondo * 0.3, 1, 0.06, 0.4, 0.55, 0.12, { col: '#9aa09f' });
    });
    taller.lado('n', ancho, fondo, () => aire(taller, ancho * 0.38, 2.4));
    bajada(taller, ancho / 2 - 0.15, -fondo / 2 - 0.02 + 0.0, alto, -0.02 + 0.1);
  }
};

// ───── comercios ─────
const comercio = (taller, lote, rubro) => {
  // vidriera a la izquierda, puerta a la derecha; cambia el remate, el revestimiento y la seña del oficio
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    dosPisos = rubro.pisos === 2,
    altoBajo = 4.1,
    alto = dosPisos ? 7.4 : altoBajo + 0.1,
    col = aLineal(rubro.col),
    colorCartel = aLineal(rubro.sc),
    colorMarco = rubro.marco || OSCURO,
    puertaX = ancho * 0.31,
    anchoVidriera = ancho * 0.5,
    vidrieraX = -ancho * 0.19;
  taller.puerta = [puertaX, fondo / 2 + 0.3];
  pisoVereda(taller, ancho + 0.3, fondo + 1.2);
  paredesDelComercio(taller, { rubro, ancho, fondo, dosPisos, altoBajo, alto, col, colorMarco, puertaX, anchoVidriera, vidrieraX });
  azotea(taller, ancho, fondo, alto, { p: rubro.p === undefined ? 0.75 : rubro.p, col, mat: rubro.mat, cop: rubro.cop || HUESO });
  if (rubro.cornisa)
    taller.cornisa(
      ancho,
      fondo,
      alto + 0.1,
      [
        [0, 0],
        [0.08, 0.04],
        [0.12, 0.16],
        [0.3, 0.28],
        [0.34, 0.38],
        [0.34, 0.48],
        [0, 0.52]
      ],
      { col: rubro.cornisa }
    );
  cartelDelComercio(taller, { rubro, ancho, fondo, colorCartel });
  if (rubro.toldo)
    taller.lado('s', ancho, fondo, () =>
      toldo(taller, vidrieraX, 3.08, anchoVidriera + 0.3, { col: colorCartel, liso: rubro.toldo === 2, s: 1.2, c: 0.5 })
    );
  if (dosPisos && rubro.franja !== 0)
    taller.cornisa(
      ancho,
      fondo,
      altoBajo - 0.02,
      [
        [0, 0],
        [0.08, 0.04],
        [0.08, 0.18],
        [0, 0.22]
      ],
      { col: rubro.guarda || HUESO }
    );
  equiposDelComercio(taller, { ancho, fondo, alto });
};
const LOCAL = {
  pelu(taller, lote, ancho, fondo) {
    comercio(taller, lote, { col: '#d9bcbc', sc: '#7d3a55', tx: 'PELUQUERÍA', toldo: 1, cornisa: HUESO, p: 0.5, marco: '#e6e2d8' });
    if (taller.d)
      taller.en(ancho / 2 - 0.3, 1.5, fondo / 2 + 0.28, 0, () => {
        taller.cil('metal', 0, -0.08, 0, 0.13, 0.1, 12, { col: '#c4c8c8' });
        taller.cil('metal', 0, 1.0, 0, 0.13, 0.1, 12, { col: '#c4c8c8' });
        taller.cil('liso', 0, 0, 0, 0.1, 1, 12, { col: '#ece8de', tapa: 0 });
        const helice = fase => Array.from({ length: 13 }, (_, i) => [seno(i * 0.75 + fase) * 0.1, i / 12, coseno(i * 0.75 + fase) * 0.1]);
        taller.tubo('liso', helice(0), 0.022, 4, { col: '#a43a34' });
        taller.tubo('liso', helice(PI), 0.022, 4, { col: '#33507e' });
      });
  },
  estu(taller, lote, ancho, fondo) {
    comercio(taller, lote, {
      pisos: 2,
      mat: 'ladrillo',
      col: '#ffffff',
      sc: '#3c5140',
      tx: 'ESTUDIO CONTABLE',
      tv: 2,
      antepecho: 0.8,
      guarda: HUESO,
      puerta: 'tablero',
      cp: '#33473a',
      cornisa: HUESO,
      marco: BLANCO,
      lw: 4.2,
      va: { dintel: HUESO }
    });
    if (taller.d) {
      taller.lado('s', ancho, fondo, () => {
        taller.caja('metal', ancho * 0.46, 1.4, 0.03, 0.42, 0.55, 0.04, { col: BRONCE });
        farol(taller, ancho * 0.19, 2.3);
      });
      maceta(taller, ancho * 0.46, 0.06, fondo / 2 + 0.4, 0.25, '#5b6062', '#46653a');
    }
  },
  limp(taller, lote, ancho, fondo) {
    comercio(taller, lote, {
      col: '#c5d6d6',
      sc: '#2f6577',
      tx: 'LIMPIEZA',
      toldo: 2,
      p: 1.1,
      cop: '#2f6577',
      marco: BLANCO,
      zoc: { h: 1, mat: 'losa', col: '#8fb0b8' }
    });
    if (taller.d)
      for (let i = 0; i < 4; i++) {
        const colorBidon = ['#3f7f94', '#a8b84e', '#c9c4b4', '#b45a48'][i];
        taller.torno(
          'liso',
          -ancho * 0.42 + i * 0.42,
          0.06,
          fondo / 2 + 0.35,
          [
            [0.13, 0],
            [0.17, 0.3],
            [0.15, 0.32],
            [0, 0.32]
          ],
          9,
          { col: colorBidon }
        );
      }
  },
  aseg(taller, lote, ancho, fondo) {
    comercio(taller, lote, {
      pisos: 2,
      col: '#d2d6da',
      sc: '#2c4a72',
      tx: 'SEGUROS',
      tv: 2,
      hojas: 4,
      altas: 1,
      wa: ancho - 1,
      ha: 1.9,
      va: { hojas: 6 },
      marco: '#3a4650',
      p: 0.9,
      cop: '#2c4a72',
      franja: 0
    });
    taller.lado('s', ancho, fondo, () => {
      taller.caja('metal', -ancho / 2 + 0.2, 0, 0.15, 0.4, 8.3, 0.7, { col: '#2c4a72', fijo: 1 });
      taller.caja('metal', ancho * 0.31, 2.95, 0.55, 1.9, 0.1, 1.1, { col: '#aeb5b9', piso: 1 });
    });
  },
  ropa(taller, lote, ancho, fondo) {
    comercio(taller, lote, { col: '#dcc096', sc: '#96502f', tx: 'ROPA', toldo: 1, cornisa: '#e6dcc6', p: 0.3, hojas: 2, lw: 2.4 });
    taller.lado('s', ancho, fondo, () => {
      taller.caja('revoque', 0, 4.6, -0.1, ancho * 0.5, 1.05, 0.22, { col: '#dcc096', fijo: 1 });
      taller.caja('liso', 0, 5.65, -0.1, ancho * 0.55, 0.14, 0.34, { col: '#e6dcc6', piso: 1 });
      for (const lado of [-1, 1])
        taller.torno(
          'liso',
          lado * ancho * 0.32,
          4.72,
          -0.1,
          [
            [0.2, 0],
            [0.12, 0.15],
            [0.24, 0.45],
            [0.1, 0.7],
            [0, 0.85]
          ],
          8,
          { col: '#e6dcc6' }
        );
    });
    if (taller.d) {
      const x = ancho * 0.02;
      taller.tubo(
        'metal',
        [
          [x - 0.5, 0.06, fondo / 2 + 0.75],
          [x - 0.5, 1.5, fondo / 2 + 0.75],
          [x + 0.5, 1.5, fondo / 2 + 0.75],
          [x + 0.5, 0.06, fondo / 2 + 0.75]
        ],
        0.02,
        5,
        { col: '#8d9294' }
      );
      for (let i = 0; i < 6; i++)
        taller.caja('tela', x - 0.4 + i * 0.16, 0.72, fondo / 2 + 0.75, 0.05, 0.74, 0.42, {
          col: ['#7f3f3a', '#d3c7ae', '#43596b', '#a9803f', '#5f6f52', '#8c6b7a'][i]
        });
    }
  },
  comi(taller, lote, ancho, fondo) {
    comercio(taller, lote, {
      pisos: 2,
      col: '#cdd2d4',
      sc: '#2a3f66',
      tx: 'COMISARÍA',
      tv: 2,
      antepecho: 1,
      hojas: 3,
      puerta: 'tablero',
      cp: '#2a3f66',
      guarda: '#e3e1d8',
      va: { reja: HIERRO },
      marco: BLANCO,
      p: 0.8,
      cop: '#2a3f66'
    });
    if (taller.d) {
      reticula(taller, [ancho * 0.3, 7.4, -fondo * 0.3], [ancho * 0.3, 12.5, -fondo * 0.3], 0.25, 0.12, 7, '#a9afb0', 0.035);
      vigia(taller, ancho * 0.3, 12.5, -fondo * 0.3);
      for (const lado of [-1, 1]) {
        taller.caja('metal', ancho * 0.31 + lado * 0.95, 2.2, fondo / 2 + 0.15, 0.22, 0.4, 0.22, { col: '#33507e' });
        taller.caja('lampara', ancho * 0.31 + lado * 0.95, 2.25, fondo / 2 + 0.15, 0.24, 0.28, 0.24, { col: '#5f7fb4' });
      }
    } else taller.viga('metal', [ancho * 0.3, 7.4, -fondo * 0.3], [ancho * 0.3, 12.5, -fondo * 0.3], 0.3, 0.3, { col: '#a9afb0', fijo: 1 });
    bandera(taller, -ancho * 0.44, 0.06, fondo / 2 + 0.7, 6.2, 0.9);
  },
  censo(taller, lote, ancho, fondo) {
    const color = '#d9ccaa',
      claro = '#e6dfcc';
    pisoVereda(taller, ancho + 0.3, fondo + 1.2);
    taller.puerta = [0, fondo / 2 + 0.8];
    cuerpo(taller, {
      w: ancho,
      d: fondo,
      h: 5,
      col: color,
      zoc: { h: 0.8, mat: 'piedra', col: '#a2977f' },
      s: [
        datosVentana(-2.7, 1.2, 1.2, 2.6, { arco: 'medio', guarda: claro, tipo: 2, clave: 1 }),
        datosPuerta(0, 1.5, 3.3, { y: 0.3, hojas: 2, col: '#54456b', marco: claro }),
        datosVentana(2.7, 1.2, 1.2, 2.6, { arco: 'medio', guarda: claro, tipo: 2, clave: 1 })
      ],
      e: fila(3, -1.9, 1.9, x => datosVentana(x, 1.2, 1, 2.4, { arco: 'medio', guarda: claro, tipo: 2 })),
      o: fila(3, -1.9, 1.9, x => datosVentana(x, 1.2, 1, 2.4, { arco: 'medio', guarda: claro, tipo: 2 })),
      n: fila(2, -2, 2, x => datosVentana(x, 1.6, 1, 1.6, { tipo: 2 }))
    });
    taller.cornisa(
      ancho,
      fondo,
      4.9,
      [
        [0, 0],
        [0.1, 0.05],
        [0.14, 0.2],
        [0.38, 0.34],
        [0.42, 0.46],
        [0.42, 0.58],
        [0, 0.64]
      ],
      { col: claro }
    );
    azotea(taller, ancho, fondo, 5.5, { p: 0.7, col: color, cop: claro });
    taller.lado('s', ancho, fondo, () => {
      for (const x of [-3.9, -1.35, 1.35, 3.9]) taller.caja('liso', x, 0.8, 0.05, 0.42, 4.1, 0.13, { col: claro, sin: 'n' });
      taller.caja('liso', 0, 6.15, -0.02, 3.4, 0.75, 0.3, { col: claro, fijo: 1 });
      taller.letras('CENSO', 0, 6.27, 0.14, 0.5, '#54456b');
      fronton(taller, -1.9, 1.9, 6.9, 0.0, 0.8, 0.4, { col: claro });
    });
    for (let i = 0; i < 2; i++)
      taller.caja('piedra', 0, 0.06 + i * 0.13, fondo / 2 + 0.55 - i * 0.17, 2.6, 0.13, 0.7 - i * 0.34, { col: '#b5aa94' });
    if (taller.d)
      for (const lado of [-1, 1]) {
        globo(taller, lado * 1.6, 0.06, fondo / 2 + 0.7, 2.2);
      }
    equipo(taller, 2, 5.55, -1.2, 1.3, 0.8, 0.9);
  }
};
const DE_BARRIO = {
  // los locales que se abren en los barrios cuando el pueblo crece: el mismo oficio que el del centro, a la escala de la cuadra
  super: { col: '#e3d9bd', sc: '#3f6b3a', tx: 'ALMACÉN', toldo: 1 },
  bar: { col: '#cfa37c', sc: '#6e2f25', tx: 'BAR', toldo: 2, cornisa: HUESO, p: 0.4 },
  tall: { col: '#c9c6bd', sc: '#3c4a55', tx: 'TALLER', tv: 2, hojas: 2, p: 0.9 },
  clin: { col: '#e4e8ea', sc: '#3d6f8e', tx: 'CONSULTORIO', tv: 2, antepecho: 0.9, puerta: 'tablero', cp: '#3d6f8e', marco: BLANCO },
  tecno: { col: '#d5d9de', sc: '#2d4f7c', tx: 'ELECTRO', hojas: 4, p: 0.9 },
  esc: { col: '#ead9b0', sc: '#8a3f2c', tx: 'ESCUELA', tv: 2, antepecho: 0.9, hojas: 2, cornisa: HUESO, p: 0.5 },
  hosp: { col: '#eef0ee', sc: '#2f7d4f', tx: 'SALITA', tv: 2, antepecho: 0.9, puerta: 'tablero', cp: '#2f7d4f', marco: BLANCO }
}; // la escuela y la salita del barrio son del Estado: no venden nada
TIPO.local = (taller, lote, opciones = {}) => {
  const oficio = opciones.rubro,
    armaLocal = LOCAL[oficio || taller.id];
  if (opciones.cerrado) comercio(taller, lote, { col: natural('#bdb8ac', 0.5), sc: '#77736a', tx: 'CERRADO', tv: 2, p: 0.6 });
  else if (armaLocal) armaLocal(taller, lote, lote.w * METROS, lote.d * METROS);
  else if (oficio === 'farm') TIPO.farm(taller, lote);
  else if (DE_BARRIO[oficio]) comercio(taller, lote, { ...DE_BARRIO[oficio], col: natural(DE_BARRIO[oficio].col, 0.6) });
  else
    comercio(taller, lote, {
      col: natural(lote.c || '#d9d3c2', 0.6),
      sc: natural(lote.s || '#3d5a3c', 0.7),
      tx: 'ABIERTO',
      toldo: 1,
      pisos: lote.h > 1.25 ? 2 : 1
    });
};
TIPO.farm = (taller, lote) => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS;
  comercio(taller, lote, { col: '#dfe3d8', sc: '#2f6b48', tx: 'FARMACIA', toldo: 1, p: 0.9, cop: '#2f6b48', marco: '#d9dcd6' });
  taller.en(ancho / 2 - 0.3, 0, fondo / 2 + 0.1, 0, () => {
    taller.caja('metal', 0.0, 3.15, 0.35, 0.1, 0.1, 0.9, { col: HIERRO, piso: 1 });
    for (const lado of [1, -1])
      taller.en(0.0, 3.75, 0.75, (lado * PI) / 2, () => {
        taller.caja('lampara', 0, -0.5, 0.02, 0.34, 1, 0.1, { col: '#3f9a62', fijo: 1 });
        taller.caja('lampara', 0, -0.17, 0.02, 1, 0.34, 0.1, { col: '#3f9a62', fijo: 1 });
      });
  });
  taller.tubo(
    'metal',
    [
      [-1, 4.2, 0],
      [-1, 6.2, 0]
    ],
    0.06,
    6,
    { col: GRIS }
  );
  taller.caja('liso', -1, 6.2, 0, 1.9, 1.9, 0.28, { col: '#e8e6dc', fijo: 1, piso: 1 });
  for (const giro of [0, PI]) taller.en(-1, 7.15, 0, giro, () => taller.dibujo('cruz', 0, 0, 0.15, 1.9, '#2f7d4f'));
};
TIPO.inmo = (taller, lote) => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS;
  comercio(taller, lote, {
    col: '#d0a857',
    sc: '#2f4a50',
    tx: 'INMOBILIARIA',
    tv: 2,
    hojas: 3,
    puerta: 'tablero',
    cp: '#5b4029',
    p: 0.2,
    marco: '#4a382a'
  });
  taller.en(0, 0, 0, 0, () =>
    dosAguas(taller, ancho - 0.1, fondo - 0.1, 4.4, 1.7, { mat: 'pizarra', col: '#6d5a50', muro: { col: '#d0a857' }, al: 0.45, av: 0.3 })
  );
  taller.lado('s', ancho, fondo, () => {
    if (taller.d) for (const y of [1.1, 1.85]) taller.letras('afiches', -ancho * 0.19, y, -0.13, 0.62, '#ffffff', { w: 3 });
    taller.caja('madera', ancho * 0.47, 0, 0.9, 0.1, 2.1, 0.1, { col: '#6e4d33' });
    taller.caja('madera', ancho * 0.47 - 0.5, 1.75, 0.9, 1.1, 0.08, 0.08, { col: '#6e4d33' });
    taller.caja('liso', ancho * 0.47 - 0.55, 1.1, 0.9, 0.85, 0.6, 0.04, { col: '#e8e4d8' });
    taller.letras('SE ALQUILA', ancho * 0.47 - 0.55, 1.3, 0.925, 0.2, '#8a3b2e');
  });
};
TIPO.tele = (taller, lote) => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS;
  comercio(taller, lote, {
    pisos: 2,
    col: '#d3cedb',
    sc: '#4d3f78',
    tx: 'INTERNET',
    tv: 2,
    altas: 2,
    wa: 2.4,
    ha: 1.7,
    guarda: 0,
    marco: '#3a3a48',
    p: 0.6,
    cop: '#4d3f78'
  });
  const x = -ancho * 0.05,
    z = -fondo * 0.12;
  reticula(taller, [x, 7.5, z], [x, 21, z], 1.0, 0.28, 12, '#b9bdbd', 0.06);
  if (taller.d) {
    for (const [y, angulo, radio] of [
      [15, 0.5, 0.75],
      [17.5, 2.6, 0.6],
      [13, 4.1, 0.6]
    ])
      taller.en(x + seno(angulo) * 0.7, y, z + coseno(angulo) * 0.7, angulo, () =>
        taller.en(
          0,
          0,
          0,
          0,
          () =>
            taller.torno(
              'liso',
              0,
              0,
              0,
              [
                [0, 0],
                [radio * 0.5, 0.05],
                [radio * 0.85, 0.16],
                [radio, 0.3],
                [radio * 0.97, 0.3],
                [radio * 0.5, 0.1],
                [0, 0.06]
              ],
              14,
              { col: '#dedfd9', suave: 0 }
            ),
          PI / 2
        )
      );
    for (let i = 0; i < 3; i++)
      taller.en(x, 19.2, z, i * 2.09, () => {
        taller.caja('liso', 0, 0, 0.62, 0.28, 1.5, 0.12, { col: '#dcdcd6' });
        taller.viga('metal', [0, 0.7, 0.2], [0, 0.7, 0.6], 0.06, 0.06, { col: GRIS });
      });
  } else taller.caja('liso', x, 14.6, z + 0.7, 1.4, 1.4, 0.3, { col: '#dedfd9' });
  vigia(taller, x, 21, z);
};
TIPO.clin = (taller, lote) => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#cfdcd9',
    verde = '#2f6d66',
    alto = 10,
    alt = (y, largo) => datosVentana(0, y, largo, 1.6, { tipo: 2, hojas: round(largo / 1.1), marco: BLANCO, mmat: 'metal', alf: 0 });
  pisoVereda(taller, ancho + 0.5, fondo + 1.3);
  taller.puerta = [0, fondo / 2 + 0.4];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: color,
    tope: 1,
    zoc: { h: 0.5, mat: 'piedra', col: '#7f8a88' },
    s: [
      datosVentana(-2.7, 0.6, 2.3, 2.2, { tipo: 2, marco: BLANCO }),
      datosPuerta(0, 2, 2.8, { tipo: 'vidrio', piso: 2, marco: verde }),
      datosVentana(2.7, 0.6, 2.3, 2.2, { tipo: 2, marco: BLANCO }),
      alt(4.4, ancho - 1),
      alt(7.4, ancho - 1)
    ],
    e: [alt(1.2, fondo - 2), alt(4.4, fondo - 1.2), alt(7.4, fondo - 1.2)],
    o: [alt(4.4, fondo - 1.2), alt(7.4, fondo - 1.2)],
    n: [datosPuerta(2, 1, 2.2, { col: '#8a9492', mat: 'liso' }), alt(4.4, ancho - 2), alt(7.4, ancho - 2)]
  });
  for (const y of [3.45, 6.45, 9.4])
    taller.cornisa(
      ancho,
      fondo,
      y,
      [
        [0, 0],
        [0.12, 0],
        [0.12, 0.5],
        [0, 0.5]
      ],
      { col: y > 9 ? verde : '#e3e8e4' }
    );
  taller.caja('metal', 0, 3.0, fondo / 2 + 0.8, 3.6, 0.22, 1.6, { col: verde, piso: 1, fijo: 1 });
  for (const lado of [-1.6, 1.6])
    taller.tubo(
      'metal',
      [
        [lado, 0.06, fondo / 2 + 1.45],
        [lado, 3, fondo / 2 + 1.45]
      ],
      0.06,
      7,
      { col: '#d5d9d6' }
    );
  taller.lado('s', ancho, fondo, () => {
    taller.letras('CLÍNICA', -0.6, 3.48, 0.14, 0.44, verde);
    taller.caja('liso', ancho / 2 - 0.85, 6.9, 0.2, 0.95, 2.6, 0.3, { col: verde, fijo: 1 });
    taller.dibujo('cruz', ancho / 2 - 0.85, 8.6, 0.36, 0.9, '#eef0ea');
  });
  azotea(taller, ancho, fondo, alto, { p: 0.6, col: color, cop: '#e3e8e4', piso: 'hormigon', cpiso: '#b0aea6' });
  equipo(taller, -1.6, alto + 0.05, -1.2, 2.2, 1.2, 1.3, 2);
  taller.caja('revoque', 2.2, alto, -1.4, 2.4, 2, 2.4, { col: color, fijo: 1 });
  if (taller.d) {
    maceta(taller, -1.4, 0.06, fondo / 2 + 0.5, 0.25, '#6b7774');
    maceta(taller, 1.4, 0.06, fondo / 2 + 0.5, 0.25, '#6b7774');
    banco(taller, -2.9, 0.06, fondo / 2 + 0.5);
  }
};
const salaDeMaquinasDelHospital = (taller, { rojo, alto }) => {
  taller.caja('revoque', -1.6, alto, -1.2, 4.2, 2.7, 3.4, { col: '#e8e8e2', fijo: 1 });
  taller.caja('hormigon', -1.6, alto + 2.7, -1.2, 4.5, 0.14, 3.7, { col: '#c9c7bf', piso: 1 });
  for (const cara of ['s', 'e', 'o']) taller.lado(cara, 4.2, 3.4, () => taller.dibujo('cruz', 0, 1.45, 0.02, 2.1, rojo), alto, -1.6, -1.2);
  equipo(taller, 2.9, alto + 0.05, -2.2, 2, 1.3, 1.4, 2);
  equipo(taller, 2.9, alto + 0.05, 0.6, 1.6, 1, 1.2);
  eolico(taller, 4.4, alto + 0.05, 2.6);
  tanque(taller, 4.2, alto + 0.05, -3.8, 0.6, '#dcdad2');
};

const ambulanciasDelHospital = (taller, { fondo }) => {
  if (taller.d) {
    taller.poli(
      'cartel',
      [
        [-2.6, 0.075, fondo / 2 + 2.2],
        [2.6, 0.075, fondo / 2 + 2.2],
        [2.6, 0.075, fondo / 2 + 1.5],
        [-2.6, 0.075, fondo / 2 + 1.5]
      ],
      {
        col: '#cdb04e',
        uv: (celda => [
          [celda[0], celda[1]],
          [celda[2], celda[1]],
          [celda[2], celda[3]],
          [celda[0], celda[3]]
        ])(cartelUV('rayas'))
      }
    );
    for (const lado of [-1, 1]) cantero(taller, lado * 4, 0.06, fondo / 2 + 0.7, 2, 0.7, '#c9c7bf');
  }
};

TIPO.hosp = (taller, lote) => {
  // cuatro plantas, rampa con alero para la ambulancia, cruz y sala de máquinas
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#dcdfdb',
    rojo = '#a33a32',
    alto = 13.2,
    filaVentanas = (cantidad, medio, y) =>
      fila(cantidad, -medio, medio, x => datosVentana(x, y, 1.45, 1.5, { tipo: 2, marco: '#e8e8e2', mmat: 'metal', alf: '#c5c9c6' }));
  pisoVereda(taller, ancho + 0.6, fondo + 2.6);
  taller.puerta = [0, fondo / 2 + 0.5];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: color,
    tope: 1,
    zoc: { h: 3.4, mat: 'piedra', col: '#b9b6ad' },
    s: [
      datosVentana(-3.6, 0.9, 2, 1.9, { tipo: 2, marco: '#e8e8e2' }),
      datosPuerta(0, 3.2, 2.9, { tipo: 'vidrio', piso: 2, hojas: 4, marco: '#5a6467' }),
      datosVentana(3.6, 0.9, 2, 1.9, { tipo: 2, marco: '#e8e8e2' }),
      ...[4.4, 7.6, 10.8].flatMap(y => filaVentanas(4, 3.9, y))
    ],
    e: [
      datosVentana(-2, 1.2, 1.45, 1.5, { tipo: 2 }),
      datosVentana(2, 1.2, 1.45, 1.5, { tipo: 2 }),
      ...[4.4, 7.6, 10.8].flatMap(y => filaVentanas(3, 3, y))
    ],
    o: [4.4, 7.6, 10.8].flatMap(y => filaVentanas(3, 3, y)),
    n: [datosPuerta(-3, 1.6, 2.4, { col: '#8a9492', mat: 'liso', hojas: 2 }), ...[4.4, 7.6, 10.8].flatMap(y => filaVentanas(4, 3.9, y))]
  });
  for (const y of [3.4, 6.6, 9.8])
    taller.cornisa(
      ancho,
      fondo,
      y,
      [
        [0, 0],
        [0.1, 0.02],
        [0.1, 0.22],
        [0, 0.24]
      ],
      { col: '#eceae3' }
    );
  azotea(taller, ancho, fondo, alto, { p: 0.8, col: color, cop: '#eceae3', piso: 'hormigon', cpiso: '#b3b1a9' });
  taller.caja('metal', 0, 3.1, fondo / 2 + 1.0, 5.6, 0.45, 2.0, { col: rojo, piso: 1, fijo: 1 });
  taller.letras('GUARDIA', 0, 3.13, fondo / 2 + 2.01, 0.38, '#efeadf');
  for (const lado of [-2.6, 2.6]) taller.cil('metal', lado, 0.06, fondo / 2 + 1.75, 0.11, 3.05, 10, { col: '#d9dbd6' });
  taller.lado('s', ancho, fondo, () => {
    taller.letras('HOSPITAL', 0, 12.72, 0.02, 0.62, rojo, { w: 3.6 });
  });
  salaDeMaquinasDelHospital(taller, { rojo, alto });
  ambulanciasDelHospital(taller, { fondo });
};
const campanarioDeLaEscuela = (taller, { fondo, claro }) => {
  const y = 7.55;
  taller.caja('liso', 0, y, fondo / 2 - 1.4, 1.1, 0.3, 1.1, { col: claro, fijo: 1 });
  for (const correX of [-0.42, 0.42])
    for (const correZ of [-0.42, 0.42]) taller.caja('liso', correX, y + 0.3, fondo / 2 - 1.4 + correZ, 0.16, 1, 0.16, { col: claro });
  piramide(taller, 'pizarra', 0, y + 1.3, fondo / 2 - 1.4, 0.75, 0.95, '#7a6a62');
  taller.torno(
    'metal',
    0,
    y + 0.5,
    fondo / 2 - 1.4,
    [
      [0.3, 0],
      [0.2, 0.18],
      [0.16, 0.42],
      [0, 0.5]
    ],
    10,
    { col: BRONCE }
  );
};

const patioDeLaEscuela = (taller, { ancho, fondo }) => {
  for (let i = 0; i < 2; i++)
    taller.caja('hormigon', 0, 0.06 + i * 0.1, fondo / 2 + 0.3 - i * 0.1, 2.8, 0.1, 0.9 - i * 0.3, { col: '#c2bbac' });
  bandera(taller, -ancho / 2 + 0.9, 0.06, fondo / 2 + 0.7, 7, 1);
  if (taller.d) {
    for (let i = 0; i < 3; i++)
      taller.tubo(
        'metal',
        [
          [ancho * 0.2 + i * 0.5, 0.06, fondo / 2 + 0.35],
          [ancho * 0.2 + i * 0.5, 0.75, fondo / 2 + 0.4],
          [ancho * 0.2 + i * 0.5 + 0.25, 0.75, fondo / 2 + 0.6],
          [ancho * 0.2 + i * 0.5 + 0.25, 0.06, fondo / 2 + 0.65]
        ],
        0.025,
        5,
        { col: '#8d9294' }
      );
    cantero(taller, -4.4, 0.06, fondo / 2 + 0.25, 4, 0.5, '#b5a998', ['#5d7a43', '#a55f68', '#c2934a']);
    banco(taller, 5.6, 0.06, fondo / 2 + 0.3);
  }
};

TIPO.esc = (taller, lote) => {
  // una planta larga con techo de tejas, cuerpo central con frontón y campana, y patio al frente
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#ddd3b8',
    z = '#4f7a80',
    claro = '#e8e2d2',
    ventanaAula = x => datosVentana(x, 1.2, 1.5, 2.1, { marco: claro, guarda: claro, trav: [0.65], hojas: 2, tipo: 2 });
  pisoVereda(taller, ancho + 0.4, fondo + 1.2);
  taller.puerta = [0, fondo / 2 + 1];
  cuerpo(taller, {
    w: ancho,
    d: fondo - 0.8,
    z: -0.4,
    h: 4.2,
    col: color,
    zoc: { h: 1.0, col: z },
    s: [...fila(3, -6.3, -2.9, ventanaAula), ...fila(3, 2.9, 6.3, ventanaAula)],
    e: fila(2, -1.7, 1.7, ventanaAula),
    o: fila(2, -1.7, 1.7, ventanaAula),
    n: fila(6, -6.2, 6.2, ventanaAula)
  });
  taller.en(0, 0, -0.4, 0, () => cuatroAguas(taller, ancho, fondo - 0.8, 4.2, 2.1, { col: '#96543e', al: 0.55 }));
  const anchoCentro = 3.9;
  cuerpo(taller, {
    w: anchoCentro,
    d: fondo - 0.6,
    h: 6,
    col: color,
    zoc: { h: 1.0, col: z },
    sin: 'n',
    s: [
      datosPuerta(0, 1.8, 3.1, { y: 0.25, arco: 'medio', hojas: 2, col: '#3f6268', marco: claro }),
      datosVentana(0, 4.3, 1.1, 1.2, { marco: claro, guarda: claro, tipo: 2 })
    ]
  });
  taller.en(0, 0, 0, PI / 2, () =>
    dosAguas(taller, fondo - 0.6, anchoCentro, 6, 1.5, { col: '#96543e', muro: { col: color }, al: 0.3, av: 0.3, canaleta: 0, ojo: 0 })
  );
  taller.lado('s', anchoCentro, fondo - 0.6, () => {
    for (const x of [-1.7, 1.7]) taller.caja('liso', x, 1, 0.05, 0.36, 5, 0.12, { col: claro, sin: 'n' });
    taller.caja('liso', 0, 3.52, 0.08, 3.4, 0.6, 0.1, { col: claro, sin: 'n', piso: 1 });
    taller.letras('ESCUELA', 0, 3.57, 0.14, 0.5, '#3f6268', { w: 2.3 });
    if (taller.d) taller.dibujo('reloj', 0, 6.65, 0.05, 0.85);
  });
  campanarioDeLaEscuela(taller, { fondo, claro });
  patioDeLaEscuela(taller, { ancho, fondo });
};
const frutasYChangosDelSuper = (taller, { ancho, fondo }) => {
  if (taller.d) {
    const COLORES_FRUTA = ['#b8502f', '#c99a3a', '#6d8f42', '#a33a30', '#cbbf8a', '#7a4a6a', '#c57a35'];
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 2; j++)
        taller.en(
          -ancho * 0.43 + i * 0.98,
          0.5 + j * 0.32,
          fondo / 2 + 1.25 - j * 0.55,
          0,
          () => {
            taller.caja('madera', 0, -0.24, 0, 0.92, 0.28, 0.5, { col: '#b8935f' });
            const colorFruta = COLORES_FRUTA[(i + j * 3) % 7];
            for (let fila = 0; fila < 5; fila++)
              for (let columna = 0; columna < 3; columna++)
                taller.torno(
                  'liso',
                  -0.34 + fila * 0.17,
                  0.02,
                  -0.15 + columna * 0.15,
                  [
                    [0.085, 0],
                    [0.06, 0.06],
                    [0, 0.08]
                  ],
                  5,
                  { col: tono(colorFruta, taller.entre(0.8, 1.15)), suave: 1 }
                );
          },
          0.3
        );
    for (let i = 0; i < 7; i++) {
      taller.caja('madera', -ancho * 0.43 + i * 0.98, 0.06, fondo / 2 + 1.2, 0.08, 0.4, 0.6, { col: '#8a6a45' });
    }
    for (let i = 0; i < 6; i++)
      taller.en(ancho * 0.36 + i * 0.26, 0.06, fondo / 2 + 0.9, PI / 2, () => {
        taller.tubo(
          'metal',
          [
            [-0.45, 0.15, 0.25],
            [-0.45, 0.95, 0.25],
            [-0.45, 0.95, -0.25],
            [-0.45, 0.15, -0.25]
          ],
          0.015,
          3,
          { col: '#a9afb0' }
        );
        for (const y of [0.45, 0.62, 0.8])
          taller.tubo(
            'metal',
            [
              [-0.4, y, 0.25],
              [0.4, y + 0.05, 0.2],
              [0.4, y + 0.05, -0.2],
              [-0.4, y, -0.25]
            ],
            0.01,
            3,
            { col: '#a9afb0' }
          );
      });
  }
};

TIPO.super = (taller, lote) => {
  // caja grande con frente vidriado, alero, cajones de fruta y changos
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#d9d4c6',
    rojo = '#a5402f',
    alto = 5.6;
  pisoVereda(taller, ancho + 0.4, fondo + 3.8);
  taller.puerta = [ancho * 0.22, fondo / 2 + 0.5];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: color,
    tope: 1,
    zoc: { h: 0.5, mat: 'hormigon', col: '#8f8b82' },
    s: [
      datosVentana(-ancho * 0.17, 0.4, ancho * 0.54, 3, { tipo: 1, hojas: 6, marco: '#d5d8d5', mmat: 'metal', alf: 0 }),
      datosPuerta(ancho * 0.22, 2.6, 3, { tipo: 'vidrio', hojas: 4, marco: '#d5d8d5' }),
      datosVentana(ancho * 0.4, 0.4, 2.2, 3, { tipo: 1, hojas: 2, marco: '#d5d8d5', mmat: 'metal', alf: 0 })
    ],
    e: [
      datosVentana(3, 0.4, 3.6, 3, { tipo: 1, hojas: 3, marco: '#d5d8d5', alf: 0 }),
      datosVentana(-3, 3.2, 4, 0.9, { tipo: 3, hojas: 4 })
    ],
    o: [datosPuerta(-2, 3.2, 3.4, { tipo: 'enrollar', col: '#a7adab' }), datosVentana(3, 3.2, 4, 0.9, { tipo: 3, hojas: 4 })],
    n: [datosPuerta(-4, 3.2, 3.4, { tipo: 'enrollar', col: '#a7adab' }), datosPuerta(1, 1, 2.2, { col: '#6b7072', mat: 'liso' })]
  });
  taller.caja('metal', 0, 3.55, fondo / 2 + 0.75, ancho + 0.3, 0.4, 1.7, { col: rojo, piso: 1, fijo: 1 });
  taller.caja('metal', -ancho * 0.1, 4.1, fondo / 2 + 0.12, ancho * 0.62, 1.7, 0.22, { col: rojo, fijo: 1, piso: 1 });
  taller.letras('SUPERMERCADO', -ancho * 0.1, 4.4, fondo / 2 + 0.24, 1.15, '#f0ebdd', { w: 8.6 });
  azotea(taller, ancho, fondo, alto, { p: 0.8, col: color, cop: rojo, piso: 'hormigon', cpiso: '#a9a79f' });
  equipo(taller, -4.5, alto + 0.05, -1.5, 3, 1.5, 1.8, 2);
  equipo(taller, 1.5, alto + 0.05, -2.8, 3, 1.5, 1.8, 2);
  equipo(taller, 5.4, alto + 0.05, 1, 1.6, 1, 1.2);
  for (const x of [-6, 0, 4]) eolico(taller, x, alto + 0.05, 2.6);
  if (taller.d)
    taller.tubo(
      'metal',
      [
        [-3, alto + 0.5, -1.5],
        [0, alto + 0.5, -1.5],
        [0, alto + 0.5, -2.8]
      ],
      0.12,
      6,
      { col: '#b4b8b6' }
    );
  for (const x of [-7, -2.4, 2, 7])
    if (taller.d)
      taller.tubo(
        'metal',
        [
          [x, 0.06, fondo / 2 + 1.5],
          [x, 3.55, fondo / 2 + 1.5]
        ],
        0.06,
        7,
        { col: '#c5c9c6' }
      );
  frutasYChangosDelSuper(taller, { ancho, fondo });
};
const darsenasDeLaDistribuidora = (taller, { fondo }) => {
  for (const x of [-6, -2, 2]) {
    for (const lado of [-1.15, 1.15]) taller.caja('liso', x + lado, 0.55, fondo / 2 + 0.12, 0.3, 0.6, 0.24, { col: '#26282a' });
    taller.caja('metal', x, 1.1, fondo / 2 + 0.25, 2, 0.1, 0.5, { col: '#8d9294' });
    if (taller.d)
      for (const lado of [-1.65, 1.65]) {
        taller.cil('metal', x + lado, 0.05, fondo / 2 + 0.9, 0.09, 1, 8, { col: '#c9a93f' });
      }
  }
};

TIPO.dist = (taller, lote) => {
  // depósito de chapa con tres dársenas en alto
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#9aa9aa',
    verde = '#35575c',
    alto = 7;
  pisoVereda(taller, ancho + 1, fondo + 3, '#b4b0a6', 0.05, 'hormigon');
  taller.puerta = [ancho / 2 - 1.2, fondo / 2 + 0.4];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    mat: 'chapa',
    col: color,
    tope: 1,
    zoc: { h: 1.2, mat: 'hormigon', col: '#a5a198' },
    s: [
      ...[-6, -2, 2].map(x => datosPuerta(x, 2.9, 3.1, { y: 1.2, tipo: 'enrollar', col: '#d5d8d5', marco: '#c9a93f' })),
      datosPuerta(ancho / 2 - 1.2, 1.1, 2.3, { col: verde, mat: 'liso' }),
      datosVentana(ancho / 2 - 2.9, 1.6, 1.4, 1.2, { tipo: 2 })
    ],
    e: fila(4, -4.5, 4.5, x => datosVentana(x, 5, 1.8, 0.9, { tipo: 3, trav: [0.5] })),
    o: fila(4, -4.5, 4.5, x => datosVentana(x, 5, 1.8, 0.9, { tipo: 3, trav: [0.5] })),
    n: [datosPuerta(0, 4, 4.4, { tipo: 'enrollar', col: '#b9bdbb' })]
  });
  dosAguas(taller, ancho, fondo, alto, 1.5, {
    mat: 'chapa',
    col: '#b3bbba',
    muro: { mat: 'chapa', col: color },
    al: 0.3,
    av: 0.15,
    borde: verde,
    zinc: '#8d9798'
  });
  taller.caja('metal', -2, 4.7, fondo / 2 + 0.9, 12.4, 0.14, 1.9, { col: verde, piso: 1, fijo: 1 });
  if (taller.d)
    for (const x of [-8, -4, 0, 4])
      taller.tubo(
        'metal',
        [
          [x, 6.1, fondo / 2 + 0.05],
          [x, 4.85, fondo / 2 + 1.7]
        ],
        0.03,
        5,
        { col: '#8d9798' }
      );
  darsenasDeLaDistribuidora(taller, { fondo });
  taller.lado('s', ancho, fondo, () => {
    taller.caja('metal', -1, 5.5, 0.08, 9, 1.1, 0.1, { col: verde, fijo: 1 });
    taller.letras('DISTRIBUIDORA', -1, 5.62, 0.135, 0.85, '#e8e6dc', { w: 6.6 });
    for (const [i, x] of [
      [1, -6],
      [2, -2],
      [3, 2]
    ])
      taller.letras(String(i), x, 4.35, 0.02, 0.34, '#2f4a4e');
  });
  if (taller.d) {
    for (const [x, z, altoPila] of [
      [ancho / 2 - 0.9, fondo / 2 + 1.3, 1.2],
      [ancho / 2 - 2.3, fondo / 2 + 1.5, 0.7]
    ])
      pallet(taller, x, 0.05, z, 1.1, altoPila, 1, 'madera', '#b48f63', taller.R() * 0.3);
    pallet(taller, ancho / 2 - 0.9, 1.43, fondo / 2 + 1.3, 1, 0.5, 0.9, 'madera', '#a98a62');
    for (const x of [-6, 0, 6]) eolico(taller, x, alto + 1.45, 0);
  }
};

const cupulaDelObservatorio = (taller, { color, alto, centroX }) => {
  const cupulaX = centroX - 2.9,
    cupulaZ = -1.6,
    gajos = taller.d ? 24 : 10;
  taller.cil('revoque', cupulaX, alto, cupulaZ, 1.95, 1.3, gajos, { col: color });
  taller.torno(
    'metal',
    cupulaX,
    alto + 1.3,
    cupulaZ,
    [
      [2.08, 0],
      [2.08, 0.2],
      ...Array.from({ length: 7 }, (_, i) => [1.98 * coseno((((i / 6) * PI) / 2) * 0.995), 0.2 + 1.98 * seno(((i / 6) * PI) / 2)])
    ],
    gajos,
    { col: '#c9cfcf', suave: 1, fijo: 1 }
  );
  taller.en(cupulaX, alto + 1.5, cupulaZ, 0.5, () => {
    let previo = null;
    for (let i = 0; i <= 6; i++) {
      const angulo = (i / 6) * 1.75,
        proximo = [0, seno(angulo) * 2.02, coseno(angulo) * 2.02];
      if (previo) {
        taller.viga('metal', previo, proximo, 0.62, 0.05, { col: '#23282b', fijo: 1 });
        if (taller.d)
          for (const lado of [-0.4, 0.4])
            taller.viga('metal', [lado, previo[1], previo[2]], [lado, proximo[1], proximo[2]], 0.1, 0.16, { col: '#aeb5b5' });
      }
      previo = proximo;
    }
    taller.en(0, 0.5, 0.9, 0, () => taller.cil('metal', 0, 0, 0, 0.22, 1.5, 10, { col: '#e3e4de' }), 0.9);
  });
};

const invernaderoDelInstituto = (taller, { ancho, fondo }) => {
  const anchoVivero = 4.4,
    viveroX = ancho / 2 - anchoVivero / 2,
    fondoVivero = fondo - 1.2,
    y = 2.5,
    altoCumbrera = 1.4,
    hierro = { col: '#dfe3df' };
  taller.caja('ladrillo', viveroX, 0, 0, anchoVivero, 0.6, fondoVivero, { fijo: 1 });
  taller.poli('tierra', [
    [viveroX - 2, 0.62, fondoVivero / 2 - 0.2],
    [viveroX + 2, 0.62, fondoVivero / 2 - 0.2],
    [viveroX + 2, 0.62, -fondoVivero / 2 + 0.2],
    [viveroX - 2, 0.62, -fondoVivero / 2 + 0.2]
  ]);
  for (const [cara, largo] of [
    ['s', anchoVivero],
    ['n', anchoVivero],
    ['e', fondoVivero],
    ['o', fondoVivero]
  ])
    taller.lado(
      cara,
      anchoVivero,
      fondoVivero,
      () => {
        const paños = round(largo / 1.1);
        if (taller.d)
          for (let i = 0; i <= paños; i++) taller.caja('metal', -largo / 2 + (largo * i) / paños, 0.6, 0, 0.06, y - 0.6, 0.06, hierro);
        taller.caja('metal', 0, y - 0.05, 0, largo, 0.08, 0.08, { ...hierro, fijo: 1 });
      },
      0,
      viveroX,
      0
    );
  for (const lado of [-1, 1])
    for (let i = 0; i <= 6; i++) {
      const z = -fondoVivero / 2 + (fondoVivero * i) / 6;
      if (taller.d || !(i % 6))
        taller.viga('metal', [viveroX + (lado * anchoVivero) / 2, y, z], [viveroX, y + altoCumbrera, z], 0.06, 0.06, {
          ...hierro,
          fijo: 1
        });
    }
  taller.viga('metal', [viveroX, y + altoCumbrera, -fondoVivero / 2], [viveroX, y + altoCumbrera, fondoVivero / 2], 0.1, 0.1, {
    ...hierro,
    fijo: 1
  });
  for (const lado of [-1, 1]) {
    const puntos = [
      [viveroX + (lado * anchoVivero) / 2, y + 0.02, fondoVivero / 2],
      [viveroX + (lado * anchoVivero) / 2, y + 0.02, -fondoVivero / 2],
      [viveroX, y + altoCumbrera, -fondoVivero / 2],
      [viveroX, y + altoCumbrera, fondoVivero / 2]
    ];
    taller.poli('tela', lado > 0 ? puntos : puntos.reverse(), { col: '#dfe8e0' });
  }
  for (let i = 0; i < 8; i++)
    for (const corre of [-1.2, 0, 1.2])
      taller.mata(
        viveroX + corre,
        0.62,
        -fondoVivero / 2 + 0.6 + (i * (fondoVivero - 1.2)) / 7,
        0.5,
        taller.entre(0.5, 1.1),
        taller.uno(['#5d7a43', '#6d8f42', '#4f7040', '#8aa04e']),
        taller.d ? 6 : 2
      );
};

TIPO.inst = (taller, lote) => {
  // laboratorio con cúpula de observatorio, paneles e invernadero
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#d8dcd6',
    verde = '#3c7f7a',
    alto = 7.6,
    W = 10,
    centroX = -ancho / 2 + W / 2,
    marcos = { marco: '#5a6467', mmat: 'metal', tipo: 2, alf: 0 };
  pisoVereda(taller, ancho + 0.4, fondo + 1.2);
  taller.puerta = [centroX + 1.4, fondo / 2 + 0.4];
  cuerpo(taller, {
    w: W,
    d: fondo,
    h: alto,
    x: centroX,
    col: color,
    zoc: { h: 0.5, mat: 'piedra', col: '#7f8a88' },
    tope: 1,
    s: [
      datosVentana(-2.4, 0.7, 4, 2.2, { ...marcos, hojas: 4 }),
      datosPuerta(1.4, 1.9, 2.8, { tipo: 'vidrio', piso: 2, marco: verde }),
      datosVentana(3.7, 0.7, 1.6, 2.2, { ...marcos }),
      datosVentana(0, 4.6, 8.8, 1.9, { ...marcos, hojas: 8 })
    ],
    e: [datosVentana(-1.6, 4.6, 3, 1.9, { ...marcos, hojas: 3 })],
    o: [datosVentana(0, 0.9, 5.4, 1.9, { ...marcos, hojas: 5 }), datosVentana(0, 4.6, 5.4, 1.9, { ...marcos, hojas: 5 })],
    n: [datosVentana(0, 4.6, 8, 1.6, { ...marcos, hojas: 7 }), datosPuerta(-3, 1.1, 2.2, { col: '#6b7072', mat: 'liso' })]
  });
  taller.cornisa(
    W,
    fondo,
    3.55,
    [
      [0, 0],
      [0.14, 0],
      [0.14, 0.62],
      [0, 0.62]
    ],
    { x: centroX, col: verde, mat: 'metal' }
  );
  taller.letras('INSTITUTO', centroX - 1.6, 3.62, fondo / 2 + 0.15, 0.5, '#eef0ea');
  taller.caja('metal', centroX + 1.4, 3.05, fondo / 2 + 0.7, 2.8, 0.16, 1.4, { col: verde, piso: 1, fijo: 1 });
  azotea(taller, W, fondo, alto, { x: centroX, p: 0.6, col: color, cop: verde });
  cupulaDelObservatorio(taller, { color, alto, centroX });
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) solar(taller, centroX - 0.1 + i * 1.3, alto + 0.25, 2.3 - j * 1.7, 1.2, 1.05, 0.45);
  equipo(taller, centroX + 3.4, alto + 0.05, -2.8, 1.6, 1, 1.1);
  eolico(taller, centroX + 1, alto + 0.05, -2.8);
  invernaderoDelInstituto(taller, { ancho, fondo });
};
TIPO.tecno = (taller, lote) => {
  // caja oscura con gran vidriera, artefactos y un auto en exposición
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#4c5459',
    verde = '#3f8f8a',
    alto = 6.4,
    marcos = { marco: '#23282b', mmat: 'metal', tipo: 1, alf: 0 };
  pisoVereda(taller, ancho + 0.3, fondo + 1.6);
  taller.puerta = [ancho * 0.3, fondo / 2 + 0.4];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: color,
    mat: 'metal',
    tope: 1,
    pie: 0.8,
    s: [
      datosVentana(-ancho * 0.17, 0.25, ancho * 0.58, 4.2, { ...marcos, hojas: 4, trav: [0.68] }),
      datosPuerta(ancho * 0.3, 2.2, 3, { tipo: 'vidrio', marco: '#23282b' }),
      datosVentana(ancho * 0.3, 3.2, 2.2, 1.25, { ...marcos })
    ],
    e: [datosVentana(-1.2, 0.25, 5, 4.2, { ...marcos, hojas: 3, trav: [0.68] })],
    o: [datosVentana(1.2, 0.25, 5, 4.2, { ...marcos, hojas: 3, trav: [0.68] })],
    n: [datosPuerta(-3, 3, 3, { tipo: 'enrollar', col: '#a7adab' }), datosPuerta(2, 1, 2.2, { col: '#6b7072', mat: 'liso' })]
  });
  taller.cornisa(
    ancho,
    fondo,
    4.75,
    [
      [0, 0],
      [0.16, 0],
      [0.16, 0.28],
      [0, 0.28]
    ],
    { col: verde, mat: 'metal' }
  );
  taller.letras('ELECTRO Y AUTOS', 0, 5.2, fondo / 2 + 0.03, 0.85, '#e8ebe6', { w: 6.4 });
  taller.lado('e', ancho, fondo, () => taller.letras('ELECTRO Y AUTOS', 0, 5.2, 0.03, 0.8, '#e8ebe6', { w: 5.4 }));
  azotea(taller, ancho, fondo, alto, { p: 0.5, col: color, mat: 'metal', cop: verde, piso: 'hormigon', cpiso: '#8f8f8a' });
  for (let i = 0; i < 5; i++) solar(taller, -ancho * 0.36 + i * 2, alto + 0.2, 1, 1.8, 1.6, 0.4);
  equipo(taller, 3, alto + 0.05, -2.6, 2, 1.2, 1.3, 2);
  taller.caja('metal', ancho * 0.3, 3.02, fondo / 2 + 0.6, 2.8, 0.14, 1.2, { col: verde, piso: 1, fijo: 1 });
  if (taller.d) {
    for (const [i, x] of [-5.6, -4.7, -3.8].entries()) {
      taller.caja('liso', x, 0.06, fondo / 2 + 0.5, 0.7, [1.75, 0.9, 0.9][i], 0.65, { col: ['#c8ccca', '#e4e4de', '#d9dbd6'][i] });
      if (i) {
        taller.en(x, 0.5, fondo / 2 + 0.83, 0, () =>
          taller.poli(
            'metal',
            Array.from({ length: 12 }, (_, k) => [coseno((k * PI) / 6) * 0.22, seno((k * PI) / 6) * 0.22, 0.01]),
            { col: '#3a4045' }
          )
        );
      } else taller.caja('metal', x + 0.27, 0.8, fondo / 2 + 0.84, 0.03, 0.7, 0.03, { col: '#7f8688' });
    }
    maceta(taller, ancho * 0.46, 0.06, fondo / 2 + 0.5, 0.28, '#33383b');
  }
};
const balconesDelBar = (taller, { ancho, fondo, claro, verdeBar }) => {
  taller.lado('s', ancho, fondo, () => {
    taller.caja('madera', 0, 3.4, 0.08, ancho - 0.3, 0.72, 0.14, { col: verdeBar, sin: 'n', piso: 1, fijo: 1 });
    taller.letras('BAR', 0, 3.45, 0.16, 0.62, '#e9d9a8', { w: 2 });
    for (const x of [-3.6, 3.6]) toldo(taller, x, 3.4, 3.9, { col: verdeBar, s: 1.7, c: 0.6 });
    for (const y of [4.45, 7.55])
      for (const x of [-4, 0, 4]) {
        taller.caja('liso', x, y, 0.42, 1.9, 0.13, 0.84, { col: claro, piso: 1, fijo: 1 });
        taller.en(x, y + 0.13, 0.8, 0, () => baranda(taller, -0.93, 0.93, 0, 0, { h: 0.85, paso: 0.17 }));
        if (taller.d)
          for (const lado of [-1, 1])
            taller.viga('metal', [x + lado * 0.93, y + 0.95, 0.02], [x + lado * 0.93, y + 0.95, 0.82], 0.04, 0.04, { col: HIERRO });
        if (taller.d && taller.R() < 0.5) taller.mata(x + taller.entre(-0.5, 0.5), y + 0.12, 0.62, 0.28, 0.4, '#5d7a43', 6);
      }
  });
};

const cartelDelHotel = (taller, { ancho, fondo, verdeBar }) => {
  taller.en(ancho / 2 + 0.1, 6, fondo / 2 - 0.4, 0, () => {
    taller.caja('metal', 0.5, 0, 0, 0.85, 3.4, 0.24, { col: verdeBar, fijo: 1, piso: 1 });
    for (const giro of [0, PI])
      taller.en(0.5, 1.7, 0, giro, () =>
        taller.en(0, 0, 0.13, 0, () => taller.letras('HOTEL', 0, -0.34, 0, 0.68, '#e9d9a8', { w: 2.9 }), 0, PI / 2)
      );
    for (const y of [0.4, 3]) taller.viga('metal', [-0.15, y, 0], [0.1, y, 0], 0.06, 0.06, { col: HIERRO });
  });
};

const mesasDelBar = (taller, { fondo }) => {
  if (taller.d)
    for (const [x, z] of [
      [-4.6, 1.1],
      [-2.5, 1.7],
      [2.6, 1.7],
      [4.7, 1.1]
    ])
      taller.en(x, 0.06, fondo / 2 + z, taller.R(), () => {
        taller.cil('metal', 0, 0, 0, 0.22, 0.03, 10, { col: HIERRO });
        taller.cil('metal', 0, 0, 0, 0.035, 0.72, 6, { col: HIERRO });
        taller.cil('madera', 0, 0.72, 0, 0.4, 0.035, 14, { col: '#8a5f3c' });
        for (let i = 0; i < 3; i++)
          taller.en(0, 0, 0, i * 2.09, () => {
            taller.caja('madera', 0, 0.42, 0.72, 0.4, 0.04, 0.4, { col: '#6e4a30', piso: 1 });
            taller.caja('madera', 0, 0.62, 0.91, 0.4, 0.26, 0.03, { col: '#6e4a30' });
            for (const correX of [-0.17, 0.17])
              for (const correZ of [0.55, 0.9])
                taller.tubo(
                  'metal',
                  [
                    [correX, 0, correZ],
                    [correX, correZ > 0.8 ? 0.86 : 0.42, correZ]
                  ],
                  0.014,
                  3,
                  { col: HIERRO }
                );
          });
      });
};

TIPO.bar = (taller, lote) => {
  // hotel arriba, bar en la esquina con mesas en la vereda
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#c98a5a',
    claro = '#e8decb',
    alto = 10.6,
    verdeBar = '#2f5a44',
    ventanaPieza = (x, y) => datosVentana(x, y, 1.1, 2.1, { guarda: claro, dintel: claro, tipo: 0, marco: '#4a3a2c', luz: undefined });
  pisoVereda(taller, ancho + 0.3, fondo + 4.6);
  taller.puerta = [0, fondo / 2 + 0.4];
  const alt = (largo, columnas) => [4.6, 7.7].flatMap(y => columnas.map(x => ventanaPieza(x, y)));
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: color,
    tope: 1,
    zoc: { h: 0.8, mat: 'losa', col: verdeBar },
    s: [
      datosVentana(-3.6, 0.8, 3.4, 2.3, { tipo: 1, hojas: 4, marco: verdeBar, trav: [0.75] }),
      datosPuerta(0, 1.6, 3.1, { tipo: 'vidrio', marco: verdeBar, trav: 1 }),
      datosVentana(3.6, 0.8, 3.4, 2.3, { tipo: 1, hojas: 4, marco: verdeBar, trav: [0.75] }),
      ...alt(ancho, [-4, 0, 4])
    ],
    e: [
      datosVentana(-1.6, 0.8, 3.4, 2.3, { tipo: 1, hojas: 4, marco: verdeBar, trav: [0.75] }),
      datosPuerta(2.6, 1.1, 2.6, { col: '#4a3a2c' }),
      ...alt(fondo, [-2.4, 0, 2.4])
    ],
    o: alt(fondo, [-2.4, 0, 2.4]),
    n: [datosPuerta(3, 1, 2.2, { col: '#6b7072', mat: 'liso' }), ...alt(ancho, [-3.6, 0, 3.6])]
  });
  balconesDelBar(taller, { ancho, fondo, claro, verdeBar });
  taller.cornisa(
    ancho,
    fondo,
    4.2,
    [
      [0, 0],
      [0.1, 0.04],
      [0.1, 0.2],
      [0, 0.24]
    ],
    { col: claro }
  );
  taller.cornisa(
    ancho,
    fondo,
    alto - 0.1,
    [
      [0, 0],
      [0.1, 0.05],
      [0.14, 0.2],
      [0.4, 0.36],
      [0.44, 0.5],
      [0.44, 0.62],
      [0, 0.68]
    ],
    { col: claro }
  );
  azotea(taller, ancho, fondo, alto + 0.5, { p: 0.6, col: color, cop: claro });
  tanque(taller, -3, alto + 0.55, -2, 0.7, '#b9b3a4');
  chimenea(taller, 3.6, alto + 0.5, -2.4, 2, { mat: 'metal', col: '#a9afb0', s: 0.5 });
  equipo(taller, 0.6, alto + 0.55, -1.8, 1.6, 1, 1.1);
  cartelDelHotel(taller, { ancho, fondo, verdeBar });
  mesasDelBar(taller, { fondo });
  for (const lado of [-1, 1]) cantero(taller, lado * (ancho / 2 - 0.4), 0.06, fondo / 2 + 2, 0.5, 0.5, '#5b6062', ['#4f7040']);
};
const andenesDeLaTerminal = (taller, { ancho, fondo, azul, fondoCuerpo, z }) => {
  const y = 4.1,
    zAdentro = z + fondoCuerpo / 2 + 0.1,
    zAfuera = fondo / 2 + 0.2;
  taller.poli(
    'chapa',
    [
      [-ancho / 2, y + 0.5, zAfuera],
      [ancho / 2, y + 0.5, zAfuera],
      [ancho / 2, y + 0.12, zAdentro],
      [-ancho / 2, y + 0.12, zAdentro]
    ],
    { col: '#c3c8c6' }
  );
  taller.poli(
    'chapa',
    [
      [-ancho / 2, y - 0.02, zAdentro],
      [ancho / 2, y - 0.02, zAdentro],
      [ancho / 2, y + 0.34, zAfuera],
      [-ancho / 2, y + 0.34, zAfuera]
    ],
    { col: '#8f9694', f: 0.7 }
  );
  taller.caja('metal', 0, y + 0.2, zAfuera, ancho, 0.5, 0.1, { col: azul, piso: 1, fijo: 1 });
  for (const lado of [-1, 1])
    taller.poli(
      'metal',
      lado > 0
        ? [
            [ancho / 2, y - 0.02, zAdentro],
            [ancho / 2, y + 0.3, zAfuera],
            [ancho / 2, y + 0.5, zAfuera],
            [ancho / 2, y + 0.12, zAdentro]
          ].reverse()
        : [
            [-ancho / 2, y - 0.02, zAdentro],
            [-ancho / 2, y + 0.3, zAfuera],
            [-ancho / 2, y + 0.5, zAfuera],
            [-ancho / 2, y + 0.12, zAdentro]
          ],
      { col: azul }
    );
  taller.letras('TERMINAL', 0, y + 0.22, zAfuera + 0.06, 0.46, '#eef0ea', { w: 2.6 });
  for (let i = 0; i < 5; i++) {
    const x = -ancho / 2 + 0.8 + (i * (ancho - 1.6)) / 4;
    taller.cil('metal', x, 0.08, zAfuera - 1, 0.12, y + 0.25, 9, { col: '#d9dbd6' });
    if (taller.d) taller.viga('metal', [x, y - 0.2, zAfuera - 1], [x, y + 0.3, zAfuera - 0.1], 0.08, 0.1, { col: '#d9dbd6' });
    if (i < 4) {
      const medio = x + (ancho - 1.6) / 8;
      taller.caja('hormigon', medio, 0.08, zAfuera - 0.35, 2.6, 0.16, 1.1, { col: '#cbb35a', fijo: 1 });
      if (taller.d) {
        taller.letras(String(i + 1), medio, 3.35, zAfuera - 0.98, 0.5, '#eef0ea', { w: 2 });
        taller.caja('metal', medio, 3.3, zAfuera - 1.05, 0.7, 0.6, 0.1, { col: azul, piso: 1 });
        taller.tubo(
          'metal',
          [
            [medio, 3.9, zAfuera - 1.05],
            [medio, 4.35, zAfuera - 1.05]
          ],
          0.03,
          4,
          { col: '#d9dbd6' }
        );
        if (i % 3) banco(taller, medio, 0.08, zAdentro + 0.9);
      }
    }
  }
};

TIPO.trans = (taller, lote) => {
  // terminal: cuerpo vidriado con reloj y un gran alero sobre las plataformas
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#d6d0c2',
    azul = '#3f5f8a',
    alto = 5.4,
    fondoCuerpo = 4.6,
    z = -fondo / 2 + fondoCuerpo / 2,
    marcos = { marco: '#4a5254', mmat: 'metal', tipo: 2, alf: 0 };
  pisoVereda(taller, ancho + 0.6, fondo + 1, '#c3bdb0', 0.08);
  taller.puerta = [0, z + fondoCuerpo / 2 + 0.3];
  cuerpo(taller, {
    w: ancho,
    d: fondoCuerpo,
    z,
    h: alto,
    col: color,
    tope: 1,
    zoc: { h: 0.6, mat: 'piedra', col: '#8f887c' },
    s: [
      datosVentana(-5.2, 0.6, 4.4, 2.9, { ...marcos, hojas: 5 }),
      datosPuerta(0, 2.8, 3.1, { tipo: 'vidrio', piso: 2, hojas: 4, marco: azul }),
      datosVentana(5.2, 0.6, 4.4, 2.9, { ...marcos, hojas: 5 })
    ],
    e: [datosVentana(0, 0.8, 2.8, 2.4, { ...marcos, hojas: 3 })],
    o: [datosVentana(0, 0.8, 2.8, 2.4, { ...marcos, hojas: 3 })],
    n: fila(5, -6, 6, x => datosVentana(x, 1.6, 1.8, 1.2, { ...marcos }))
  });
  azotea(taller, ancho, fondoCuerpo, alto, { z, p: 0.5, col: color, cop: azul });
  equipo(taller, -5, alto + 0.05, z, 2, 1.1, 1.2, 2);
  equipo(taller, 5, alto + 0.05, z, 2, 1.1, 1.2, 2);
  taller.caja('revoque', 0, 0, z + 0.1, 2.6, 10.5, 1.9, { col: '#e3ddcf', fijo: 1, sin: '' });
  taller.caja('metal', 0, 10.5, z + 0.1, 2.9, 0.18, 2.2, { col: azul, piso: 1, fijo: 1 });
  for (const cara of ['s', 'n']) taller.lado(cara, 2.6, 1.9, () => taller.dibujo('reloj', 0, 9.2, 0.03, 1.7), 0, 0, z + 0.1);
  for (const cara of ['e', 'o']) taller.lado(cara, 2.6, 1.9, () => taller.dibujo('reloj', 0, 9.2, 0.03, 1.5), 0, 0, z + 0.1);
  andenesDeLaTerminal(taller, { ancho, fondo, azul, fondoCuerpo, z });
  taller.lado(
    's',
    ancho,
    fondoCuerpo,
    () => {
      taller.letras('PASAJES', -5.2, 3.62, 0.03, 0.42, azul);
    },
    0,
    0,
    z
  );
};
const dientesDeSierra = (taller, { ancho, fondo, alto, dientes, anchoDiente, altoDiente }) => {
  for (let i = 0; i < dientes; i++) {
    const desdeX = -ancho / 2 + i * anchoDiente,
      hastaX = desdeX + anchoDiente,
      medioFondo = fondo / 2;
    for (const lado of [1, -1])
      taller.poli(
        'ladrillo',
        lado > 0
          ? [
              [desdeX, alto, medioFondo],
              [hastaX, alto, medioFondo],
              [desdeX, alto + altoDiente, medioFondo]
            ]
          : [
              [hastaX, alto, -medioFondo],
              [desdeX, alto, -medioFondo],
              [desdeX, alto + altoDiente, -medioFondo]
            ],
        {}
      );
    taller.poli(
      'chapa',
      [
        [desdeX - 0.12, alto + altoDiente + 0.14, medioFondo + 0.15],
        [hastaX, alto + 0.08, medioFondo + 0.15],
        [hastaX, alto + 0.08, -medioFondo - 0.15],
        [desdeX - 0.12, alto + altoDiente + 0.14, -medioFondo - 0.15]
      ],
      { col: '#a8a9a4', giro: 1 }
    );
    for (const lado of [1, -1])
      taller.viga(
        'metal',
        [desdeX - 0.12, alto + altoDiente + 0.06, lado * (medioFondo + 0.13)],
        [hastaX, alto, lado * (medioFondo + 0.13)],
        0.06,
        0.16,
        { col: '#6f6a60', fijo: 1 }
      );
    taller.en(desdeX, alto, 0, -PI / 2, () => {
      taller.poli(
        'metal',
        [
          [-medioFondo, 0, 0.02],
          [medioFondo, 0, 0.02],
          [medioFondo, altoDiente, 0.02],
          [-medioFondo, altoDiente, 0.02]
        ],
        { col: '#4a5a54' }
      );
      for (let j = 0; j < (taller.d ? 4 : 1); j++) {
        const paso = fondo / (taller.d ? 4 : 1);
        taller.cristal(-medioFondo + paso * (j + 0.5), 0.35, paso - 0.25, altoDiente - 0.6, 0.05, { tipo: 3 });
        if (taller.d)
          for (let parte = 1; parte < 4; parte++)
            taller.caja('metal', -medioFondo + paso * j + (paso * parte) / 4, 0.35, 0.06, 0.05, altoDiente - 0.6, 0.05, {
              col: '#4a5a54',
              sin: 'nt'
            });
      }
    });
  }
};

const chimeneaDeLaFabrica = (taller, { ancho, fondo }) => {
  const x = -ancho / 2 + 1.6,
    z = -fondo / 2 - 1.4;
  taller.caja('ladrillo', x, 0, z, 2.2, 2.6, 2.2, { fijo: 1 });
  taller.torno(
    'hormigon',
    x,
    2.6,
    z,
    [
      [1.1, 0],
      [1, 0.2],
      [0.95, 0.2]
    ],
    14,
    { col: '#b5aea2' }
  );
  taller.torno(
    'ladrillo',
    x,
    2.7,
    z,
    [
      [0.92, 0],
      [0.62, 13],
      [0.78, 13.3],
      [0.78, 13.9],
      [0.6, 14],
      [0.45, 13.7]
    ],
    taller.d ? 16 : 7,
    { fijo: 1 }
  );
  if (taller.d)
    for (const y of [4, 7, 10, 13])
      taller.torno(
        'metal',
        x,
        2.7 + y,
        z,
        [
          [0.95 - y * 0.023, 0],
          [0.95 - y * 0.023, 0.1]
        ],
        14,
        { col: '#5a4a40' }
      );
  vigia(taller, x, 16.8, z);
};

TIPO.fab = (taller, lote) => {
  // nave de ladrillo con techo en diente de sierra y chimenea
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    alto = 5.6,
    dientes = 4,
    anchoDiente = ancho / dientes,
    altoDiente = 2.3,
    ladrillo = { mat: 'ladrillo', col: '#ffffff' },
    ventanaNave = { tipo: 3, hojas: 4, trav: [0.33, 0.66], marco: '#4a5a54', arco: 'rebajado', dintel: 0 };
  pisoVereda(taller, ancho + 0.8, fondo + 1.4, '#b4b0a6', 0.05, 'hormigon');
  taller.puerta = [6.07, fondo / 2 + 0.4];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    ...ladrillo,
    tope: 1,
    zoc: { h: 0.8, mat: 'hormigon', col: '#a09a8e' },
    s: [
      ...[-6.07, -2.02, 2.02].map(x => datosVentana(x, 1.4, 2.3, 2.7, ventanaNave)),
      datosPuerta(6.07, 3.2, 3.9, { tipo: 'porton', col: '#46605a', filas: 2, cols: 4 })
    ],
    e: fila(3, -2.8, 2.8, x => datosVentana(x, 1.4, 1.9, 2.7, ventanaNave)),
    o: fila(3, -2.8, 2.8, x => datosVentana(x, 1.4, 1.9, 2.7, ventanaNave)),
    n: fila(5, -6.4, 6.4, x => datosVentana(x, 1.4, 2, 2.7, ventanaNave))
  });
  taller.cornisa(
    ancho,
    fondo,
    alto - 0.3,
    [
      [0, 0],
      [0.1, 0.05],
      [0.1, 0.2],
      [0.18, 0.25],
      [0.18, 0.4],
      [0, 0.42]
    ],
    { col: '#c9bfa9' }
  );
  if (taller.d)
    for (const cara of ['s', 'n'])
      taller.lado(cara, ancho, fondo, () => {
        for (let i = 0; i <= dientes; i++)
          taller.caja('ladrillo', -ancho / 2 + i * anchoDiente + (i ? (i === dientes ? -0.2 : 0) : 0.2), 0, 0.08, 0.42, alto - 0.3, 0.18, {
            sin: 'n'
          });
      });
  dientesDeSierra(taller, { ancho, fondo, alto, dientes, anchoDiente, altoDiente });
  chimeneaDeLaFabrica(taller, { ancho, fondo });
  taller.caja('metal', -2.02, 4.3, fondo / 2 + 0.22, 6.4, 0.9, 0.08, { col: '#33433f', fijo: 1, piso: 1 });
  taller.letras('METALÚRGICA', -2.02, 4.36, fondo / 2 + 0.27, 0.78, '#e8dfc8', { w: 5.4 });
  if (taller.d) {
    pallet(taller, -ancho * 0.42, 0.05, fondo / 2 + 0.9, 1.2, 0.8, 1, 'metal', '#8d8f8c');
    for (let i = 0; i < 5; i++)
      taller.en(-ancho * 0.28, 0.2 + floor(i / 3) * 0.2, fondo / 2 + 0.6 + (i % 3) * 0.2 + (i > 2 ? 0.1 : 0), 0, () =>
        taller.tubo(
          'metal',
          [
            [-1.4, 0, 0],
            [1.4, 0, 0]
          ],
          0.09,
          7,
          { col: '#8a7a6c' }
        )
      );
    farol(taller, 6.07, 4.5, fondo / 2);
  }
};
const ladrillos = (taller, x, z, cantidad = 2, col = '#ffffff', mat = 'ladrillo') => {
  for (let i = 0; i < cantidad; i++)
    pallet(taller, x + (i % 3) * 1.35, 0, z + floor(i / 3) * 1.3, 1.1, taller.entre(0.75, 1.05), 1.05, mat, col, taller.entre(-0.05, 0.05));
};
const gruaDeLaConstructora = (taller, { ancho, fondo }) => {
  const x = ancho / 2 - 1.3,
    z = -fondo / 2 + 1.6,
    amarillo = '#cda035',
    altoGrua = 19;
  taller.caja('hormigon', x, 0, z, 2.6, 0.5, 2.6, { col: '#b3afa6', fijo: 1 });
  reticula(taller, [x, 0.5, z], [x, altoGrua, z], 0.62, 0.62, 15, amarillo, 0.055);
  taller.caja('metal', x, altoGrua, z, 1.7, 0.35, 1.7, { col: '#8a7a35', fijo: 1 });
  taller.caja('metal', x, altoGrua + 0.35, z + 1.15, 1.1, 1.7, 1.1, { col: '#e3ddcf', fijo: 1, piso: 1 });
  for (const cara of ['s', 'e', 'o'])
    taller.lado(cara, 1.1, 1.1, () => taller.cristal(0, 0.1, 0.9, 1, 0.02, { tipo: 3, luz: 1 }), altoGrua + 0.85, x, z + 1.15);
  reticula(taller, [x, altoGrua + 0.3, z], [x, altoGrua + 4.4, z], 0.5, 0.1, 4, amarillo, 0.05);
  taller.en(x, altoGrua + 1.0, z, 0.55, () => {
    reticula(taller, [-0.5, 0, 0], [-15.5, 0, 0], 0.42, 0.3, 16, amarillo, 0.045);
    reticula(taller, [0.5, 0, 0], [5.4, 0, 0], 0.42, 0.4, 5, amarillo, 0.05);
    taller.caja('hormigon', 4.6, -1.5, 0, 1.4, 1.7, 0.9, { col: '#a5a198', fijo: 1, piso: 1 });
    for (const lejos of [-13, -7, 5])
      taller.tubo(
        'metal',
        [
          [0, 3.3, 0],
          [lejos, 0.35, 0]
        ],
        0.03,
        4,
        { col: '#5a5f60' }
      );
    taller.caja('metal', -10.5, -0.75, 0, 0.8, 0.3, 0.7, { col: '#5a5f60', piso: 1 });
    taller.tubo(
      'metal',
      [
        [-10.5, -0.7, 0],
        [-10.5, -8.5, 0]
      ],
      0.02,
      3,
      { col: '#3a3f42' }
    );
    taller.caja('metal', -10.5, -9, 0, 0.3, 0.5, 0.2, { col: '#b0402f' });
  });
  vigia(taller, x, altoGrua + 4.5, z);
};

TIPO.obra = (taller, lote) => {
  // oficina de la constructora con grúa torre y acopio
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    naranja = '#c0672f',
    W = 5,
    fondoCuerpo = 4.2,
    centroX = -ancho / 2 + W / 2,
    centroZ = -fondo / 2 + fondoCuerpo / 2 + 0.3;
  taller.poli(
    'tierra',
    [
      [-ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, -fondo / 2],
      [-ancho / 2, 0.03, -fondo / 2]
    ],
    { col: '#d9cdb8' }
  );
  taller.puerta = [centroX + 1.4, centroZ + fondoCuerpo / 2 + 0.3];
  cuerpo(taller, {
    w: W,
    d: fondoCuerpo,
    x: centroX,
    z: centroZ,
    h: 5.6,
    mat: 'chapa',
    col: naranja,
    tope: 1,
    zoc: { h: 0.3, mat: 'hormigon', col: '#a5a198' },
    s: [
      datosVentana(-1.1, 1, 1.9, 1.2, { tipo: 2 }),
      datosPuerta(1.4, 1, 2.15, { col: '#e3ddcf', mat: 'liso' }),
      datosVentana(-1.1, 3.7, 1.9, 1.2, { tipo: 2 }),
      datosVentana(1.3, 3.7, 1.4, 1.2, { tipo: 2 })
    ],
    e: [datosVentana(0, 3.7, 1.6, 1.2, { tipo: 2 })],
    o: [datosVentana(0, 1, 1.6, 1.2, { tipo: 2 })]
  });
  taller.cornisa(
    W,
    fondoCuerpo,
    2.7,
    [
      [0, 0],
      [0.06, 0],
      [0.06, 0.3],
      [0, 0.3]
    ],
    { x: centroX, z: centroZ, col: '#e3ddcf', mat: 'metal' }
  );
  azotea(taller, W, fondoCuerpo, 5.6, { x: centroX, z: centroZ, p: 0.25, mat: 'metal', col: naranja, cop: '#e3ddcf' });
  taller.letras('CONSTRUCTORA', centroX, 2.98, centroZ + fondoCuerpo / 2 + 0.03, 0.55, '#f0ebdd', { w: 3.8 });
  equipo(taller, centroX - 1, 5.65, centroZ, 1.2, 0.8, 0.9);
  gruaDeLaConstructora(taller, { ancho, fondo });
  ladrillos(taller, 0.9, fondo / 2 - 2.6, taller.d ? 5 : 2);
  montana(taller, 'arena', -ancho / 2 + 1.6, fondo / 2 - 1.1, 1.3, 1, '#e6d9bd');
  if (taller.d) {
    for (let i = 0; i < 6; i++)
      taller.tubo(
        'metal',
        [
          [-1.4 + i * 0.1, 0.1, fondo / 2 - 0.4],
          [-1.4 + i * 0.1, 0.1, fondo / 2 - 3.6]
        ],
        0.025,
        4,
        { col: '#8a5a42' }
      );
    cerco(
      taller,
      [
        [-ancho / 2, fondo / 2],
        [-ancho / 2, -fondo / 2],
        [ancho / 2, -fondo / 2],
        [ancho / 2, fondo / 2]
      ],
      1.9
    );
  }
};
TIPO.obr2 = (taller, lote) => {
  // la otra constructora: galpón azul, excavadora y acopio
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    azul = '#3f6284',
    W = 5.6,
    fondoCuerpo = 5,
    centroX = -ancho / 2 + W / 2,
    centroZ = -fondo / 2 + fondoCuerpo / 2 + 0.3;
  taller.poli(
    'tierra',
    [
      [-ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, -fondo / 2],
      [-ancho / 2, 0.03, -fondo / 2]
    ],
    { col: '#d9cdb8' }
  );
  taller.puerta = [centroX - 1.9, centroZ + fondoCuerpo / 2 + 0.3];
  cuerpo(taller, {
    w: W,
    d: fondoCuerpo,
    x: centroX,
    z: centroZ,
    h: 4.4,
    mat: 'chapa',
    col: azul,
    tope: 1,
    zoc: { h: 0.5, mat: 'hormigon', col: '#a5a198' },
    s: [datosPuerta(-1.9, 1, 2.15, { col: '#e3ddcf', mat: 'liso' }), datosPuerta(0.9, 3, 3, { tipo: 'enrollar', col: '#c9ccc8' })],
    e: [datosVentana(0, 2.4, 2, 0.9, { tipo: 3 })],
    o: [datosVentana(0, 1.4, 1.8, 1.2, { tipo: 2 })]
  });
  taller.en(centroX, 0, centroZ, 0, () =>
    dosAguas(taller, W, fondoCuerpo, 4.4, 1.1, {
      mat: 'chapa',
      col: '#b3bbba',
      muro: { mat: 'chapa', col: azul },
      al: 0.25,
      av: 0.15,
      borde: '#e3ddcf',
      zinc: '#8d9798'
    })
  );
  taller.letras('CONSTRUCTORA', centroX, 3.62, centroZ + fondoCuerpo / 2 + 0.03, 0.62, '#f0ebdd', { w: 3.6 });
  excavadora(taller, 1.2, fondo / 2 - 1.6, -0.25);
  ladrillos(taller, ancho / 2 - 2.6, -fondo / 2 + 1, taller.d ? 4 : 2, '#d5d2ca', 'bloque');
  montana(taller, 'grava', ancho / 2 - 1.3, -0.3, 1.2, 1, '#cfccc4');
  if (taller.d)
    cerco(
      taller,
      [
        [-ancho / 2, fondo / 2],
        [-ancho / 2, -fondo / 2],
        [ancho / 2, -fondo / 2],
        [ancho / 2, fondo / 2]
      ],
      1.9
    );
};
const rueda = (taller, x, y, z, radio = 0.33, espesor = 0.22) => {
  taller.torno(
    'liso',
    x,
    y,
    z,
    [
      [radio * 0.6, 0],
      [radio, 0.03],
      [radio, espesor - 0.03],
      [radio * 0.6, espesor],
      [radio * 0.55, espesor * 0.4],
      [0, espesor * 0.4]
    ],
    taller.d ? 12 : 6,
    { col: '#2b2c2d' }
  );
};
TIPO.tall = (taller, lote) => {
  // taller mecánico: dos portones, uno abierto con la fosa a la vista, y cubiertas apiladas
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#c7bfae',
    rojo = '#8f3b2c',
    alto = 5;
  pisoVereda(taller, ancho + 0.4, fondo + 1.4, '#a9a59b', 0.05, 'hormigon');
  taller.puerta = [ancho / 2 - 1.3, fondo / 2 + 0.3];
  cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: color,
    tope: 1,
    zoc: { h: 1.1, col: rojo },
    s: [
      datosPuerta(-3.2, 3.2, 3.2, { tipo: 'enrollar', col: '#b4b8b6' }),
      datosPuerta(0.4, 3.2, 3.2, { tipo: 'vidrio', piso: 3, hojas: 1, marco: '#33383b' }),
      datosPuerta(ancho / 2 - 1.3, 1, 2.15, { col: rojo, mat: 'liso' }),
      datosVentana(ancho / 2 - 1.3, 2.6, 1, 0.6, { tipo: 3 })
    ],
    e: [datosVentana(0, 2.2, 3, 1.3, { tipo: 3, hojas: 4, trav: [0.5] })],
    o: [datosVentana(0, 2.2, 3, 1.3, { tipo: 3, hojas: 4, trav: [0.5] })],
    n: [datosVentana(-2.4, 2.2, 2, 1.1, { tipo: 3, hojas: 3 }), datosVentana(2.4, 2.2, 2, 1.1, { tipo: 3, hojas: 3 })]
  });
  unAgua(taller, ancho - 0.2, fondo - 0.3, alto - 0.1, 0.8, { al: 0, av: 0, col: '#a9aeac', muro: { col: color } });
  taller.lado('s', ancho, fondo, () => {
    taller.caja('revoque', 0, alto - 0.1, -0.1, ancho, 1, 0.22, { col: color, fijo: 1 });
    taller.caja('metal', -1.2, 3.75, 0.06, 6.6, 0.95, 0.1, { col: rojo, fijo: 1 });
    taller.letras('TALLER', -1.2, 3.82, 0.125, 0.8, '#efe6cf', { w: 3.2 });
  });
  eolico(taller, -2, alto + 0.5, 0);
  eolico(taller, 2, alto + 0.5, 0);
  for (const [x, pila] of [
    [-ancho / 2 + 0.5, 5],
    [-ancho / 2 + 1.0, 0],
    [-1.4, 4],
    [2.35, 3]
  ])
    for (let i = 0; i < (taller.d ? pila : min(pila, 2)); i++)
      rueda(taller, x + taller.entre(-0.03, 0.03), 0.05 + i * 0.22, fondo / 2 + 0.42);
  if (taller.d) {
    taller.cil('metal', 2.95, 0.05, fondo / 2 + 0.4, 0.29, 0.88, 12, { col: '#3f6284' });
    taller.cil('metal', ancho / 2 - 0.4, 0.05, fondo / 2 + 0.4, 0.29, 0.88, 12, { col: '#8a5a35' });
    taller.poli(
      'asfalto',
      [
        [-1.6, 0.058, fondo / 2 + 0.65],
        [0.9, 0.058, fondo / 2 + 0.65],
        [1.2, 0.058, fondo / 2 + 0.1],
        [-1.2, 0.058, fondo / 2 + 0.1]
      ],
      { col: '#8a8580' }
    );
    farol(taller, 0, 4.9, fondo / 2);
  }
};
const pasarelaDeLosSilos = (taller, { ocre, centroX, silosX, altoSilos }) => {
  const y = altoSilos + 1.6;
  for (const z of [0]) {
    reticula(taller, [centroX + 3.6, y + 0.2, z], [silosX[2] + 2, y + 0.2, z], 0.55, 0.55, 12, '#8d9798', 0.05);
    taller.caja('metal', (centroX + 3.6 + silosX[2] + 2) / 2, y, z, silosX[2] + 2 - centroX - 3.6, 0.25, 0.7, {
      col: ocre,
      fijo: 1,
      piso: 1
    });
  }
  for (const x of silosX) {
    for (const z of [-2.4, 2.4])
      taller.tubo(
        'metal',
        [
          [x, y, 0],
          [x, altoSilos - 0.05, z]
        ],
        0.14,
        6,
        { col: '#9aa3a1' }
      );
    reticula(taller, [x + 2.3, 0, 0], [x + 2.3, y, 0], 0.3, 0.3, 9, '#8d9798', 0.04);
  }
};

const chimeneaDeLaAceitera = (taller, { centroX, centroZ }) => {
  const x = centroX - 2.4,
    z = centroZ - 2;
  taller.torno(
    'metal',
    x,
    4,
    z,
    [
      [0.75, 0],
      [0.7, 0.4],
      [0.5, 1],
      [0.46, 14],
      [0.55, 14.1],
      [0.5, 14.4],
      [0.35, 14.2]
    ],
    taller.d ? 14 : 6,
    { col: '#b4b8b6', fijo: 1 }
  );
  for (const y of [15.8, 17])
    taller.torno(
      'liso',
      x,
      y,
      z,
      [
        [0.48, 0],
        [0.48, 0.5]
      ],
      12,
      { col: '#a83c2f' }
    );
  vigia(taller, x, 18.4, z);
};

const torreDeLaNoria = (taller, { color, ocre, centroX, fondoCuerpo, centroZ }) => {
  taller.caja('chapa', centroX + 2.3, 0, centroZ - 0.6, 3, 13, 3, { col: tono(aLineal(color), 0.92), fijo: 1 });
  taller.caja('metal', centroX + 2.3, 13, centroZ - 0.6, 3.3, 0.18, 3.3, { col: ocre, piso: 1, fijo: 1 });
  for (const cara of ['s', 'e'])
    taller.lado(
      cara,
      3,
      3,
      () => {
        for (const y of [9.6, 11.4]) taller.cristal(0, y, 1.6, 0.8, 0.03, { tipo: 3 });
      },
      0,
      centroX + 2.3,
      centroZ - 0.6
    );
  taller.letras('ACEITERA', centroX - 0.4, 4.45, centroZ + fondoCuerpo / 2 + 0.04, 1.1, '#6d5520', { w: 5 });
};

TIPO.acei = (taller, lote) => {
  // planta alta, batería de silos, noria con cinta y chimenea
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#b9beb8',
    ocre = '#a8872f',
    W = 8.4,
    centroX = -ancho / 2 + W / 2,
    fondoCuerpo = 7,
    centroZ = -fondo / 2 + fondoCuerpo / 2;
  taller.poli(
    'hormigon',
    [
      [-ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, -fondo / 2],
      [-ancho / 2, 0.04, -fondo / 2]
    ],
    { col: '#b4b0a6' }
  );
  taller.puerta = [centroX + 3, centroZ + fondoCuerpo / 2 + 0.3];
  cuerpo(taller, {
    w: W,
    d: fondoCuerpo,
    x: centroX,
    z: centroZ,
    h: 8,
    mat: 'chapa',
    col: color,
    tope: 1,
    zoc: { h: 1.4, mat: 'hormigon', col: '#a5a198' },
    s: [
      datosPuerta(-1.6, 3.6, 3.9, { tipo: 'enrollar', col: '#d5d8d5' }),
      datosPuerta(3, 1, 2.15, { col: '#46605a', mat: 'liso' }),
      ...fila(3, -2.8, 2.8, x => datosVentana(x, 6, 1.8, 1, { tipo: 3, trav: [0.5] }))
    ],
    o: fila(3, -2.2, 2.2, x => datosVentana(x, 6, 1.5, 1, { tipo: 3, trav: [0.5] })),
    e: [datosVentana(0, 6, 3, 1, { tipo: 3, hojas: 4 })]
  });
  taller.en(centroX, 0, centroZ, 0, () =>
    dosAguas(taller, W, fondoCuerpo, 8, 1.3, {
      mat: 'chapa',
      col: '#a9b0ae',
      muro: { mat: 'chapa', col: color },
      al: 0.25,
      av: 0.15,
      borde: ocre,
      zinc: '#8d9798'
    })
  );
  torreDeLaNoria(taller, { color, ocre, centroX, fondoCuerpo, centroZ });
  const silosX = [0, 1, 2].map(i => centroX + W / 2 + 3 + i * 4.6),
    altoSilos = 9.6;
  for (const x of silosX) for (const z of [-2.4, 2.4]) silo(taller, x, z, 2.05, 8, { col: '#c6cac7' });
  pasarelaDeLosSilos(taller, { ocre, centroX, silosX, altoSilos });
  chimeneaDeLaAceitera(taller, { centroX, centroZ });
  cisterna(taller, centroX + 1.3, fondo / 2 - 1.5, 1.15, 2.6, { col: '#d9cda0' });
  taller.tubo(
    'metal',
    [
      [centroX + 1.3, 1, fondo / 2 - 2.6],
      [centroX + 1.3, 1, centroZ + fondoCuerpo / 2]
    ],
    0.1,
    7,
    { col: '#9aa3a1' }
  );
};
const caneriaDeLosTanques = (taller, { ancho, fondo, rojo }) => {
  if (taller.d)
    for (const [x, z] of [[-ancho / 2 + 7.5, -fondo / 2 + 4.2]]) {
      taller.tubo(
        'metal',
        [
          [x, 0.7, z],
          [x, 0.7, z + 4.6],
          [x + 9, 0.7, z + 4.6]
        ],
        0.13,
        8,
        { col: '#9aa3a1' }
      );
      taller.torno(
        'metal',
        x,
        0.7,
        z + 2.4,
        [
          [0.05, 0],
          [0.05, 0.5],
          [0.28, 0.5],
          [0.28, 0.56],
          [0, 0.56]
        ],
        10,
        { col: rojo }
      );
      for (const apoyo of [2, 5, 8]) taller.caja('hormigon', x + apoyo, 0, z + 4.6, 0.3, 0.57, 0.4, { col: '#a9a59b' });
    }
};

const torreDePerforacion = (taller, { ancho, fondo, rojo }) => {
  const x = ancho / 2 - 4.6,
    z = -fondo / 2 + 4.2,
    altoTorre = 18;
  taller.caja('hormigon', x, 0, z, 5.4, 0.3, 5.4, { col: '#aaa69c', fijo: 1 });
  taller.caja('metal', x, 2.4, z, 5, 0.3, 5, { col: '#7f7a70', piso: 1, fijo: 1 });
  for (const correX of [-2.2, 2.2])
    for (const correZ of [-2.2, 2.2]) taller.caja('metal', x + correX, 0.3, z + correZ, 0.28, 2.1, 0.28, { col: rojo, fijo: 1 });
  reticula(taller, [x, 2.7, z], [x, altoTorre, z], 1.9, 0.45, 10, rojo, 0.075);
  taller.caja('metal', x, altoTorre, z, 1.6, 0.3, 1.6, { col: '#7f7a70', piso: 1, fijo: 1 });
  taller.tubo(
    'metal',
    [
      [x, altoTorre, z],
      [x, 0.3, z]
    ],
    0.08,
    6,
    { col: '#4a4d4e' }
  );
  taller.caja('metal', x, 8, z, 0.5, 1.1, 0.4, { col: '#c9a23c' });
  for (const lado of [-1, 1]) taller.en(x, 2.7, z + lado * 2.45, 0, () => baranda(taller, -2.4, 2.4, 0, 0, { paso: 0.8, col: '#c9a23c' }));
  taller.caja('metal', x - 1.4, 2.7, z - 1.4, 1.5, 1.2, 1.2, { col: '#4f6a72' });
  for (let i = 0; i < 9 && taller.d; i++)
    taller.caja('metal', x + 2.6 + (9 - i) * 0.22, i * 0.3, z + 1.4, 0.26, 0.05, 1, { col: '#7f7a70', piso: 1 });
  vigia(taller, x, altoTorre + 0.3, z);
};

const balancinDelYacimiento = (taller, { ancho, fondo, rojo }) => {
  taller.en(-ancho / 2 + 6.4, 0, fondo / 2 - 3, 0, () => {
    const negro = '#2f3436',
      amarillo = '#c9a23c';
    taller.caja('hormigon', 0.3, 0, 0, 7.4, 0.3, 1.8, { col: '#b3afa6', fijo: 1 });
    for (const lado of [-0.6, 0.6]) {
      taller.viga('metal', [-1.1, 0.3, lado], [0.1, 3.7, lado * 0.3], 0.2, 0.2, { col: negro, fijo: 1 });
      taller.viga('metal', [1.3, 0.3, lado], [0.1, 3.7, lado * 0.3], 0.2, 0.2, { col: negro, fijo: 1 });
    }
    taller.viga('metal', [-3.4, 4.25, 0], [3, 3.35, 0], 0.34, 0.5, { col: amarillo, puntas: 1, fijo: 1 });
    let previo = null;
    for (let i = 0; i <= 5; i++) {
      const angulo = -0.75 + i * 0.3,
        proximo = [-3.4 - coseno(angulo) * 0.75 + 0.3, 4.0 + seno(angulo) * 1.5, 0];
      if (previo) taller.viga('metal', previo, proximo, 0.5, 0.3, { col: amarillo, puntas: 1 });
      previo = proximo;
    }
    taller.tubo(
      'metal',
      [
        [-3.8, 3.2, 0],
        [-3.8, 0.3, 0]
      ],
      0.04,
      5,
      { col: '#c8caca' }
    );
    taller.cil('metal', -3.8, 0, 0, 0.22, 1.1, 8, { col: rojo });
    for (const lado of [-0.42, 0.42]) {
      taller.viga('metal', [2.9, 3.35, lado], [2.6, 1.3, lado], 0.12, 0.14, { col: negro });
      taller.caja('metal', 2.4, 0.7, lado * 1.5, 1.5, 1.1, 0.22, { col: amarillo, fijo: 1 });
    }
    taller.caja('metal', 2.5, 0.3, 0, 1.3, 1, 0.7, { col: negro, fijo: 1 });
    taller.caja('metal', 3.6, 0.3, 0, 0.8, 0.8, 0.8, { col: '#4f6a72' });
  });
};

const galponDelYacimiento = (taller, { ancho, fondo, rojo }) => {
  const W = 5.6,
    fondoGalpon = 4,
    x = ancho / 2 - W / 2 - 0.6,
    z = fondo / 2 - fondoGalpon / 2 - 1;
  cuerpo(taller, {
    w: W,
    d: fondoGalpon,
    x,
    z,
    h: 3.6,
    mat: 'chapa',
    col: '#b9beb8',
    tope: 1,
    zoc: { h: 0.3, mat: 'hormigon', col: '#a5a198' },
    s: [
      datosPuerta(0, 1, 2.1, { col: rojo, mat: 'liso' }),
      datosVentana(-1.8, 1.1, 1.3, 1.1, { tipo: 2 }),
      datosVentana(1.8, 1.1, 1.3, 1.1, { tipo: 2 })
    ],
    o: [datosVentana(0, 1.1, 1.6, 1.1, { tipo: 2 })]
  });
  taller.en(x, 0, z, 0, () =>
    dosAguas(taller, W, fondoGalpon, 3.6, 0.8, {
      mat: 'chapa',
      col: '#a55a44',
      muro: { mat: 'chapa', col: '#b9beb8' },
      al: 0.25,
      av: 0.15,
      borde: '#6b5a4c',
      zinc: '#8d9798'
    })
  );
  taller.caja('liso', -ancho / 2 + 4, 2.3, -fondo / 2 + 7.3, 2.2, 0.7, 0.05, { col: '#e8e4d8', piso: 1, fijo: 1 });
  taller.letras('INFLAMABLE', -ancho / 2 + 4, 2.4, -fondo / 2 + 7.335, 0.5, rojo);
};

TIPO.hidro = (taller, lote) => {
  // yacimiento: torre de perforación, balancín, tanques y galpón
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    rojo = '#9c4a34';
  taller.poli(
    'grava',
    [
      [-ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, -fondo / 2],
      [-ancho / 2, 0.04, -fondo / 2]
    ],
    { col: '#d5c9b4' }
  );
  taller.puerta = [ancho / 2 - 3.4, fondo / 2 - 0.6];
  cisterna(taller, -ancho / 2 + 4, -fondo / 2 + 4.2, 3, 5, { faja: rojo });
  cisterna(taller, -ancho / 2 + 11, -fondo / 2 + 4.2, 3, 5, { faja: rojo });
  taller.tubo(
    'metal',
    [
      [-ancho / 2 + 7, 0.7, -fondo / 2 + 4.2],
      [-ancho / 2 + 8, 0.7, -fondo / 2 + 4.2]
    ],
    0.16,
    8,
    { col: '#9aa3a1' }
  );
  caneriaDeLosTanques(taller, { ancho, fondo, rojo });
  torreDePerforacion(taller, { ancho, fondo, rojo });
  balancinDelYacimiento(taller, { ancho, fondo, rojo });
  galponDelYacimiento(taller, { ancho, fondo, rojo });
  if (taller.d)
    cerco(
      taller,
      [
        [-ancho / 2, fondo / 2],
        [-ancho / 2, -fondo / 2],
        [ancho / 2, -fondo / 2],
        [ancho / 2, fondo / 2 - 3.2]
      ],
      2
    );
};
const frenteDeRoca = (taller, { ancho, fondo }) => {
  const columnas = taller.d ? 26 : 10,
    perfil = [
      [0, 0],
      [0.25, 2.1],
      [2.0, 2.3],
      [2.3, 4.3],
      [4.1, 4.5],
      [4.4, 6.3],
      [5.0, 6.4],
      [9.1, 0]
    ],
    tonosRoca = [aLineal('#cdb896'), aLineal('#bfa684'), aLineal('#d3c3a4'), aLineal('#b89f7e')],
    puntoDeRoca = (i, j) => {
      const parte = i / columnas,
        x = -ancho / 2 + 1 + parte * (ancho - 9),
        borde = min(1, min(parte, 1 - parte) * 5),
        relieve = Math.sin(i * 12.9 + j * 7.3) * 0.5 + Math.sin(i * 3.1 + j * 1.7) * 0.5;
      return [
        x,
        j === 0 || j === 7 ? 0 : perfil[j][1] * (0.45 + 0.55 * borde ** 0.5) + relieve * 0.22,
        1.8 - perfil[j][0] - (1 - borde) * 2.2 * (1 - j / 7) + (j === 7 ? 0 : relieve * 0.35)
      ];
    };
  const zMin = -fondo / 2 + 0.1;
  for (let i = 0; i < columnas; i++)
    for (let j = 0; j < 7; j++) {
      const cuadro = [puntoDeRoca(i, j), puntoDeRoca(i + 1, j), puntoDeRoca(i + 1, j + 1), puntoDeRoca(i, j + 1)].map(p => [
          p[0],
          p[1],
          max(zMin, p[2])
        ]),
        color = tono(tonosRoca[(j + (i % 5 === 0 ? 1 : 0)) % 4], taller.entre(0.9, 1.06));
      const material = j > 4 ? 'pasto' : j % 2 ? 'arena' : 'roca';
      if (j > 4) color.splice(0, 3, 0.95, 0.9, 0.72);
      taller.poli(material, [cuadro[0], cuadro[1], cuadro[2]], { col: color });
      taller.poli(material, [cuadro[0], cuadro[2], cuadro[3]], { col: color });
    }
  for (const punta of [0, columnas]) {
    const puntos = Array.from({ length: 8 }, (_, j) => puntoDeRoca(punta, j)).map(p => [p[0], p[1], max(zMin, p[2])]);
    for (let j = 1; j < 7; j++) {
      const cara = [puntos[0], puntos[j], puntos[j + 1]];
      taller.poli('roca', punta ? cara : cara.reverse(), { col: '#bfa684' });
    }
  }
  for (let i = 0; i < (taller.d ? 22 : 5); i++) {
    const x = taller.entre(-ancho / 2 + 2, ancho / 2 - 9),
      z = 2.2 + taller.R() * 1.6,
      radio = taller.entre(0.15, 0.5);
    taller.torno(
      'roca',
      x,
      -0.05,
      z,
      [
        [radio * 0.9, 0],
        [radio, radio * 0.5],
        [radio * 0.55, radio * 1.0],
        [0, radio * 1.1]
      ],
      5,
      { col: taller.uno(tonosRoca), a0: 0 }
    );
  }
};

const hornoDeLadrillos = (taller, { ancho, fondo }) => {
  const x = ancho / 2 - 3.6,
    z = -fondo / 2 + 3.4;
  taller.caja('ladrillo', x, 0, z, 5.4, 2.7, 4.2, { fijo: 1 });
  taller.en(
    x,
    2.7,
    z,
    0,
    () => {
      const gajos = taller.d ? 8 : 4;
      for (let i = 0; i < gajos; i++) {
        const angulo = (i / gajos) * PI,
          proximo = ((i + 1) / gajos) * PI,
          enElArco = angulo => [coseno(angulo) * 2.7, seno(angulo) * 1.1];
        const [A, B] = enElArco(angulo),
          [otroX, otroY] = enElArco(proximo);
        taller.poli(
          'ladrillo',
          [
            [A, B, 2.1],
            [A, B, -2.1],
            [otroX, otroY, -2.1],
            [otroX, otroY, 2.1]
          ],
          { col: '#e8ddd0' }
        );
      }
    },
    0,
    0
  );
  for (const lado of [1, -1])
    taller.poli(
      'ladrillo',
      Array.from({ length: 9 }, (_, i) => {
        const angulo = (i / 8) * PI;
        return [x + coseno(angulo) * 2.7 * lado, 2.7 + seno(angulo) * 1.1, z + lado * 2.1];
      }),
      {}
    );
  taller.en(x, 0, z + 2.1, 0, () => {
    taller.poli(
      'liso',
      contorno(1.5, 1.9, 'medio')
        .reverse()
        .map(p => [p[0], p[1], 0.02]),
      { col: '#1d1816' }
    );
    taller.banda('ladrillo', contorno(2.1, 2.2, 'medio'), contorno(1.5, 1.9, 'medio'), 0, 0.14, { col: '#d9c8b8' });
  });
  taller.torno(
    'ladrillo',
    x + 1.3,
    3,
    z - 0.8,
    [
      [0.62, 0],
      [0.45, 5.4],
      [0.56, 5.6],
      [0.56, 5.9],
      [0.35, 5.9]
    ],
    10,
    { fijo: 1 }
  );
};

const casillaDeLaCantera = (taller, { ancho }) => {
  const x = ancho / 2 - 2,
    z = 5.6;
  cuerpo(taller, {
    w: 2.8,
    d: 2.2,
    x,
    z,
    h: 2.5,
    mat: 'madera',
    col: '#a98a66',
    s: [datosPuerta(0.6, 0.9, 2, { col: '#6b4b32' }), datosVentana(-0.7, 1, 0.8, 0.8, { tipo: 2 })]
  });
  taller.en(x, 0, z, 0, () => unAgua(taller, 2.8, 2.2, 2.5, 0.4, { muro: { mat: 'madera', col: '#a98a66' } }));
};

TIPO.cant = (taller, lote) => {
  // cantera: frente de roca escalonado, horno de ladrillos, excavadora y pilas
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS;
  taller.poli(
    'tierra',
    [
      [-ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, -fondo / 2],
      [-ancho / 2, 0.04, -fondo / 2]
    ],
    { col: '#e0cfb0' }
  );
  taller.puerta = [ancho / 2 - 4, fondo / 2 - 0.6];
  frenteDeRoca(taller, { ancho, fondo });
  excavadora(taller, -3.5, 5, 2.6);
  montana(taller, 'grava', -ancho / 2 + 2.6, 5.2, 2, 1.7, '#cdbfa6');
  montana(taller, 'grava', -ancho / 2 + 6, 5.9, 1.5, 1.2, '#b9b2a4');
  hornoDeLadrillos(taller, { ancho, fondo });
  for (let i = 0; i < (taller.d ? 6 : 2); i++) {
    const x = ancho / 2 - 6.6 + (i % 3) * 2.3,
      z = 1.6 + floor(i / 3) * 1.7;
    taller.caja('ladrillo', x, 0, z, 1.9, taller.entre(0.9, 1.5), 1, { fijo: 1 });
  }
  casillaDeLaCantera(taller, { ancho });
};
const tingladoDelCorralon = (taller, { rojo, W, fondoTinglado, centroX, centroZ, alto }) => {
  for (const x of [-W / 2 + 0.15, 0, W / 2 - 0.15])
    for (const z of [-fondoTinglado / 2 + 0.15, fondoTinglado / 2 - 0.15])
      taller.caja('metal', centroX + x, 0, centroZ + z, 0.24, alto, 0.24, { col: '#5f6668', fijo: 1 });
  if (taller.d)
    for (const x of [-W / 2 + 0.15, 0, W / 2 - 0.15])
      taller.viga(
        'metal',
        [centroX + x, alto - 0.15, centroZ - fondoTinglado / 2],
        [centroX + x, alto - 0.15, centroZ + fondoTinglado / 2],
        0.14,
        0.3,
        { col: '#5f6668' }
      );
  taller.en(centroX, 0, centroZ, 0, () =>
    dosAguas(taller, W, fondoTinglado, alto, 1.3, {
      mat: 'chapa',
      col: rojo,
      muro: { mat: 'chapa', col: rojo },
      al: 0.5,
      av: 0.3,
      borde: '#7a3228',
      cielo: '#9a8f82',
      zinc: '#8d9798'
    })
  );
  taller.lado('n', W, fondoTinglado, () => taller.muro(W, alto, [], { mat: 'bloque', col: '#cfccc4' }), 0, centroX, centroZ);
  taller.caja('bloque', centroX, 0, centroZ - fondoTinglado / 2 + 0.1, W, alto - 0.3, 0.2, { col: '#cfccc4', fijo: 1 });
};

const pilasDeArido = (taller, { ancho, fondo }) => {
  [
    ['arena', '#e8dbbf'],
    ['grava', '#c9c6be'],
    ['arena', '#d8b98a']
  ].forEach(([material, color], i) => {
    const x = ancho / 2 - 1.8 - i * 3.1,
      z = fondo / 2 - 1.7;
    montana(taller, material, x, z, 1.3, 1.25, color);
    taller.caja('bloque', x, 0, z - 1.4, 3, 1.1, 0.2, { col: '#c4c1b8', fijo: 1 });
    taller.caja('bloque', x - 1.5, 0, z, 0.2, 1.1, 2.8, { col: '#c4c1b8', fijo: 1 });
    if (!i) taller.caja('bloque', x + 1.5, 0, z, 0.2, 1.1, 2.8, { col: '#c4c1b8', fijo: 1 });
  });
};

const casillaDelCorralon = (taller, { ancho, rojo }) => {
  const x = ancho / 2 - 1.7,
    z = -0.6;
  cuerpo(taller, {
    w: 2.8,
    d: 2.2,
    x,
    z,
    h: 2.6,
    col: '#e0d8c5',
    o: [datosPuerta(0.4, 0.9, 2, { col: rojo, mat: 'liso' })],
    s: [datosVentana(0, 1, 1.5, 1, { tipo: 2 })]
  });
  taller.caja('hormigon', x, 2.6, z, 3.1, 0.14, 2.5, { col: '#b9b4a8', piso: 1, fijo: 1 });
};

TIPO.corr = (taller, lote) => {
  // tinglado de materiales: acopio de ladrillo, bloque, tirantes, arena y piedra
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    rojo = '#a3473a',
    W = 9,
    fondoTinglado = 5.4,
    centroX = -ancho / 2 + W / 2 + 0.3,
    centroZ = -fondo / 2 + fondoTinglado / 2 + 0.3,
    alto = 5;
  taller.poli(
    'grava',
    [
      [-ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, -fondo / 2],
      [-ancho / 2, 0.04, -fondo / 2]
    ],
    { col: '#d5cfc2' }
  );
  taller.puerta = [centroX, centroZ + fondoTinglado / 2 + 0.4];
  tingladoDelCorralon(taller, { rojo, W, fondoTinglado, centroX, centroZ, alto });
  taller.caja('metal', centroX, alto - 1.35, centroZ + fondoTinglado / 2 + 0.1, 6.4, 0.95, 0.1, { col: '#e3ddcf', piso: 1, fijo: 1 });
  taller.letras('CORRALÓN', centroX, alto - 1.28, centroZ + fondoTinglado / 2 + 0.16, 0.8, rojo, { w: 4 });
  ladrillos(taller, centroX - 3.6, centroZ - 1.2, taller.d ? 6 : 3);
  ladrillos(taller, centroX + 1, centroZ - 1.2, taller.d ? 5 : 2, '#d5d2ca', 'bloque');
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < (taller.d ? 6 : 1); i++)
      taller.caja('madera', ancho / 2 - 2.6, 0.1 + j * 0.16, -fondo / 2 + 1 + (taller.d ? i * 0.24 : 0.6), 4, 0.14, taller.d ? 0.2 : 1.4, {
        col: taller.uno(['#c9a06a', '#b98f5c', '#d3ad78'])
      });
  pilasDeArido(taller, { ancho, fondo });
  casillaDelCorralon(taller, { ancho, rojo });
};
const frenteDelGalpon = (taller, { centroX, centroZ, W, fondo, alto, col, subeAbajo, claro, perfil }) => {
  for (const cara of ['s', 'n'])
    taller.lado(
      cara,
      W,
      fondo,
      () => {
        taller.poli(
          'madera',
          [...perfil].reverse().map(p => [p[0], p[1], 0]),
          { col, giro: 1 }
        );
        if (taller.d) {
          for (let i = 0; i < 4; i++)
            taller.viga('liso', [perfil[i][0], perfil[i][1] - 0.1, 0.06], [perfil[i + 1][0], perfil[i + 1][1] - 0.1, 0.06], 0.1, 0.22, {
              col: claro
            });
          taller.caja('liso', 0, alto + 0.5, 0.05, 1.3, 1.5, 0.08, { col: claro, piso: 1 });
          taller.caja('madera', 0, alto + 0.62, 0.1, 1.06, 1.26, 0.03, { col: tono(aLineal(col), 0.8) });
          if (cara === 's') {
            for (const lado of [-1, 1]) {
              taller.viga('liso', [lado * 0.1, 0.4, 0.1], [lado * 1.4, 2.9, 0.1], 0.05, 0.14, { col: claro });
              taller.viga('liso', [lado * 1.4, 0.4, 0.1], [lado * 0.1, 2.9, 0.1], 0.05, 0.14, { col: claro });
            }
            taller.viga('madera', [0, alto + subeAbajo + 0.6, 0.02], [0, alto + subeAbajo + 0.6, 1.2], 0.16, 0.18, { col: '#6b4b32' });
          }
        }
      },
      0,
      centroX,
      centroZ
    );
};

const techoDelGalpon = (taller, { centroX, centroZ, opciones, subeAbajo, quiebre, largo, perfil }) => {
  for (let i = 0; i < 4; i++) {
    const desde = perfil[i],
      hasta = perfil[i + 1],
      vueloDesde = i === 0 ? -0.35 : 0,
      vueloHasta = i === 3 ? 0.35 : 0,
      caeDesde = i === 0 ? (-0.35 * subeAbajo) / quiebre : 0,
      caeHasta = i === 3 ? (-0.35 * subeAbajo) / quiebre : 0,
      zAdelante = centroZ + largo / 2 + 0.4,
      zAtras = centroZ - largo / 2 - 0.4,
      abajo = [centroX + desde[0] + vueloDesde, desde[1] + caeDesde + 0.1],
      arriba = [centroX + hasta[0] + vueloHasta, hasta[1] + caeHasta + 0.1];
    taller.poli(
      'chapa',
      [
        [abajo[0], abajo[1], zAtras],
        [abajo[0], abajo[1], zAdelante],
        [arriba[0], arriba[1], zAdelante],
        [arriba[0], arriba[1], zAtras]
      ],
      { col: opciones.techo || '#9a9f9d' }
    );
    if (taller.d)
      taller.poli(
        'madera',
        [
          [arriba[0], arriba[1] - 0.08, zAtras],
          [arriba[0], arriba[1] - 0.08, zAdelante],
          [abajo[0], abajo[1] - 0.08, zAdelante],
          [abajo[0], abajo[1] - 0.08, zAtras]
        ],
        { col: '#8a765c' }
      );
  }
};

const galponRojo = (taller, centroX, centroZ, W, fondo, alto, col, opciones = {}) => {
  // granero de tablas con techo quebrado; el frente es la punta
  const subeAbajo = 2.2,
    subeArriba = 1.3,
    quiebre = W * 0.2,
    largo = fondo,
    claro = '#e3ddcf',
    perfil = [
      [-W / 2, alto],
      [-W / 2 + quiebre, alto + subeAbajo],
      [0, alto + subeAbajo + subeArriba],
      [W / 2 - quiebre, alto + subeAbajo],
      [W / 2, alto]
    ];
  cuerpo(taller, {
    w: W,
    d: fondo,
    x: centroX,
    z: centroZ,
    h: alto,
    mat: 'madera',
    col,
    giro: 1,
    zoc: { h: 0.5, mat: 'piedra', col: '#9c9484' },
    s: [datosPuerta(0, 3, 3.1, { tipo: 'porton', col, mat: 'madera', filas: 1, cols: 2, marco: claro })],
    e: fila(3, -fondo * 0.3, fondo * 0.3, x => datosVentana(x, 1.4, 0.9, 0.9, { marco: claro, guarda: claro, trav: [0.5] })),
    o: fila(3, -fondo * 0.3, fondo * 0.3, x => datosVentana(x, 1.4, 0.9, 0.9, { marco: claro, guarda: claro, trav: [0.5] })),
    n: [datosVentana(0, 1.4, 1, 1, { marco: claro })]
  });
  frenteDelGalpon(taller, { centroX, centroZ, W, fondo, alto, col, subeAbajo, claro, perfil });
  techoDelGalpon(taller, { centroX, centroZ, opciones, subeAbajo, quiebre, largo, perfil });
  if (taller.d)
    taller.tubo(
      'metal',
      [
        [centroX, alto + subeAbajo + subeArriba + 0.12, centroZ + largo / 2 + 0.4],
        [centroX, alto + subeAbajo + subeArriba + 0.12, centroZ - largo / 2 - 0.4]
      ],
      0.1,
      6,
      { col: '#7f8583' }
    );
};
const fardos = (taller, x, z, cantidad) => {
  for (let i = 0; i < cantidad; i++)
    taller.en(
      x + (i % 3) * 1.3,
      0.6,
      z + floor(i / 3) * 1.4,
      0,
      () => taller.cil('tierra', 0, -0.55, 0, 0.6, 1.1, taller.d ? 14 : 6, { col: '#e8cf8a' }),
      PI / 2
    );
};
TIPO.coop = (taller, lote) => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS;
  taller.poli(
    'tierra',
    [
      [-ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, -fondo / 2],
      [-ancho / 2, 0.03, -fondo / 2]
    ],
    { col: '#dccfae' }
  );
  taller.puerta = [-ancho / 2 + 3.9, fondo / 2 + 0.2];
  galponRojo(taller, -ancho / 2 + 3.9, -0.2, 6.8, fondo - 0.8, 3.8, '#9c4636');
  taller.letras('COOPERATIVA', -ancho / 2 + 3.9, 3.42, fondo / 2 - 0.52, 0.6, '#efe6cf', { w: 4 });
  silo(taller, ancho / 2 - 2.3, -1.6, 1.9, 8.4);
  silo(taller, ancho / 2 - 5.2, -2.6, 1.0, 5.4, { col: '#b9bfbd' });
  taller.tubo(
    'metal',
    [
      [ancho / 2 - 5.2, 6.4, -2.6],
      [ancho / 2 - 5.2, 10.4, -2.6],
      [ancho / 2 - 2.3, 9.9, -1.6]
    ],
    0.13,
    6,
    { col: '#9aa3a1' }
  );
  fardos(taller, ancho / 2 - 4.8, fondo / 2 - 2.2, taller.d ? 5 : 2);
  if (taller.d)
    cerco(
      taller,
      [
        [ancho / 2, fondo / 2],
        [ancho / 2, -fondo / 2],
        [-ancho / 2, -fondo / 2]
      ],
      1.3,
      { mat: 'madera', col: '#8a6a45' }
    );
};
const ruedaDelMolino = (taller, { x, z, altoMolino, gris }) => {
  taller.en(x, altoMolino + 0.3, z, 0.5, () => {
    taller.caja('metal', 0, -0.2, 0, 0.3, 0.4, 0.8, { col: '#7f8688' });
    const aspas = taller.d ? 16 : 8;
    for (let i = 0; i < aspas; i++) {
      const angulo = (i * 2 * PI) / aspas,
        anchoAspa = (0.13 * 16) / aspas,
        puntoDeAspa = (radio, desvio, corre) => [seno(angulo + desvio) * radio, coseno(angulo + desvio) * radio, 0.55 + corre];
      taller.poli(
        'tela',
        [
          puntoDeAspa(0.45, -anchoAspa * 0.6, 0.06),
          puntoDeAspa(1.6, -anchoAspa, 0.12),
          puntoDeAspa(1.6, anchoAspa, -0.06),
          puntoDeAspa(0.45, anchoAspa * 0.6, -0.03)
        ].reverse(),
        { col: i % 2 ? '#cfd2cf' : '#bfc4c1' }
      );
    }
    for (const radio of [0.45, 1.55])
      taller.tubo(
        'metal',
        Array.from({ length: 17 }, (_, i) => [seno((i * PI) / 8) * radio, coseno((i * PI) / 8) * radio, 0.53]),
        0.02,
        3,
        { col: gris }
      );
    taller.viga('metal', [0, 0, -0.3], [0, 0, -2], 0.06, 0.06, { col: gris });
    taller.poli(
      'tela',
      [
        [0, -0.15, -1.3],
        [0, -0.5, -2.6],
        [0, 0.6, -2.6],
        [0, 0.25, -1.3]
      ],
      { col: '#a3473a' }
    );
  });
};

const bebederoDelMolino = (taller, { x, z }) => {
  taller.torno(
    'chapa',
    x + 0.1,
    0,
    z + 2.9,
    [
      [1.25, 0],
      [1.25, 0.75],
      [1.17, 0.75],
      [1.17, 0.6]
    ],
    taller.d ? 20 : 8,
    { col: '#b9bfbd', giro: 1, fijo: 1 }
  );
  taller.poli(
    'agua',
    Array.from({ length: 16 }, (_, i) => [x + 0.1 + seno((i * PI) / 8) * 1.18, 0.62, z + 2.9 + coseno((i * PI) / 8) * 1.18]),
    {}
  );
};

TIPO.estan = (taller, lote) => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS;
  taller.poli(
    'tierra',
    [
      [-ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, fondo / 2],
      [ancho / 2, 0.03, -fondo / 2],
      [-ancho / 2, 0.03, -fondo / 2]
    ],
    { col: '#dccfae' }
  );
  taller.puerta = [-ancho / 2 + 3.5, fondo / 2 + 0.2];
  galponRojo(taller, -ancho / 2 + 3.5, -0.2, 6, fondo - 0.8, 3.6, '#7a6248', { techo: '#8f5a48' });
  taller.letras('ESTANCIA', -ancho / 2 + 3.5, 3.18, fondo / 2 - 0.52, 0.58, '#efe6cf', { w: 3 });
  {
    const x = ancho / 2 - 2.6,
      z = -1.8,
      altoMolino = 10,
      gris = '#b4b8b6';
    reticula(taller, [x, 0, z], [x, altoMolino, z], 1.0, 0.16, 9, gris, 0.05);
    taller.caja('madera', x, altoMolino - 1.2, z, 1.1, 0.06, 1.1, { col: '#8a6a45', piso: 1 });
    ruedaDelMolino(taller, { x, z, altoMolino, gris });
    taller.tubo(
      'metal',
      [
        [x, altoMolino, z],
        [x, 0.2, z]
      ],
      0.03,
      4,
      { col: '#8a9092' }
    );
    bebederoDelMolino(taller, { x, z });
  }
  fardos(taller, -ancho / 2 + 7.6, -fondo / 2 + 1.2, taller.d ? 4 : 2);
  cerco(
    taller,
    [
      [ancho / 2 - 5.6, fondo / 2],
      [ancho / 2, fondo / 2],
      [ancho / 2, -fondo / 2],
      [-ancho / 2, -fondo / 2]
    ],
    1.3,
    { mat: 'madera', col: '#8a6a45' }
  );
};
const transformadoresDeLaCentral = (taller, { fondo }) => {
  for (const x of [-4.8, -1.4, 2]) {
    const z = -fondo / 2 + 1.3;
    taller.caja('metal', x, 0.3, z, 1.7, 1.7, 1.2, { col: '#7f8b8a', fijo: 1 });
    if (taller.d) {
      for (let i = 0; i < 6; i++) taller.caja('metal', x - 0.7 + i * 0.28, 0.5, z + 0.7, 0.06, 1.2, 0.25, { col: '#6b7776' });
      for (const lado of [-0.5, 0, 0.5]) {
        taller.torno(
          'liso',
          x + lado,
          2,
          z,
          [
            [0.06, 0],
            [0.13, 0.08],
            [0.06, 0.16],
            [0.13, 0.24],
            [0.06, 0.32],
            [0.13, 0.4],
            [0.04, 0.5],
            [0, 0.62]
          ],
          7,
          { col: '#8a5a42' }
        );
        taller.tubo(
          'metal',
          [
            [x + lado, 2.6, z],
            [x + lado, 5, z + 1]
          ],
          0.012,
          3,
          { col: '#2b2f31' }
        );
      }
      taller.en(x + 0.9, 2, z, 0, () => taller.cil('metal', 0, 0, 0, 0.22, 0.5, 8, { col: '#7f8b8a' }));
    }
  }
};

const torreDeSalidaDeLaCentral = (taller, { ancho, fondo }) => {
  const x = ancho / 2 - 1.3,
    z = -fondo / 2 + 1.2,
    gris = '#a9afb0';
  reticula(taller, [x, 0, z], [x, 13.5, z], 0.85, 0.2, 10, gris, 0.05);
  for (const [y, largo] of [
    [9.4, 2.1],
    [11, 1.7],
    [12.6, 1.3]
  ]) {
    taller.viga('metal', [x - largo, y, z], [x + largo, y, z], 0.14, 0.14, { col: gris, fijo: 1 });
    for (const lado of [-1, 1])
      taller.torno(
        'liso',
        x + lado * largo * 0.92,
        y - 0.75,
        z,
        [
          [0.05, 0],
          [0.11, 0.1],
          [0.05, 0.2],
          [0.11, 0.3],
          [0.05, 0.4],
          [0.11, 0.5],
          [0.03, 0.7]
        ],
        6,
        { col: '#7a5a48' }
      );
  }
  vigia(taller, x, 13.5, z);
};

TIPO.luz = (taller, lote) => {
  // casa de máquinas de la represa: tres ventanales altos, transformadores y torre de salida
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#c9c5b8',
    fondoSala = fondo - 3,
    centroZ = fondo / 2 - fondoSala / 2,
    alto = 7.6;
  pisoVereda(taller, ancho + 0.4, fondo + 0.4, '#b4b0a6', 0.06, 'hormigon');
  taller.puerta = [ancho / 2 - 1.2, fondo / 2 + 0.3];
  cuerpo(taller, {
    w: ancho,
    d: fondoSala,
    z: centroZ,
    h: alto,
    mat: 'hormigon',
    col: color,
    tope: 1,
    zoc: { h: 1.2, mat: 'piedra', col: '#8f8b82' },
    s: [
      ...[-4.8, -1.6, 1.6].map(x =>
        datosVentana(x, 1.6, 2, 4.4, { arco: 'medio', tipo: 3, hojas: 3, trav: [0.25, 0.5, 0.75], guarda: '#dedacd', marco: '#4a5a54' })
      ),
      datosPuerta(ancho / 2 - 1.4, 1.5, 3, { col: '#46605a', mat: 'liso', hojas: 2 }),
      datosVentana(ancho / 2 - 1.4, 4.2, 1.3, 1.4, { tipo: 3 })
    ],
    e: fila(2, -1.2, 1.2, x => datosVentana(x, 1.8, 1.3, 3.6, { arco: 'medio', tipo: 3, trav: [0.33, 0.66], guarda: '#dedacd' })),
    o: fila(2, -1.2, 1.2, x => datosVentana(x, 1.8, 1.3, 3.6, { arco: 'medio', tipo: 3, trav: [0.33, 0.66], guarda: '#dedacd' }))
  });
  taller.cornisa(
    ancho,
    fondoSala,
    alto - 0.1,
    [
      [0, 0],
      [0.1, 0.05],
      [0.14, 0.2],
      [0.32, 0.34],
      [0.36, 0.5],
      [0, 0.56]
    ],
    { z: centroZ, col: '#dedacd' }
  );
  azotea(taller, ancho, fondoSala, alto + 0.4, { z: centroZ, p: 0.6, mat: 'hormigon', col: color });
  for (const x of [-4.8, -1.6, 1.6])
    (taller.cil('metal', x, alto + 0.4, centroZ, 0.45, 0.7, 12, { col: '#8d9798' }), eolico(taller, x, alto + 1.1, centroZ));
  if (taller.d)
    taller.lado(
      's',
      ancho,
      fondoSala,
      () => {
        for (const x of [-6.5, -3.2, 0, 3.4]) taller.caja('hormigon', x, 0, 0.1, 0.5, alto - 0.1, 0.22, { col: '#d3cfc2', sin: 'n' });
      },
      0,
      0,
      centroZ
    );
  taller.caja('metal', -1.6, 6.45, fondo / 2 + 0.24, 7, 0.8, 0.08, { col: '#46605a', fijo: 1, piso: 1 });
  taller.letras('CENTRAL ELÉCTRICA', -1.6, 6.5, fondo / 2 + 0.29, 0.7, '#eceade', { w: 6 });
  transformadoresDeLaCentral(taller, { fondo });
  torreDeSalidaDeLaCentral(taller, { ancho, fondo });
};
const salaDeFiltros = (taller, { ancho, fondo, color, azul }) => {
  const W = 5.2,
    fondoSala = fondo - 1.4,
    centroX = -ancho / 2 + W / 2 + 0.2;
  cuerpo(taller, {
    w: W,
    d: fondoSala,
    x: centroX,
    h: 4.8,
    col: color,
    tope: 1,
    zoc: { h: 0.8, mat: 'losa', col: azul },
    s: [
      datosPuerta(0, 1.5, 2.6, { col: azul, mat: 'liso', hojas: 2 }),
      datosVentana(-1.8, 1.2, 1, 1.9, { tipo: 3, trav: [0.5] }),
      datosVentana(1.8, 1.2, 1, 1.9, { tipo: 3, trav: [0.5] })
    ],
    e: fila(3, -2.4, 2.4, x => datosVentana(x, 1.2, 1.4, 1.9, { tipo: 3, trav: [0.5] })),
    o: fila(3, -2.4, 2.4, x => datosVentana(x, 1.2, 1.4, 1.9, { tipo: 3, trav: [0.5] }))
  });
  azotea(taller, W, fondoSala, 4.8, { x: centroX, p: 0.5, col: color, cop: azul });
  taller.letras('AGUA POTABLE', centroX, 3.7, fondoSala / 2 + 0.03, 0.7, azul, { w: 4 });
};

const piletasDeLaPotabilizadora = (taller, { ancho, azul }) => {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = -ancho / 2 + 7.8 + i * 3.9,
        z = j ? 2.1 : -2.1,
        radio = 1.7,
        puntosAgua = Array.from({ length: taller.d ? 24 : 8 }, (_, indice, gajos = taller.d ? 12 : 4) => [
          x + seno((indice * PI) / gajos) * (radio - 0.05),
          0.62,
          z + coseno((indice * PI) / gajos) * (radio - 0.05)
        ]);
      taller.torno(
        'hormigon',
        x,
        0.06,
        z,
        [
          [radio + 0.2, 0],
          [radio + 0.2, 0.85],
          [radio, 0.85],
          [radio, 0.4]
        ],
        taller.d ? 24 : 8,
        { col: '#c9c6bd', fijo: 1 }
      );
      taller.poli('agua', puntosAgua, {});
      if (taller.d) {
        taller.caja('metal', x, 0.98, z, radio * 2 + 0.4, 0.07, 0.5, { col: '#8d9798', piso: 1 });
        taller.cil('metal', x, 0.5, z, 0.16, 0.9, 8, { col: azul });
        for (const lado of [-0.25, 0.25]) {
          taller.tubo(
            'metal',
            [
              [x - radio, 1.85, z + lado],
              [x + radio, 1.85, z + lado]
            ],
            0.02,
            4,
            { col: '#c9a23c' }
          );
          for (const corre of [-1, 0, 1])
            taller.tubo(
              'metal',
              [
                [x + corre * radio * 0.95, 1.03, z + lado],
                [x + corre * radio * 0.95, 1.85, z + lado]
              ],
              0.02,
              3,
              { col: '#c9a23c' }
            );
        }
      }
    }
  if (taller.d)
    taller.tubo(
      'metal',
      [
        [-ancho / 2 + 5.4, 0.3, 0],
        [ancho / 2 - 4, 0.3, 0]
      ],
      0.16,
      8,
      { col: azul }
    );
};

const patasDelTanqueElevado = (taller, { x, z, altoTanque }) => {
  for (let i = 0; i < 6; i++) {
    const angulo = (i * PI) / 3,
      abajo = [x + seno(angulo) * 1.9, 0.06, z + coseno(angulo) * 1.9],
      arriba = [x + seno(angulo) * 1.55, altoTanque, z + coseno(angulo) * 1.55],
      proximo = angulo + PI / 3;
    taller.viga('hormigon', abajo, arriba, 0.32, 0.32, { col: '#c4c0b4', fijo: 1 });
    if (taller.d)
      for (const y of [0.35, 0.68]) {
        const radio = 1.9 - 0.35 * y;
        taller.viga(
          'hormigon',
          [x + seno(angulo) * radio, altoTanque * y, z + coseno(angulo) * radio],
          [x + seno(proximo) * radio, altoTanque * y, z + coseno(proximo) * radio],
          0.2,
          0.26,
          { col: '#c4c0b4' }
        );
      }
  }
};

TIPO.agua = (taller, lote) => {
  // planta potabilizadora: piletas, edificio de filtros y tanque elevado
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    color = '#cdd6d4',
    azul = '#3c6f86';
  pisoVereda(taller, ancho, fondo, '#bdb9ae', 0.06, 'hormigon');
  taller.puerta = [-ancho / 2 + 2.6, fondo / 2 + 0.2];
  salaDeFiltros(taller, { ancho, fondo, color, azul });
  piletasDeLaPotabilizadora(taller, { ancho, azul });
  {
    const x = ancho / 2 - 2.3,
      z = 0,
      altoTanque = 11;
    patasDelTanqueElevado(taller, { x, z, altoTanque });
    taller.tubo(
      'metal',
      [
        [x, 0.1, z],
        [x, altoTanque, z]
      ],
      0.16,
      8,
      { col: azul }
    );
    taller.torno(
      'hormigon',
      x,
      altoTanque - 0.1,
      z,
      [
        [0.5, -0.5],
        [1.7, 0],
        [2.25, 0.7],
        [2.3, 1],
        [2.3, 3.4],
        [2.42, 3.45],
        [2.42, 3.6],
        [1.6, 4.2],
        [0.4, 4.5],
        [0, 4.55]
      ],
      taller.d ? 24 : 14,
      { col: '#dcdad0', fijo: 1, perfil: 1 }
    );
    taller.torno(
      'liso',
      x,
      altoTanque + 1.7,
      z,
      [
        [2.32, 0],
        [2.32, 0.8]
      ],
      taller.d ? 24 : 9,
      { col: azul }
    );
    if (taller.d)
      for (const lado of [-0.2, 0.2])
        taller.tubo(
          'metal',
          [
            [x + lado, 0.3, z + 2.45],
            [x + lado, altoTanque + 3.4, z + 2.45]
          ],
          0.02,
          4,
          { col: '#8a9092' }
        );
    vigia(taller, x, altoTanque + 4.4, z);
  }
};
const patasDeLaEsfera = (taller, { x, radio, y, z }) => {
  for (let i = 0; i < 8; i++) {
    const angulo = (i * PI) / 4,
      apoyo = [x + seno(angulo) * radio * 0.97, y, z + coseno(angulo) * radio * 0.97];
    taller.viga('metal', [apoyo[0], 0.1, apoyo[2]], apoyo, 0.2, 0.2, { col: '#d5d3ca', fijo: i % 2 === 0 });
    if (taller.d) {
      const proximo = angulo + PI / 4;
      taller.tubo(
        'metal',
        [
          [apoyo[0], 0.5, apoyo[2]],
          [x + seno(proximo) * radio * 0.97, 2.7, z + coseno(proximo) * radio * 0.97]
        ],
        0.03,
        4,
        { col: '#a9afb0' }
      );
    }
  }
};

const escaleraDeLaEsfera = (taller, { x, radio, y, z }) => {
  if (taller.d) {
    const puntos = [];
    for (let i = 0; i <= 12; i++) {
      const angulo = 0.3 + i * 0.16;
      const altura = 0.3 + i * 0.485,
        radioEscalera =
          altura < y ? radio + 0.5 : max(0.35, sqrt(max(0, radio * radio - (altura - y) ** 2))) + 0.45 * (1 - ((altura - y) / radio) * 0.4);
      puntos.push([x + seno(angulo) * radioEscalera, altura, z + coseno(angulo) * radioEscalera]);
    }
    for (let i = 0; i < 12; i++) taller.viga('metal', puntos[i], puntos[i + 1], 0.5, 0.05, { col: '#7f8688' });
    taller.tubo(
      'metal',
      puntos.slice(0, 8).map(p => [p[0], p[1] + 0.95, p[2]]),
      0.02,
      4,
      { col: '#c9a23c' }
    );
  }
  taller.letras('GAS', x, y - 0.24, z + radio + 0.04, 0.5, '#f0ebdd', { w: 1.5 });
};

const tubosHorizontalesDeGas = (taller, { ancho, fondo }) => {
  for (const z of [-fondo / 2 + 1.3, -fondo / 2 + 3.2]) {
    const x = ancho / 2 - 2.6;
    taller.en(
      x,
      1.5,
      z,
      0,
      () =>
        taller.torno(
          'metal',
          0,
          -2,
          0,
          [
            [0, -0.35],
            [0.5, -0.2],
            [0.75, 0.1],
            [0.75, 3.9],
            [0.5, 4.2],
            [0, 4.35]
          ],
          taller.d ? 16 : 7,
          { col: '#e3e1d8', suave: 1, fijo: 1 }
        ),
      0,
      PI / 2
    );
    for (const corre of [-1.2, 1.2]) taller.caja('hormigon', x + corre, 0, z, 0.35, 0.95, 1.2, { col: '#b3afa6', fijo: 1 });
  }
};

const casillaDeGas = (taller, { ancho, fondo, rojo }) => {
  const x = ancho / 2 - 2,
    z = fondo / 2 - 1.8;
  cuerpo(taller, {
    w: 3,
    d: 2.4,
    x,
    z,
    h: 2.8,
    col: '#d9d4c6',
    zoc: { h: 0.8, col: rojo },
    s: [datosPuerta(0.7, 0.95, 2.05, { col: rojo, mat: 'liso' }), datosVentana(-0.7, 1, 1, 1, { tipo: 2 })]
  });
  taller.caja('hormigon', x, 2.8, z, 3.4, 0.16, 2.8, { col: '#b9b4a8', piso: 1, fijo: 1 });
};

const canosDeGas = (taller, { ancho, fondo, rojo }) => {
  if (taller.d) {
    taller.tubo(
      'metal',
      [
        [-ancho / 2 + 3.2, 0.5, 1.7],
        [-ancho / 2 + 3.2, 0.5, 2.6],
        [ancho / 2 - 4.4, 0.5, 2.6],
        [ancho / 2 - 4.4, 0.5, -fondo / 2 + 1.3]
      ],
      0.1,
      7,
      { col: '#c9a23c' }
    );
    for (const x of [-2, 1.4])
      taller.torno(
        'metal',
        x,
        0.5,
        2.6,
        [
          [0.05, 0],
          [0.05, 0.45],
          [0.24, 0.45],
          [0.24, 0.5],
          [0, 0.5]
        ],
        9,
        { col: rojo }
      );
  }
};

TIPO.gas = (taller, lote) => {
  // dos esferas sobre patas, tubos horizontales y casilla
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    rojo = '#a83c2f';
  taller.poli(
    'grava',
    [
      [-ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, fondo / 2],
      [ancho / 2, 0.04, -fondo / 2],
      [-ancho / 2, 0.04, -fondo / 2]
    ],
    { col: '#d3cfc4' }
  );
  taller.puerta = [ancho / 2 - 2, fondo / 2 - 0.3];
  for (const x of [-ancho / 2 + 3.2, -ancho / 2 + 9]) {
    const radio = 2.35,
      y = 3.7,
      z = -0.9,
      gajos = taller.d ? 26 : 18,
      perfil = Array.from({ length: taller.d ? 15 : 7 }, (_, i, angulo) => {
        const latitud = -PI / 2 + (PI * i) / (taller.d ? 14 : 6);
        return [max(0, radio * coseno(latitud)), y + radio * seno(latitud)];
      });
    taller.cil('hormigon', x, 0, z, radio + 0.5, 0.15, 18, { col: '#b3afa6' });
    taller.torno('metal', x, 0, z, perfil, gajos, { col: '#e3e1d8', suave: 1, fijo: 1 });
    taller.torno(
      'liso',
      x,
      y - 0.3,
      z,
      [
        [radio + 0.012, 0],
        [radio + 0.03, 0.3],
        [radio + 0.012, 0.6]
      ],
      gajos,
      { col: rojo, fijo: 1 }
    );
    patasDeLaEsfera(taller, { x, radio, y, z });
    taller.torno(
      'metal',
      x,
      y + radio - 0.05,
      z,
      [
        [0.5, 0],
        [0.5, 0.1],
        [0.12, 0.1],
        [0.12, 0.6],
        [0.22, 0.6],
        [0, 0.75]
      ],
      10,
      { col: '#9aa3a1' }
    );
    escaleraDeLaEsfera(taller, { x, radio, y, z });
  }
  tubosHorizontalesDeGas(taller, { ancho, fondo });
  casillaDeGas(taller, { ancho, fondo, rojo });
  canosDeGas(taller, { ancho, fondo, rojo });
  cerco(
    taller,
    [
      [ancho / 2 - 4, fondo / 2],
      [-ancho / 2, fondo / 2],
      [-ancho / 2, -fondo / 2],
      [ancho / 2, -fondo / 2],
      [ancho / 2, fondo / 2]
    ],
    2.1
  );
  taller.caja('liso', -ancho / 2 + 6, 1, fondo / 2 + 0.06, 2.6, 0.8, 0.04, { col: '#e8e4d8', fijo: 1, piso: 1 });
  taller.letras('INFLAMABLE', -ancho / 2 + 6, 1.12, fondo / 2 + 0.09, 0.56, rojo, { w: 2.4 });
};
const chapaDelTecho = (taller, { centroX, altoDesde, zDesde, altoHasta, zHasta, medio }) => {
  taller.poli(
    'chapa',
    [
      [centroX - medio, altoDesde + 0.22, zDesde],
      [centroX + medio, altoDesde + 0.22, zDesde],
      [centroX + medio, altoHasta + 0.22, zHasta],
      [centroX - medio, altoHasta + 0.22, zHasta]
    ],
    { col: '#c9cfce' }
  );
  taller.poli(
    'metal',
    [
      [centroX - medio, altoHasta, zHasta],
      [centroX + medio, altoHasta, zHasta],
      [centroX + medio, altoDesde, zDesde],
      [centroX - medio, altoDesde, zDesde]
    ],
    { col: '#dfe1dc', f: 0.75 }
  );
};

const costadosDelTecho = (taller, { fondo, W, centroX, color, azul, alto, altoDesde, zDesde, altoHasta, zHasta, medio }) => {
  for (const lado of [1, -1]) {
    const puntos = [
      [centroX + lado * medio, altoDesde, zDesde],
      [centroX + lado * medio, altoHasta, zHasta],
      [centroX + lado * medio, altoHasta + 0.22, zHasta],
      [centroX + lado * medio, altoDesde + 0.22, zDesde]
    ];
    taller.poli('metal', lado > 0 ? puntos : puntos.reverse(), { col: azul });
    const x = centroX + (lado * W) / 2;
    if (min(zDesde, fondo / 2) > max(zHasta, -fondo / 2)) {
      const zCerca = min(zDesde, fondo / 2),
        zLejos = max(zHasta, -fondo / 2),
        puntos = [
          [x, alto, zCerca],
          [x, alto, zLejos],
          [x, altoHasta, zLejos],
          [x, altoDesde, zCerca]
        ];
      taller.poli('revoque', lado > 0 ? puntos : puntos.reverse(), { col: color });
    }
  }
};

const letreroDelAeropuerto = (taller, { W, centroX, azul, arcoDelTecho }) => {
  const [altoDesde, zDesde] = arcoDelTecho(0),
    [altoHasta, zHasta] = arcoDelTecho(1);
  taller.poli(
    'metal',
    [
      [centroX - W / 2 - 0.7, altoDesde, zDesde],
      [centroX + W / 2 + 0.7, altoDesde, zDesde],
      [centroX + W / 2 + 0.7, altoDesde + 0.22, zDesde],
      [centroX - W / 2 - 0.7, altoDesde + 0.22, zDesde]
    ],
    { col: azul }
  );
  taller.letras('AEROPUERTO', centroX, altoDesde + 0.2, zDesde + 0.04, 1.15, azul, { w: 6.2 });
  taller.caja('metal', centroX, altoDesde + 0.22, zDesde, 6, 0.05, 0.06, { col: azul, fijo: 1 });
  taller.poli(
    'metal',
    [
      [centroX + W / 2 + 0.7, altoHasta, zHasta],
      [centroX - W / 2 - 0.7, altoHasta, zHasta],
      [centroX - W / 2 - 0.7, altoHasta + 0.22, zHasta],
      [centroX + W / 2 + 0.7, altoHasta + 0.22, zHasta]
    ],
    { col: azul }
  );
};

const columnasDelAeropuerto = (taller, { fondo, centroX, alto }) => {
  if (taller.d)
    for (const x of [-7.8, -4.9, -1.6, 1.6, 4.9, 7.8])
      taller.tubo(
        'metal',
        [
          [centroX + x, 0.06, fondo / 2 + 1.3],
          [centroX + x, alto + 0.75, fondo / 2 + 1.35]
        ],
        0.08,
        8,
        { col: '#d9dbd6' }
      );
};

const cabinaDeControl = (taller, { x, z, altoTorre }) => {
  for (let i = 0; i < 8; i++)
    taller.en(x, altoTorre + 0.55, z, (i * PI) / 4 + PI / 8, () => {
      const radioBajo = 1.8,
        radioAlto = 2.15,
        medioBajo = radioBajo * Math.tan(PI / 8),
        medioAlto = radioAlto * Math.tan(PI / 8);
      taller.poli(
        'vidrio',
        [
          [-medioBajo, 0, radioBajo],
          [medioBajo, 0, radioBajo],
          [medioAlto, 1.8, radioAlto],
          [-medioAlto, 1.8, radioAlto]
        ],
        {
          uv: [
            [0.1, 0],
            [1.6, 0],
            [1.7, 1.8],
            [0, 1.8]
          ],
          luz: 0.2,
          hoja: [1.7, 1.8, 2, 0.3]
        }
      );
      taller.viga('metal', [medioBajo, 0, radioBajo], [medioAlto, 1.8, radioAlto], 0.08, 0.08, { col: '#e3e4de' });
    });
};

const remateDeLaTorreDeControl = (taller, { azul, x, z, altoTorre }) => {
  taller.torno(
    'metal',
    x,
    altoTorre + 2.35,
    z,
    [
      [2.0, 0],
      [2.6, 0.05],
      [2.6, 0.3],
      [1.6, 0.55],
      [0, 0.65]
    ],
    8,
    { col: '#e3e4de', fijo: 1 }
  );
  taller.tubo(
    'metal',
    [
      [x, altoTorre + 3, z],
      [x, altoTorre + 5.4, z]
    ],
    0.04,
    5,
    { col: '#a9afb0' }
  );
  if (taller.d) {
    taller.en(x + 0.7, altoTorre + 3, z, 0.6, () => {
      taller.caja('metal', 0, 0.5, 0, 1.7, 0.3, 0.16, { col: '#a3473a', piso: 1 });
      taller.cil('metal', 0, 0, 0, 0.08, 0.5, 6, { col: '#a9afb0' });
    });
    taller.en(x, 0, z, 0, () => {
      for (const y of [3, 5.5, 8]) taller.cristal(0, y, 0.5, 1, 1.22, { tipo: 3 });
    });
  }
  vigia(taller, x, altoTorre + 5.4, z);
  taller.lado('s', 2, 2, () => taller.hoja(datosPuerta(0, 0.95, 2.1, { col: azul, mat: 'liso', prof: 0 })), 0, x, z + 0.62);
};

const techoCurvoDelAeropuerto = (taller, { fondo, W, centroX, color, azul, alto }) => {
  const tramos = taller.d ? 12 : 5,
    zAdelante = fondo / 2 + 1.6,
    zAtras = -fondo / 2 - 1.2,
    arcoDelTecho = parte => [alto + 0.05 + 1.75 * seno(PI * (0.12 + parte * 0.8)), zAdelante + (zAtras - zAdelante) * parte];
  for (let i = 0; i < tramos; i++) {
    const [altoDesde, zDesde] = arcoDelTecho(i / tramos),
      [altoHasta, zHasta] = arcoDelTecho((i + 1) / tramos),
      medio = W / 2 + 0.7;
    chapaDelTecho(taller, { centroX, altoDesde, zDesde, altoHasta, zHasta, medio });
    costadosDelTecho(taller, { fondo, W, centroX, color, azul, alto, altoDesde, zDesde, altoHasta, zHasta, medio });
  }
  letreroDelAeropuerto(taller, { W, centroX, azul, arcoDelTecho });
  for (const [cara, parte] of [
    ['s', 0.19],
    ['n', 0.85]
  ])
    taller.lado(
      cara,
      W,
      fondo,
      () => {
        taller.caja('revoque', 0, alto, -0.1, W, cara === 's' ? 1.1 : 0.7, 0.2, { col: color, fijo: 1 });
      },
      0,
      centroX
    );
  columnasDelAeropuerto(taller, { fondo, centroX, alto });
};

const torreDeControlDelAeropuerto = (taller, { ancho, azul }) => {
  const x = ancho / 2 - 2,
    z = -0.4,
    altoTorre = 11;
  taller.torno(
    'hormigon',
    x,
    0,
    z,
    [
      [1.55, 0],
      [1.2, 1.2],
      [1.15, altoTorre - 1.2],
      [2.0, altoTorre]
    ],
    taller.d ? 16 : 8,
    { col: '#d3d0c5', fijo: 1 }
  );
  taller.torno(
    'metal',
    x,
    altoTorre,
    z,
    [
      [2.0, 0],
      [2.3, 0.1],
      [2.3, 0.5],
      [2.05, 0.55]
    ],
    8,
    { col: azul, fijo: 1 }
  );
  cabinaDeControl(taller, { x, z, altoTorre });
  remateDeLaTorreDeControl(taller, { azul, x, z, altoTorre });
};

TIPO.aero = (taller, lote) => {
  // terminal vidriada con techo curvo y torre de control
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    W = ancho - 4,
    centroX = -ancho / 2 + W / 2,
    color = '#d9dbd6',
    azul = '#3f6284',
    alto = 5,
    marcos = { marco: '#d5d9d6', mmat: 'metal', tipo: 2, alf: 0, trav: [0.7] };
  pisoVereda(taller, ancho + 0.4, fondo + 1.4, '#b9b5ab', 0.06, 'hormigon');
  taller.puerta = [centroX, fondo / 2 + 0.4];
  cuerpo(taller, {
    w: W,
    d: fondo,
    x: centroX,
    h: alto,
    col: color,
    tope: 1,
    s: [
      datosVentana(-6.5, 0.3, 2.7, 4.2, { ...marcos, hojas: 2 }),
      datosVentana(-3.3, 0.3, 3.2, 4.2, { ...marcos, hojas: 3 }),
      datosPuerta(0, 2.6, 3, { tipo: 'vidrio', piso: 2, hojas: 4, marco: azul }),
      datosVentana(0, 3.15, 2.6, 1.35, { ...marcos, trav: 0 }),
      datosVentana(3.3, 0.3, 3.2, 4.2, { ...marcos, hojas: 3 }),
      datosVentana(6.5, 0.3, 2.7, 4.2, { ...marcos, hojas: 2 })
    ],
    n: [datosVentana(0, 0.3, 14.6, 4.2, { ...marcos, hojas: 12 })],
    o: [datosVentana(0, 0.3, 7.6, 4.2, { ...marcos, hojas: 6 })],
    e: [datosVentana(-1.4, 1, 2.4, 2, { ...marcos, trav: 0 })]
  });
  techoCurvoDelAeropuerto(taller, { fondo, W, centroX, color, azul, alto });
  torreDeControlDelAeropuerto(taller, { ancho, azul });
};
const bordeDelMuelle = (taller, { ancho, fondo }) => {
  if (taller.d) {
    for (const [cara, largo] of [
      ['s', ancho],
      ['e', fondo],
      ['o', fondo]
    ])
      taller.lado(cara, ancho, fondo, () => {
        for (let i = 0; i < largo / 2.4 - 1; i++) {
          taller.torno(
            'liso',
            -largo / 2 + 1.2 + i * 2.4,
            -0.75,
            0.14,
            [
              [0.1, 0],
              [0.28, 0.06],
              [0.28, 0.3],
              [0.1, 0.36]
            ],
            8,
            { col: '#26282a' }
          );
        }
        taller.caja('hormigon', 0, 0.15, -0.15, largo, 0.16, 0.3, { col: '#cbb35a' });
      });
    for (const x of [-7, -2.4, 2.4, 7])
      taller.torno(
        'metal',
        x,
        0.15,
        fondo / 2 - 0.7,
        [
          [0.24, 0],
          [0.16, 0.1],
          [0.16, 0.34],
          [0.3, 0.42],
          [0.24, 0.52],
          [0, 0.55]
        ],
        10,
        { col: '#2b2f31' }
      );
    for (const z of [-1.5, 3.2])
      for (const corre of [-0.06, 0.06]) taller.caja('metal', 0, 0.15, z + corre, ancho - 1, 0.05, 0.05, { col: '#6f6a60' });
  }
};

const contenedoresDelMuelle = (taller, { colores }) => {
  let cual = 0;
  for (const [x, z, pisos] of [
    [-5.9, -3.2, 3],
    [-5.9, 0.85, 2],
    [0.6, -3.2, 2],
    [0.6, 0.85, 1],
    [6.4, -3.2, 1]
  ])
    for (let i = 0; i < pisos; i++) conteiner(taller, x, 0.15 + i * 2.56, z, colores[cual++ % 6]);
};

const plumaDeLaGrua = (taller, { fondo, rojo, desdeX, hastaX, rieles, alto }) => {
  for (const x of [desdeX + 0.7, hastaX - 0.7]) {
    taller.viga('metal', [x, alto, rieles[0]], [x, alto, rieles[1]], 0.4, 0.5, { col: rojo, fijo: 1 });
    reticula(taller, [x, alto + 0.9, -fondo / 2], [x, alto + 0.9, fondo / 2 + 8.5], 0.4, 0.3, 14, rojo, 0.06);
    taller.viga('metal', [x, alto, rieles[0]], [x + (x < 4 ? 1.6 : -1.6), alto + 6, 1], 0.3, 0.3, { col: rojo, fijo: 1 });
    taller.viga('metal', [x, alto, rieles[1]], [x + (x < 4 ? 1.6 : -1.6), alto + 6, 1], 0.3, 0.3, { col: rojo, fijo: 1 });
    taller.tubo(
      'metal',
      [
        [x + (x < 4 ? 1.6 : -1.6), alto + 6, 1],
        [x, alto + 1.2, fondo / 2 + 7.8]
      ],
      0.06,
      4,
      { col: '#5a5f60' }
    );
    taller.tubo(
      'metal',
      [
        [x + (x < 4 ? 1.6 : -1.6), alto + 6, 1],
        [x, alto + 1.2, -fondo / 2 + 0.3]
      ],
      0.06,
      4,
      { col: '#5a5f60' }
    );
  }
};

const carroDeLaGrua = (taller, { fondo, colores, alto }) => {
  const carroZ = fondo / 2 + 4;
  taller.caja('metal', 4.6, alto + 0.3, carroZ, 5, 0.5, 1.6, { col: '#33383b', piso: 1, fijo: 1 });
  taller.caja('metal', 4.6, alto - 1.9, carroZ + 1.6, 1.4, 1.7, 1.4, { col: '#e3ddcf', piso: 1, fijo: 1 });
  taller.lado('s', 1.4, 1.4, () => taller.cristal(0, 0.4, 1.2, 1, 0.02, { tipo: 3, luz: 1 }), alto - 1.9, 4.6, carroZ + 1.6);
  for (const correX of [-2, 2])
    for (const correZ of [-0.5, 0.5])
      taller.tubo(
        'metal',
        [
          [4.6 + correX * 0.8, alto + 0.3, carroZ + correZ],
          [4.6 + correX, 7.1, carroZ + correZ]
        ],
        0.025,
        3,
        { col: '#2b2f31' }
      );
  taller.caja('metal', 4.6, 6.85, carroZ, 5.8, 0.3, 1.4, { col: '#c9a23c', piso: 1, fijo: 1 });
  conteiner(taller, 4.6, 4.2, carroZ, colores[3]);
};

TIPO.puerto = (taller, lote) => {
  // muelle con contenedores y grúa pórtico
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    rojo = '#a8402f';
  taller.caja('hormigon', 0, -1.2, 0, ancho, 1.35, fondo, { col: '#bdb9ae', fijo: 1 });
  taller.puerta = [-ancho / 2 + 2, -fondo / 2 + 0.5];
  bordeDelMuelle(taller, { ancho, fondo });
  const colores = ['#a3473a', '#3f6284', '#5a7a5c', '#b98a35', '#7f8688', '#8a5a42'];
  contenedoresDelMuelle(taller, { colores });
  {
    const desdeX = 1.4,
      hastaX = 7.8,
      rieles = [-1.5, 3.2],
      alto = 13;
    for (const x of [desdeX, hastaX])
      for (const z of rieles) {
        taller.viga('metal', [x, 0.7, z], [x + (x < 4 ? 0.7 : -0.7), alto, z], 0.5, 0.5, { col: rojo, fijo: 1 });
        taller.caja('metal', x, 0.2, z, 1.5, 0.55, 0.5, { col: '#33383b', fijo: 1 });
      }
    for (const z of rieles) {
      taller.viga('metal', [desdeX + 0.6, alto, z], [hastaX - 0.6, alto, z], 0.5, 0.6, { col: rojo, fijo: 1 });
      taller.viga('metal', [desdeX + 0.3, 6, z], [hastaX - 0.3, 6, z], 0.3, 0.35, { col: rojo, fijo: 1 });
      if (taller.d) {
        taller.viga('metal', [desdeX + 0.3, 6, z], [hastaX - 0.7, alto, z], 0.18, 0.18, { col: rojo });
      }
    }
    plumaDeLaGrua(taller, { fondo, rojo, desdeX, hastaX, rieles, alto });
    taller.viga('metal', [desdeX + 2.2, alto + 6, 1], [hastaX - 2.2, alto + 6, 1], 0.4, 0.4, { col: rojo, fijo: 1 });
    carroDeLaGrua(taller, { fondo, colores, alto });
    vigia(taller, 4.6, alto + 6.3, 1);
  }
};
TIPO.ext = (taller, lote) => {
  // cartel de ruta sobre pórtico, atravesado al camino que sale del pueblo
  const largo = lote.d * METROS;
  taller.puerta = [0, 0];
  for (const lado of [-1, 1]) {
    taller.caja('hormigon', 0, 0, (lado * largo) / 2, 0.8, 0.4, 0.8, { col: '#b3afa6', fijo: 1 });
    taller.caja('metal', 0, 0.4, (lado * largo) / 2, 0.3, 6.7, 0.3, { col: '#a9afb0', fijo: 1 });
  }
  reticula(taller, [0, 6.6, -largo / 2], [0, 6.6, largo / 2], 0.32, 0.32, 12, '#a9afb0', 0.05);
  for (const lado of [1, -1])
    taller.en(lado * 0.42, 5.4, 0, (lado * PI) / 2, () => {
      taller.caja('metal', 0, 0, 0, largo * 0.72, 2.3, 0.1, { col: '#2f6349', fijo: 1, piso: 1 });
      if (taller.d)
        for (const [y, alto, x, ancho] of [
          [0.08, 0.06, 0, largo * 0.72 - 0.2],
          [2.16, 0.06, 0, largo * 0.72 - 0.2],
          [0.08, 2.14, largo * 0.36 - 0.13, 0.06],
          [0.08, 2.14, -largo * 0.36 + 0.13, 0.06]
        ])
          taller.caja('liso', x, y, 0.055, ancho, alto, 0.01, { col: '#eef0ea' });
      taller.dibujo('flecha', 0, 1.15, 0.07, 1.9, '#eef0ea');
    });
};
const bordeDelCesped = (taller, { y, ladoX, ladoZ, puntos, aEspacio, esquina }) => {
  for (let i = 0; i < puntos.length; i++) {
    const punto = puntos[i],
      proximo = puntos[(i + 1) % puntos.length];
    if (punto !== puntos[1] && proximo !== puntos[1]) taller.poli('pasto', aEspacio([esquina, punto, proximo]), { col: '#ffffff' });
    const largo = hypot(proximo[0] - punto[0], proximo[1] - punto[1]);
    if (largo > 0.01)
      taller.viga(
        'hormigon',
        [ladoX * punto[0], y + 0.07, ladoZ * punto[1]],
        [ladoX * proximo[0], y + 0.07, ladoZ * proximo[1]],
        0.16,
        0.2,
        { col: '#cfc8b8', fijo: 1 }
      );
  }
};

const estanqueDeLaFuente = (taller, { y, piedraClara, gajos }) => {
  taller.torno(
    'piedra',
    0,
    y,
    0,
    [
      [3.3, 0],
      [3.3, 0.15],
      [3.0, 0.15],
      [3.0, 0.5],
      [3.15, 0.55],
      [3.15, 0.68],
      [2.7, 0.68],
      [2.7, 0.2]
    ],
    gajos,
    { ...piedraClara, fijo: 1 }
  );
};

const chorrosDeLaFuente = (taller, { y }) => {
  if (taller.d)
    for (let i = 0; i < 8; i++) {
      const angulo = (i * PI) / 4;
      taller.tubo(
        'agua',
        [
          [seno(angulo) * 1.55, y + 1.98, coseno(angulo) * 1.55],
          [seno(angulo) * 1.85, y + 1.75, coseno(angulo) * 1.85],
          [seno(angulo) * 2.05, y + 1.2, coseno(angulo) * 2.05],
          [seno(angulo) * 2.1, y + 0.5, coseno(angulo) * 2.1]
        ],
        0.035,
        4,
        { col: '#ffffff' }
      );
    }
};

const bancosYFarolesDeLaPlaza = (taller, { y }) => {
  for (let i = 0; i < 4; i++) {
    const angulo = (i * PI) / 2 + PI / 4;
    banco(taller, seno(angulo) * 4.9, y, coseno(angulo) * 4.9, angulo + PI);
  }
  for (const lado of [-1, 1])
    for (const punta of [-1, 1]) {
      banco(taller, lado * 8, y, punta * 1.75, punta > 0 ? PI : 0);
      globo(taller, lado * 6.4, y, punta * 1.9, 3.3);
      globo(taller, lado * 1.9, y, punta * 6.6, 3.3);
      if (taller.d) {
        const x = lado * 9.4,
          z = punta * 1.8;
        taller.torno(
          'metal',
          x,
          y,
          z,
          [
            [0.18, 0],
            [0.24, 0.75],
            [0.26, 0.75],
            [0.26, 0.8],
            [0.2, 0.8],
            [0.2, 0.6]
          ],
          9,
          { col: '#3f5a48' }
        );
      }
    }
};

const canterosDeLaPlaza = (taller, { y, canteros, tramos }) => {
  for (const [angulo, desdeX, hastaX, desdeZ, hastaZ] of canteros.map(p => [0, ...p]))
    for (const ladoX of [-1, 1])
      for (const ladoZ of [-1, 1]) {
        const radio = 5.6,
          curva = [];
        for (let i = 0; i <= tramos; i++) {
          const anguloDesde = Math.asin(desdeZ / radio),
            anguloHasta = PI / 2 - Math.asin(desdeX / radio),
            angulo = anguloDesde + ((anguloHasta - anguloDesde) * i) / tramos;
          curva.push([coseno(angulo) * radio, seno(angulo) * radio]);
        }
        const puntos = [[hastaX, desdeZ], [hastaX, hastaZ], [desdeX, hastaZ], ...curva.slice().reverse()],
          alReves = ladoX * ladoZ < 0,
          aEspacio = puntos =>
            (alReves ? puntos.slice().reverse() : puntos.slice())
              .map(p => [ladoX * p[0], p[2] === undefined ? y + 0.1 : p[2], ladoZ * p[1]])
              .reverse();
        const esquina = [hastaX, hastaZ];
        bordeDelCesped(taller, { y, ladoX, ladoZ, puntos, aEspacio, esquina });
        for (const [x, z] of [
          [4.2, 5.2],
          [6.6, 3.0]
        ])
          cantero(taller, ladoX * x, y + 0.05, ladoZ * z, 1.4, 0.8, '#b9b3a6', ['#a55f68', '#c2934a', '#b8a0c0', '#5d7a43'], 0.22);
        if (taller.d) taller.mata(ladoX * (hastaX - 1.2), y + 0.1, ladoZ * (hastaZ - 1.2), 0.9, 1, '#4f7040', 10);
      }
};

const fuenteDeLaPlaza = (taller, { y }) => {
  const piedraClara = { col: '#d3cab8' },
    gajos = taller.d ? 32 : 10;
  estanqueDeLaFuente(taller, { y, piedraClara, gajos });
  const ponEspejoDeAgua = (radio, alto) =>
    taller.poli(
      'agua',
      Array.from({ length: gajos }, (_, i) => [seno((i * 2 * PI) / gajos) * radio, y + alto, coseno((i * 2 * PI) / gajos) * radio]),
      {}
    );
  ponEspejoDeAgua(2.72, 0.52);
  taller.torno(
    'liso',
    0,
    y + 0.2,
    0,
    [
      [0.7, 0],
      [0.7, 0.35],
      [0.4, 0.5],
      [0.28, 0.8],
      [0.34, 1.2],
      [0.55, 1.35],
      [1.5, 1.6],
      [1.62, 1.72],
      [1.62, 1.8],
      [1.45, 1.72],
      [0.3, 1.6]
    ],
    gajos,
    { ...piedraClara, fijo: 1, suave: 1 }
  );
  ponEspejoDeAgua(1.45, 1.96);
  taller.torno(
    'liso',
    0,
    y + 1.8,
    0,
    [
      [0.3, 0],
      [0.2, 0.3],
      [0.24, 0.7],
      [0.7, 0.95],
      [0.78, 1.02],
      [0.7, 1.04],
      [0.16, 0.95],
      [0.12, 1.3],
      [0.22, 1.5],
      [0.1, 1.75],
      [0, 1.85]
    ],
    gajos,
    { ...piedraClara, fijo: 1, suave: 1 }
  );
  chorrosDeLaFuente(taller, { y });
};

TIPO.plaza = (taller, lote) => {
  // caminos en cruz, fuente de tres platos, bancos y faroles. Los árboles los pone el terreno
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    y = 0.1,
    canteros = [[2.2, ancho / 2 - 1.2, 2.2, fondo / 2 - 1.2]];
  taller.puerta = [0, 5.4];
  taller.caja('hormigon', 0, 0, 0, ancho, 0.1, fondo, { col: '#c4beb0', fijo: 1, sin: 't' });
  taller.poli(
    'adoquin',
    [
      [-ancho / 2, y, fondo / 2],
      [ancho / 2, y, fondo / 2],
      [ancho / 2, y, -fondo / 2],
      [-ancho / 2, y, -fondo / 2]
    ],
    { col: '#ffffff' }
  );
  const tramos = taller.d ? 10 : 4;
  canterosDeLaPlaza(taller, { y, canteros, tramos });
  fuenteDeLaPlaza(taller, { y });
  bancosYFarolesDeLaPlaza(taller, { y });
};
const medianerasDelTerreno = (taller, { desdeX, hastaX, zFondo, zFrente, color, material, alto }) => {
  for (const [unoX, unoZ, otroX, otroZ] of [
    [desdeX, zFrente, desdeX, zFondo],
    [hastaX, zFrente, hastaX, zFondo],
    [desdeX, zFondo, hastaX, zFondo]
  ])
    taller.caja(
      material,
      (unoX + otroX) / 2,
      0,
      (unoZ + otroZ) / 2,
      unoX === otroX ? 0.16 : otroX - unoX + 0.16,
      alto,
      unoX === otroX ? unoZ - otroZ : 0.16,
      { col: color, fijo: 1 }
    );
};

const galponcitoDelFondo = (taller, { i, tipoDeFondo, galponX, galponZ }) => {
  if (tipoDeFondo === 0 || tipoDeFondo === 3) {
    taller.caja(i % 5 ? 'bloque' : 'chapa', galponX, 0, galponZ, 2.8, 2.3, 2.6, { col: i % 5 ? '#ffffff' : '#9aa0a0', fijo: 1 });
    taller.caja('chapa', galponX, 2.3, galponZ, 3.1, 0.08, 2.9, { col: ['#8a9092', '#7d6a5a', '#a05a48'][i % 3], piso: 1 });
    taller.caja('madera', galponX, 0, galponZ + 1.31, 0.85, 1.95, 0.05, { col: '#6b4c35' });
  }
};

const parrillaDelFondo = (taller, { zFondo, tipoDeFondo, galponX }) => {
  if (tipoDeFondo === 1) {
    const parrillaX = -galponX * 0.55,
      parrillaZ = zFondo + 0.55;
    taller.caja('ladrillo', parrillaX, 0, parrillaZ, 1.5, 0.95, 0.8, { col: '#ffffff', fijo: 1 });
    taller.caja('ladrillo', parrillaX, 0.95, parrillaZ - 0.15, 0.55, 1.5, 0.45, { col: '#ffffff', fijo: 1 });
    taller.caja('madera', parrillaX, 0.72, parrillaZ + 2, 1.9, 0.06, 0.85, { col: '#8a6a45', piso: 1 });
    for (const lado of [-0.8, 0.8]) taller.caja('madera', parrillaX + lado, 0, parrillaZ + 2, 0.08, 0.72, 0.7, { col: '#6f5335' });
  }
};

const huertaDelFondo = (taller, { zFondo, hondo, anchoLibre, anchoPatio, tipoDeFondo, galponX }) => {
  if (tipoDeFondo === 2 || tipoDeFondo === 3) {
    const huertaX = -galponX * 0.5,
      surcos = min(4, floor((hondo - anchoPatio - 2.2) / 0.8));
    for (let j = 0; j < surcos; j++) {
      const z = zFondo + 1 + j * 0.8;
      taller.caja('tierra', huertaX, 0, z, min(4.2, anchoLibre * 0.4), 0.12, 0.5, { col: '#6a4a30' });
      for (let planta = -1; planta <= 1; planta++)
        taller.mata(huertaX + planta * min(1.4, anchoLibre * 0.13), 0.1, z, 0.3, 0.4, j % 2 ? '#6f9f49' : '#4f8a3f', 5);
    }
  }
};

const sogaDelFondo = (taller, { zFondo, zCasa, anchoPatio, tipoDeFondo, galponX }) => {
  if (tipoDeFondo === 1 || tipoDeFondo === 2) {
    const sogaX = galponX,
      zCerca = zCasa - anchoPatio - 0.8,
      zLejos = max(zFondo + 1.2, zCerca - 3.6);
    for (const z of [zCerca, zLejos]) {
      taller.caja('metal', sogaX, 0, z, 0.06, 1.9, 0.06, { col: '#8a9092' });
      taller.caja('metal', sogaX, 1.85, z, 1.3, 0.05, 0.05, { col: '#8a9092' });
    }
    for (const cuerda of [-0.5, 0, 0.5])
      taller.tubo(
        'metal',
        [
          [sogaX + cuerda, 1.86, zCerca],
          [sogaX + cuerda, 1.86, zLejos]
        ],
        0.008,
        3,
        { col: '#d9d9d2' }
      );
  }
};

// el terreno de la casa: medianeras a los costados y al fondo, patio de baldosas atrás y lo que hay en un fondo (galponcito, parrilla, huerta, soga de la ropa o pileta, según la casa)
const fondoCasa = (taller, lote, pelado) => {
  const ancho = lote.w * METROS,
    fondo = lote.d * METROS,
    [izquierda, derecha, atras] = lote.lt,
    desdeX = -izquierda + 0.09,
    hastaX = derecha - 0.09,
    zFondo = -atras + 0.09,
    zFrente = fondo / 2 - 0.8,
    i = lote.i,
    deLadrillo = i % 3 === 0,
    color = deLadrillo ? '#ffffff' : ['#c9c1b0', '#b7b0a3', '#d2c3ac', '#bdb5a2'][i % 4],
    material = deLadrillo ? 'ladrillo' : 'revoque',
    alto = lote.k === 'bajo' ? 1.6 : 1.9,
    zCasa = -fondo / 2,
    hondo = zCasa - zFondo,
    anchoLibre = hastaX - desdeX;
  medianerasDelTerreno(taller, { desdeX, hastaX, zFondo, zFrente, color, material, alto });
  if (pelado || !taller.d || hondo < 3.2 || anchoLibre < 6) return;
  const anchoPatio = min(2.8, hondo - 1),
    ponPiso = (desdeX, desdeZ, hastaX, hastaZ, material, color, y = 0.04) =>
      taller.poli(
        material,
        [
          [desdeX, y, desdeZ],
          [hastaX, y, desdeZ],
          [hastaX, y, hastaZ],
          [desdeX, y, hastaZ]
        ],
        { col: color }
      );
  ponPiso(-ancho / 2 + 0.4, zCasa, ancho / 2 - 0.4, zCasa - anchoPatio, 'vereda', '#cfc6b4');
  if (hondo < 6) {
    taller.mata(desdeX + 0.8, 0, zFondo + 0.8, 0.7, 1.1, '#4f7040', 8);
    return;
  }
  const tipoDeFondo = lote.k === 'alto' && hondo > 9 ? 4 : i % 4,
    galponX = i % 2 ? hastaX - 1.7 : desdeX + 1.7,
    galponZ = zFondo + 1.6;
  if (tipoDeFondo === 4) {
    pileta(taller, 0, zCasa - anchoPatio - 4.2, min(3.2, anchoLibre - 5), 5.5);
    taller.mata(desdeX + 0.9, 0, zFondo + 0.9, 0.8, 1.3, '#4f7040', 9);
    taller.mata(hastaX - 0.9, 0, zFondo + 0.9, 0.8, 1.2, '#55784a', 9);
    return;
  }
  galponcitoDelFondo(taller, { i, tipoDeFondo, galponX, galponZ });
  parrillaDelFondo(taller, { zFondo, tipoDeFondo, galponX });
  huertaDelFondo(taller, { zFondo, hondo, anchoLibre, anchoPatio, tipoDeFondo, galponX });
  sogaDelFondo(taller, { zFondo, zCasa, anchoPatio, tipoDeFondo, galponX });
  taller.mata(i % 2 ? desdeX + 0.8 : hastaX - 0.8, 0, zCasa - anchoPatio - 1.2, 0.75, 1.2, '#4f7040', 8);
};
// ───── entrada ─────
const CASA = { medio: casaMedia, alto: casaAlta, bajo: casaBaja, campo: casaCampo, country: casaQuinta, villa: casaVilla };
export function edificio(id, lote, opciones = {}) {
  let semilla = opciones.semilla || 0;
  if (!semilla) for (const letra of id) semilla = (semilla * 31 + letra.charCodeAt(0)) | 0;
  const taller = new Taller(opciones.detalle === 0 ? 0 : 1, abs(semilla) + 7);
  taller.id = id;
  taller.oscuras = !!opciones.vacia;
  taller.puerta = [0, (lote.d * METROS) / 2 + 0.2];
  if (lote.t === 'casa' && opciones.lote === 'libre') loteLibre(taller, lote);
  else if (lote.t === 'casa' && opciones.obra !== undefined && opciones.obra < 1) {
    obraCasa(taller, lote, max(0, opciones.obra));
    if (lote.lt && opciones.obra > 0.3) fondoCasa(taller, lote, 1);
  } else if (lote.t === 'casa') {
    (CASA[lote.k] || casaMedia)(taller, lote, opciones);
    if (lote.lt) fondoCasa(taller, lote);
  } else if (TIPO[lote.t]) TIPO[lote.t](taller, lote, opciones);
  return { piezas: taller.salida(), alto: taller.alto, puerta: taller.puerta };
}
