/* Economía Espejo en 3D · La casa común: le llega de qué manera está construida (`maneraDeLaCasa`, en pueblo.js) y combina con ella las piezas de piezas-de-casa.js.
   La manera decide el volumen y qué piezas le quedan bien; el dado, cuáles lleva esa casa. */
import {
  HIERRO_DE_REJA,
  ponAleroDeChapa,
  ponCelosias,
  ponCerco,
  ponLosaVolada,
  ponMensula,
  ponMedidorDeGas,
  ponPersiana,
  ponPilarDeLuz,
  ponPortonDeLamas,
  ponReja,
  ponVidriosDePorton
} from './piezas-de-casa.js';

const { max, round } = Math;

const PINTURAS = {
    sencilla: ['#ece9e0', '#e3bf7c', '#a9c4b4', '#d99f74', '#cf9486', '#9dbccb', '#e6d684'],
    chalet: ['#ece6d6', '#e2c998', '#dcb994', '#e6dfce', '#c3cdb4'],
    racional: ['#cfc8b8', '#b9b6ab', '#d6cbb2', '#c3c9c6', '#c8b79c'],
    italiana: ['#d6b16a', '#bf7f5c', '#d8cdb6', '#9fb090', '#c08f86', '#a8b3bd'],
    moderna: ['#e9e8e3', '#d5d4cf', '#8d908f', '#dedad0']
  },
  MADERAS = ['#5a3d2b', '#6e4a2f', '#7d5a38', '#4a3a2c'],
  PINTURAS_DE_PUERTA = ['#39524d', '#6b3129', '#3b4d61', '#54603f', '#5a3d2b', '#7a7d78'],
  MARCO_CLARO = '#e6e2d8',
  MARCO_OSCURO = '#2c3032',
  REVOQUE_SIN_PINTAR = ['#b7ae9f', '#a9a294', '#c0b5a2'],
  CHAPAS = ['#33465a', '#5a3a30', '#3f4a42', '#6f7678'];
const TEJAS = ['#a65b3f', '#94503a', '#b0694a', '#87493a'];
// la obra usa los mismos, así la casa no cambia de alto ni de color el día que se termina
export const colorDeLasTejas = numeroDeCasa => TEJAS[(numeroDeCasa * 7) % TEJAS.length],
  ALTO_DE_LAS_PAREDES = { italiana: 4.1, chalet: 2.9, racional: 3.3, ladrillo: 3, moderna: 3.1, sencilla: 3 };
const PORTON_ANCHO = 2.9,
  LUGAR_DE_LA_PUERTA = 0.8; // cuánto se deja libre a cada lado, para entrar

// cuánto terreno queda entre el frente de la casa y la vereda, en metros
const MEDIA_CALLE = 0.5;
function hondoDelJardin(lote, metros) {
  const { q: mira, road: calle, x, y, w: ancho, d: fondo } = lote;
  if (mira === undefined || mira === null || !lote.lt) return 0;
  // desde el medio, porque quien mira al este o al oeste está girado un cuarto de vuelta
  const delMedioAlEje = Math.abs((mira % 2 ? x + ancho / 2 : y + fondo / 2) - calle);
  return max(0, (delMedioAlEje - fondo / 2 - MEDIA_CALLE) * metros);
}

// ───── lo que sale en el sorteo ─────
// todo lo que se sortea va antes de dibujar: de cerca se tiran más dados que de lejos, y la casa tiene que ser la misma
function sorteaCasa(taller, lote, medidas, metros) {
  const { w: ancho, d: fondo, i, px: puertaX, gx: cocheraX } = medidas;
  const casa = {
    ancho,
    fondo,
    i,
    puertaX,
    cocheraX,
    hierro: taller.uno(HIERRO_DE_REJA),
    madera: taller.uno(MADERAS),
    pintura: taller.uno(PINTURAS_DE_PUERTA),
    lateral: taller.uno(REVOQUE_SIN_PINTAR),
    teja: colorDeLasTejas(i),
    chapa: taller.uno(CHAPAS),
    persiana: taller.uno([0, 0.2, 0.35, 0.6, 1]),
    colorPersiana: taller.uno(['#e2dfd5', '#cfc6b2', '#8d8172']),
    cerco: taller.uno(['reja', 'pared', 'reja', 'ligustro', 'nada']),
    cercoDeLadrillo: taller.R() < 0.5,
    aireAlFrente: taller.R() < 0.5,
    aireAlCostado: taller.entre(-1.5, 1.5),
    jardin: hondoDelJardin(lote, metros),
    ventanaX: (-ancho / 2 + puertaX - 0.75) / 2 // el medio de la pared que queda libre
  };
  return casa;
}
const ventana = (x, y, ancho, alto, extras = {}) => ({ k: 'ventana', x, y, w: ancho, h: alto, ...extras });
const puerta = (x, ancho, alto, extras = {}) => ({ k: 'hoja', x, y: 0, w: ancho, h: alto, ...extras });

// ───── las maneras: cada una devuelve cómo es el frente y qué se le agrega ─────
const MANERAS = {
  // alta, angosta de aberturas, con cornisa y baranda de balaustres
  italiana(taller, casa) {
    const { ancho, puertaX, cocheraX, madera } = casa,
      col = taller.uno(PINTURAS.italiana),
      balaustres = taller.R() < 0.5,
      celosia = taller.R() < 0.6 ? taller.uno(['#3f5a4a', '#5b6a58', '#6e4a2f']) : 0,
      // las dos ventanas y sus celosías se reparten el paño que queda entre la pilastra de la esquina y la de la puerta
      desde = -ancho / 2 + 0.38,
      largoDelPaño = puertaX - 1.18 - desde,
      hojaDeCelosia = Math.min(0.43, (largoDelPaño / 2 - 1.2) / 2),
      vano = lado =>
        ventana(desde + largoDelPaño * (0.5 + lado * 0.25), 0.6, 1, 2.3, {
          marco: MARCO_CLARO,
          trav: [0.72],
          guarda: MARCO_CLARO,
          dintel: MARCO_CLARO
        });
    return {
      alto: ALTO_DE_LAS_PAREDES.italiana,
      col,
      zocalo: { h: 0.55, col: '#a79f91', mat: 'piedra' },
      ventanas: [vano(-1), vano(1)],
      entrada: puerta(puertaX, 1.15, 2.95, { hojas: 2, filas: 4, col: madera, marco: MARCO_CLARO }),
      porton: puerta(cocheraX, 2.6, 2.75, { hojas: 2, filas: 4, col: madera, marco: MARCO_CLARO }),
      reja: celosia ? 0 : 'aros',
      techo: { clase: 'azotea', pretil: balaustres ? 0.3 : 1.05 },
      adorna() {
        ponMoldurasItalianas(taller, casa, balaustres);
        if (celosia) for (const lado of [-1, 1]) ponCelosias(taller, vano(lado), hojaDeCelosia, celosia);
      }
    };
  },
  // tejas, piedra y madera
  chalet(taller, casa) {
    const { puertaX, cocheraX, ventanaX, madera } = casa,
      piedra = taller.R() < 0.6,
      postigos = taller.R() < 0.55 ? taller.uno(PINTURAS_DE_PUERTA) : 0;
    return {
      alto: ALTO_DE_LAS_PAREDES.chalet,
      col: taller.uno(PINTURAS.chalet),
      zocalo: piedra ? { h: 1, mat: 'piedra', col: '#b8a88f' } : { h: 0.8, mat: 'ladrillo', col: '#ffffff' },
      ventanas: [ventana(ventanaX, 1, 1.9, 1.3, { marco: madera, mmat: 'madera', hojas: 3, trav: [0.5], postigos })],
      entrada: puerta(puertaX, 1.02, 2.15, { col: madera, marco: madera, mm: 'madera', filas: 4 }),
      porton: puerta(cocheraX, PORTON_ANCHO, 2.25, { tipo: 'porton', col: madera, mat: 'madera', filas: 5, marco: madera }),
      reja: postigos ? 0 : 'rombos',
      techo: { clase: taller.uno(['hastial', 'cuatro', 'dos']) }
    };
  },
  // líneas rectas, bandas y ventana apaisada
  racional(taller, casa) {
    const { ancho, puertaX, cocheraX, ventanaX, hierro } = casa,
      alto = ALTO_DE_LAS_PAREDES.racional,
      redonda = taller.R() < 0.5;
    return {
      alto,
      col: taller.uno(PINTURAS.racional),
      zocalo: { h: 0.4, mat: 'piedra', col: '#8f897e' },
      ventanas: [ventana(ventanaX, 1.05, redonda ? 2.1 : 2.8, 1.15, { marco: hierro, hojas: 4, g: 0.04, gm: 0.03 })],
      entrada: puerta(puertaX, 1.15, 2.3, { tipo: 'vidrio', piso: 0, hojas: 1, marco: hierro }),
      porton: puerta(cocheraX, PORTON_ANCHO, 2.35, { tipo: 'porton', col: '#7d837f', mat: 'liso', filas: 2, cols: 4, marco: hierro }),
      reja: 'lineas',
      altoDelAire: 2.7,
      ladoDelFarol: -0.78, // del otro lado está el paño
      techo: { clase: 'azotea', pretil: 0.95 },
      adorna() {
        const losaDesde = max(-ancho / 2, ventanaX - 2.2),
          losaHasta = puertaX + 1.8;
        ponLosaVolada(taller, (losaDesde + losaHasta) / 2, 2.45, losaHasta - losaDesde, 0.75, '#c9c4b8');
        if (!taller.d) return;
        for (const altura of [0.25, 0.42, 0.59])
          taller.caja('liso', 0, alto + altura, 0.03, ancho, 0.06, 0.06, { col: '#e4dfd3', sin: 'neo' });
        if (redonda) ponOjoDeBuey(taller, puertaX - 1.25, 1.75, 0.34, hierro);
        // el paño que sube al lado de la puerta y corta las bandas
        const desde = puertaX + 0.62,
          hasta = cocheraX - PORTON_ANCHO / 2 - 0.04,
          entero = Math.min(0.9, hasta - desde);
        taller.caja('revoque', (desde + hasta) / 2, 0, 0.1, entero, alto + 1.2, 0.2, { col: '#d8d0bd', sin: 'n' });
        taller.caja('revoque', (desde + hasta) / 2, 0, 0.14, entero / 3, alto + 1.35, 0.28, { col: '#d8d0bd', sin: 'n' });
      }
    };
  },
  // ladrillo a la vista entre vigas de hormigón
  ladrillo(taller, casa) {
    const { ancho, puertaX, cocheraX, ventanaX, madera } = casa,
      alto = ALTO_DE_LAS_PAREDES.ladrillo,
      piso = taller.R() < 0.5;
    return {
      alto,
      mat: 'ladrillo',
      col: '#ffffff',
      zocalo: { h: 0.3, mat: 'hormigon', col: '#a8a297' },
      ventanas: [
        piso
          ? ventana(ventanaX - 0.2, 0.32, 2.2, 2.05, { marco: MARCO_OSCURO, hojas: 2, trav: [0.3] })
          : ventana(ventanaX - 0.2, 0.95, 2.4, 1.35, { marco: MARCO_OSCURO, hojas: 3 })
      ],
      entrada: puerta(puertaX, 1.1, 2.3, { col: madera, marco: MARCO_OSCURO, filas: 6 }),
      porton: puerta(cocheraX, PORTON_ANCHO, 2.35, { tipo: 'enrollar', col: '#8b8f8d', marco: MARCO_OSCURO }),
      reja: 'recta',
      techo: { clase: 'azotea', pretil: 0.35, mat: 'hormigon', col: '#b9b4a9' },
      adorna() {
        ponLosaVolada(taller, 0, alto - 0.3, ancho + 0.2, 0.95, '#b9b4a9');
        if (taller.d)
          for (const x of [puertaX + 0.95, -ancho / 2 + 0.12])
            taller.caja('hormigon', x, 0, 0.06, 0.24, alto - 0.3, 0.12, { col: '#b9b4a9', sin: 'n' });
      }
    };
  },
  // cubos lisos: el de la cochera más bajo y el otro, más alto y con madera
  moderna(taller, casa) {
    const { ancho, puertaX, cocheraX, ventanaX, madera } = casa,
      alto = ALTO_DE_LAS_PAREDES.moderna,
      hastaElCubo = puertaX + 0.95;
    return {
      alto,
      col: taller.uno(PINTURAS.moderna),
      ventanas: [ventana(ventanaX, 0.75, 2.7, 1.55, { marco: MARCO_OSCURO, hojas: 2, g: 0.045, alf: 0 })],
      entrada: puerta(puertaX, 1.15, 2.5, { col: madera, marco: MARCO_OSCURO, filas: 1 }),
      porton: puerta(cocheraX, PORTON_ANCHO, 2.4, {
        tipo: 'porton',
        col: '#3a3f41',
        mat: 'liso',
        filas: 1,
        marco: MARCO_OSCURO,
        lamas: madera
      }),
      reja: 0,
      sinPersiana: 1,
      techo: { clase: 'azotea', pretil: 0.4 },
      adorna() {
        const medio = (hastaElCubo - ancho / 2) / 2,
          largo = hastaElCubo + ancho / 2;
        taller.caja('revoque', medio, alto - 0.35, -0.6, largo + 0.1, 1.45, 2.1, { col: '#5b5f60', fijo: 1, piso: 1 });
        taller.caja('madera', medio, alto - 0.22, 0.46, largo - 0.3, 1.18, 0.03, { col: madera, sin: 'n', fijo: 1 });
      }
    };
  },
  // la que cada familia fue haciendo: frente chato, alero de chapa y zócalo de piedra
  sencilla(taller, casa) {
    const { ancho, puertaX, cocheraX, ventanaX, pintura, chapa } = casa,
      alto = ALTO_DE_LAS_PAREDES.sencilla,
      conAlero = taller.R() < 0.6,
      deAUna = taller.R() < 0.6,
      medida = { marco: MARCO_CLARO, hojas: 2 };
    return {
      alto,
      col: taller.uno(PINTURAS.sencilla),
      zocalo: taller.uno([
        { h: 0.95, mat: 'piedra', col: '#a99a86' },
        { h: 0.7, mat: 'ladrillo', col: '#ffffff' },
        { h: 0.45, col: '#8b8577' }
      ]),
      ventanas: deAUna
        ? [ventana(ventanaX - 1.05, 1, 1.15, 1.25, medida), ventana(ventanaX + 1.05, 1, 1.15, 1.25, medida)]
        : [ventana(ventanaX, 1, 1.7, 1.25, medida)],
      entrada: puerta(puertaX, 0.98, 2.1, { col: pintura, marco: MARCO_CLARO, mat: 'liso', filas: 3 }),
      porton: puerta(cocheraX, PORTON_ANCHO, 2.3, {
        tipo: 'porton',
        col: taller.uno(['#e4e0d6', pintura, '#8a8f8c']),
        mat: 'liso',
        filas: 2,
        cols: 4,
        marco: MARCO_CLARO,
        vidrios: 1
      }),
      reja: taller.uno(['recta', 'rombos', 'aros']),
      altoDelAire: conAlero ? 0 : 2.3, // sin lugar entre la ventana y el alero, no hay equipo al frente
      techo: { clase: 'azotea', pretil: conAlero ? 0.85 : 0.5 },
      adorna() {
        if (conAlero) ponAleroDeChapa(taller, 0, alto - 0.1, ancho, 0.85, 0.75, chapa);
        else ponLosaVolada(taller, puertaX, 2.4, 1.9, 0.8, '#c9c4b8');
      }
    };
  }
};

// ventana redonda, con su marco
function ponOjoDeBuey(taller, x, y, radio, col) {
  taller.cristal(x, y - radio, radio * 2, radio * 2, 0.02, { arco: 'redondo', luz: 0.4 });
  const aro = Array.from({ length: 13 }, (_, i) => [
    x + Math.cos((i * Math.PI) / 6) * radio,
    y + Math.sin((i * Math.PI) / 6) * radio,
    0.03
  ]);
  taller.tubo('metal', aro, 0.035, 4, { col });
}

function ponMoldurasItalianas(taller, { ancho, puertaX }, balaustres) {
  const alto = ALTO_DE_LAS_PAREDES.italiana,
    claro = { col: MARCO_CLARO };
  taller.caja('liso', 0, alto - 0.35, 0.05, ancho, 0.1, 0.1, { ...claro, sin: 'neo', fijo: 1 });
  taller.caja('liso', 0, alto - 0.02, 0.14, ancho + 0.1, 0.16, 0.28, { ...claro, piso: 1, fijo: 1, sin: 'n' });
  taller.caja('liso', 0, alto + 0.14, 0.19, ancho + 0.2, 0.09, 0.38, { ...claro, piso: 1, fijo: 1, sin: 'n' });
  if (!taller.d) return;
  for (const x of [-ancho / 2 + 0.2, puertaX - 1, puertaX + 1, ancho / 2 - 0.2])
    taller.caja('liso', x, 0, 0.04, 0.36, alto - 0.35, 0.1, { ...claro, sin: 'ntb' });
  const dentellones = round(ancho / 0.3);
  for (let i = 0; i < dentellones; i++)
    taller.caja('liso', -ancho / 2 + (ancho * (i + 0.5)) / dentellones, alto - 0.16, 0.07, 0.13, 0.13, 0.12, { ...claro, sin: 'nt' });
  if (!balaustres) taller.caja('liso', puertaX, alto + 0.3, 0.05, 1.7, 0.5, 0.08, { ...claro, sin: 'n' });
}

// ───── armado ─────
function levantaParedes(taller, casa, frente, construye) {
  const { ancho, fondo, lateral } = casa,
    { alto, zocalo } = frente,
    muroDelFrente = { mat: frente.mat, col: frente.col, zoc: zocalo };
  const comun = { marco: MARCO_CLARO };
  construye.cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: frente.techo.clase === 'azotea' ? lateral : frente.col,
    ms: muroDelFrente,
    s: [...frente.ventanas, frente.entrada, frente.porton],
    e: [ventana(fondo * 0.22, 1, 1.1, 1.1, comun), ventana(-fondo * 0.2, 1, 1.1, 1.1, comun)],
    o: [ventana(-fondo * 0.24, 0.95, 1.4, 1.2, comun), ventana(fondo * 0.2, 1.45, 0.7, 0.6, comun)],
    n: [
      ventana(-ancho * 0.3, 0.95, 1.4, 1.2, comun),
      puerta(ancho * 0.02, 0.9, 2.1, { col: '#8a8f8c', mat: 'liso', filas: 2 }),
      ventana(ancho * 0.3, 1.35, 0.9, 0.7, comun)
    ]
  });
}

// el primer hueco de pared, abajo, donde el medidor no pisa una ventana, la puerta ni el portón
function lugarDelMedidor({ ancho, puertaX }, { ventanas, entrada, porton }) {
  const ALTURA = 0.95,
    MEDIO = 0.36,
    abajo = [...ventanas, entrada, porton].filter(vano => (vano.y || 0) < ALTURA + 0.08);
  return [-ancho / 2 + 0.65, puertaX - 1.4, puertaX + 0.95].find(x => abajo.every(vano => Math.abs(x - vano.x) > vano.w / 2 + MEDIO));
}
function visteElFrente(taller, casa, frente) {
  const { ancho, fondo, hierro, persiana, colorPersiana } = casa;
  taller.lado('s', ancho, fondo, () => {
    for (const vano of frente.ventanas) {
      if (!frente.sinPersiana && !vano.postigos) ponPersiana(taller, vano, persiana, colorPersiana);
      if (frente.reja) ponReja(taller, vano, frente.reja, hierro);
    }
    if (frente.porton.lamas) ponPortonDeLamas(taller, frente.porton, frente.porton.lamas);
    if (frente.porton.vidrios) ponVidriosDePorton(taller, frente.porton);
    if (frente.adorna) frente.adorna();
    const lugar = lugarDelMedidor(casa, frente);
    if (lugar !== undefined) ponMedidorDeGas(taller, lugar);
  });
}

function techaLaCasa(taller, casa, frente, construye) {
  const { ancho, fondo, cocheraX, teja, i } = casa,
    { alto, techo } = frente,
    muro = { col: frente.col },
    datosTecho = { muro, col: teja, al: 0.55 };
  if (techo.clase === 'azotea') {
    construye.azotea(taller, ancho, fondo, alto, { p: techo.pretil, mat: techo.mat, col: techo.col || frente.col });
    if (techo.pretil < 0.35)
      taller.lado('s', ancho, fondo, () => construye.balaustrada(taller, -ancho / 2 + 0.2, ancho / 2 - 0.2, alto + 0.3, -0.1, { h: 0.75 }));
  } else if (techo.clase === 'cuatro') construye.cuatroAguas(taller, ancho, fondo, alto, 2.2, datosTecho);
  else construye.dosAguas(taller, ancho, fondo, alto, 2.2, datosTecho);
  if (techo.clase === 'hastial') {
    taller.en(cocheraX - 0.1, 0, fondo / 2 - 0.8, Math.PI / 2, () =>
      construye.dosAguas(taller, 2.6, 3.9, alto - 0.05, 1.7, { ...datosTecho, al: 0.3, av: 0.32, canaleta: 0, ojo: 0 })
    );
    taller.lado('s', ancho, fondo, () => {
      for (const lado of [-1, 1]) ponMensula(taller, cocheraX - 0.1 + lado * 1.72, alto - 0.08, 0.46, casa.madera);
    });
  }
  const conTejas = techo.clase !== 'azotea',
    altoTanque = alto + (conTejas ? 0.9 : 0.5);
  if (!conTejas) taller.caja('ladrillo', ancho * 0.28, alto, -fondo * 0.28, 1.5, 0.5, 1.5, { fijo: 1 });
  construye.tanque(taller, ancho * 0.28, altoTanque, -fondo * 0.28, 0.5, ['#33506b', '#4a4f52', '#b9b3a4'][i % 3]);
  if (conTejas) construye.chimenea(taller, -ancho * 0.3, alto + 0.5, -fondo * 0.2, 2.6);
  construye.antena(taller, -ancho * 0.1, alto + (conTejas ? 2.2 : 0), -0.4, 1.7);
}

// cerco, pilar de la luz, plantas y equipo de aire
function arreglaElFrente(taller, casa, frente, construye) {
  const { ancho, fondo, puertaX, cocheraX, jardin, hierro, lateral, cerco, cercoDeLadrillo } = casa,
    pintura = frente.mat ? lateral : frente.col,
    datos = { material: cercoDeLadrillo ? 'ladrillo' : 'revoque', col: cercoDeLadrillo ? '#ffffff' : pintura, hierro },
    izquierda = -ancho / 2 - 0.25;
  taller.caja('vereda', puertaX, 0, fondo / 2 + max(0.65, jardin / 2), 1.3, 0.07, max(1.3, jardin), { col: '#cfc3b0' });
  taller.caja('hormigon', cocheraX, 0, fondo / 2 + max(0.4, jardin / 2), 3, 0.04, max(0.8, jardin), { col: '#aaa59a' });
  taller.lado('s', ancho, fondo, () => {
    if (jardin > 0.9) {
      ponCerco(taller, cerco, [[izquierda + 0.15, puertaX - LUGAR_DE_LA_PUERTA]], jardin - 0.12, datos);
      ponPilarDeLuz(taller, ancho / 2 - 0.3, jardin - 0.2, datos.material, datos.col);
    }
    construye.farol(taller, puertaX + (frente.ladoDelFarol || 0.8), 2.05);
    if (frente.altoDelAire && casa.aireAlFrente) construye.aire(taller, izquierda + 0.9, frente.altoDelAire);
    const FLORES = ['#5d7a43', '#6f8c4c', '#a55f68', '#c2934a', '#56743f', '#8c6a94'];
    if (taller.d && jardin > 0.5)
      for (let x = izquierda + 0.6; x < puertaX - 1; x += taller.entre(0.7, 1.5))
        taller.mata(x, 0, 0.42, 0.38, taller.entre(0.4, 0.85), taller.uno(FLORES), 6, 0.28);
  });
  taller.lado('e', ancho, fondo, () => construye.aire(taller, casa.aireAlCostado, 0.5));
}

// «construye» son los cuerpos y techos de edificios.js
export function casaDeBarrio(taller, lote, medidas, opciones, construye) {
  const casa = sorteaCasa(taller, lote, medidas, construye.METROS),
    frente = MANERAS[opciones.manera || 'sencilla'](taller, casa);
  taller.puerta = [casa.puertaX, casa.fondo / 2 + 0.15];
  levantaParedes(taller, casa, frente, construye);
  visteElFrente(taller, casa, frente);
  techaLaCasa(taller, casa, frente, construye);
  arreglaElFrente(taller, casa, frente, construye);
}
