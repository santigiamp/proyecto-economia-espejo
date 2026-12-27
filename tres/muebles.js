/* Economía Espejo en 3D · Los muebles, por dentro.
   Las medidas son las de la planta que arma `Interior`: x a la derecha, y hacia el frente, z para arriba, en metros. Cada pieza se suma a una malla por material.
   Lo que no tiene acá su propio modelo se arma con las mismas cajas con que lo dibuja el plano (`respaldo`), así ningún mueble queda sin ver. */
import * as THREE from 'three';
import { Malla, acota, lin } from './util.js';

const MEDIA_VUELTA = Math.PI,
  seno = Math.sin,
  coseno = Math.cos;
const azarDe = (semilla, otra = 0) => {
  const x = seno(semilla * 127.1 + otra * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const tono = (color, factor) => {
  const base = typeof color === 'string' ? lin(color) : color;
  return [base[0] * factor, base[1] * factor, base[2] * factor];
};
const aColor = color => (typeof color === 'string' ? lin(color) : color || [1, 1, 1]);

const LADOS = [-1, 1];
// caja con los cantos apenas redondeados: el brillo del filo es lo que la hace ver de verdad
// giro: gira sobre el eje vertical, alrededor de su centro
function agregaCajaRedonda(malla, tinte, x, y, z, ancho, fondo, alto, radio, giro) {
  const medio = [ancho / 2, alto / 2, fondo / 2],
    canto = Math.min(radio, medio[0] * 0.9, medio[1] * 0.9, medio[2] * 0.9),
    centro = [x + ancho / 2, z + alto / 2, y + fondo / 2],
    ejeLargo = ancho >= alto && ancho >= fondo ? 0 : alto >= fondo ? 1 : 2,
    corrido = azarDe(x * 3.1 + z, y * 1.7 + alto),
    id = {},
    cosGiro = giro ? coseno(giro) : 1,
    senGiro = giro ? seno(giro) : 0;
  const vertice = (eje, signo, otro) => {
    const punto = [0, 0, 0];
    for (let i = 0; i < 3; i++) punto[i] = (i === eje ? medio[i] : medio[i] - canto) * signo[i];
    const normal = [0, 0, 0];
    normal[eje] = signo[eje];
    const ejeU0 = eje === 0 ? 1 : 0,
      ejeV0 = eje === 2 ? 1 : 2,
      ejeU = ejeLargo === ejeV0 ? ejeV0 : ejeU0,
      ejeV = ejeU === ejeU0 ? ejeV0 : ejeU0;
    return malla.v(
      centro[0] + punto[0] * cosGiro + punto[2] * senGiro,
      centro[1] + punto[1],
      centro[2] - punto[0] * senGiro + punto[2] * cosGiro,
      normal[0] * cosGiro + normal[2] * senGiro,
      normal[1],
      -normal[0] * senGiro + normal[2] * cosGiro,
      punto[ejeU] + corrido * 3,
      punto[ejeV] + corrido * 7,
      tinte
    );
  };
  for (const i of LADOS) for (const j of LADOS) for (const lado of LADOS) id[[i, j, lado]] = [0, 1, 2].map(a => vertice(a, [i, j, lado]));
  cierraLaCaja(malla, id, centro);
}
// las caras, las aristas y las esquinas, mirando siempre hacia afuera
function cierraLaCaja(malla, id, centro) {
  const triangulo = (desde, segundo, hasta, normal) => {
      const puntos = malla.p,
        lee = i => [puntos[i * 3], puntos[i * 3 + 1], puntos[i * 3 + 2]],
        A = lee(desde),
        B = lee(segundo),
        puntoC = lee(hasta),
        ladoUno = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
        ladoDos = [puntoC[0] - A[0], puntoC[1] - A[1], puntoC[2] - A[2]],
        cruz = [
          ladoUno[1] * ladoDos[2] - ladoUno[2] * ladoDos[1],
          ladoUno[2] * ladoDos[0] - ladoUno[0] * ladoDos[2],
          ladoUno[0] * ladoDos[1] - ladoUno[1] * ladoDos[0]
        ],
        afuera = [
          (A[0] + B[0] + puntoC[0]) / 3 - centro[0],
          (A[1] + B[1] + puntoC[1]) / 3 - centro[1],
          (A[2] + B[2] + puntoC[2]) / 3 - centro[2]
        ];
      cruz[0] * afuera[0] + cruz[1] * afuera[1] + cruz[2] * afuera[2] > 0
        ? malla.i.push(desde, segundo, hasta)
        : malla.i.push(desde, hasta, segundo);
    },
    cuadro = (uno, dos, tres, cuatro) => {
      triangulo(uno, dos, tres);
      triangulo(uno, tres, cuatro);
    };
  for (let eje = 0; eje < 3; eje++)
    for (const lado of LADOS) {
      const esquina = (i, j) => {
        const punto = [0, 0, 0];
        punto[eje] = lado;
        punto[(eje + 1) % 3] = i;
        punto[(eje + 2) % 3] = j;
        return id[punto][eje];
      };
      cuadro(esquina(-1, -1), esquina(1, -1), esquina(1, 1), esquina(-1, 1));
    }
  for (let eje = 0; eje < 3; eje++) {
    const ejeA = (eje + 1) % 3,
      ejeB = (eje + 2) % 3;
    for (const ladoA of LADOS)
      for (const ladoB of LADOS) {
        const puntoDeArista = donde => {
          const punto = [0, 0, 0];
          punto[eje] = donde;
          punto[ejeA] = ladoA;
          punto[ejeB] = ladoB;
          return id[punto];
        };
        cuadro(puntoDeArista(-1)[ejeA], puntoDeArista(1)[ejeA], puntoDeArista(1)[ejeB], puntoDeArista(-1)[ejeB]);
      }
  }
  for (const clave in id) triangulo(...id[clave]);
}
// almohadón: bordes bien redondos y la panza inflada
function agregaAlmohadon(malla, tinte, x, y, z, ancho, fondo, alto, radio, panza, pasos) {
  const medio = [ancho / 2, alto / 2, fondo / 2],
    centro = [x + ancho / 2, z + alto / 2, y + fondo / 2],
    borde = Math.min(radio, ...medio.map(v => v * 0.98));
  for (let eje = 0; eje < 3; eje++)
    for (const lado of [-1, 1]) {
      const ejeU = (eje + 1) % 3,
        ejeV = (eje + 2) % 3,
        primero = malla.p.length / 3;
      for (let j = 0; j <= pasos; j++)
        for (let i = 0; i <= pasos; i++) {
          const reparte = parte => seno((parte / pasos - 0.5) * MEDIA_VUELTA) * 0.5 + (parte / pasos - 0.5),
            punto = [0, 0, 0];
          punto[eje] = lado * medio[eje];
          punto[ejeU] = reparte(i) * medio[ejeU];
          punto[ejeV] = reparte(j) * medio[ejeV];
          const nucleo = punto.map((t, l) => acota(t, -(medio[l] - borde), medio[l] - borde)),
            hacia = punto.map((t, l) => t - nucleo[l]),
            largo = Math.hypot(...hacia) || 1,
            final = nucleo.map((t, l2) => t + (hacia[l2] / largo) * borde),
            inflado = (1 - (punto[ejeU] / medio[ejeU]) ** 2) * (1 - (punto[ejeV] / medio[ejeV]) ** 2);
          final[eje] += lado * panza * inflado * Math.min(1, (medio[ejeU] * medio[ejeV]) / (medio[eje] * medio[eje] * 1.5 + 0.001));
          const normal = hacia.map(t => t / largo);
          normal[ejeU] += (punto[ejeU] / medio[ejeU]) * panza * 1.6;
          normal[ejeV] += (punto[ejeV] / medio[ejeV]) * panza * 1.6;
          const largoN = Math.hypot(...normal);
          malla.v(
            centro[0] + final[0],
            centro[1] + final[1],
            centro[2] + final[2],
            normal[0] / largoN,
            normal[1] / largoN,
            normal[2] / largoN,
            final[eje === 0 ? 2 : 0] + x,
            final[eje === 1 ? 2 : 1] + y,
            tinte
          );
        }
      for (let j = 0; j < pasos; j++)
        for (let i = 0; i < pasos; i++) {
          const desde = primero + j * (pasos + 1) + i;
          lado > 0
            ? malla.i.push(desde, desde + 1, desde + pasos + 2, desde, desde + pasos + 2, desde + pasos + 1)
            : malla.i.push(desde, desde + pasos + 2, desde + 1, desde, desde + pasos + 1, desde + pasos + 2);
        }
    }
}
// torneado: el perfil es [radio, alto], de abajo hacia arriba
function agregaTorneado(malla, tinte, x, y, z, perfil, gajos, anchoX, anchoY) {
  const primero = malla.p.length / 3;
  let recorrido = 0;
  perfil.forEach((punto, i) => {
    const previo = perfil[Math.max(0, i - 1)],
      siguiente = perfil[Math.min(perfil.length - 1, i + 1)],
      dRadio = siguiente[0] - previo[0],
      dAlto = siguiente[1] - previo[1],
      largo = Math.hypot(dRadio, dAlto) || 1;
    if (i) recorrido += Math.hypot(punto[0] - perfil[i - 1][0], punto[1] - perfil[i - 1][1]);
    for (let j = 0; j <= gajos; j++) {
      const angulo = (j / gajos) * 2 * MEDIA_VUELTA,
        cosA = coseno(angulo),
        senA = seno(angulo);
      malla.v(
        x + cosA * punto[0] * anchoX,
        z + punto[1],
        y + senA * punto[0] * anchoY,
        (cosA * dAlto) / largo,
        -dRadio / largo,
        (senA * dAlto) / largo,
        (j / gajos) * punto[0] * 6.28,
        recorrido,
        tinte
      );
    }
  });
  for (let i = 0; i < perfil.length - 1; i++)
    for (let j = 0; j < gajos; j++) {
      const desde = primero + i * (gajos + 1) + j;
      malla.i.push(desde, desde + gajos + 1, desde + 1, desde + 1, desde + gajos + 1, desde + gajos + 2);
    }
}

// de las medidas de la planta (z para arriba) a las de la escena (y para arriba)
const aEjes = (x, y, z) => [x, z, y];
// el taller crea la malla recién al sumarle el caño, después de armarlo
function agregaCaño(mallaDe, nombre, puntos, radio, color, gajos, tramos) {
  const geometria = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      puntos.map(p => new THREE.Vector3(p[0], p[2], p[1])),
      false,
      'centripetal'
    ),
    (puntos.length - 1) * tramos,
    radio,
    gajos
  );
  mallaDe(nombre).suma(geometria, new THREE.Matrix4(), aColor(color));
  geometria.dispose();
}
function agregaChapa(malla, puntos, color, texturas) {
  const vertices = puntos.map(p => aEjes(...p));
  for (let i = 1; i < vertices.length - 1; i += 2)
    malla.cara(vertices[0], vertices[i], vertices[i + 1], vertices[Math.min(i + 2, vertices.length - 1)], aColor(color), texturas);
}

export function taller() {
  // las herramientas para armar muebles
  const mallas = {},
    mallaDe = nombre => mallas[nombre] || (mallas[nombre] = new Malla());
  function cajaRedonda(nombre, x, y, z, ancho, fondo, alto, color, radio = 0.006, giro) {
    agregaCajaRedonda(mallaDe(nombre), aColor(color), x, y, z, ancho, fondo, alto, radio, giro);
  }
  function almohadon(nombre, x, y, z, ancho, fondo, alto, color, radio = 0.06, panza = 0.03, pasos = 7) {
    agregaAlmohadon(mallaDe(nombre), aColor(color), x, y, z, ancho, fondo, alto, radio, panza, pasos);
  }
  function torneado(nombre, x, y, z, perfil, color, gajos = 20, anchoX = 1, anchoY = 1) {
    agregaTorneado(mallaDe(nombre), aColor(color), x, y, z, perfil, gajos, anchoX, anchoY);
  }
  const cilindro = (nombre, x, y, desdeZ, hastaZ, radioBase, radioTope, color, gajos = 14) =>
    torneado(
      nombre,
      x,
      y,
      0,
      [
        [0.0001, desdeZ],
        [radioBase * 0.92, desdeZ],
        [radioBase, desdeZ + Math.min(0.004, (hastaZ - desdeZ) * 0.2)],
        [radioTope, hastaZ - Math.min(0.004, (hastaZ - desdeZ) * 0.2)],
        [radioTope * 0.92, hastaZ],
        [0.0001, hastaZ]
      ],
      color,
      gajos
    );
  const palo = (nombre, desde, hasta, radio, color, radioFinal = radio, gajos = 8) =>
    mallaDe(nombre).tubo(aEjes(...desde), aEjes(...hasta), radio, radioFinal, gajos, aColor(color)); // un palo de un punto a otro
  const caño = (nombre, puntos, radio, color, gajos = 7, tramos = 5) => agregaCaño(mallaDe, nombre, puntos, radio, color, gajos, tramos); // caño curvo
  const chapa = (nombre, puntos, color, texturas) => agregaChapa(mallaDe(nombre), puntos, color, texturas); // chapa plana
  const chapaX = (nombre, planoX, y, z, fondo, alto, color) =>
      chapa(
        nombre,
        [
          [planoX, y + fondo, z],
          [planoX, y, z],
          [planoX, y, z + alto],
          [planoX, y + fondo, z + alto]
        ],
        color
      ),
    chapaY = (nombre, planoY, x, z, ancho, alto, color) =>
      chapa(
        nombre,
        [
          [x, planoY, z],
          [x + ancho, planoY, z],
          [x + ancho, planoY, z + alto],
          [x, planoY, z + alto]
        ],
        color
      );
  return {
    J: mallas,
    b: mallaDe,
    bo: cajaRedonda,
    co: almohadon,
    to: torneado,
    ci: cilindro,
    pal: palo,
    ca: caño,
    po: chapa,
    fx: chapaX,
    fy: chapaY
  };
}

const LIBRO = ['#8f3a32', '#35607a', '#b7974c', '#4f6e47', '#cfc6b2', '#69507a', '#24344a', '#a86a3c', '#6d2f3f', '#8a8d86'],
  PRODUCTOS = ['#d9a45b', '#efe7d2', '#c9442f', '#e8c24c', '#5f9a45', '#4f8fc4', '#e0862e', '#f4f6f8', '#8a5aa0', '#b8433a'];
const patas = (taller, x, y, ancho, fondo, alto, color, radio = 0.016, margen = 0.03) => {
  for (const [haciaX, haciaY] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1]
  ])
    taller.pal(
      'mueble',
      [x + margen + haciaX * (ancho - 2 * margen), y + margen + haciaY * (fondo - 2 * margen), alto],
      [x + margen * 0.55 + haciaX * (ancho - 1.1 * margen), y + margen * 0.55 + haciaY * (fondo - 1.1 * margen), 0],
      radio,
      color,
      radio * 0.68
    );
};

function sillaDeOficina(taller, x, y, color) {
  // de oficina
  const centroX = x + 0.21,
    centroY = y + 0.21;
  for (let i = 0; i < 5; i++) {
    const angulo = i * MEDIA_VUELTA * 0.4 + 0.3;
    taller.pal(
      'negro',
      [centroX, centroY, 0.1],
      [centroX + coseno(angulo) * 0.25, centroY + seno(angulo) * 0.25, 0.065],
      0.02,
      '#26292c',
      0.014
    );
    taller.ci('negro', centroX + coseno(angulo) * 0.25, centroY + seno(angulo) * 0.25, 0, 0.055, 0.026, 0.026, '#17191b', 10);
  }
  taller.pal('metal', [centroX, centroY, 0.09], [centroX, centroY, 0.4], 0.024, '#b9bec0');
  taller.co('pano', centroX - 0.23, centroY - 0.22, 0.4, 0.46, 0.44, 0.085, color, 0.035, 0.012);
  taller.pal('negro', [centroX, centroY + 0.18, 0.42], [centroX, centroY + 0.245, 0.62], 0.018, '#26292c');
  taller.co('pano', centroX - 0.21, centroY + 0.205, 0.55, 0.42, 0.075, 0.44, color, 0.035, 0.01);
  for (const lado of [-1, 1]) {
    taller.ca(
      'negro',
      [
        [centroX + lado * 0.2, centroY + 0.05, 0.43],
        [centroX + lado * 0.27, centroY + 0.05, 0.47],
        [centroX + lado * 0.27, centroY + 0.04, 0.62]
      ],
      0.012,
      '#26292c'
    );
    taller.bo('negro', centroX + lado * 0.27 - 0.025, centroY - 0.1, 0.62, 0.05, 0.24, 0.025, '#26292c', 0.01);
  }
}
/* Una silla, con el respaldo hacia +y. Se arma una vez por color y se repite. */
export function silla(taller, x, y, color, tipo = 0) {
  const ancho = 0.4;
  if (tipo === 1) {
    sillaDeOficina(taller, x, y, color);
    return;
  }
  const oscuro = tono(color, 0.82),
    asiento = 0.445;
  for (const lado of [0, 1]) {
    taller.pal(
      'mueble',
      [x + 0.035 + lado * (ancho - 0.07), y + 0.035, asiento - 0.02],
      [x + 0.02 + lado * (ancho - 0.04), y + 0.012, 0],
      0.017,
      oscuro,
      0.012
    );
    taller.ca(
      'mueble',
      [
        [x + 0.02 + lado * (ancho - 0.04), y + ancho - 0.005, 0],
        [x + 0.03 + lado * (ancho - 0.06), y + ancho - 0.04, asiento * 0.55],
        [x + 0.03 + lado * (ancho - 0.06), y + ancho - 0.032, asiento + 0.02],
        [x + 0.035 + lado * (ancho - 0.07), y + ancho + 0.035, 0.9]
      ],
      0.0155,
      oscuro,
      8
    );
    taller.pal(
      'mueble',
      [x + 0.03 + lado * (ancho - 0.06), y + 0.03, 0.2],
      [x + 0.03 + lado * (ancho - 0.06), y + ancho - 0.04, 0.22],
      0.009,
      oscuro
    );
  }
  taller.pal('mueble', [x + 0.03, y + 0.2, 0.21], [x + ancho - 0.03, y + 0.2, 0.21], 0.009, oscuro);
  if (tipo === 2) taller.co('pano', x, y, asiento - 0.035, ancho, ancho, 0.07, color, 0.03, 0.012);
  else taller.bo('mueble', x - 0.005, y - 0.005, asiento - 0.025, ancho + 0.01, ancho + 0.005, 0.028, color, 0.011);
  for (let i = 1; i < 5; i++)
    taller.pal(
      'mueble',
      [x + 0.035 + ((ancho - 0.07) * i) / 5, y + ancho - 0.028, asiento + 0.01],
      [x + 0.04 + ((ancho - 0.08) * i) / 5, y + ancho + 0.025, 0.83],
      0.0075,
      oscuro
    );
  taller.bo('mueble', x + 0.012, y + ancho + 0.012, 0.825, ancho - 0.024, 0.024, 0.1, color, 0.01);
  taller.bo('mueble', x + 0.025, y + ancho - 0.035, asiento - 0.07, ancho - 0.05, 0.02, 0.05, oscuro, 0.005);
}
const cajon = (taller, frente, y, z, fondo, alto, color, tirador = '#c9c2b0', eje = 'x') => {
  if (eje === 'x') {
    taller.bo('mueble', frente - 0.006, y, z, 0.022, fondo, alto, color, 0.005);
    taller.pal(
      'metal',
      [frente + 0.036, y + fondo / 2 - Math.min(0.06, fondo * 0.25), z + alto - 0.06],
      [frente + 0.036, y + fondo / 2 + Math.min(0.06, fondo * 0.25), z + alto - 0.06],
      0.0055,
      tirador
    );
    for (const lado of [-1, 1])
      taller.pal(
        'metal',
        [frente + 0.012, y + fondo / 2 + lado * Math.min(0.05, fondo * 0.2), z + alto - 0.06],
        [frente + 0.036, y + fondo / 2 + lado * Math.min(0.05, fondo * 0.2), z + alto - 0.06],
        0.004,
        tirador
      );
  } else {
    taller.bo('mueble', y, frente - 0.006, z, fondo, 0.022, alto, color, 0.005);
    taller.pal(
      'metal',
      [y + fondo / 2 - Math.min(0.06, fondo * 0.25), frente + 0.036, z + alto - 0.06],
      [y + fondo / 2 + Math.min(0.06, fondo * 0.25), frente + 0.036, z + alto - 0.06],
      0.0055,
      tirador
    );
  }
};
export function monitor(taller, x, y, z, ancho = 0.62, alto = 0.37) {
  taller.bo('negro', x, y, z + 0.1, ancho, 0.025, alto, '#16181a', 0.008);
  taller.bo('negro', x + ancho * 0.25, y + 0.02, z + 0.18, ancho * 0.5, 0.03, alto * 0.55, '#1d2022', 0.012);
  taller.pal('negro', [x + ancho / 2, y + 0.05, z + 0.01], [x + ancho / 2, y + 0.045, z + 0.24], 0.016, '#1d2022');
  taller.bo('negro', x + ancho / 2 - 0.11, y - 0.02, z, 0.22, 0.16, 0.012, '#1d2022', 0.005);
  return { x: x + 0.012, y: y - 0.0015, z: z + 0.118, w: ancho - 0.024, h: alto - 0.032 };
}

/* cada función recibe las herramientas, el mueble y { pan: pantallas que se prenden, lum: suma una pantalla de lámpara, niv } */
function pozoDeBacha(taller, pozo, z) {
  const piso = z - 0.16,
    metal = 'metal',
    gris = '#b4babc';
  taller.po(
    metal,
    [
      [pozo[0], pozo[1], piso],
      [pozo[0] + pozo[2], pozo[1], piso],
      [pozo[0] + pozo[2], pozo[1] + pozo[3], piso],
      [pozo[0], pozo[1] + pozo[3], piso]
    ].reverse(),
    gris
  );
  taller.fx(metal, pozo[0], pozo[1], piso, pozo[3], 0.16, gris);
  taller.fy(metal, pozo[1], pozo[0], piso, pozo[2], 0.16, gris);
  taller.po(
    metal,
    [
      [pozo[0] + pozo[2], pozo[1], piso],
      [pozo[0] + pozo[2], pozo[1] + pozo[3], piso],
      [pozo[0] + pozo[2], pozo[1] + pozo[3], z],
      [pozo[0] + pozo[2], pozo[1], z]
    ],
    gris
  );
  taller.po(
    metal,
    [
      [pozo[0] + pozo[2], pozo[1] + pozo[3], piso],
      [pozo[0], pozo[1] + pozo[3], piso],
      [pozo[0], pozo[1] + pozo[3], z],
      [pozo[0] + pozo[2], pozo[1] + pozo[3], z]
    ],
    gris
  );
  taller.ci(metal, pozo[0] + pozo[2] / 2, pozo[1] + pozo[3] / 2, piso, piso + 0.006, 0.03, 0.03, '#7c8385');
}
function hornallasDeCocina(taller, mueble, z) {
  for (const [hornallaX, hornallaY] of [
    [0.16, 0.16],
    [0.42, 0.16],
    [0.16, 0.45],
    [0.42, 0.45]
  ]) {
    const x = mueble.x + hornallaX,
      y = mueble.y + hornallaY;
    taller.ci('negro', x, y, z - 0.006, z + 0.012, 0.042, 0.036, '#24272a');
    for (let i = 0; i < 4; i++) {
      const angulo = (i * MEDIA_VUELTA) / 2 + MEDIA_VUELTA / 4;
      taller.pal(
        'negro',
        [x + coseno(angulo) * 0.03, y + seno(angulo) * 0.03, z + 0.022],
        [x + coseno(angulo) * 0.11, y + seno(angulo) * 0.11, z + 0.022],
        0.005,
        '#1b1d1f',
        0.005,
        5
      );
      taller.pal(
        'negro',
        [x + coseno(angulo) * 0.105, y + seno(angulo) * 0.105, z - 0.004],
        [x + coseno(angulo) * 0.105, y + seno(angulo) * 0.105, z + 0.022],
        0.005,
        '#1b1d1f',
        0.005,
        5
      );
    }
  }
}
function ollaYSarten(taller, mueble, z) {
  const x = mueble.x + 0.16,
    y = mueble.y + 0.45,
    ollaZ = z + 0.028;
  taller.to(
    'metal',
    x,
    y,
    ollaZ,
    [
      [0.0001, 0],
      [0.098, 0],
      [0.105, 0.008],
      [0.106, 0.135],
      [0.11, 0.142],
      [0.103, 0.146],
      [0.099, 0.138],
      [0.097, 0.1],
      [0.0001, 0.1]
    ],
    '#c3c8ca',
    26
  );
  taller.to(
    'brillo',
    x,
    y,
    ollaZ,
    [
      [0.096, 0.112],
      [0.05, 0.116],
      [0.0001, 0.114]
    ],
    '#a5512b',
    20
  );
  for (const lado of [-1, 1])
    taller.ca(
      'negro',
      [
        [x + lado * 0.104, y - 0.03, ollaZ + 0.105],
        [x + lado * 0.138, y - 0.025, ollaZ + 0.11],
        [x + lado * 0.138, y + 0.025, ollaZ + 0.11],
        [x + lado * 0.104, y + 0.03, ollaZ + 0.105]
      ],
      0.007,
      '#1d2022'
    );
  taller.pal('mueble', [x + 0.02, y + 0.03, ollaZ + 0.1], [x + 0.09, y + 0.1, ollaZ + 0.27], 0.007, '#b98a55');
  const sarten = [mueble.x + 0.42, mueble.y + 0.16, z + 0.028];
  taller.to(
    'negro',
    sarten[0],
    sarten[1],
    sarten[2],
    [
      [0.0001, 0],
      [0.085, 0],
      [0.112, 0.035],
      [0.114, 0.038],
      [0.106, 0.036],
      [0.082, 0.006],
      [0.0001, 0.005]
    ],
    '#232628',
    24
  );
  taller.pal(
    'negro',
    [sarten[0] + 0.09, sarten[1] + 0.04, sarten[2] + 0.035],
    [sarten[0] + 0.24, sarten[1] + 0.1, sarten[2] + 0.06],
    0.01,
    '#1b1d1f'
  );
}
export const MUEBLES = {
  cama(taller, mueble) {
    const madera = mueble.mad,
      desdeY = mueble.y;
    for (const lado of [0, 1])
      taller.bo('mueble', mueble.x + lado * (mueble.w - 0.035), desdeY + 0.04, 0.13, 0.035, mueble.d - 0.08, 0.17, madera, 0.006);
    taller.bo('mueble', mueble.x, desdeY + mueble.d - 0.04, 0.13, mueble.w, 0.035, 0.2, madera, 0.008);
    for (const [haciaX, haciaY] of [
      [0, 0.1],
      [1, 0.1],
      [0, 1],
      [1, 1]
    ])
      taller.bo(
        'mueble',
        mueble.x + 0.012 + haciaX * (mueble.w - 0.07),
        desdeY + 0.02 + haciaY * (mueble.d - 0.09),
        0,
        0.046,
        0.046,
        0.14,
        tono(madera, 0.8),
        0.006
      );
    taller.co('pano', mueble.x + 0.02, desdeY + 0.03, 0.22, mueble.w - 0.04, mueble.d - 0.08, 0.2, '#efece4', 0.055, 0.008, 9);
    const cantidad = mueble.doble ? 2 : 1;
    for (let i = 0; i < cantidad; i++)
      taller.co(
        'pano',
        mueble.x + 0.07 + (i * (mueble.w - 0.1)) / cantidad,
        desdeY + 0.07,
        0.4,
        (mueble.w - 0.14) / cantidad - 0.03,
        0.36,
        0.11,
        '#fbfaf6',
        0.05,
        0.03
      );
  },
  resp(taller, mueble) {
    const madera = mueble.col,
      cantidad = mueble.w > 1.2 ? 2 : 1,
      ancho = mueble.w - 0.1;
    for (const lado of [0, 1])
      taller.bo('mueble', mueble.x + lado * (mueble.w - 0.05), mueble.y, 0, 0.05, 0.05, mueble.h + 0.02, madera, 0.01);
    taller.bo('mueble', mueble.x + 0.04, mueble.y + 0.006, 0.3, mueble.w - 0.08, 0.028, mueble.h - 0.33, tono(madera, 0.92), 0.004);
    taller.bo('mueble', mueble.x + 0.03, mueble.y, mueble.h - 0.07, mueble.w - 0.06, 0.045, 0.07, madera, 0.012);
    for (let i = 0; i < cantidad; i++)
      taller.bo(
        'mueble',
        mueble.x + 0.05 + 0.05 + (i * ancho) / cantidad,
        mueble.y + 0.03,
        0.42,
        ancho / cantidad - 0.1,
        0.016,
        mueble.h - 0.56,
        tono(madera, 1.08),
        0.008
      );
  },
  mesita(taller, mueble, extras) {
    taller.bo('mueble', mueble.x + 0.015, mueble.y, 0.12, mueble.w - 0.03, mueble.d - 0.02, mueble.h - 0.14, mueble.col, 0.006);
    taller.bo('mueble', mueble.x, mueble.y, mueble.h - 0.022, mueble.w, mueble.d, 0.024, mueble.col, 0.008);
    patas(taller, mueble.x, mueble.y, mueble.w, mueble.d, 0.13, tono(mueble.col, 0.8), 0.014);
    for (const z of [0.14, 0.31])
      cajon(taller, mueble.y + mueble.d - 0.02, mueble.x + 0.03, z, mueble.w - 0.06, 0.155, tono(mueble.col, 1.1), '#cbb98a', 'y');
    const x = mueble.x + 0.2,
      y = mueble.y + 0.19,
      tope = mueble.h;
    taller.to(
      'brillo',
      x,
      y,
      tope,
      [
        [0.0001, 0],
        [0.055, 0],
        [0.058, 0.008],
        [0.035, 0.02],
        [0.045, 0.06],
        [0.052, 0.1],
        [0.034, 0.15],
        [0.012, 0.18],
        [0.01, 0.22],
        [0.0001, 0.22]
      ],
      '#c7bda6',
      18
    );
    extras.lum(mueble.r, x, y, tope + 0.19, [
      [0.115, 0],
      [0.078, 0.17]
    ]);
    taller.bo('pano', mueble.x + 0.24, mueble.y + 0.24, tope, 0.11, 0.15, 0.022, '#7a4b41', 0.003, 0.3);
  },
  cuna(taller, mueble) {
    const color = '#efe6d2',
      z = mueble.h;
    for (const [haciaX, haciaY] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ]) {
      taller.bo(
        'mueble',
        mueble.x + haciaX * (mueble.w - 0.04),
        mueble.y + haciaY * (mueble.d - 0.04),
        0,
        0.04,
        0.04,
        z + 0.03,
        color,
        0.008
      );
    }
    for (const lado of [0, 1]) {
      taller.bo('mueble', mueble.x + lado * (mueble.w - 0.025), mueble.y, z - 0.04, 0.025, mueble.d, 0.035, color, 0.008);
      taller.bo('mueble', mueble.x + lado * (mueble.w - 0.025), mueble.y, 0.17, 0.025, mueble.d, 0.035, color, 0.006);
      for (let i = 1; i < 13; i++)
        taller.pal(
          'mueble',
          [mueble.x + 0.012 + lado * (mueble.w - 0.025), mueble.y + (mueble.d * i) / 13, 0.19],
          [mueble.x + 0.012 + lado * (mueble.w - 0.025), mueble.y + (mueble.d * i) / 13, z - 0.03],
          0.007,
          color,
          0.007,
          6
        );
      taller.bo('mueble', mueble.x, mueble.y + lado * (mueble.d - 0.025), 0.17, mueble.w, 0.025, z - 0.1 + (lado ? 0 : 0.12), color, 0.008);
    }
    taller.co('pano', mueble.x + 0.03, mueble.y + 0.03, 0.2, mueble.w - 0.06, mueble.d - 0.06, 0.12, '#f6f3ea', 0.04, 0.006);
    taller.co('pano', mueble.x + 0.13, mueble.y + 0.06, 0.3, mueble.w - 0.26, 0.2, 0.05, '#ffffff', 0.024, 0.01);
    taller.co('pano', mueble.x + 0.035, mueble.y + 0.42, 0.3, mueble.w - 0.07, mueble.d - 0.47, 0.035, '#cfdde2', 0.016, 0.004);
  },
  ropero(taller, mueble) {
    const color = mueble.col,
      frente = mueble.y + mueble.d,
      hojas = mueble.w > 0.8 ? 2 : 1;
    taller.bo('mueble', mueble.x, mueble.y, 0.06, mueble.w, mueble.d - 0.02, mueble.h - 0.1, tono(color, 0.9), 0.006);
    taller.bo('mueble', mueble.x - 0.02, mueble.y, mueble.h - 0.045, mueble.w + 0.04, mueble.d + 0.02, 0.045, color, 0.012);
    taller.bo('mueble', mueble.x + 0.02, mueble.y, 0, mueble.w - 0.04, mueble.d - 0.06, 0.07, tono(color, 0.7), 0.004);
    for (let i = 0; i < hojas; i++) {
      const ancho = mueble.w / hojas - 0.012,
        x = mueble.x + 0.006 + (i * mueble.w) / hojas;
      taller.bo('mueble', x, frente - 0.024, 0.075, ancho, 0.022, mueble.h - 0.135, color, 0.005);
      for (const [z, alto] of [
        [0.15, 0.74],
        [0.98, mueble.h - 1.16]
      ]) {
        taller.bo('mueble', x + 0.07, frente - 0.008, z, ancho - 0.14, 0.012, alto, tono(color, 1.1), 0.006);
      }
      taller.pal(
        'metal',
        [hojas > 1 && !i ? x + ancho - 0.035 : x + 0.035, frente + 0.022, 0.93],
        [hojas > 1 && !i ? x + ancho - 0.035 : x + 0.035, frente + 0.022, 1.11],
        0.007,
        '#cbb98a'
      );
    }
  },
  pileta(taller, mueble) {
    const color = '#cdbfa6',
      centroX = mueble.x + mueble.w / 2,
      centroY = mueble.y + 0.24,
      z = mueble.h;
    taller.bo('mueble', mueble.x + 0.02, mueble.y, 0.1, mueble.w - 0.04, mueble.d - 0.03, z - 0.13, color, 0.006);
    taller.bo('liso', mueble.x + 0.05, mueble.y, 0, mueble.w - 0.1, mueble.d - 0.08, 0.1, '#6d6457', 0.003);
    for (let i = 0; i < 2; i++)
      cajon(
        taller,
        mueble.y + mueble.d - 0.03,
        mueble.x + 0.03 + (i * (mueble.w - 0.05)) / 2,
        0.12,
        (mueble.w - 0.07) / 2,
        z - 0.2,
        tono(color, 1.08),
        '#b9bec0',
        'y'
      );
    taller.bo('brillo', mueble.x - 0.02, mueble.y, z - 0.03, mueble.w + 0.04, mueble.d + 0.02, 0.055, '#f7f7f4', 0.018);
    taller.to(
      'brillo',
      centroX,
      centroY + 0.02,
      z + 0.026,
      [
        [0.215, 0],
        [0.2, 0.012],
        [0.185, 0.004],
        [0.12, -0.018],
        [0.0001, -0.022]
      ],
      '#e9efef',
      26,
      1,
      0.72
    );
    taller.ci('metal', centroX, centroY + 0.02, z + 0.004, z + 0.009, 0.02, 0.02, '#8f9698');
    taller.ca(
      'metal',
      [
        [centroX, mueble.y + 0.05, z + 0.02],
        [centroX, mueble.y + 0.05, z + 0.15],
        [centroX, mueble.y + 0.09, z + 0.185],
        [centroX, mueble.y + 0.165, z + 0.165]
      ],
      0.011,
      '#dfe3e4'
    );
    for (const lado of [-1, 1]) taller.ci('metal', centroX + lado * 0.09, mueble.y + 0.05, z + 0.02, z + 0.065, 0.016, 0.013, '#dfe3e4');
    if (mueble.esp) {
      taller.bo('mueble', mueble.x + 0.0, 0.004, 1.16, mueble.w, 0.022, 0.78, '#8a6142', 0.008);
      taller.fy('espejo', 0.0275, mueble.x + 0.045, 1.205, mueble.w - 0.09, 0.69, '#e8eef0');
    }
    taller.ci('brillo', mueble.x + 0.07, mueble.y + 0.1, z + 0.026, z + 0.12, 0.032, 0.034, '#8fb3b8');
    taller.pal('liso', [mueble.x + 0.065, mueble.y + 0.1, z + 0.06], [mueble.x + 0.04, mueble.y + 0.09, z + 0.22], 0.005, '#d2574a');
    taller.pal('liso', [mueble.x + 0.075, mueble.y + 0.1, z + 0.06], [mueble.x + 0.1, mueble.y + 0.11, z + 0.22], 0.005, '#3f7fb5');
  },
  inodoro(taller, mueble) {
    const centroX = mueble.x + mueble.w / 2,
      y = mueble.y,
      color = '#f6f6f3';
    taller.bo('brillo', mueble.x + 0.015, y, 0.4, mueble.w - 0.03, 0.17, 0.36, color, 0.03);
    taller.bo('brillo', mueble.x + 0.005, y - 0.002, 0.755, mueble.w - 0.01, 0.185, 0.03, color, 0.012);
    taller.ci('metal', centroX, y + 0.09, 0.78, 0.795, 0.022, 0.022, '#cfd4d5');
    taller.to(
      'brillo',
      centroX,
      y + 0.36,
      0,
      [
        [0.0001, 0],
        [0.115, 0],
        [0.112, 0.03],
        [0.095, 0.12],
        [0.11, 0.22],
        [0.165, 0.33],
        [0.182, 0.385],
        [0.18, 0.4],
        [0.0001, 0.4]
      ],
      color,
      26,
      1,
      1.32
    );
    taller.to(
      'liso',
      centroX,
      y + 0.37,
      0.4,
      [
        [0.12, 0.002],
        [0.125, 0.018],
        [0.155, 0.026],
        [0.185, 0.018],
        [0.188, 0.002]
      ],
      '#fbfbf9',
      26,
      1,
      1.28
    );
    taller.to(
      'brillo',
      centroX,
      y + 0.37,
      0.4,
      [
        [0.122, 0.006],
        [0.05, 0.004],
        [0.0001, 0.003]
      ],
      '#aebfc4',
      20,
      1,
      1.28
    );
    taller.co('liso', centroX - 0.175, y + 0.155, 0.42, 0.35, 0.045, 0.4, '#fbfbf9', 0.02, 0.004);
  },
  ducha(taller, mueble) {
    const color = '#f1f3f2',
      z = 1.98;
    taller.bo('brillo', mueble.x, mueble.y, 0, mueble.w, mueble.d, 0.055, color, 0.015);
    taller.bo('brillo', mueble.x + 0.05, mueble.y + 0.05, 0.05, mueble.w - 0.1, mueble.d - 0.1, 0.008, '#dfe5e5', 0.003);
    taller.ci('metal', mueble.x + 0.2, mueble.y + 0.2, 0.056, 0.062, 0.035, 0.035, '#aab0b2');
    taller.pal('metal', [mueble.x + 0.03, mueble.y + 0.48, 0.95], [mueble.x + 0.03, mueble.y + 0.48, z], 0.01, '#dfe3e4');
    taller.ca(
      'metal',
      [
        [mueble.x + 0.03, mueble.y + 0.48, z - 0.01],
        [mueble.x + 0.06, mueble.y + 0.48, z + 0.06],
        [mueble.x + 0.28, mueble.y + 0.48, z + 0.06],
        [mueble.x + 0.3, mueble.y + 0.48, z + 0.02]
      ],
      0.01,
      '#dfe3e4'
    );
    taller.to(
      'metal',
      mueble.x + 0.3,
      mueble.y + 0.48,
      z - 0.015,
      [
        [0.0001, 0],
        [0.075, 0],
        [0.078, 0.008],
        [0.02, 0.03],
        [0.0001, 0.036]
      ],
      '#dfe3e4'
    );
    for (const lado of [-1, 1])
      taller.pal(
        'metal',
        [mueble.x + 0.02, mueble.y + 0.48 + lado * 0.09, 1.02],
        [mueble.x + 0.075, mueble.y + 0.48 + lado * 0.09, 1.02],
        0.02,
        '#dfe3e4',
        0.016
      );
    if (!mueble.vid) return;
    for (const [desdeX, desdeY, ancho, fondo] of [
      [mueble.x, mueble.y + mueble.d - 0.012, mueble.w, 0.008],
      [mueble.x + mueble.w - 0.012, mueble.y, 0.008, mueble.d * 0.45]
    ]) {
      taller.bo('vidrio', desdeX, desdeY, 0.06, ancho, fondo, mueble.h - 0.06, '#cfe6ea', 0.002);
      taller.bo('metal', desdeX, desdeY - 0.004, mueble.h - 0.01, ancho + 0.004, fondo + 0.008, 0.02, '#d5dadb', 0.003);
      taller.bo('metal', desdeX, desdeY - 0.004, 0.055, ancho + 0.004, fondo + 0.008, 0.015, '#d5dadb', 0.003);
    }
    taller.pal(
      'metal',
      [mueble.x + mueble.w - 0.008, mueble.y + mueble.d - 0.008, 0.055],
      [mueble.x + mueble.w - 0.008, mueble.y + mueble.d - 0.008, mueble.h],
      0.011,
      '#d5dadb'
    );
  },
  heladera(taller, mueble) {
    const color = mueble.col,
      frente = mueble.x + mueble.w - 0.05,
      material = /^#c4/.test(color) ? 'metal' : 'brillo',
      tintePuerta = material === 'metal' ? '#a9aeb0' : color;
    taller.bo('liso', mueble.x, mueble.y, 0.03, mueble.w - 0.06, mueble.d, mueble.h - 0.03, tono(color, 0.92), 0.015);
    for (const [z, alto] of [
      [0.05, 1.07],
      [1.135, mueble.h - 1.14]
    ])
      taller.bo(material, frente - 0.008, mueble.y + 0.002, z, 0.055, mueble.d - 0.004, alto, tintePuerta, 0.02);
    for (const [z, alto] of [
      [0.72, 0.34],
      [1.18, 0.28]
    ]) {
      taller.ca(
        'metal',
        [
          [frente + 0.045, mueble.y + 0.07, z],
          [frente + 0.078, mueble.y + 0.07, z + 0.02],
          [frente + 0.078, mueble.y + 0.07, z + alto - 0.02],
          [frente + 0.045, mueble.y + 0.07, z + alto]
        ],
        0.009,
        '#c8cdcf'
      );
    }
    taller.bo('negro', mueble.x + 0.02, mueble.y + 0.03, 0, mueble.w - 0.08, mueble.d - 0.06, 0.04, '#25282a', 0.004);
    const caraX = frente + 0.0485;
    taller.bo('papel', caraX, mueble.y + 0.33, 1.36, 0.002, 0.13, 0.17, '#f3ead0', 0.001);
    taller.bo('liso', caraX, mueble.y + 0.385, 1.51, 0.008, 0.022, 0.022, '#c94b3a', 0.004);
    taller.bo('papel', caraX, mueble.y + 0.5, 1.25, 0.002, 0.11, 0.12, '#a9cbdc', 0.001);
    taller.bo('liso', caraX, mueble.y + 0.545, 1.352, 0.008, 0.022, 0.022, '#e2b13c', 0.004);
  },
  bacha(taller, mueble) {
    const madera = mueble.mad,
      z = mueble.h,
      frente = mueble.x + mueble.w,
      medio = mueble.d / 2,
      mesada = tono(mueble.col, 1);
    taller.bo('mueble', mueble.x, mueble.y, 0.09, mueble.w - 0.035, mueble.d, z - 0.13, tono(madera, 0.85), 0.003);
    taller.bo('liso', mueble.x, mueble.y, 0, mueble.w - 0.09, mueble.d, 0.09, '#3a342e', 0.003);
    for (let i = 0; i < 2; i++) cajon(taller, frente - 0.035, mueble.y + 0.006 + i * medio, 0.1, medio - 0.012, z - 0.15, madera);
    const pozo = [mueble.x + 0.1, mueble.y + 0.2, 0.38, 0.5],
      tapaZ = z - 0.035;
    taller.bo('piedra', mueble.x, mueble.y, tapaZ, pozo[0] - mueble.x, mueble.d, 0.036, mesada, 0.003);
    taller.bo('piedra', pozo[0] + pozo[2], mueble.y, tapaZ, frente + 0.012 - pozo[0] - pozo[2], mueble.d, 0.036, mesada, 0.006);
    taller.bo('piedra', pozo[0], mueble.y, tapaZ, pozo[2], pozo[1] - mueble.y, 0.036, mesada, 0.002);
    taller.bo('piedra', pozo[0], pozo[1] + pozo[3], tapaZ, pozo[2], mueble.y + mueble.d - pozo[1] - pozo[3], 0.036, mesada, 0.002);
    pozoDeBacha(taller, pozo, z);
    const grifoY = mueble.y + 0.45,
      metal = 'metal';
    taller.ca(
      metal,
      [
        [mueble.x + 0.05, grifoY, z],
        [mueble.x + 0.05, grifoY, z + 0.22],
        [mueble.x + 0.11, grifoY, z + 0.3],
        [mueble.x + 0.21, grifoY, z + 0.28],
        [mueble.x + 0.23, grifoY, z + 0.21]
      ],
      0.012,
      '#dfe3e4'
    );
    taller.pal(metal, [mueble.x + 0.05, grifoY + 0.08, z], [mueble.x + 0.05, grifoY + 0.08, z + 0.05], 0.014, '#dfe3e4');
    taller.pal(metal, [mueble.x + 0.05, grifoY + 0.08, z + 0.05], [mueble.x + 0.1, grifoY + 0.08, z + 0.07], 0.006, '#dfe3e4');
    taller.bo('pano', mueble.x + 0.52, mueble.y + 0.78, z, 0.07, 0.1, 0.026, '#d9b53f', 0.008);
    taller.ci('brillo', mueble.x + 0.06, mueble.y + 0.09, z, z + 0.17, 0.03, 0.026, '#7fae6a');
    taller.ci('liso', mueble.x + 0.06, mueble.y + 0.09, z + 0.17, z + 0.21, 0.01, 0.008, '#f1efe8');
    taller.pal('pano', [frente + 0.004, mueble.y + 0.25, z - 0.11], [frente + 0.004, mueble.y + 0.25, z - 0.11], 0.001, '#ffffff');
    taller.co('pano', frente - 0.002, mueble.y + 0.56, z - 0.46, 0.014, 0.26, 0.34, '#b9674f', 0.006, 0.004, 4);
  },
  horno(taller, mueble) {
    const color = mueble.col,
      frente = mueble.x + mueble.w,
      z = mueble.h,
      material = /^#5d/.test(color) ? 'metal' : 'brillo',
      tintePuerta = material === 'metal' ? '#9aa1a4' : color;
    taller.bo('liso', mueble.x, mueble.y + 0.004, 0.05, mueble.w - 0.03, mueble.d - 0.008, z - 0.09, tono(color, 0.85), 0.004);
    taller.bo(material, frente - 0.038, mueble.y + 0.006, 0.13, 0.04, mueble.d - 0.012, 0.55, tintePuerta, 0.01);
    taller.bo('negro', frente - 0.001, mueble.y + 0.07, 0.22, 0.006, mueble.d - 0.14, 0.33, '#15181a', 0.003);
    taller.pal('metal', [frente + 0.04, mueble.y + 0.07, 0.625], [frente + 0.04, mueble.y + mueble.d - 0.07, 0.625], 0.01, '#c8cdcf');
    for (const lado of [0.09, mueble.d - 0.09])
      taller.pal('metal', [frente, mueble.y + lado, 0.625], [frente + 0.04, mueble.y + lado, 0.625], 0.006, '#c8cdcf');
    taller.bo(material, frente - 0.038, mueble.y + 0.006, 0.7, 0.036, mueble.d - 0.012, 0.13, tintePuerta, 0.006);
    for (let i = 0; i < 5; i++) {
      taller.pal(
        'negro',
        [frente - 0.004, mueble.y + 0.09 + (i * (mueble.d - 0.18)) / 4, 0.765],
        [frente + 0.024, mueble.y + 0.09 + (i * (mueble.d - 0.18)) / 4, 0.765],
        0.018,
        '#1d2022',
        0.015,
        12
      );
    }
    taller.bo('liso', mueble.x + 0.03, mueble.y + 0.02, 0, mueble.w - 0.1, mueble.d - 0.04, 0.05, '#2b2d2f', 0.003);
    taller.bo('metal', mueble.x, mueble.y, z - 0.045, mueble.w, mueble.d, 0.04, '#a4abad', 0.008);
    hornallasDeCocina(taller, mueble, z);
    ollaYSarten(taller, mueble, z);
  },
  garrafa(taller, mueble) {
    const x = mueble.x + 0.16,
      y = mueble.y + 0.16;
    taller.to(
      'liso',
      x,
      y,
      0,
      [
        [0.0001, 0.01],
        [0.13, 0.01],
        [0.135, 0],
        [0.14, 0.02],
        [0.152, 0.06],
        [0.155, 0.12],
        [0.155, 0.4],
        [0.135, 0.48],
        [0.07, 0.53],
        [0.03, 0.545],
        [0.0001, 0.545]
      ],
      '#d9a827',
      24
    );
    taller.to(
      'liso',
      x,
      y,
      0.535,
      [
        [0.075, 0],
        [0.075, 0.1],
        [0.07, 0.1],
        [0.07, 0]
      ],
      '#c2951f',
      20
    );
    taller.ci('metal', x, y, 0.54, 0.62, 0.018, 0.014, '#b28d3c');
    taller.ca(
      'liso',
      [
        [x, y, 0.61],
        [x - 0.1, y - 0.02, 0.66],
        [x - 0.16, y - 0.12, 0.52],
        [x - 0.19, y - 0.2, 0.4]
      ],
      0.009,
      '#c4622d'
    );
  },
  alacena(taller, mueble) {
    const color = mueble.col,
      x = mueble.x,
      y = mueble.y;
    for (const lado of [0, 1]) taller.bo('mueble', x, y + lado * (mueble.d - 0.03), 0, mueble.w, 0.03, mueble.h, color, 0.005);
    taller.bo('mueble', x, y + 0.02, 0.03, 0.014, mueble.d - 0.04, mueble.h - 0.04, tono(color, 0.78), 0.002);
    for (let estante = 0; estante <= 5; estante++)
      taller.bo(
        'mueble',
        x + 0.004,
        y + 0.02,
        estante === 5 ? mueble.h - 0.02 : 0.035 + estante * 0.335,
        mueble.w - 0.006,
        mueble.d - 0.04,
        0.024,
        estante === 5 ? color : tono(color, 1.05),
        0.004
      );
    taller.bo('mueble', x - 0.005, y - 0.012, mueble.h, mueble.w + 0.02, mueble.d + 0.024, 0.028, color, 0.01);
  },
  asiento(taller, mueble) {
    const color = mueble.col,
      cantidad = Math.max(1, Math.floor(mueble.w / 0.62));
    taller.co('pano', mueble.x - 0.01, mueble.y + 0.02, 0.09, mueble.w + 0.02, mueble.d - 0.14, 0.2, tono(color, 0.82), 0.03, 0.002, 5);
    for (let i = 0; i < cantidad; i++)
      taller.co(
        'pano',
        mueble.x + (mueble.w * i) / cantidad + 0.004,
        mueble.y + 0.16,
        0.27,
        mueble.w / cantidad - 0.008,
        mueble.d - 0.25,
        0.165,
        color,
        0.055,
        0.022,
        9
      );
    for (const [haciaX, haciaY] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ])
      taller.pal(
        'mueble',
        [mueble.x + 0.02 + haciaX * (mueble.w - 0.04), mueble.y + 0.08 + haciaY * (mueble.d - 0.26), 0.11],
        [mueble.x - 0.01 + haciaX * (mueble.w + 0.02), mueble.y + 0.06 + haciaY * (mueble.d - 0.22), 0],
        0.02,
        '#5b3f2b',
        0.013
      );
  },
  respaldo(taller, mueble) {
    const color = mueble.col,
      cantidad = Math.max(1, Math.floor(mueble.w / 0.62));
    taller.co('pano', mueble.x - 0.01, mueble.y, 0.12, mueble.w + 0.02, 0.17, mueble.h - 0.16, tono(color, 0.88), 0.05, 0.004, 6);
    for (let i = 0; i < cantidad; i++)
      taller.co(
        'pano',
        mueble.x + (mueble.w * i) / cantidad + 0.006,
        mueble.y + 0.1,
        0.42,
        mueble.w / cantidad - 0.012,
        0.19,
        0.44,
        tono(color, 1.03),
        0.075,
        0.035,
        9
      );
    if (mueble.w > 1)
      taller.co(
        'pano',
        mueble.x + 0.03,
        mueble.y + 0.24,
        0.45,
        0.36,
        0.14,
        0.34,
        tono(color, 1).map((v, i) => [0.42, 0.16, 0.1][i] * 0.6 + v * 0.4),
        0.06,
        0.03,
        7
      );
  },
  brazo(taller, mueble) {
    taller.co('pano', mueble.x, mueble.y + 0.01, 0.1, mueble.w, mueble.d - 0.08, mueble.h - 0.1, tono(mueble.col, 0.95), 0.065, 0.006, 7);
  },
  mesatv(taller, mueble) {
    const color = mueble.col,
      frente = mueble.x + mueble.w,
      medio = mueble.d / 2;
    taller.bo('mueble', mueble.x, mueble.y, mueble.h - 0.03, mueble.w + 0.01, mueble.d, 0.03, color, 0.008);
    taller.bo(
      'mueble',
      mueble.x + 0.005,
      mueble.y + 0.01,
      0.12,
      mueble.w - 0.03,
      mueble.d - 0.02,
      mueble.h - 0.15,
      tono(color, 0.85),
      0.004
    );
    for (let i = 0; i < 2; i++)
      cajon(taller, frente - 0.02, mueble.y + 0.015 + i * (medio - 0.005), 0.13, medio - 0.025, mueble.h - 0.17, tono(color, 1.08));
    patas(taller, mueble.x, mueble.y, mueble.w, mueble.d, 0.13, tono(color, 0.7), 0.017, 0.05);
    taller.bo('negro', mueble.x + 0.22, mueble.y + 0.06, mueble.h, 0.12, 0.2, 0.035, '#1b1e20', 0.006);
  },
  parlante(taller, mueble) {
    taller.bo('negro', mueble.x, mueble.y, 0, mueble.w, mueble.d, mueble.h, '#24282b', 0.014);
    const frente = mueble.x + mueble.w;
    for (const [z, radio] of [
      [0.17, 0.085],
      [0.37, 0.055]
    ]) {
      taller.pal(
        'liso',
        [frente - 0.002, mueble.y + mueble.d / 2, z],
        [frente + 0.008, mueble.y + mueble.d / 2, z],
        radio,
        '#4a5054',
        radio,
        22
      );
      taller.pal(
        'negro',
        [frente + 0.006, mueble.y + mueble.d / 2, z],
        [frente + 0.013, mueble.y + mueble.d / 2, z],
        radio * 0.45,
        '#15181a',
        radio * 0.3,
        18
      );
    }
    taller.bo('metal', frente - 0.004, mueble.y + 0.05, 0.455, 0.01, mueble.d - 0.1, 0.022, '#9fa8ab', 0.003);
  },
  tele(taller, mueble, extras) {
    taller.bo('negro', mueble.x + 0.012, mueble.y, mueble.z + 0.015, 0.035, mueble.d, mueble.h, '#101214', 0.008);
    taller.bo('negro', mueble.x - 0.02, mueble.y + 0.2, mueble.z + 0.15, 0.04, mueble.d - 0.4, 0.3, '#17191b', 0.012);
    for (const lado of [0.18, mueble.d - 0.18])
      taller.bo('negro', mueble.x - 0.05, mueble.y + lado - 0.012, 0.45, 0.18, 0.024, 0.075, '#17191b', 0.006);
    extras.tele({ x: mueble.x + 0.0485, y: mueble.y + 0.012, z: mueble.z + 0.03, d: mueble.d - 0.024, h: mueble.h - 0.03 });
  },
  alfombra(taller, mueble) {
    const color = mueble.col;
    taller.bo('pelo', mueble.x, mueble.y, 0.001, mueble.w, mueble.d, 0.013, tono(color, 0.75), 0.005);
    taller.bo('pelo', mueble.x + 0.07, mueble.y + 0.07, 0.004, mueble.w - 0.14, mueble.d - 0.14, 0.0125, tono(color, 1.12), 0.003);
    taller.bo('pelo', mueble.x + 0.13, mueble.y + 0.13, 0.006, mueble.w - 0.26, mueble.d - 0.26, 0.012, tono(color, 0.86), 0.003);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++)
        if ((i + j) % 2)
          taller.bo(
            'pelo',
            mueble.x + 0.22 + (i * (mueble.w - 0.44)) / 5,
            mueble.y + 0.2 + (j * (mueble.d - 0.4)) / 4,
            0.008,
            (mueble.w - 0.5) / 5,
            (mueble.d - 0.46) / 4,
            0.0112,
            tono(color, 1.15),
            0.002
          );
    for (const lado of [0, 1])
      for (let i = 0; i < 26; i++)
        taller.bo(
          'pelo',
          mueble.x + (lado ? mueble.w : -0.035),
          mueble.y + 0.012 + (i * (mueble.d - 0.02)) / 26,
          0.001,
          0.036,
          0.012,
          0.006,
          '#d8d0bd',
          0.002
        );
  },
  mesa(taller, mueble) {
    const color = mueble.col;
    taller.bo('mueble', mueble.x - 0.01, mueble.y - 0.01, mueble.z + 0.012, mueble.w + 0.02, mueble.d + 0.02, 0.036, color, 0.011);
    for (const lado of [0, 1]) {
      taller.bo(
        'mueble',
        mueble.x + 0.08,
        mueble.y + 0.07 + lado * (mueble.d - 0.16),
        mueble.z - 0.075,
        mueble.w - 0.16,
        0.02,
        0.09,
        tono(color, 0.88),
        0.004
      );
      taller.bo(
        'mueble',
        mueble.x + 0.07 + lado * (mueble.w - 0.16),
        mueble.y + 0.08,
        mueble.z - 0.075,
        0.02,
        mueble.d - 0.16,
        0.09,
        tono(color, 0.88),
        0.004
      );
    }
  },
  pata(taller, mueble) {
    const color = tono(mueble.col, 0.9),
      x = mueble.x + 0.03,
      y = mueble.y + 0.03;
    taller.b('mueble').tubo([x, mueble.h + 0.01, y], [x, 0, y], 0.042, 0.026, 4, aColor(color));
  },
  escri(taller, mueble, extras) {
    const color = mueble.col,
      z = mueble.h;
    taller.bo('mueble', mueble.x - 0.01, mueble.y - 0.01, z - 0.032, mueble.w + 0.02, mueble.d + 0.02, 0.034, color, 0.009);
    taller.bo('mueble', mueble.x, mueble.y + 0.03, 0, 0.028, mueble.d - 0.05, z - 0.03, tono(color, 0.88), 0.004);
    taller.bo('mueble', mueble.x + mueble.w - 0.36, mueble.y + 0.05, 0.05, 0.345, mueble.d - 0.08, z - 0.08, tono(color, 0.88), 0.004);
    for (let i = 0; i < 3; i++) {
      taller.bo('mueble', mueble.x + mueble.w - 0.35, mueble.y + 0.038, 0.065 + i * 0.205, 0.325, 0.018, 0.195, tono(color, 1.07), 0.005);
      taller.pal(
        'metal',
        [mueble.x + mueble.w - 0.23, mueble.y + 0.024, 0.19 + i * 0.205],
        [mueble.x + mueble.w - 0.15, mueble.y + 0.024, 0.19 + i * 0.205],
        0.005,
        '#c9c2b0'
      );
    }
    taller.bo('mueble', mueble.x + 0.02, mueble.y + mueble.d - 0.06, 0.3, mueble.w - 0.38, 0.018, 0.4, tono(color, 0.85), 0.003);
    if (mueble.libre) {
      for (let i = 0; i < 4; i++)
        taller.bo(
          'papel',
          mueble.x + 0.2 + azarDe(i, 3) * 0.02,
          mueble.y + 0.14,
          z + 0.002 + i * 0.02,
          0.24,
          0.17,
          0.019,
          LIBRO[(i * 3) % 10],
          0.002,
          (azarDe(i) - 0.5) * 0.2
        );
      taller.bo('papel', mueble.x + 0.62, mueble.y + 0.14, z + 0.002, 0.21, 0.29, 0.004, '#fbf9f1', 0.001, 0.15);
      return;
    }
    extras.pan(mueble, monitor(taller, mueble.x + 0.28, mueble.y + 0.33, z));
    taller.bo('liso', mueble.x + 0.36, mueble.y + 0.08, z + 0.002, 0.42, 0.13, 0.014, '#26292c', 0.005);
    for (let fila = 0; fila < 4; fila++)
      taller.bo('liso', mueble.x + 0.372, mueble.y + 0.09 + fila * 0.029, z + 0.013, 0.396, 0.022, 0.007, '#3a3e42', 0.003);
    taller.co('liso', mueble.x + 0.84, mueble.y + 0.1, z + 0.002, 0.055, 0.095, 0.03, '#26292c', 0.014, 0.004, 5);
    taller.to(
      'brillo',
      mueble.x + 0.16,
      mueble.y + 0.2,
      z + 0.002,
      [
        [0.0001, 0],
        [0.034, 0],
        [0.038, 0.01],
        [0.038, 0.085],
        [0.034, 0.085],
        [0.034, 0.02],
        [0.0001, 0.02]
      ],
      PRODUCTOS[Math.floor(mueble.x * 3 + mueble.y * 5) % 10],
      16
    );
    taller.bo(
      'papel',
      mueble.x + 0.93,
      mueble.y + 0.18,
      z + 0.002,
      0.21,
      0.28,
      0.006 + azarDe(mueble.x, mueble.y) * 0.03,
      '#f7f4ea',
      0.001,
      -0.12
    );
  },
  planta(taller, mueble) {
    const x = mueble.x + mueble.w / 2,
      y = mueble.y + mueble.d / 2,
      radio = Math.min(0.17, mueble.w * 0.44),
      z = 0.3;
    taller.to(
      'liso',
      x,
      y,
      0,
      [
        [0.0001, 0],
        [radio * 0.7, 0],
        [radio * 0.74, 0.02],
        [radio * 0.96, z - 0.05],
        [radio * 1.06, z - 0.05],
        [radio * 1.08, z],
        [radio * 0.95, z],
        [radio * 0.93, z - 0.04],
        [0.0001, z - 0.035]
      ],
      mueble.col,
      24
    );
    taller.to(
      'pelo',
      x,
      y,
      z - 0.04,
      [
        [radio * 0.94, 0],
        [radio * 0.5, 0.012],
        [0.0001, 0.016]
      ],
      '#3a2a1d',
      14
    );
    const malla = taller.b('hoja');
    for (let i = 0; i < 17; i++) {
      const angulo = i * 2.4 + azarDe(i, x) * 0.6,
        largo = 0.42 + azarDe(i, 3) * 0.42,
        curva = 0.35 + azarDe(i, 5) * 0.75,
        color = lin(['#3c6b35', '#4d8242', '#2f5a2f', '#5d9150'][i % 4]),
        nervio = [];
      const TRAMOS = 7;
      for (let j = 0; j <= TRAMOS; j++) {
        const parte = j / TRAMOS,
          alcance = largo * (seno(curva * parte) / curva) * 1.0 + 0.02,
          altura = z - 0.03 + largo * 1.25 * parte - largo * curva * 0.62 * parte * parte,
          ancho = 0.052 * seno(MEDIA_VUELTA * Math.min(1, parte * 0.94 + 0.06)) ** 0.7 * (1 + azarDe(i, 8) * 0.4);
        nervio.push([x + coseno(angulo) * alcance, y + seno(angulo) * alcance, altura, ancho]);
      }
      const costadoX = -seno(angulo),
        costadoY = coseno(angulo);
      for (let j = 0; j < TRAMOS; j++) {
        const desde = nervio[j],
          hasta = nervio[j + 1];
        for (const lado of [-1, 1]) {
          const borde = (punto, cuanto, sube) => [
              punto[0] + costadoX * punto[3] * cuanto * lado,
              punto[2] + sube * punto[3],
              punto[1] + costadoY * punto[3] * cuanto * lado
            ],
            A = [borde(desde, 0, 0), borde(desde, 1, 0.35), borde(hasta, 1, 0.35), borde(hasta, 0, 0)],
            tinte = color.map(v => v * (lado > 0 ? 1.08 : 0.92) * (0.75 + (0.35 * j) / TRAMOS));
          malla.cara(...A, tinte);
        }
      }
    }
  },
  biblio(taller, mueble) {
    const color = mueble.col,
      frente = mueble.x + mueble.w;
    for (const lado of [0, 1])
      taller.bo('mueble', mueble.x, mueble.y + lado * (mueble.d - 0.028), 0, mueble.w, 0.028, mueble.h, color, 0.005);
    taller.bo('mueble', mueble.x, mueble.y + 0.02, 0.02, 0.012, mueble.d - 0.04, mueble.h - 0.03, tono(color, 0.7), 0.002);
    const pisos = Math.round((mueble.h - 0.1) / 0.345);
    for (let piso = 0; piso <= pisos; piso++)
      taller.bo(
        'mueble',
        mueble.x + 0.003,
        mueble.y + 0.02,
        0.05 + (piso * (mueble.h - 0.08)) / pisos,
        mueble.w - 0.005,
        mueble.d - 0.04,
        0.024,
        color,
        0.004
      );
    for (let piso = 0; piso < pisos; piso++) {
      const z = 0.075 + (piso * (mueble.h - 0.08)) / pisos;
      let y = mueble.y + 0.034,
        i = 0;
      while (y < mueble.y + mueble.d - 0.08) {
        const grosor = 0.02 + azarDe(i, piso + mueble.x) * 0.024,
          alto = 0.19 + azarDe(i, piso + 5) * 0.085,
          fondo = 0.15 + azarDe(i, piso + 9) * 0.05;
        if (azarDe(i, piso + 21) > 0.93 && y < mueble.y + mueble.d - 0.26) {
          taller.to(
            'brillo',
            frente - 0.13,
            y + 0.07,
            z,
            [
              [0.0001, 0],
              [0.035, 0],
              [0.058, 0.05],
              [0.04, 0.11],
              [0.028, 0.14],
              [0.0001, 0.14]
            ],
            PRODUCTOS[(i + piso) % 10],
            14
          );
          y += 0.15;
          i++;
          continue;
        }
        taller.bo(
          'papel',
          frente - 0.05 - fondo + azarDe(i, piso) * 0.02,
          y,
          z,
          fondo,
          grosor - 0.001,
          alto,
          LIBRO[(i * 5 + piso * 3 + Math.floor(azarDe(i, piso) * 4)) % 10],
          0.0025
        );
        if (grosor > 0.03)
          taller.bo(
            'papel',
            frente - 0.05 + azarDe(i, piso) * 0.02 - 0.0005,
            y + 0.004,
            z + alto * 0.62,
            0.0012,
            grosor - 0.009,
            alto * 0.16,
            '#e6d9b2',
            0.0003
          );
        y += grosor;
        i++;
      }
    }
  }
};
function frutas(taller, i, x, y, z, colorBase) {
  for (let unidad = 0; unidad < 4; unidad++)
    taller.to(
      i === 6 || i === 8 ? 'brillo' : 'liso',
      x + ((unidad % 2) - 0.5) * 0.07 + (unidad === 3 ? 0.01 : 0),
      y + ((unidad >> 1) - 0.5) * 0.065,
      z,
      [
        [0.0001, 0],
        [0.02, 0.003],
        [0.034, 0.02],
        [0.037, 0.035],
        [0.03, 0.055],
        [0.012, 0.066],
        [0.0001, 0.066]
      ],
      colorBase,
      12
    );
}
function lechuga(taller, x, y, z) {
  taller.to(
    'hoja',
    x,
    y,
    z,
    [
      [0.0001, 0],
      [0.05, 0.01],
      [0.07, 0.045],
      [0.075, 0.08],
      [0.05, 0.105],
      [0.02, 0.11],
      [0.0001, 0.1]
    ],
    '#6f9f49',
    11
  );
}
function botellaDeAceite(taller, x, y, z) {
  taller.to(
    'brillo',
    x,
    y,
    z,
    [
      [0.0001, 0],
      [0.034, 0],
      [0.037, 0.01],
      [0.037, 0.13],
      [0.03, 0.165],
      [0.013, 0.19],
      [0.013, 0.215],
      [0.0001, 0.215]
    ],
    '#d9a93a',
    14
  );
  taller.ci('liso', x, y, z + 0.21, z + 0.232, 0.016, 0.016, '#c23b2c');
  taller.ci('papel', x, y, z + 0.045, z + 0.11, 0.0376, 0.0376, '#f3ead0');
}
export function bien(taller, i, x, y, z, colorBase, suerte = 0.5) {
  // una unidad de cada cosa, con su forma; el frente mira hacia +x
  const B = (ancho, fondo, alto, color = colorBase, etiqueta) => {
      taller.bo('papel', x - ancho / 2, y - fondo / 2, z, ancho, fondo, alto, color, 0.006, (suerte - 0.5) * 0.16);
      if (etiqueta)
        taller.bo(
          'papel',
          x - ancho / 2 + 0.001,
          y - fondo / 2 + 0.008,
          z + alto * 0.32,
          ancho + 0.001,
          fondo - 0.016,
          alto * 0.36,
          etiqueta,
          0.002,
          (suerte - 0.5) * 0.16
        );
    },
    bolsa = (color, marca) => {
      taller.co('papel', x - 0.05, y - 0.055, z, 0.1, 0.11, 0.17, color, 0.025, 0.012, 5);
      taller.bo('papel', x + 0.044, y - 0.035, z + 0.05, 0.01, 0.07, 0.07, marca, 0.002);
      taller.bo('papel', x - 0.008, y - 0.05, z + 0.155, 0.016, 0.1, 0.03, color, 0.003);
    };
  if (i === 0) taller.co('pelo', x - 0.06, y - 0.045, z, 0.13, 0.09, 0.085, '#b9783a', 0.035, 0.014, 6);
  else if ([1, 2, 3, 16, 17].includes(i))
    bolsa(
      i === 17 ? '#3f7a45' : i === 3 ? '#d9b648' : i === 16 ? '#eef0f2' : '#efe7d2',
      i === 17 ? '#efe6b8' : i === 16 ? '#4d79a8' : i === 3 ? '#b8432f' : '#b98a4a'
    );
  else if ([4, 5, 6, 8].includes(i)) frutas(taller, i, x, y, z, colorBase);
  else if (i === 7) lechuga(taller, x, y, z);
  else if (i === 9) {
    B(0.07, 0.07, 0.19, '#f3f1ea', '#3f78a8');
    taller.bo('papel', x - 0.035, y - 0.006, z + 0.19, 0.07, 0.012, 0.02, '#f3f1ea', 0.002);
  } else if (i === 11) {
    B(0.11, 0.1, 0.055, '#b9ad98');
  } else if (i === 12 || i === 13) {
    B(0.12, 0.1, 0.02, '#f4f4f0');
    taller.co('brillo', x - 0.05, y - 0.04, z + 0.015, 0.1, 0.08, 0.035, i === 12 ? '#9c3a35' : '#e2b78f', 0.016, 0.006, 5);
  } else if (i === 14) {
    taller.ci('metal', x, y, z, z + 0.105, 0.036, 0.036, '#c9ced0');
    taller.ci('papel', x, y, z + 0.012, z + 0.093, 0.0368, 0.0368, '#4e8a45');
  } else if (i === 15) {
    botellaDeAceite(taller, x, y, z);
  } else if (i === 18) B(0.06, 0.09, 0.035, '#e9c9d2', '#4f8fc4');
  else if (i === 19) {
    taller.ci('papel', x, y, z, z + 0.1, 0.052, 0.052, '#f6f6f2');
    taller.ci('papel', x, y, z + 0.0985, z + 0.101, 0.02, 0.02, '#a08a6c');
  } else B(0.1, 0.09, 0.07, colorBase);
}
/* Lo que hay en la despensa: cada cosa con su forma, y tantas como días alcanza. */
export function despensa(taller, mueble, cuenta, motor, COSA) {
  const frente = mueble.x,
    pone = (i, x, y, z) => bien(taller, i, x, y, z, COSA[i], azarDe(i, y * 9));
  for (let fila = 0; fila < 5; fila++)
    for (let columna = 0; columna < 4; columna++) {
      const i = fila * 4 + columna;
      if (!motor.PRODUCTOS_DEL_PUEBLO[i] || !cuenta.al) continue;
      const dias = cuenta.rit && cuenta.rit[i] > 1e-6 ? motor.diasDe(cuenta, i) : 0,
        unidades = dias < 0.3 ? 0 : Math.min(4, Math.ceil(dias / 2)),
        y = mueble.y + 0.1 + columna * 0.285;
      for (let j = 0; j < unidades; j++) pone(i, frente + 0.3 - (j >> 1) * 0.15, y + (j % 2) * 0.125, 0.0605 + fila * 0.335);
    }
}
export const firmaDespensa = (cuenta, motor) => {
  let texto = '';
  for (let i = 0; i < 20; i++) {
    const dias = cuenta.rit && cuenta.rit[i] > 1e-6 && cuenta.al ? motor.diasDe(cuenta, i) : 0;
    texto += dias < 0.3 ? 0 : Math.min(4, Math.ceil(dias / 2));
  }
  return texto;
};

// ───── edificios: piezas redondas, y el resto con las mismas cajas del plano ─────
const HECHAS = new Map(); // lo que se repite se arma una sola vez
function repite(destino, clave, x, y, z, giro, arma) {
  let piezas = HECHAS.get(clave);
  if (!piezas) {
    const nuevo = taller();
    arma(nuevo);
    piezas = Object.entries(nuevo.J).map(([n, m]) => [n, m.geo()]);
    HECHAS.set(clave, piezas);
  }
  const matriz = new THREE.Matrix4().makeRotationY(giro).setPosition(x, z, y);
  for (const [nombre, geometria] of piezas) destino.b(nombre).suma(geometria, matriz);
}

const GENEROS = {
    farm: ['#8fd0b0', '#6fb0d8', '#f0d070', '#e58f8f'],
    ropa: ['#b0567a', '#4f7fa8', '#d9b060', '#6f8f5a', '#d8d2c8', '#39424e'],
    tecno: ['#2b3236', '#5a666c', '#e8ecee']
  },
  VIDRIOS = ['#2c5a34', '#6b3d1a', '#c9b98a', '#3a1420', '#dfe9ea', '#8a5a1e'];
const llena = (W, motor, i) => Math.min(1, (W.a.super.st[i] || 0) / Math.max(0.01, (W.dem[i] || 1) * 9)); // cuánto queda en la góndola, según el depósito del súper
export const firmaSuper = (W, motor) => W.a.super.st.map((q, i) => Math.round(llena(W, motor, i) * 11)).join();
const botella = (taller, color, forma) => {
  taller.to(
    forma % 3 ? 'brillo' : 'vidrio',
    0,
    0,
    0,
    forma % 2
      ? [
          [0.0001, 0],
          [0.036, 0],
          [0.039, 0.008],
          [0.039, 0.15],
          [0.03, 0.19],
          [0.013, 0.22],
          [0.013, 0.29],
          [0.0001, 0.29]
        ]
      : [
          [0.0001, 0],
          [0.042, 0],
          [0.045, 0.01],
          [0.045, 0.12],
          [0.04, 0.16],
          [0.014, 0.19],
          [0.014, 0.25],
          [0.0001, 0.25]
        ],
    color,
    14
  );
  taller.ci(
    'metal',
    0,
    0,
    forma % 2 ? 0.28 : 0.24,
    forma % 2 ? 0.305 : 0.265,
    0.016,
    0.016,
    ['#c9a24a', '#b8433a', '#22272a'][forma % 3],
    10
  );
  taller.ci('papel', 0, 0, 0.045, 0.11, forma % 2 ? 0.0396 : 0.0456, forma % 2 ? 0.0396 : 0.0456, '#efe6cf', 14);
};
function armaEstante(tabla, mueble, largo, hondo) {
  const color = mueble.col;
  tabla(0, 0, 0, largo, hondo, 0.11, tono(color, 0.72));
  tabla(0, 0, 0.1, largo, 0.03, mueble.h - 0.1, tono(color, 0.9));
  for (const punta of [0, largo - 0.03])
    tabla(punta, 0, 0.05, 0.03, hondo * (mueble.st ? 0.55 : 1), mueble.h - 0.05, tono(color, 0.85), 0.006);
  tabla(-0.005, 0, mueble.h - 0.02, largo + 0.01, mueble.st ? 0.12 : hondo, 0.03, color, 0.006);
}
function apilaCajas(pon, largo, hondo, nivel, z) {
  let avance = 0.06,
    i = 0;
  while (avance < largo - 0.42) {
    const ancho = 0.3 + azarDe(i, nivel) * 0.22,
      alto = 0.17 + azarDe(i, nivel + 3) * 0.17,
      carton = ['#c69a62', '#b98a55', '#d4ab74'][(i + nivel) % 3],
      hondoCaja = hondo - 0.16;
    if (azarDe(i, nivel + 8) > 0.12 && avance + ancho < largo - 0.04)
      pon('cj' + ancho.toFixed(1) + alto.toFixed(1) + ((i + nivel) % 3), avance + ancho / 2, 0.08 + hondoCaja / 2, z, armado => {
        const anchoCaja = +ancho.toFixed(1) - 0.02,
          altoCaja = +alto.toFixed(1) + 0.04;
        armado.bo('papel', -0.22, -anchoCaja / 2, 0, 0.44, anchoCaja, altoCaja, carton, 0.006);
        armado.bo('papel', -0.222, -0.025, 0.02, 0.444, 0.05, altoCaja - 0.018, '#dcc79a', 0.002);
        armado.bo('papel', 0.219, -anchoCaja / 2 + 0.04, altoCaja * 0.5, 0.003, 0.09, 0.06, '#f6f4ec', 0.001);
      });
    avance += ancho + 0.05;
    i++;
  }
}
function llenaGondola(pon, mueble, extras, largo, nivel, z) {
  const cuantos = extras.M.PRODUCTOS_DEL_PUEBLO.length;
  for (let j = 0; j < Math.floor((largo - 0.1) / 0.145); j++) {
    const i = (mueble.f * 7 + nivel * 3 + Math.floor(j / 5)) % cuantos;
    if (((j * 7) % 11) / 11 > llena(extras.W, extras.M, i)) continue;
    for (const fila of [0.28, 0.46])
      pon('bien' + i + '.' + ((j + (fila > 0.3)) % 3), 0.12 + j * 0.145, fila, z, u =>
        bien(u, i, 0, 0, 0, extras.COSA[i], ((j + (fila > 0.3)) % 3) / 2)
      );
  }
}
function ponBotellas(pon, largo, nivel, z) {
  for (let j = 0; j < Math.floor((largo - 0.1) / 0.115); j++) {
    const franja = (j * 5 + nivel * 3) % 6,
      alterno = (j + nivel) % 2;
    if (nivel === 0 && j % 7 > 3) continue;
    pon('bot' + franja + alterno, 0.1 + j * 0.115, 0.2 + (j % 2) * 0.06, z, u => botella(u, VIDRIOS[franja], alterno + franja * 2));
  }
}
function ponRopa(pon, largo, nivel, z) {
  const colores = GENEROS.ropa;
  for (let j = 0; j < Math.floor((largo - 0.1) / 0.36); j++) {
    const cuantas = 2 + ((j * 3 + nivel) % 4);
    for (let capa = 0; capa < cuantas; capa++)
      pon('rop' + ((j * 2 + capa + nivel) % 6), 0.22 + j * 0.36, 0.26, z + capa * 0.052, armado => {
        armado.co('pano', -0.15, -0.14, 0, 0.3, 0.28, 0.05, colores[(j * 2 + capa + nivel) % 6], 0.022, 0.006, 5);
      });
  }
}
function ponAparatos(pon, largo, nivel, z) {
  for (let j = 0; j < Math.floor((largo - 0.1) / 0.42); j++) {
    const cual = (j + nivel) % 3;
    pon('tec' + cual, 0.25 + j * 0.42, 0.24, z, armado => {
      if (cual === 0) {
        monitor2(armado);
      } else if (cual === 1) {
        armado.bo('negro', -0.11, -0.09, 0, 0.22, 0.18, 0.26, '#1d2125', 0.015);
        armado.pal('metal', [0.108, 0, 0.09], [0.114, 0, 0.09], 0.062, '#5c6468', 0.062, 20);
        armado.pal('metal', [0.108, 0, 0.2], [0.114, 0, 0.2], 0.028, '#5c6468', 0.028, 16);
      } else {
        armado.bo('papel', -0.1, -0.15, 0, 0.2, 0.3, 0.22, '#e8ecee', 0.005);
        armado.bo('papel', 0.099, -0.12, 0.05, 0.003, 0.24, 0.12, '#3b6ea5', 0.001);
      }
    });
  }
}
function ponRemedios(pon, colores, largo, nivel, z) {
  for (let j = 0; j < Math.floor((largo - 0.1) / 0.105); j++) {
    if (azarDe(j, nivel + 2) > 0.9) continue;
    const surtido = (Math.floor(j / 3) + nivel) % 4,
      alto = 0.08 + surtido * 0.03,
      capas = surtido % 2 ? 2 : 1;
    for (const fila of [0.18, 0.32])
      for (let capa = 0; capa < capas; capa++)
        pon('rem' + surtido, 0.09 + j * 0.105, fila, z + capa * alto, armado => {
          if (surtido === 2) {
            armado.ci('liso', 0, 0, 0, 0.1, 0.034, 0.034, '#f4f4f0', 14);
            armado.ci('liso', 0, 0, 0.1, 0.128, 0.028, 0.028, colores[surtido], 14);
            armado.ci('papel', 0, 0, 0.02, 0.075, 0.0345, 0.0345, colores[1], 14);
          } else {
            armado.bo('papel', -0.045, -0.043, 0, 0.09, 0.086, alto - 0.004, '#fbfbf8', 0.003);
            armado.bo('papel', 0.0445, -0.043, alto * 0.18, 0.0015, 0.086, alto * 0.34, colores[surtido], 0.0005);
          }
        });
  }
}
function ponMercaderia(pon, genero, largo, nivel, z) {
  if (genero === 'bar') ponBotellas(pon, largo, nivel, z);
  else if (genero === 'ropa') ponRopa(pon, largo, nivel, z);
  else if (genero === 'tecno') ponAparatos(pon, largo, nivel, z);
  else ponRemedios(pon, GENEROS[genero] || GENEROS.farm, largo, nivel, z);
}
function estante(taller, mueble, eje, extras) {
  // eje 0: el frente mira hacia +y; 1: hacia +x
  const largo = eje ? mueble.d : mueble.w,
    hondo = eje ? mueble.w : mueble.d,
    niveles = Math.floor((mueble.h - 0.1) / 0.42),
    color = mueble.col,
    bar = mueble.gen === 'bar',
    material = bar || mueble.caja ? 'mueble' : 'liso',
    tabla = (desde, hondoDesde, z, ancho, fondo, alto, color, radio = 0.004) =>
      eje
        ? taller.bo(material, mueble.x + hondoDesde, mueble.y + desde, z, fondo, ancho, alto, color, radio)
        : taller.bo(material, mueble.x + desde, mueble.y + hondoDesde, z, ancho, fondo, alto, color, radio),
    pon = (claveArmado, desde, hondo, z, arma, giro = 0) =>
      repite(
        taller,
        claveArmado,
        eje ? mueble.x + hondo : mueble.x + desde,
        eje ? mueble.y + desde : mueble.y + hondo,
        z,
        (eje ? 0 : -MEDIA_VUELTA / 2) + giro,
        arma
      );
  armaEstante(tabla, mueble, largo, hondo);
  for (let nivel = 0; nivel < niveles; nivel++) {
    const z = 0.11 + nivel * 0.42;
    if (nivel) {
      tabla(0.02, 0.02, z - 0.022, largo - 0.04, hondo - 0.03, 0.022, color);
      if (!bar && !mueble.caja) tabla(0.02, hondo - 0.016, z - 0.03, largo - 0.04, 0.01, 0.034, mueble.st ? '#e3b23a' : '#f4f4f0', 0.002);
    }
    if (mueble.caja) {
      apilaCajas(pon, largo, hondo, nivel, z);
      continue;
    }
    if (mueble.st) {
      llenaGondola(pon, mueble, extras, largo, nivel, z);
      continue;
    }
    ponMercaderia(pon, mueble.gen, largo, nivel, z);
  }
}
const monitor2 = armado => {
  armado.bo('negro', 0.0, -0.17, 0.07, 0.02, 0.34, 0.23, '#121416', 0.006);
  armado.pal('negro', [-0.01, 0, 0.01], [0, 0, 0.12], 0.014, '#1d2022');
  armado.bo('negro', -0.07, -0.09, 0, 0.14, 0.18, 0.012, '#1d2022', 0.004);
  armado.bo('pinta', 0.0205, -0.16, 0.08, 0.0012, 0.32, 0.21, '#3f78b5', 0.0003);
};
function armarioDelSagrario(taller, centroX, centroY, z) {
  const oro = '#d3a13a',
    claro = '#f0cd78',
    oscuro = '#8f6a22';
  const base = z + 0.92,
    frente = centroY + 0.145;
  taller.bo('metal', centroX - 0.25, centroY - 0.15, base, 0.5, 0.3, 0.035, oro, 0.006);
  taller.bo('metal', centroX - 0.215, centroY - 0.13, base + 0.035, 0.43, 0.262, 0.4, oro, 0.008);
  taller.bo('metal', centroX - 0.25, centroY - 0.15, base + 0.435, 0.5, 0.3, 0.03, claro, 0.006);
  for (const lado of [-1, 1]) {
    taller.ci('metal', centroX + lado * 0.212, frente - 0.012, base + 0.035, base + 0.435, 0.016, 0.016, claro, 12);
    for (const alto of [0.05, 0.42])
      taller.ci('metal', centroX + lado * 0.212, frente - 0.012, base + alto - 0.012, base + alto + 0.012, 0.024, 0.024, claro, 12);
    taller.bo('metal', centroX + lado * 0.083 - 0.078, frente - 0.016, base + 0.06, 0.156, 0.014, 0.35, claro, 0.004);
    taller.bo('metal', centroX + lado * 0.083 - 0.062, frente - 0.004, base + 0.078, 0.124, 0.006, 0.314, oro, 0.003);
  }
  taller.bo('metal', centroX - 0.002, frente - 0.001, base + 0.06, 0.004, 0.004, 0.35, oscuro, 0.001);
  taller.bo('metal', centroX - 0.009, frente + 0.001, base + 0.13, 0.018, 0.01, 0.22, claro, 0.002);
  taller.bo('metal', centroX - 0.06, frente + 0.001, base + 0.265, 0.12, 0.01, 0.018, claro, 0.002); // las dos puertas y la cruz
}
function cupulaDelSagrario(taller, centroX, centroY, z) {
  const oro = '#d3a13a',
    claro = '#f0cd78',
    base = z + 0.92;
  taller.to(
    'metal',
    centroX,
    centroY,
    base + 0.465,
    [
      [0.0001, 0],
      [0.2, 0],
      [0.195, 0.02],
      [0.17, 0.06],
      [0.12, 0.105],
      [0.06, 0.135],
      [0.022, 0.15],
      [0.022, 0.165],
      [0.032, 0.175],
      [0.0001, 0.19]
    ],
    oro,
    28
  );
  taller.bo('metal', centroX - 0.008, centroY - 0.006, base + 0.645, 0.016, 0.012, 0.15, claro, 0.002);
  taller.bo('metal', centroX - 0.042, centroY - 0.006, base + 0.72, 0.084, 0.012, 0.016, claro, 0.002);
}
function lamparaDelSagrario(taller, mueble, centroX, z) {
  const oro = '#d3a13a',
    claro = '#f0cd78';
  const lamparaX = centroX + 0.6,
    lamparaY = mueble.y + 0.16,
    lamparaZ = z + 1.2;
  taller.bo('metal', lamparaX - 0.02, mueble.y - 0.03, lamparaZ - 0.06, 0.04, 0.02, 0.12, oro, 0.004);
  taller.bo('metal', lamparaX - 0.008, mueble.y - 0.03, lamparaZ - 0.02, 0.016, 0.19, 0.016, oro, 0.003);
  taller.to(
    'metal',
    lamparaX,
    lamparaY,
    lamparaZ - 0.02,
    [
      [0.0001, 0],
      [0.02, 0.005],
      [0.048, 0.03],
      [0.052, 0.045],
      [0.0001, 0.046]
    ],
    oro,
    20
  );
  taller.to(
    'llama',
    lamparaX,
    lamparaY,
    lamparaZ + 0.026,
    [
      [0.0001, 0],
      [0.04, 0.004],
      [0.05, 0.05],
      [0.046, 0.11],
      [0.0001, 0.112]
    ],
    [0.42, 0.004, 0.002],
    20
  );
  taller.to(
    'metal',
    lamparaX,
    lamparaY,
    lamparaZ + 0.136,
    [
      [0.05, 0],
      [0.05, 0.01],
      [0.044, 0.01]
    ],
    claro,
    20
  );
}
function rayosYAros(taller, centroX, centroY, centroZ) {
  const oro = '#d3a13a',
    claro = '#f2d080';
  for (let i = 0; i < 40; i++) {
    const angulo = (i / 40) * 2 * MEDIA_VUELTA,
      largo = i % 2 ? 0.165 : 0.215,
      cosA = coseno(angulo),
      senA = seno(angulo);
    taller.pal(
      'metal',
      [centroX + cosA * 0.085, centroY, centroZ + senA * 0.085],
      [centroX + cosA * largo, centroY, centroZ + senA * largo],
      0.0085,
      i % 2 ? oro : claro,
      0.0022,
      6
    );
  }
  const aro = (radio, grueso, color) =>
    taller.ca(
      'metal',
      Array.from({ length: 25 }, (_, i) => [
        centroX + coseno((i / 24) * 2 * MEDIA_VUELTA) * radio,
        centroY,
        centroZ + seno((i / 24) * 2 * MEDIA_VUELTA) * radio
      ]),
      grueso,
      color,
      8,
      2
    );
  aro(0.092, 0.013, claro);
  aro(0.074, 0.007, oro);
  for (const lado of [-1, 1])
    for (let i = 0; i < 30; i++) {
      const desde = (i / 30) * 2 * MEDIA_VUELTA * lado,
        hasta = ((i + 1) / 30) * 2 * MEDIA_VUELTA * lado,
        radio = 0.07,
        color = [0.3, 0.285, 0.25];
      taller.po(
        'llama',
        [
          [centroX, centroY - lado * 0.004, centroZ],
          [centroX + coseno(desde) * radio, centroY - lado * 0.004, centroZ + seno(desde) * radio],
          [centroX + coseno(hasta) * radio, centroY - lado * 0.004, centroZ + seno(hasta) * radio]
        ],
        color
      );
    }
  taller.bo('metal', centroX - 0.008, centroY - 0.006, centroZ + 0.205, 0.016, 0.012, 0.11, claro, 0.002);
  taller.bo('metal', centroX - 0.034, centroY - 0.006, centroZ + 0.262, 0.068, 0.012, 0.016, claro, 0.002);
}
function velasDeLaCustodia(taller, centroX, centroY, z) {
  const oro = '#d3a13a';
  for (const lado of [-1, 1])
    [0.36, 0.56].forEach((distancia, i) => {
      const x = centroX + lado * distancia,
        alto = i ? 0.26 : 0.2;
      taller.to(
        'metal',
        x,
        centroY,
        z,
        [
          [0.0001, 0],
          [0.048, 0],
          [0.048, 0.01],
          [0.014, 0.028],
          [0.013, 0.085],
          [0.03, 0.1],
          [0.0001, 0.105]
        ],
        oro,
        16
      );
      taller.ci('liso', x, centroY, z + 0.1, z + 0.1 + alto, 0.015, 0.015, '#f7f1de', 12);
      e_llama(taller, x, centroY, z + 0.1 + alto);
    });
}
export const RED = {
  mesab(taller, mueble) {
    const x = mueble.x + mueble.w / 2,
      y = mueble.y + mueble.d / 2,
      radio = mueble.w * 0.52;
    taller.to(
      'mueble',
      x,
      y,
      mueble.h - 0.03,
      [
        [0.0001, 0],
        [radio - 0.012, 0],
        [radio, 0.012],
        [radio, 0.022],
        [radio - 0.01, 0.032],
        [0.0001, 0.032]
      ],
      mueble.col,
      30
    );
    taller.pal('negro', [x, y, 0.02], [x, y, mueble.h - 0.03], 0.028, '#24272a');
    taller.to(
      'negro',
      x,
      y,
      0,
      [
        [0.0001, 0],
        [0.21, 0],
        [0.21, 0.012],
        [0.05, 0.035],
        [0.0001, 0.035]
      ],
      '#24272a',
      24
    );
    taller.ci('metal', x, y, mueble.h, mueble.h + 0.09, 0.032, 0.032, '#c7ccce');
  },
  turbina(taller, mueble) {
    const x = mueble.x + mueble.w / 2,
      y = mueble.y + mueble.d / 2;
    taller.bo('cemento', mueble.x, mueble.y, 0, mueble.w, mueble.d, 0.35, '#9da3a4', 0.02);
    taller.to(
      'liso',
      x,
      y,
      0.35,
      [
        [0.62, 0],
        [0.66, 0.05],
        [0.6, 0.09],
        [0.6, 0.6],
        [0.64, 0.64],
        [0.64, 0.7],
        [0.42, 0.78],
        [0.0001, 0.8]
      ],
      mueble.col,
      32
    );
    for (let i = 0; i < 12; i++)
      taller.ci(
        'metal',
        x + coseno((i * MEDIA_VUELTA) / 6) * 0.625,
        y + seno((i * MEDIA_VUELTA) / 6) * 0.625,
        0.4,
        0.44,
        0.02,
        0.02,
        '#c9ced0',
        8
      );
    taller.pal('metal', [x, y, 1.1], [x, y, 1.45], 0.05, '#c9ced0');
    taller.to(
      'metal',
      x,
      y,
      1.36,
      [
        [0.05, 0],
        [0.16, 0],
        [0.16, 0.05],
        [0.05, 0.05]
      ],
      '#aab1b3',
      24
    );
    taller.ca(
      'liso',
      [
        [x + 0.55, y, 0.55],
        [x + 0.9, y, 0.55],
        [x + 0.95, y, 0.2],
        [x + 0.95, y, 0]
      ],
      0.09,
      '#7b8588',
      12
    );
  },
  tanque(taller, mueble) {
    const x = mueble.x + mueble.w / 2,
      y = mueble.y + mueble.d / 2,
      radio = 0.62,
      alto = mueble.h;
    for (let i = 0; i < 4; i++)
      taller.pal(
        'metal',
        [x + coseno((i * MEDIA_VUELTA) / 2 + 0.78) * radio * 0.85, y + seno((i * MEDIA_VUELTA) / 2 + 0.78) * radio * 0.85, 0],
        [x + coseno((i * MEDIA_VUELTA) / 2 + 0.78) * radio * 0.85, y + seno((i * MEDIA_VUELTA) / 2 + 0.78) * radio * 0.85, 0.35],
        0.035,
        '#8b9296'
      );
    taller.to(
      'liso',
      x,
      y,
      0,
      [
        [0.0001, 0.22],
        [radio * 0.6, 0.24],
        [radio * 0.95, 0.32],
        [radio, 0.42],
        [radio, alto - 0.2],
        [radio * 0.92, alto - 0.08],
        [radio * 0.5, alto],
        [0.0001, alto + 0.02]
      ],
      mueble.col,
      36
    );
    for (const z of [0.45, alto - 0.22])
      taller.to(
        'metal',
        x,
        y,
        z,
        [
          [radio, 0],
          [radio + 0.012, 0.005],
          [radio + 0.012, 0.03],
          [radio, 0.035]
        ],
        '#b9bfc1',
        36
      );
    taller.ci('metal', x, y, alto, alto + 0.12, 0.07, 0.07, '#aab1b3');
    const frente = y + radio;
    taller.pal('metal', [x - 0.2, frente - 0.02, alto * 0.55], [x - 0.2, frente + 0.05, alto * 0.55], 0.085, '#c9ced0', 0.085, 20);
    taller.pal('papel', [x - 0.2, frente + 0.05, alto * 0.55], [x - 0.2, frente + 0.053, alto * 0.55], 0.074, '#f6f6f2', 0.074, 20);
    taller.ca(
      'metal',
      [
        [x + 0.3, frente - 0.1, 0.3],
        [x + 0.3, frente + 0.12, 0.3],
        [x + 0.3, frente + 0.14, 0.12],
        [x + 0.3, frente + 0.14, 0]
      ],
      0.045,
      '#8b9296',
      10
    );
  },
  mastil(taller, mueble) {
    const x = mueble.x + 0.06,
      y = mueble.y + 0.06,
      z = mueble.z,
      alto = mueble.h,
      haciaDonde = mueble.s < 0 ? -1 : 1;
    taller.to(
      'mueble',
      x,
      y,
      z,
      [
        [0.0001, 0],
        [0.17, 0],
        [0.17, 0.02],
        [0.09, 0.05],
        [0.03, 0.07],
        [0.0001, 0.07]
      ],
      '#4a3a28',
      20
    );
    taller.pal('metal', [x, y, z], [x, y, z + alto], 0.017, '#c9a24a');
    taller.to(
      'metal',
      x,
      y,
      z + alto,
      [
        [0.0001, 0],
        [0.03, 0.02],
        [0.036, 0.05],
        [0.02, 0.08],
        [0.0001, 0.1]
      ],
      '#d8b458',
      14
    );
    const malla = taller.b('cortina'),
      PANOS = 9,
      punto = (i, j) => {
        const aLoLargo = i / PANOS,
          haciaAbajo = j / 6;
        return [
          x + haciaDonde * (0.02 + aLoLargo * 0.34 * (1 - haciaAbajo * 0.45)),
          z + alto - 0.08 - haciaAbajo * (alto * 0.66) - aLoLargo * 0.26 * (1 - haciaAbajo * 0.5),
          y + seno(aLoLargo * 11 + haciaAbajo * 1.2) * 0.035 * (0.4 + haciaAbajo)
        ];
      };
    for (let i = 0; i < PANOS; i++)
      for (let j = 0; j < 6; j++) {
        const color = lin(i < 3 || i > 5 ? '#1f6f54' : '#e8bd3f');
        malla.cara(punto(i, j + 1), punto(i + 1, j + 1), punto(i + 1, j), punto(i, j), color);
      }
  },
  electro(taller, mueble) {
    taller.bo('brillo', mueble.x, mueble.y, 0.02, 0.66, 0.66, 1.58, '#eef0ef', 0.02);
    taller.bo('brillo', mueble.x + 0.005, mueble.y + 0.655, 0.05, 0.65, 0.03, 0.98, '#f4f5f4', 0.012);
    taller.bo('brillo', mueble.x + 0.005, mueble.y + 0.655, 1.05, 0.65, 0.03, 0.54, '#f4f5f4', 0.012);
    for (const [z, alto] of [
      [0.7, 0.3],
      [1.1, 0.25]
    ])
      taller.pal('metal', [mueble.x + 0.06, mueble.y + 0.7, z], [mueble.x + 0.06, mueble.y + 0.7, z + alto], 0.009, '#aab0b3');
    const x = mueble.x + 1.11,
      y = mueble.y + 0.62;
    taller.bo('brillo', mueble.x + 0.8, mueble.y, 0.02, 0.62, 0.6, 0.84, '#e3e7e8', 0.02);
    const aro = new THREE.TorusGeometry(0.17, 0.022, 10, 30);
    taller.b('metal').suma(aro, new THREE.Matrix4().makeTranslation(x, 0.44, y - 0.012), lin('#b9bfc1'));
    aro.dispose();
    taller.pal('negro', [x, y - 0.02, 0.44], [x, y + 0.004, 0.44], 0.155, '#1c2226', 0.155, 26);
    taller.fy('negro', y - 0.018, mueble.x + 0.84, 0.74, 0.3, 0.07, '#2b3236');
  },
  pila(taller, mueble, extras) {
    if (!mueble.tubo) return false;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) MUEBLES.garrafa(taller, { x: mueble.x + 0.04 + i * 0.35, y: mueble.y + 0.04 + j * 0.33 });
  },
  silla(taller, mueble, extras) {
    const sitio = extras.lugar(mueble.x + 0.2, mueble.y + 0.2),
      giro = sitio ? sitio.th : MEDIA_VUELTA / 2,
      tipo = /^#3a4246/.test(mueble.col) ? 1 : extras.blanda ? 2 : 0;
    repite(taller, 'silla' + mueble.col + tipo, mueble.x + mueble.w / 2, mueble.y + mueble.d / 2, 0, -giro - MEDIA_VUELTA / 2, t =>
      silla(t, -0.2, -0.2, mueble.col, tipo)
    );
  },
  butaca(taller, mueble) {
    repite(taller, 'butaca' + mueble.col, mueble.X, mueble.Y, 0, MEDIA_VUELTA / 2 - mueble.a, nuevo => {
      nuevo.pal('negro', [0, 0, 0], [0, 0, 0.3], 0.045, '#2a211c');
      nuevo.to(
        'negro',
        0,
        0,
        0,
        [
          [0.0001, 0],
          [0.16, 0],
          [0.16, 0.01],
          [0.05, 0.03],
          [0.0001, 0.03]
        ],
        '#2a211c',
        18
      );
      nuevo.co('pano', -0.27, -0.23, 0.3, 0.54, 0.46, 0.15, mueble.col, 0.05, 0.02, 7);
      nuevo.co('pano', -0.27, 0.17, 0.34, 0.54, 0.12, 0.62, mueble.col, 0.05, 0.02, 7);
      nuevo.bo('mueble', -0.285, 0.27, 0.33, 0.57, 0.025, 0.65, '#6b442b', 0.01);
      for (const lado of [-1, 1]) nuevo.bo('mueble', lado * 0.285 - 0.025, -0.18, 0.58, 0.05, 0.4, 0.035, '#6b442b', 0.012);
    });
  },
  espal() {},
  pupC(taller, mueble) {
    const ancho = mueble.w1;
    repite(taller, 'pup' + ancho.toFixed(3) + mueble.k, mueble.X, mueble.Y, 0, MEDIA_VUELTA / 2 - mueble.a, nuevo => {
      nuevo.bo('mueble', -ancho / 2, -0.17, 0, ancho, 0.05, 0.7, '#7b4f33', 0.006);
      nuevo.bo('mueble', -ancho / 2 - 0.005, -0.19, 0.7, ancho + 0.01, 0.4, 0.035, '#9a6a45', 0.01);
      nuevo.bo('papel', -0.1 + mueble.k * 0.03, -0.06, 0.737, 0.2, 0.15, 0.006, '#fdfbf3', 0.001, 0.1);
      nuevo.ca(
        'metal',
        [
          [0.18, -0.1, 0.735],
          [0.18, -0.1, 0.86],
          [0.17, -0.04, 0.94]
        ],
        0.006,
        '#8b9296'
      );
      nuevo.ci('negro', 0.17, -0.04, 0.93, 0.965, 0.013, 0.013, '#1d2022', 8);
    });
  },
  gond(taller, mueble, extras) {
    estante(taller, mueble, 0, extras);
  },
  estX(taller, mueble, extras) {
    estante(taller, mueble, 1, extras);
  },
  helad(taller, mueble, extras) {
    const color = '#e9edee',
      puertas = 5,
      ancho = mueble.w / puertas,
      frente = mueble.y + mueble.d;
    taller.bo('liso', mueble.x, mueble.y, 0, mueble.w, 0.05, mueble.h, color, 0.006);
    for (let i = 0; i <= puertas; i++)
      taller.bo(
        'liso',
        mueble.x + i * ancho - (i ? (i < puertas ? 0.015 : 0.03) : 0),
        mueble.y,
        0,
        0.03,
        mueble.d - 0.03,
        mueble.h,
        color,
        0.006
      );
    taller.bo('liso', mueble.x, mueble.y, 0, mueble.w, mueble.d - 0.02, 0.14, '#5a666c', 0.006);
    taller.bo('liso', mueble.x, mueble.y, mueble.h - 0.16, mueble.w, mueble.d + 0.01, 0.16, '#3f78a8', 0.012);
    for (let i = 0; i < puertas; i++) {
      const rubro = mueble.gn[i],
        lleno = llena(extras.W, extras.M, rubro),
        x = mueble.x + i * ancho;
      taller.bo('llama', x + 0.035, frente - 0.07, 0.2, 0.012, 0.012, 1.45, [0.55, 0.62, 0.66], 0.003);
      for (let estante = 0; estante < 4; estante++) {
        const z = 0.15 + estante * 0.39;
        if (estante) taller.bo('metal', x + 0.02, mueble.y + 0.05, z - 0.014, ancho - 0.04, mueble.d - 0.16, 0.012, '#c5cbcd', 0.002);
        for (let j = 0; j < 6; j++)
          if (j / 6 < lleno)
            for (const fila of [0.42, 0.59])
              repite(
                taller,
                'bien' + rubro + '.' + ((j + estante) % 3),
                x + 0.13 + (j * (ancho - 0.2)) / 6,
                mueble.y + fila,
                z,
                -MEDIA_VUELTA / 2,
                u => bien(u, rubro, 0, 0, 0, extras.COSA[rubro], ((j + estante) % 3) / 2)
              );
      }
      taller.bo('vidrio', x + 0.04, frente - 0.035, 0.17, ancho - 0.08, 0.01, mueble.h - 0.36, '#d6ecf2', 0.002);
      for (const [desdeX, anchoMarco] of [
        [x + 0.02, 0.03],
        [x + ancho - 0.05, 0.03]
      ])
        taller.bo('metal', desdeX, frente - 0.045, 0.15, anchoMarco, 0.03, mueble.h - 0.32, '#aab1b4', 0.004);
      taller.pal('metal', [x + ancho - 0.075, frente + 0.012, 0.75], [x + ancho - 0.075, frente + 0.012, 1.2], 0.011, '#5a6266');
    }
  },
  coche(taller, mueble, extras) {
    for (const [x, y] of [
      [0.3, 0.75],
      [mueble.w - 0.3, 0.75],
      [0.3, mueble.d - 0.75],
      [mueble.w - 0.3, mueble.d - 0.75]
    ]) {
      taller.ci('metal', mueble.x + x, mueble.y + y, 0, 0.62, 0.035, 0.03, '#8b9296', 12);
      for (const [haciaX, haciaY] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ])
        taller.pal(
          'liso',
          [mueble.x + x, mueble.y + y, 0.38],
          [mueble.x + x + haciaX * 0.17, mueble.y + y + haciaY * 0.17, 0.01],
          0.017,
          '#e0b030'
        );
      taller.bo('negro', mueble.x + x - 0.06, mueble.y + y - 0.06, 0.61, 0.12, 0.12, 0.03, '#24292b', 0.008);
    }
    extras.auto(mueble);
  },
  dorso() {},
  resp(taller, mueble) {
    MUEBLES.resp(taller, mueble);
  },
  cama(taller, mueble) {
    MUEBLES.cama(taller, mueble);
  },
  sagrario(taller, mueble) {
    // donde se guarda la Eucaristía: detrás del altar, con la lámpara siempre encendida
    const centroX = mueble.x + mueble.w / 2,
      centroY = mueble.y + 0.19,
      z = mueble.z,
      oro = '#d3a13a',
      claro = '#f0cd78';
    taller.bo('piedra', centroX - 0.3, mueble.y + 0.03, z, 0.6, 0.32, 0.06, '#d9d0bd', 0.008);
    taller.bo('piedra', centroX - 0.25, mueble.y + 0.05, z + 0.06, 0.5, 0.28, 0.8, '#e9e3d5', 0.012);
    taller.bo('piedra', centroX - 0.33, mueble.y + 0.01, z + 0.86, 0.66, 0.36, 0.05, '#e2dac8', 0.012);
    taller.co('pano', centroX - 0.27, mueble.y + 0.0, z + 0.905, 0.54, 0.385, 0.012, '#faf7ef', 0.006, 0.002, 4);
    armarioDelSagrario(taller, centroX, centroY, z);
    cupulaDelSagrario(taller, centroX, centroY, z);
    for (const lado of [-1, 1]) {
      taller.to(
        'metal',
        centroX + lado * 0.285,
        centroY + 0.02,
        z + 0.915,
        [
          [0.0001, 0],
          [0.03, 0],
          [0.03, 0.008],
          [0.009, 0.022],
          [0.009, 0.07],
          [0.02, 0.082],
          [0.0001, 0.083]
        ],
        claro,
        12
      );
      taller.ci('liso', centroX + lado * 0.285, centroY + 0.02, z + 0.995, z + 1.13, 0.01, 0.01, '#f7f1de', 10);
      e_llama(taller, centroX + lado * 0.285, centroY + 0.02, z + 1.13);
    }
    lamparaDelSagrario(taller, mueble, centroX, z);
  },
  altar(taller, mueble) {
    taller.bo('mueble', mueble.x, mueble.y, mueble.z, mueble.w, mueble.d, mueble.h - 0.05, '#8f6b45', 0.01);
    taller.bo(
      'piedra',
      mueble.x - 0.05,
      mueble.y - 0.04,
      mueble.z + mueble.h - 0.06,
      mueble.w + 0.1,
      mueble.d + 0.08,
      0.05,
      '#e6dfcf',
      0.01
    );
    taller.co(
      'pano',
      mueble.x + 0.3,
      mueble.y + mueble.d + 0.0,
      mueble.z + 0.22,
      mueble.w - 0.6,
      0.05,
      mueble.h - 0.25,
      '#f7f4ec',
      0.01,
      0.002,
      4
    );
    taller.co(
      'pano',
      mueble.x + 0.28,
      mueble.y - 0.03,
      mueble.z + mueble.h - 0.022,
      mueble.w - 0.56,
      mueble.d + 0.085,
      0.022,
      '#f7f4ec',
      0.008,
      0.002,
      4
    );
    for (const x of [0.2, mueble.w - 0.2]) {
      taller.to(
        'metal',
        mueble.x + x,
        mueble.y + 0.3,
        mueble.z + mueble.h - 0.01,
        [
          [0.0001, 0],
          [0.05, 0],
          [0.05, 0.01],
          [0.015, 0.03],
          [0.015, 0.08],
          [0.032, 0.1],
          [0.0001, 0.1]
        ],
        '#c9a24a',
        14
      );
      taller.ci('liso', mueble.x + x, mueble.y + 0.3, mueble.z + mueble.h + 0.085, mueble.z + mueble.h + 0.3, 0.016, 0.016, '#f7f1de', 12);
      e_llama(taller, mueble.x + x, mueble.y + 0.3, mueble.z + mueble.h + 0.3);
    }
  },
  banca(taller, mueble) {
    const color = mueble.col;
    for (const lado of [0, 1]) {
      const x = mueble.x + lado * (mueble.w - 0.045);
      taller.bo('mueble', x, mueble.y - 0.02, 0, 0.045, mueble.d + 0.05, 0.09, tono(color, 0.85), 0.01);
      taller.bo('mueble', x, mueble.y + 0.02, 0.08, 0.045, mueble.d - 0.04, 0.34, tono(color, 0.92), 0.008);
      taller.bo('mueble', x, mueble.y + mueble.d - 0.1, 0.4, 0.045, 0.075, 0.46, tono(color, 0.92), 0.012);
    }
    taller.bo('mueble', mueble.x + 0.01, mueble.y - 0.01, mueble.h - 0.035, mueble.w - 0.02, mueble.d - 0.02, 0.035, color, 0.012);
    taller.bo('mueble', mueble.x + 0.02, mueble.y + mueble.d - 0.075, 0.5, mueble.w - 0.04, 0.026, 0.3, color, 0.008);
    taller.bo('mueble', mueble.x, mueble.y + mueble.d - 0.1, 0.84, mueble.w, 0.075, 0.03, tono(color, 1.08), 0.012);
  },
  reclina(taller, mueble) {
    // el reclinatorio: tabla con patas y arriba un acolchado para las rodillas
    const madera = '#7b5836';
    for (const desde of [0.1, mueble.w / 2 - 0.025, mueble.w - 0.15])
      taller.bo('mueble', mueble.x + desde, mueble.y + 0.03, 0, 0.05, mueble.d - 0.06, 0.075, tono(madera, 0.85), 0.006);
    taller.bo('mueble', mueble.x - 0.01, mueble.y - 0.005, 0.065, mueble.w + 0.02, mueble.d + 0.01, 0.025, madera, 0.006);
    taller.co('pano', mueble.x, mueble.y, 0.088, mueble.w, mueble.d, 0.07, mueble.col, 0.03, 0.012, 8);
  },
  frente(taller, mueble) {
    const color = mueble.col;
    taller.bo('mueble', mueble.x, mueble.y + 0.015, 0.06, mueble.w, 0.035, mueble.h - 0.08, color, 0.006);
    for (const parte of [0, 1 / 3, 2 / 3, 1])
      taller.bo('mueble', mueble.x + parte * (mueble.w - 0.06), mueble.y, 0, 0.06, 0.07, mueble.h - 0.02, tono(color, 0.88), 0.008);
    taller.bo('mueble', mueble.x, mueble.y, 0.04, mueble.w, 0.07, 0.07, tono(color, 0.88), 0.006);
    taller.bo('mueble', mueble.x - 0.02, mueble.y - 0.06, mueble.h - 0.02, mueble.w + 0.04, 0.19, 0.035, tono(color, 1.08), 0.012);
  },
  recli(taller, mueble) {
    // reclinatorio suelto, para una persona
    const color = mueble.col,
      pano = '#7a2f35';
    for (const lado of [0, 1]) {
      const x = mueble.x + lado * (mueble.w - 0.05);
      taller.bo('mueble', x, mueble.y, 0, 0.05, 0.07, mueble.h - 0.02, tono(color, 0.9), 0.01);
      taller.bo('mueble', x, mueble.y + 0.02, 0.02, 0.05, mueble.d - 0.04, 0.06, tono(color, 0.9), 0.01);
    }
    taller.bo('mueble', mueble.x + 0.04, mueble.y + 0.02, 0.25, mueble.w - 0.08, 0.025, mueble.h - 0.32, color, 0.006);
    taller.bo('mueble', mueble.x - 0.02, mueble.y - 0.06, mueble.h - 0.03, mueble.w + 0.04, 0.23, 0.03, tono(color, 1.06), 0.012);
    taller.co('pano', mueble.x, mueble.y - 0.04, mueble.h - 0.005, mueble.w, 0.19, 0.04, pano, 0.018, 0.008, 6);
    taller.bo('mueble', mueble.x + 0.02, mueble.y + 0.37, 0.065, mueble.w - 0.04, 0.23, 0.025, color, 0.006);
    taller.co('pano', mueble.x + 0.03, mueble.y + 0.375, 0.088, mueble.w - 0.06, 0.22, 0.07, pano, 0.03, 0.012, 8);
  },
  custodia(taller, mueble) {
    // el Santísimo expuesto: la custodia con la hostia a la vista, y las velas
    const centroX = mueble.x + mueble.w / 2,
      centroY = mueble.y + mueble.d / 2,
      z = mueble.z,
      oro = '#d3a13a',
      claro = '#f2d080',
      centroZ = z + 0.46;
    taller.co('pano', centroX - 0.24, centroY - 0.19, z, 0.48, 0.38, 0.008, '#fbf9f2', 0.003, 0.001, 4);
    taller.to(
      'metal',
      centroX,
      centroY,
      z + 0.007,
      [
        [0.0001, 0],
        [0.112, 0],
        [0.114, 0.012],
        [0.1, 0.022],
        [0.062, 0.036],
        [0.03, 0.064],
        [0.018, 0.105],
        [0.017, 0.135],
        [0.034, 0.152],
        [0.041, 0.172],
        [0.034, 0.192],
        [0.017, 0.209],
        [0.015, 0.26],
        [0.024, 0.285],
        [0.024, 0.33],
        [0.0001, 0.345]
      ],
      oro,
      32
    );
    rayosYAros(taller, centroX, centroY, centroZ);
    velasDeLaCustodia(taller, centroX, centroY, z);
  }
};
const e_llama = (taller, x, y, z) =>
  taller.to(
    'llama',
    x,
    y,
    z,
    [
      [0.0001, 0],
      [0.009, 0.008],
      [0.011, 0.02],
      [0.006, 0.042],
      [0.0001, 0.058]
    ],
    [1, 0.62, 0.22],
    10
  );

// un lienzo que no dibuja nada: solo recuerda lo que se le pone
function contextoMudo() {
  const ctx = new Proxy(
    { globalAlpha: 1 },
    {
      get: (objeto, nombre) => (nombre in objeto ? objeto[nombre] : () => ctx),
      set: (objeto, nombre, valor) => {
        objeto[nombre] = valor;
        return true;
      }
    }
  );
  return ctx;
}
// de qué es cada caja del plano, según cómo se la dibuja
function materialDelDibujo(opacidad, nombre, color, blando) {
  if (opacidad < 0.5) return 'vidrio';
  if (blando) return /pila|coche/.test(nombre) ? 'liso' : 'pano';
  const [rojo, verde, azul] = lin(color),
    mayor = Math.max(rojo, verde, azul),
    menor = Math.min(rojo, verde, azul);
  return rojo === mayor && azul === menor && (mayor - menor) / (mayor + 0.001) > 0.45 && mayor < 0.55 && verde > rojo * 0.28
    ? 'mueble'
    : 'liso';
}
// una cara suelta del plano: el piso se levanta apenas, de a una, para que no parpadee
function caraDelPlano(herramientas, util, materialDe, color, puntos) {
  if (!puntos.every(v => v.q)) return;
  const ctx = util.ctx;
  const vertices = puntos.map(v => v.q),
    destino = vertices.every(v => v[0] < 0.1)
      ? util.kx || herramientas
      : vertices.every(v => v[1] < 0.1)
        ? util.ky || herramientas
        : herramientas,
    alto = vertices.every(v => Math.abs(v[2] - vertices[0][2]) < 0.001) ? 0.003 : 0;
  destino.po(
    alto && vertices[0][2] < 0.02 ? 'pelo' : ctx.globalAlpha < 0.5 ? 'vidrio' : materialDe(color, 0) === 'mueble' ? 'mueble' : 'pinta',
    alto ? vertices.map(v => [v[0], v[1], v[2] + (util.piso = (util.piso || 0) + 0.0004)]).reverse() : vertices,
    color
  );
}
/* respaldo(k, dibujo, W, e): corre el dibujo del plano y convierte cada caja y cada frente en volumen */
export function respaldo(herramientas, W, oscuro) {
  const ctx = contextoMudo(),
    punto = (x, y, z = 0) => Object.assign([0, 0], { q: [x, y, z] });
  let nombre = '',
    pared = null;
  const materialDe = (color, blando) => materialDelDibujo(ctx.globalAlpha, nombre, color, blando);
  const aTexto = color => (typeof color === 'string' && !/NaN/.test(color) ? color : '#b0aca4'),
    destinoDe = () => pared || herramientas;
  const util = {
    ctx,
    P: punto,
    osc: oscuro,
    lz: color => color,
    gr: (color, desde, hasta, x) => x,
    s: () => 1,
    T: () => 0,
    W: () => W,
    anda: () => false,
    caja: (_, x, y, z, ancho, fondo, alto, color, blando) => {
      if (ancho > 0 && fondo > 0 && alto > 0)
        blando
          ? herramientas.co(materialDe(aTexto(color), 1), x, y, z, ancho, fondo, alto, aTexto(color), Math.min(0.05, alto * 0.4), 0.006, 5)
          : herramientas.bo(
              materialDe(aTexto(color), 0),
              x,
              y,
              z,
              ancho,
              fondo,
              alto,
              aTexto(color),
              Math.min(0.012, alto * 0.3, ancho * 0.3, fondo * 0.3)
            );
    },
    frenteX: (_, planoX, y, z, fondo, alto, color) => {
      (planoX < 0.1 ? util.kx || herramientas : herramientas).fx(
        ctx.globalAlpha < 0.5 ? 'vidrio' : 'pinta',
        planoX,
        y,
        z,
        fondo,
        alto,
        aTexto(color)
      );
    },
    frenteY: (_, planoY, x, z, ancho, alto, color) => {
      (planoY < 0.1 ? util.ky || herramientas : herramientas).fy(
        ctx.globalAlpha < 0.5 ? 'vidrio' : 'pinta',
        planoY,
        x,
        z,
        ancho,
        alto,
        aTexto(color)
      );
    },
    cara: (_, color, puntos) => caraDelPlano(herramientas, util, materialDe, aTexto(color), puntos)
  };
  return {
    u: util,
    dibuja: (dibujos, mueble) => {
      nombre = mueble.n;
      ctx.globalAlpha = 1;
      if (dibujos[mueble.n]) dibujos[mueble.n](ctx, mueble);
    }
  };
}
