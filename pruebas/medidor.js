/* Economía Espejo · cuánto tarda en dibujarse el pueblo y cómo se ve, siempre con las mismas ocho fotos (cuatro lugares, de día y de noche).
   La gente, la hora y la cámara son las mismas en cada corrida, así dos versiones del juego se comparan punto por punto (la gente puede quedar apenas distinta). Desde la raíz:
     node pruebas/medidor.js                         saca las fotos y mide el juego como está
     node pruebas/medidor.js --contra ../antes       abre también esa otra copia del juego, mide las dos por turnos y dice en qué cambió la imagen
     node pruebas/medidor.js --contra ../antes --iguales     además falla si en alguna foto cambió más de un punto cada dos mil: para cuando se ordena sin querer cambiar lo que se ve
     --gente 400     con otra cantidad de gente (si no, 1.000)          --fotos carpeta     dónde dejarlas
   La copia de antes se saca con: git worktree add ../antes HEAD   (si el cambio ya está guardado, el commit anterior: HEAD~1)
   Los tiempos esperan a que la placa termine cada cuadro, así que dan más que jugando: sirven para comparar, no para decir a cuánto anda. */
'use strict';
const fs = require('fs');
const sistema = require('os');
const path = require('path');
const { RAIZ } = require('./carga.js');
const { abreJuego } = require('./navegador.js');

const LUGARES = {
  // corridos desde la iglesia; r: qué tan lejos está la cámara; a y e: hacia dónde y desde qué altura mira
  calle: { x: 34, y: 1.8, z: 2, r: 14, a: 0, e: 0.05 },
  esquina: { x: -46, y: 1.8, z: -40, r: 20, a: 2.4, e: 0.12 },
  barrio: { x: 60, y: 3, z: 70, r: 70, a: 0.8, e: 0.42 },
  aire: { x: 21, y: 5, z: 4, r: 150, a: 1.42, e: 0.5 }
};
const HORAS = { dia: 10, noche: 21.5 };
const SE_NOTA = 4; // de 255: una diferencia menor en un color no se distingue
const PARTE_QUE_PUEDE_CAMBIAR = 0.0005; // de los puntos de la foto, con --iguales: algo chico y lejano puede entrar ahí, por eso siempre se dice cuánto cambió
const TRAMOS_DE_LA_MANIANA = 18; // hasta que la gente está en la calle; entre uno y otro se espera la ropa de los que salieron
const CUADROS_POR_TRAMO = 50;
const TURNOS = 8; // veces que mide cada versión, alternadas: la máquina se calienta y se frena a mitad de camino
const PASOS_DEL_RECORRIDO = 60; // de ida, y otros tantos de vuelta
const CUADROS_POR_TURNO = 9; // múltiplo de tres: la sombra se rehace un cuadro de cada tres

// Lo que corre dentro del juego: el reloj deja de andar solo y cada cuadro se pide a mano
const PONE_A_MANO = `(() => {
  window.requestAnimationFrame = () => 0;
  let bajando = 0;
  for (const pide of ['fetch', 'createImageBitmap']) {
    const original = window[pide].bind(window);
    window[pide] = (...algo) => {
      bajando++;
      return original(...algo).finally(() => bajando--);
    };
  }
  // La ropa y la cara de cada persona se bajan cuando se la mira: se dibuja sin que pase el tiempo hasta que no se pide nada más.
  // Siempre de a doce cuadros: la pose de los que están lejos se rehace cada dos o tres, y dos copias tienen que quedar en el mismo
  window.llegaTodo = async () => {
    const tope = performance.now() + 60000;
    for (let dibujados = 1, seguidas = 0; performance.now() < tope; dibujados++) {
      Pueblo.frame(0);
      await new Promise(sigue => setTimeout(sigue, 4));
      seguidas = bajando ? 0 : seguidas + 1;
      if (seguidas >= 5 && dibujados % 12 === 0) return true;
    }
    return false;
  };
  window.pasaCuadros = (cuantos, segundos) => {
    for (let i = 0; i < cuantos; i++) Pueblo.frame(segundos);
  };
  window.dibujaHastaTerminar = () => {
    const placa = Pueblo.vista3._g.ren.getContext();
    Pueblo.frame(0.001);
    placa.bindFramebuffer(placa.FRAMEBUFFER, null);
    placa.readPixels(0, 0, 1, 1, placa.RGBA, placa.UNSIGNED_BYTE, new Uint8Array(4));
  };
})(); 1`;
const EMPIEZA_LA_MANIANA = `(() => {
  azarDeCero();
  Pueblo.world = A;
  comienza();
  dia();
  reloj = 7.6;
  interfaz.play = true;
  Pueblo.speed = RITMO; // sin esto nadie sale a la calle
  Pueblo.vista3.calidad(0);
})(); 1`;
const SIGUE_LA_MANIANA = `(() => {
  for (let i = 0; i < ${CUADROS_POR_TRAMO}; i++) {
    reloj += 0.05 / HORA();
    Pueblo.hora = reloj;
    late();
    Pueblo.frame(0.05);
  }
})(); 1`;
const FRENA_EL_RELOJ = `(() => {
  interfaz.play = false;
  Pueblo.speed = 0;
  Pueblo.vista3.calidad(2);
  Pueblo.vista3._g.esca = 1;
  return Pueblo.vivos3().walkers.filter(persona => persona.path && !persona.hold).length;
})()`;
const miraDesde = (lugar, hora) => `(() => {
  const iglesia = Pueblo.vista3._g.K.donde('igl'), lugar = ${JSON.stringify(lugar)};
  Pueblo.hora = ${hora};
  Pueblo.vista3.zoom(1);
  Object.assign(Pueblo.vista3._g.ob, lugar, { x: iglesia.x + lugar.x, z: iglesia.z + lugar.z });
  Pueblo.vista3._g.ya();
  pasaCuadros(24, 0.05);
})(); 1`;
const SACA_FOTO = `(() => {
  const { ren } = Pueblo.vista3._g, placa = ren.getContext(), ancho = placa.drawingBufferWidth, alto = placa.drawingBufferHeight;
  let pedidos = 0; // el promedio de tres cuadros, porque la sombra se rehace en uno de cada tres
  for (let i = 0; i < 3; i++) {
    pasaCuadros(1, 0);
    pedidos += ren.info.render.calls / 3;
  }
  const puntos = new Uint8Array(ancho * alto * 4);
  placa.bindFramebuffer(placa.FRAMEBUFFER, null);
  placa.readPixels(0, 0, ancho, alto, placa.RGBA, placa.UNSIGNED_BYTE, puntos);
  let letras = '';
  for (let i = 0; i < puntos.length; i += 32768) letras += String.fromCharCode.apply(null, puntos.subarray(i, i + 32768));
  return { foto: ren.domElement.toDataURL('image/jpeg', 0.9).split(',')[1], puntos: btoa(letras), pedidos: Math.round(pedidos) };
})()`;
const CRONOMETRA = `(() => {
  dibujaHastaTerminar();
  const comienzo = performance.now();
  for (let i = 0; i < ${CUADROS_POR_TURNO}; i++) dibujaHastaTerminar();
  return (performance.now() - comienzo) / ${CUADROS_POR_TURNO};
})()`;

// La cámara cruza el pueblo subiendo y vuelve: ahí cambian de detalle las casas, y se vería un tirón. La primera pasada no cuenta: prepara la placa
const RECORRE = `(() => {
  const { ob: camara, K: casas, ya } = Pueblo.vista3._g, iglesia = casas.donde('igl'), tiempos = [];
  Pueblo.hora = ${HORAS.dia};
  Pueblo.vista3.zoom(1);
  for (let paso = -2 * ${PASOS_DEL_RECORRIDO}; paso < 2 * ${PASOS_DEL_RECORRIDO}; paso++) {
    const parte = 1 - Math.abs(Math.abs(paso) / ${PASOS_DEL_RECORRIDO} - 1);
    Object.assign(camara, { x: iglesia.x - 100 + parte * 200, y: 2, z: iglesia.z + 38, r: 14 + parte * 260, a: 1.57, e: 0.1 + parte * 0.6 });
    ya();
    const comienzo = performance.now();
    dibujaHastaTerminar();
    if (paso >= 0) tiempos.push(performance.now() - comienzo);
  }
  return tiempos;
})()`;

function leeOpciones(argumentos) {
  const valorDe = (nombre, siFalta) => {
    const lugar = argumentos.indexOf(nombre);
    return lugar < 0 ? siFalta : argumentos[lugar + 1];
  };
  const contra = valorDe('--contra', null),
    iguales = argumentos.includes('--iguales');
  if (contra === undefined || (contra && !fs.existsSync(path.join(contra, 'index.html')))) throw new Error('en --contra no hay una copia del juego');
  if (iguales && !contra) throw new Error('--iguales necesita --contra: sin otra copia no hay con qué comparar');
  return {
    gente: Number(valorDe('--gente', 1000)),
    contra: contra && path.resolve(contra),
    iguales,
    fotos: path.resolve(valorDe('--fotos', path.join(sistema.tmpdir(), 'economia-espejo-fotos')))
  };
}

async function esperaLaRopa(juego) {
  if (!(await juego.evalua('llegaTodo()'))) throw new Error('no terminaron de bajar los modelos de la gente');
}

async function abrePueblo(carpeta, gente) {
  const juego = await abreJuego(carpeta, { detenido: true });
  if (!juego) return null;
  try {
    await juego.evalua(`interfaz.lug = Motor.lugar({ gente: ${gente} }); armaP({}); 1`);
    await juego.espera(500);
    if (!(await juego.hasta('!seEstaArmando()', 90))) throw new Error('el pueblo no se terminó de armar');
    await juego.evalua(PONE_A_MANO);
    await juego.evalua(EMPIEZA_LA_MANIANA);
    for (let tramo = 0; tramo < TRAMOS_DE_LA_MANIANA; tramo++) {
      await juego.evalua(SIGUE_LA_MANIANA);
      await esperaLaRopa(juego); // si llegara con la gente ya quieta, cada copia la dejaría parada un poco distinto
    }
    const caminando = await juego.evalua(FRENA_EL_RELOJ);
    if (!caminando) throw new Error('no hay nadie caminando: las fotos serían de un pueblo vacío');
    console.log(`${carpeta}: ${caminando} personas caminando`);
  } catch (error) {
    juego.cierra(); // si no, queda un Chrome abierto usando la placa
    throw error;
  }
  return juego;
}

const elDelMedio = valores => [...valores].sort((uno, otro) => uno - otro)[valores.length >> 1]; // un turno trabado no lo mueve
const milesimas = valor => valor.toFixed(1).replace('.', ',');

// qué parte de los puntos se ve distinta
function parteDistinta(antes, ahora) {
  const viejos = Buffer.from(antes, 'base64'),
    nuevos = Buffer.from(ahora, 'base64');
  let distintos = 0;
  for (let i = 0; i < viejos.length; i += 4)
    if ([0, 1, 2].some(color => Math.abs(viejos[i + color] - nuevos[i + color]) > SE_NOTA)) distintos++;
  return distintos / (viejos.length / 4);
}

async function cronometraPorTurnos(juegos) {
  const tiempos = juegos.map(() => []);
  for (let turno = 0; turno < TURNOS; turno++) {
    const orden = juegos.map((_, i) => i);
    if (turno % 2) orden.reverse();
    for (const i of orden) tiempos[i].push(await juegos[i].evalua(CRONOMETRA));
  }
  return tiempos;
}

function cuentaTiempos(lugar, tiempos) {
  const [ahora, antes] = tiempos;
  if (!antes) return `${lugar}: ${milesimas(elDelMedio(ahora))} milésimas por cuadro`;
  const aFavor = antes.filter((tiempo, i) => tiempo > ahora[i]).length;
  return (
    `${lugar}: antes ${milesimas(elDelMedio(antes))}, ahora ${milesimas(elDelMedio(ahora))} milésimas por cuadro ` +
    `(tardó menos en ${aFavor} de ${antes.length} turnos; cerca de la mitad quiere decir que da igual)`
  );
}

async function paraLaCamara(juego, lugar, hora) {
  await juego.evalua(miraDesde(lugar, hora));
  await esperaLaRopa(juego);
  await juego.evalua('pasaCuadros(24, 0.05); 1'); // los recién vestidos terminan de acomodarse
}

async function comparaLugar(juegos, lugar, momento, opciones) {
  const nombre = `${lugar}-${momento}`;
  await Promise.all(juegos.map(juego => paraLaCamara(juego, LUGARES[lugar], HORAS[momento])));
  const tomas = [];
  for (const juego of juegos) tomas.push(await juego.evalua(SACA_FOTO));
  tomas.forEach((toma, i) => fs.writeFileSync(path.join(opciones.fotos, `${nombre}${i ? '-antes' : ''}.jpg`), toma.foto, 'base64'));
  const [ahora, antes] = tomas;
  console.log(`\n${nombre}: ${antes ? antes.pedidos + ' → ' : ''}${ahora.pedidos} pedidos de dibujo por cuadro`);
  const cambio = antes ? parteDistinta(antes.puntos, ahora.puntos) : 0;
  if (antes) console.log(`  puntos que cambiaron: ${(cambio * 100).toFixed(4).replace('.', ',')}%`);
  if (momento === 'dia') console.log('  ' + cuentaTiempos(lugar, await cronometraPorTurnos(juegos)));
  return cambio;
}

async function cuentaElRecorrido(juegos) {
  console.log('\nrecorrido, con la cámara en movimiento:');
  for (const [i, juego] of juegos.entries()) {
    const tiempos = await juego.evalua(RECORRE);
    console.log(
      `  ${i ? 'antes' : 'ahora'}: ${milesimas(elDelMedio(tiempos))} milésimas por cuadro; el que más tardó, ${milesimas(Math.max(...tiempos))}`
    );
  }
}

(async () => {
  const juegos = [];
  try {
    const opciones = leeOpciones(process.argv.slice(2));
    fs.mkdirSync(opciones.fotos, { recursive: true });
    for (const carpeta of opciones.contra ? [RAIZ, opciones.contra] : [RAIZ]) {
      const juego = await abrePueblo(carpeta, opciones.gente);
      if (!juego) {
        console.log('Medidor: no se probó, falta Chrome');
        process.exit(3);
      }
      juegos.push(juego);
    }
    const cambios = [];
    for (const momento in HORAS) for (const lugar in LUGARES) cambios.push(await comparaLugar(juegos, lugar, momento, opciones));
    await cuentaElRecorrido(juegos);
    for (const juego of juegos) {
      const errores = await juego.evalua('__mal.slice(0, 3).join(" | ")');
      if (errores) throw new Error('la página dio errores: ' + errores);
    }
    console.log('\nfotos en ' + opciones.fotos);
    if (opciones.iguales && cambios.some(cambio => cambio > PARTE_QUE_PUEDE_CAMBIAR)) throw new Error('la imagen cambió');
  } catch (error) {
    console.log('MAL  ' + error.message);
    process.exitCode = 1;
  } finally {
    juegos.forEach(juego => juego.cierra());
  }
  setTimeout(() => process.exit(), 1200); // el tiempo de borrar el perfil de Chrome
})();
