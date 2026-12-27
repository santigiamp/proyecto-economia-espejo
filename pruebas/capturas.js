/* Economía Espejo · prueba en pantalla: comprueba que el 3D muestre cada cosa cuando corresponde y deja pocas fotos para mirar.
   Uso: node pruebas/capturas.js [carpeta donde dejar las fotos]      con SIN_PLACA=1 si la máquina no tiene placa de video */
'use strict';
const fs = require('fs');
const sistema = require('os');
const path = require('path');
const { juez } = require('./carga.js');
const { abreJuego } = require('./navegador.js');

const CARPETA = path.resolve(process.argv[2] || path.join(sistema.tmpdir(), 'economia-espejo-capturas'));
const CALLE = { x: 48, y: 2, z: 51, r: 90, a: 1.2, e: 0.45 };
const CAMPO = { x: 443, y: 4, z: -140, r: 130, a: 1.57, e: 0.15 }; // las arboledas, vistas desde el sur
const HAY_ARBOLEDAS = `Pueblo.vista3._g.esc.getObjectByName('arboledas').visible`;
const HAY_FOTO_EN_EL_SUELO = `(m => !!(m.asfalto.normalMap && /texturas/.test(m.asfalto.map.image.src) && /texturas/.test(m.vereda.map.image.src)))(Pueblo.vista3._g.S.mat)`;

// `zoom(1)` corta el viaje que la cámara venga haciendo
const mirando = lugar => `Pueblo.vista3.zoom(1); Object.assign(Pueblo.vista3._g.ob, ${JSON.stringify(lugar)}); Pueblo.vista3._g.ya();`;

function sacaFotos(juego) {
  fs.mkdirSync(CARPETA, { recursive: true });
  return async nombre => {
    const captura = await juego.manda('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    fs.writeFileSync(path.join(CARPETA, nombre + '.jpg'), Buffer.from(captura.data, 'base64'));
  };
}

// pone la hora y la cámara, y espera a que se dibuje
async function acomoda(juego, hora, lugar) {
  await juego.evalua(`Pueblo.hora = ${hora}; ${mirando(lugar)} 1`);
  await juego.espera(1500);
  await juego.evalua(`Pueblo.hora = ${hora}; ${mirando(lugar)} new Promise(sigue => requestAnimationFrame(() => requestAnimationFrame(() => sigue(1))))`);
}

async function pruebaElComienzo(juego, anota, foto) {
  anota(!(await juego.evalua(HAY_ARBOLEDAS)), 'al empezar de cero no hay arboledas: todavía no hay quien las plante');
  await foto('1-inicio');
  await juego.evalua(`comienza(); 1`);
  anota(await juego.hasta(HAY_ARBOLEDAS, 10), 'con el pueblo empezado, están');
  await juego.evalua(`reset(); 1`);
  anota(await juego.hasta('!' + HAY_ARBOLEDAS, 10), 'al volver a empezar, no están');
  await juego.evalua(`comienza(); 1`);
  await juego.hasta(HAY_ARBOLEDAS, 10);
  await juego.espera(3000); // la cámara termina de viajar
}

async function pruebaConTexturas(anota) {
  const juego = await abreJuego();
  if (!juego) return false;
  try {
    const foto = sacaFotos(juego);
    anota(await juego.hasta(HAY_FOTO_EN_EL_SUELO, 20), 'las superficies reales llegan a la calle y a la vereda');
    await pruebaElComienzo(juego, anota, foto);
    await foto('2-pueblo');
    await acomoda(juego, 15, CALLE);
    await foto('3-calle-de-dia');
    await acomoda(juego, 22, CALLE);
    await foto('4-calle-de-noche');
    await acomoda(juego, 10, CAMPO);
    await foto('5-arboledas');
    await juego.mide(390, 844);
    await acomoda(juego, 15, CALLE);
    await foto('6-celular');
    anota(!(await juego.evalua('__mal.length')), 'sin errores en la página ' + (await juego.evalua('__mal.slice(0, 3).join()')));
  } finally {
    juego.cierra();
  }
  return true;
}

async function pruebaSinTexturas(anota) {
  const juego = await abreJuego(undefined, { bloquea: ['*/tres/texturas/*'] });
  try {
    anota(!(await juego.evalua(HAY_FOTO_EN_EL_SUELO)), 'si no se pueden bajar las texturas, el juego abre igual, con las dibujadas');
    anota(!(await juego.evalua('__mal.length')), 'y sin errores ' + (await juego.evalua('__mal.slice(0, 3).join()')));
    await sacaFotos(juego)('7-sin-texturas');
  } finally {
    juego.cierra();
  }
}

(async () => {
  const tribunal = juez('Capturas');
  try {
    if (!(await pruebaConTexturas(tribunal.ve))) {
      console.log('Capturas: no se probó, falta Chrome');
      process.exit(3);
    }
    await pruebaSinTexturas(tribunal.ve);
    console.log('fotos en ' + CARPETA);
  } catch (error) {
    tribunal.ve(false, 'se cortó: ' + error.message);
  }
  tribunal.fin();
  setTimeout(() => process.exit(), 1200); // el tiempo de borrar el perfil de Chrome
})();
