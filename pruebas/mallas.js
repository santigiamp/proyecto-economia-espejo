/* Economía Espejo · prueba en pantalla: lo que se dibuja de los edificios es lo que hay en el pueblo, por más que haya cambiado muchas veces.
   Primero junta, saca, esconde y repinta trozos al azar y los compara con una lista simple. Después hace cambiar el pueblo (obras, locales
   que cierran, terrenos libres, ventanas, otra partida) y lo compara con el mismo pueblo dibujado de cero, y con lo que le llegó a la placa.
   Uso: node pruebas/mallas.js [semilla]      con SIN_PLACA=1 si la máquina no tiene placa de video */
'use strict';
const { juez } = require('./carga.js');
const { abreJuego } = require('./navegador.js');

const SEMILLAS = process.argv[2] ? [Number(process.argv[2])] : [7, 11, 23];
const PASOS = 600; // cuántas cosas al azar se le hacen a los trozos con cada semilla
const VUELTAS = 6; // cuántas veces se cambia todo para ver si queda algo guardado de más
const MIRADAS = {
  'de cerca y de día': { hora: 10, x: 34, y: 1.8, z: 2, r: 14, a: 0, e: 0.05 },
  'de lejos y de noche': { hora: 21.5, x: 21, y: 5, z: 4, r: 150, a: 1.42, e: 0.5 }
};

// Corre dentro de la página: herramientas para comparar triángulos
const HERRAMIENTAS = `(() => {
  window.requestAnimationFrame = () => 0; // los cuadros se piden a mano
  const SI_FALTA = { color: 1 };
  // cada triángulo en una letra larga, para poder comparar sin importar el orden ni en qué malla está
  window.triangulosDe = (malla, atributos) => {
    const { index: indice, attributes, drawRange } = malla.geometry;
    if (!indice) return []; // todavía no le llegó nada
    const cuantos = Math.min(drawRange.count, indice.count),
      lista = [];
    const punto = i => atributos.map(([nombre, paso]) => {
      const atributo = attributes[nombre];
      return Array.from({ length: paso }, (_, j) => (atributo ? atributo.array[i * paso + j] : SI_FALTA[nombre] || 0)).join();
    }).join('/');
    for (let i = 0; i < cuantos; i += 3) lista.push([0, 1, 2].map(j => punto(indice.array[i + j])).join(' '));
    return lista;
  };
  // una suma por material: cambia si falta, sobra o se corre un triángulo
  window.resumen = grupo => {
    const numero = new Float32Array(1), bits = new Uint32Array(numero.buffer), sumas = {};
    const mezcla = (suma, valor) => {
      numero[0] = valor + 0;
      const revuelto = Math.imul(suma ^ bits[0], 16777619);
      return revuelto ^ (revuelto >>> 13);
    };
    grupo.traverseVisible(malla => {
      if (!malla.isMesh) return;
      const { attributes, index, drawRange } = malla.geometry;
      if (!index) return;
      const esSombra = malla.material.isMeshBasicMaterial,
        cuantos = esSombra ? index.count : Math.min(drawRange.count, index.count),
        nombre = esSombra ? 'sombra' : malla.material.name;
      const sumaDe = i => ['position', 'normal', 'uv', 'color', 'aLuz', 'aHoja'].reduce((suma, atributo) => {
        const suyo = attributes[atributo];
        if (!suyo) return suma;
        for (let j = 0; j < suyo.itemSize; j++) {
          const valor = suyo.array[i * suyo.itemSize + j];
          if (valor !== (SI_FALTA[atributo] || 0)) suma = mezcla(suma ^ (j + atributo.length), valor);
        }
        return suma;
      }, 7);
      const total = (sumas[nombre] = sumas[nombre] || { triangulos: 0, suma: 0 });
      total.triangulos += cuantos / 3;
      for (let i = 0; i < cuantos; i += 3)
        total.suma = (total.suma + ((sumaDe(index.array[i]) ^ Math.imul(sumaDe(index.array[i + 1]), 31) ^ Math.imul(sumaDe(index.array[i + 2]), 961)) >>> 0)) % 4294967296;
    });
    for (const nombre in sumas) if (!sumas[nombre].triangulos) delete sumas[nombre];
    return sumas;
  };
  window.enQueDifieren = (unas, otras) => [...new Set([...Object.keys(unas), ...Object.keys(otras)])]
    .filter(nombre => JSON.stringify(unas[nombre]) !== JSON.stringify(otras[nombre]));
  window.dibujaVarios = (cuantos, segundos) => {
    for (let i = 0; i < cuantos; i++) Pueblo.frame(segundos);
  };
  window.dibujaLoQueFalta = () => {
    dibujaVarios(3, 0.7);
    for (let i = 0; i < 300 && Pueblo.vista3._g.K.falta(); i++) dibujaVarios(1, 0.13);
    dibujaVarios(2, 0.7);
  };
  window.sacaPuntos = () => {
    dibujaVarios(3, 0);
    const placa = Pueblo.vista3._g.ren.getContext(), ancho = placa.drawingBufferWidth, alto = placa.drawingBufferHeight,
      puntos = new Uint8Array(ancho * alto * 4);
    placa.bindFramebuffer(placa.FRAMEBUFFER, null);
    placa.readPixels(0, 0, ancho, alto, placa.RGBA, placa.UNSIGNED_BYTE, puntos);
    return puntos;
  };
})(); 1`;

const ACCIONES_AL_AZAR = `(async (semilla, pasos) => {
  const THREE = await import('three'), { mallasUnidas } = await import('/tres/mallas-unidas.js');
  let azar = semilla * 7919 + 1;
  const dado = hasta => (azar = (azar * 16807) % 2147483647) % hasta;
  const ATRIBUTOS = [['position', 3], ['color', 3], ['aLuz', 1]];
  const materiales = ['revoque', 'vidrio', 'hoja'].map(name => Object.assign(new THREE.MeshStandardMaterial(), { name }));
  const grupo = new THREE.Group(), unidas = mallasUnidas(grupo), puestos = [];
  let sello = 0;
  const creaTrozo = () => {
    const puntos = 3 * (1 + dado(dado(8) ? 12 : 90)), con = ATRIBUTOS.filter(([nombre]) => nombre === 'position' || dado(2)),
      datos = {}, copia = {};
    for (const [nombre, paso] of con) {
      datos[nombre] = Float32Array.from({ length: puntos * paso }, () => ++sello % 99991);
      copia[nombre] = datos[nombre].slice();
    }
    const indices = Uint32Array.from({ length: 3 * (1 + dado(40)) }, () => dado(puntos));
    return { trozo: { material: materiales[dado(3)], datos, pasos: Object.fromEntries(con), indices, puntos }, copia, puntos, seVe: false };
  };
  const esperados = material => puestos.filter(uno => uno.seVe && uno.trozo.material === material).flatMap(({ trozo, copia }) => {
    const punto = i => ATRIBUTOS.map(([nombre, paso]) =>
      Array.from({ length: paso }, (_, j) => (copia[nombre] ? copia[nombre][i * paso + j] : nombre === 'color' ? 1 : 0)).join()).join('/');
    const lista = [];
    for (let i = 0; i < trozo.indices.length; i += 3) lista.push([0, 1, 2].map(j => punto(trozo.indices[i + j])).join(' '));
    return lista;
  }).sort().join('|');
  for (let paso = 0; paso < pasos; paso++) {
    const uno = puestos[dado(puestos.length || 1)], que = dado(10);
    if (!uno || que < 3) {
      const nuevo = creaTrozo();
      unidas.pone(nuevo.trozo);
      puestos.push(nuevo);
    } else if (que < 5) {
      unidas.saca(uno.trozo);
      puestos.splice(puestos.indexOf(uno), 1);
    } else if (que < 8) {
      uno.seVe = !uno.seVe;
      unidas.muestra(uno.trozo, uno.seVe);
    } else if (uno.copia.aLuz) {
      const desde = dado(uno.puntos), cantidad = 1 + dado(uno.puntos - desde);
      for (let i = desde; i < desde + cantidad; i++) uno.copia.aLuz[i] = paso;
      unidas.repinta(uno.trozo, 'aLuz', desde, cantidad, () => paso);
    }
    if (dado(3)) continue; // a veces pasan varias cosas entre dos cuadros
    unidas.asienta();
    for (const material of materiales) {
      const hechos = [];
      grupo.traverseVisible(malla => {
        if (malla.isMesh && malla.material === material) hechos.push(...triangulosDe(malla, ATRIBUTOS));
      });
      if (hechos.sort().join('|') !== esperados(material)) return 'en el paso ' + paso + ', material ' + material.name;
    }
  }
  return '';
})`;

const PON_LA_CAMARA = `((mirada) => {
  const { ob, ya, K } = Pueblo.vista3._g, iglesia = K.donde('igl'), { hora, ...lugar } = mirada;
  Pueblo.hora = hora;
  Pueblo.vista3.zoom(1);
  Object.assign(ob, lugar, { x: iglesia.x + lugar.x, z: iglesia.z + lugar.z });
  ya();
  dibujaLoQueFalta();
})`;

// cambia de una vez muchas de las cosas que se ven: obras, locales cerrados, terrenos libres, tejados con panel y otra manera de casa
const CAMBIA_EL_PUEBLO = `(vuelta => {
  const cuentas = Object.keys(Pueblo.vista3._g.K.E).filter(id => A.a[id]);
  cuentas.forEach((id, i) => {
    const cuenta = A.a[id];
    if (!('estabaAsi' in cuenta)) Object.defineProperty(cuenta, 'estabaAsi', { value: { obr: cuenta.obr, lot: cuenta.lot, dc: cuenta.dc } });
    const cual = (i * 7 + vuelta * 3) % 11;
    Object.assign(cuenta, cuenta.estabaAsi);
    if (cual === 0) cuenta.obr = { left: (vuelta * 3) % 15 };
    if (cual === 1) cuenta.lot = 1;
    if (cual === 2) cuenta.dc = 30;
  });
  for (const id in A.sed || {}) A.sedc[id] = (id.length + vuelta) % 2;
})`;
const DEJA_TODO_COMO_ESTABA = `(() => {
  for (const id in A.a) if (A.a[id].estabaAsi) Object.assign(A.a[id], A.a[id].estabaAsi);
  dibujaLoQueFalta();
})()`;

// el mismo pueblo, dibujado de cero al lado, sin nada de lo que pasó antes
const CONTRA_UNO_NUEVO = `(async () => {
  const THREE = await import('three'), { casas } = await import('/tres/casas.js');
  const { K, S, C, cam, ren } = Pueblo.vista3._g, datos = Pueblo.datos3();
  const nuevo = await casas(ren, new THREE.Scene(), datos, S);
  nuevo.revisa(A, datos, 1);
  nuevo.cuadro(0, cam, 0);
  K.revisa(A, datos, 1); // las ventanas de los dos, a la misma hora
  K.cuadro(0, cam, 0);
  const difieren = enQueDifieren(resumen(K.grupo), resumen(nuevo.grupo));
  nuevo.grupo.traverse(objeto => objeto.geometry && objeto.geometry.dispose());
  return difieren.join();
})()`;

// si la placa tiene lo mismo que la memoria, mandarle todo otra vez no cambia nada
const CONTRA_LA_PLACA = `(() => {
  const antes = sacaPuntos();
  Pueblo.vista3._g.K.grupo.traverse(malla => {
    if (!malla.isMesh) return;
    for (const atributo of [malla.geometry.index, ...Object.values(malla.geometry.attributes)]) {
      atributo.clearUpdateRanges();
      atributo.needsUpdate = true;
    }
  });
  const despues = sacaPuntos();
  let distintos = 0;
  for (let i = 0; i < antes.length; i++) if (Math.abs(antes[i] - despues[i]) > 4) distintos++;
  return distintos;
})()`;

// cuántos puntos de ventana quedan con luz si solo están prendidos esos edificios
const VENTANAS_CON_LUZ = `(estaPrendido => {
  const { K, cam } = Pueblo.vista3._g;
  K.revisa(A, { ...Pueblo.datos3(), prende: estaPrendido }, 1);
  K.cuadro(0, cam, 0);
  let conLuz = 0;
  K.grupo.traverseVisible(malla => {
    const luces = malla.isMesh && malla.geometry.attributes.aLuz, { index: indice, drawRange } = malla.geometry || {};
    if (luces) for (let i = 0; i < Math.min(drawRange.count, indice.count); i++) if (luces.array[indice.array[i]] < 1) conLuz++;
  });
  return conLuz;
})`;

async function pruebaTrozosAlAzar(juego, anota) {
  for (const semilla of SEMILLAS) {
    const falla = await juego.evalua(`${ACCIONES_AL_AZAR}(${semilla}, ${PASOS})`);
    anota(!falla, `semilla ${semilla}: ${PASOS} cambios al azar y se dibuja justo lo que hay ${falla}`);
  }
}

// un trozo que se saca antes de llegar a dibujarse, y otro que ocupa después su lugar: devuelve cuántos triángulos se ven cada vez
const SACA_ANTES_DE_DIBUJAR = `(async () => {
  const THREE = await import('three'), { mallasUnidas } = await import('/tres/mallas-unidas.js');
  const grupo = new THREE.Group(), unidas = mallasUnidas(grupo), material = new THREE.MeshStandardMaterial();
  const creaTrozo = () => ({ material, datos: { position: new Float32Array(9) }, pasos: { position: 3 }, indices: Uint32Array.of(0, 1, 2), puntos: 3 });
  const seVen = () => {
    unidas.asienta();
    let cuantos = 0;
    grupo.traverseVisible(malla => malla.isMesh && (cuantos += triangulosDe(malla, [['position', 3]]).length));
    return cuantos;
  };
  const uno = creaTrozo(), otro = creaTrozo();
  unidas.pone(uno);
  unidas.muestra(uno, true);
  unidas.saca(uno);
  const sinNada = seVen();
  unidas.pone(otro);
  unidas.muestra(otro, true);
  return [sinNada, seVen()].join();
})()`;

async function pruebaSacarAntesDeDibujar(juego, anota) {
  const seVieron = await juego.evalua(SACA_ANTES_DE_DIBUJAR).catch(error => error.message);
  anota(seVieron === '0,1', `un trozo que se saca antes de dibujarse no rompe nada, y el que viene después se ve: ${seVieron}`);
}

async function pruebaElPuebloQueCambia(juego, anota) {
  for (const nombre in MIRADAS) {
    const fallas = [];
    let enLaPlaca = 0;
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      await juego.evalua(`${CAMBIA_EL_PUEBLO}(${vuelta}); ${PON_LA_CAMARA}(${JSON.stringify(MIRADAS[nombre])}); 1`);
      const difieren = await juego.evalua(CONTRA_UNO_NUEVO);
      if (difieren) fallas.push(`vuelta ${vuelta}: ${difieren}`);
      enLaPlaca += await juego.evalua(CONTRA_LA_PLACA);
    }
    anota(!fallas.length, `${nombre}, con obras, cierres y terrenos libres: igual que dibujado de cero ${fallas.join(' · ')}`);
    anota(!enLaPlaca, `${nombre}: a la placa le llegó todo${enLaPlaca ? `, salvo ${enLaPlaca} colores` : ''}`);
  }
}

async function pruebaVentanas(juego, anota) {
  await juego.evalua(`${PON_LA_CAMARA}(${JSON.stringify(MIRADAS['de lejos y de noche'])}); 1`);
  const cuantas = async prende => juego.evalua(`${VENTANAS_CON_LUZ}(${prende})`);
  const apagadas = await cuantas('() => false'),
    todas = await cuantas('() => true'),
    menosUna = await cuantas(`id => id !== 'h1'`),
    otraVez = await cuantas('() => true');
  anota(!apagadas && todas > 0, `las ventanas se prenden y se apagan: ${todas} puntos con luz, y ${apagadas} con todo apagado`);
  anota(menosUna < todas && menosUna > todas * 0.8, `si se apaga una casa, se apagan solo las suyas: quedan ${menosUna}`);
  anota(otraVez === todas, 'al prenderla de nuevo vuelve a estar como antes');
}

async function pruebaQueNoSeAcumule(juego, anota) {
  const cuantas = `(() => ({ geometrias: Pueblo.vista3._g.ren.info.memory.geometries, mallas: Pueblo.vista3._g.K.grupo.children.length }))()`;
  const daTodaLaVuelta = async () => {
    for (let vuelta = 0; vuelta < VUELTAS; vuelta++) await juego.evalua(`${CAMBIA_EL_PUEBLO}(${vuelta}); dibujaLoQueFalta(); 1`);
    await juego.evalua(DEJA_TODO_COMO_ESTABA);
    return juego.evalua(cuantas);
  };
  const primera = await daTodaLaVuelta(),
    segunda = await daTodaLaVuelta();
  const cuenta = ({ geometrias, mallas }) => `${geometrias} geometrías y ${mallas} mallas`;
  anota(
    segunda.geometrias <= primera.geometrias && segunda.mallas <= primera.mallas,
    `cambiar todo ${VUELTAS} veces más no deja nada guardado: ${cuenta(primera)}, después ${cuenta(segunda)}`
  );
}

async function pruebaVolverAEmpezar(juego, anota) {
  await juego.evalua(`reset(); dibujaLoQueFalta(); comienza(); 1`);
  await juego.evalua(`${PON_LA_CAMARA}(${JSON.stringify(MIRADAS['de lejos y de noche'])}); 1`);
  const difieren = await juego.evalua(CONTRA_UNO_NUEVO);
  anota(!difieren, `al volver a empezar no queda nada del pueblo anterior ${difieren}`);
}

(async () => {
  const tribunal = juez('Mallas');
  const juego = await abreJuego();
  if (!juego) {
    console.log('Mallas: no se probó, falta Chrome');
    process.exit(3);
  }
  try {
    await juego.evalua(HERRAMIENTAS);
    await pruebaTrozosAlAzar(juego, tribunal.ve);
    await pruebaSacarAntesDeDibujar(juego, tribunal.ve);
    await juego.evalua(`comienza(); dibujaLoQueFalta(); 1`);
    await pruebaElPuebloQueCambia(juego, tribunal.ve);
    await pruebaVentanas(juego, tribunal.ve);
    await pruebaQueNoSeAcumule(juego, tribunal.ve);
    await pruebaVolverAEmpezar(juego, tribunal.ve);
    const errores = await juego.evalua(`__mal.slice(0, 3).join(' | ')`);
    tribunal.ve(!errores, 'sin errores en la página ' + errores);
  } catch (error) {
    tribunal.ve(false, 'se cortó: ' + error.message);
  } finally {
    juego.cierra();
  }
  tribunal.fin();
  setTimeout(() => process.exit(), 1200); // el tiempo de borrar el perfil de Chrome
})();
