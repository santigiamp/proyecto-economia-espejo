/* Economía Espejo en 3D · Los faroles y la luz de la calle de noche. La luz se pinta en un plano visto de arriba y se suma al final sobre lo que haya abajo, así cuesta lo mismo con diez faroles que con cien. */
import * as THREE from 'three';
import { Malla, lin } from './util.js';
export const PLANO = { x: -360, z: -320, w: 680, d: 500 }; // el rectángulo de suelo que alumbran los faroles, en metros: todo hasta donde puede crecer el pueblo. efectos.js usa estos mismos números

function armaFarol() {
  const pie = new Malla(),
    tulipa = new Malla(),
    color = lin('#3a4245'); // un farol: base, caño, brazo y tulipa
  pie.tubo([0, 0, 0], [0, 0.5, 0], 0.13, 0.1, 10, color);
  pie.tubo([0, 0.5, 0], [0, 5, 0], 0.062, 0.045, 10, color, 0);
  pie.tubo([0, 4.7, 0], [0.55, 5.28, 0], 0.035, 0.03, 6, color, 0);
  pie.tubo([0.55, 5.28, 0], [1.15, 5.36, 0], 0.03, 0.03, 6, color, 0);
  pie.caja(1.3, 5.3, 0, 0.72, 0.1, 0.27, color);
  tulipa.caja(1.32, 5.255, 0, 0.56, 0.05, 0.2, [1, 1, 1], 0, 0);
  return { pie, tulipa };
}

// cada farol mira a la calle que tiene al lado. Devuelve dónde alumbra, su esquina y dónde está puesto
function ubicaFaroles(datos, terreno, postes, vidrios) {
  const lugares = datos.LAMPS,
    giro = new THREE.Matrix4();
  return lugares.map(([x, y], i) => {
    const punto = terreno.m3(x, y, 0.1),
      calleX = datos.XS.reduce((a, q) => (Math.abs(q - x) < Math.abs(a - x) ? q : a)),
      calleY = datos.YS.reduce((a, q) => (Math.abs(q - y) < Math.abs(a - y) ? q : a)),
      ribera = y > 22.5,
      haciaX = Math.abs(calleX - x) < 0.8 ? calleX - x : 0,
      haciaY = ribera ? 1 : Math.abs(calleY - y) < 0.8 ? calleY - y : haciaX ? 0 : 1,
      angulo = Math.atan2(-haciaY, haciaX);
    giro.makeRotationY(angulo).setPosition(punto[0], punto[1], punto[2]);
    postes.setMatrixAt(i, giro);
    vidrios.setMatrixAt(i, giro);
    return [punto[0] + Math.cos(angulo) * 1.3, punto[2] - Math.sin(angulo) * 1.3, x, y, giro.clone(), lugares[i][2], lugares[i][3]];
  });
}

function creaLienzo() {
  const lienzo = document.createElement('canvas');
  lienzo.width = PLANO.w * 3;
  lienzo.height = PLANO.d * 3;
  const pincel = lienzo.getContext('2d', { willReadFrequently: true }),
    textura = new THREE.CanvasTexture(lienzo);
  textura.flipY = false;
  textura.generateMipmaps = false;
  textura.minFilter = THREE.LinearFilter;
  return { pincel, textura };
}

function pintaMancha(pincel, centroX, centroY, radio, fuerza, color) {
  const degrade = pincel.createRadialGradient(centroX, centroY, 0, centroX, centroY, radio);
  degrade.addColorStop(0, `rgba(${color},${fuerza})`);
  degrade.addColorStop(0.35, `rgba(${color},${fuerza * 0.5})`);
  degrade.addColorStop(0.7, `rgba(${color},${fuerza * 0.12})`);
  degrade.addColorStop(1, `rgba(${color},0)`);
  pincel.fillStyle = degrade;
  pincel.fillRect(centroX - radio, centroY - radio, radio * 2, radio * 2);
}

function pintaLuzDeLaCalle(pincel, faroles, prendidos, puertas) {
  pincel.setTransform(3, 0, 0, 3, -PLANO.x * 3, -PLANO.z * 3);
  pincel.globalCompositeOperation = 'source-over';
  pincel.fillStyle = '#000';
  pincel.fillRect(PLANO.x, PLANO.z, PLANO.w, PLANO.d);
  pincel.globalCompositeOperation = 'lighter';
  faroles.forEach((farol, i) => prendidos[i] && pintaMancha(pincel, farol[0], farol[1], 15, 0.62, '255,204,142'));
  for (const [centroX, centroY, encendida, radio] of puertas)
    if (encendida) pintaMancha(pincel, centroX, centroY, radio, 0.3, '255,206,140');
}

export function luces(esc, datos, terreno, finales) {
  const { pie, tulipa } = armaFarol();
  const cantidad = datos.LAMPS.length,
    fierro = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.5 }),
    vidrio = new THREE.MeshStandardMaterial({ color: 0xf5ecd8, emissive: 0xffc67d, emissiveIntensity: 0 }),
    postes = new THREE.InstancedMesh(pie.geo(), fierro, cantidad),
    vidrios = new THREE.InstancedMesh(tulipa.geo(), vidrio, cantidad),
    faroles = ubicaFaroles(datos, terreno, postes, vidrios),
    nada = new THREE.Matrix4().makeScale(0, 0, 0);
  const borde = datos.PZR,
    rodeaPlaza = farol => farol[2] > borde[0] - 1.3 && farol[2] < borde[2] + 1.3 && farol[3] > borde[1] - 1.3 && farol[3] < borde[3] + 1.3;
  let era = null,
    puestos = [],
    calles = ''; // puestos: los que están, porque su esquina ya existe. rodeaPlaza: los faroles que rodean la plaza, los únicos al empezar de cero
  postes.castShadow = true;
  postes.frustumCulled = vidrios.frustumCulled = false;
  esc.add(postes, vidrios);
  const { pincel, textura } = creaLienzo();
  finales.tL.value = textura;
  let firma = '';
  const ponFaroles = datos => {
    faroles.forEach((farol, i) => {
      puestos[i] = era ? rodeaPlaza(farol) : farol[5] === undefined || datos.esquina(farol[5], farol[6]);
      const lugar = puestos[i] ? farol[4] : nada;
      postes.setMatrixAt(i, lugar);
      vidrios.setMatrixAt(i, lugar);
    });
    postes.instanceMatrix.needsUpdate = vidrios.instanceMatrix.needsUpdate = true;
  };
  return {
    pos: faroles,
    cuadro(datos, noche, puertas) {
      const red = datos.red().k;
      if (era !== datos.solo || red !== calles) {
        era = datos.solo;
        calles = red;
        firma = '';
        ponFaroles(datos);
      }
      vidrio.emissiveIntensity = 7 * noche;
      if (noche < 0.02) return;
      const prendidos = faroles.map((p, i) => (puestos[i] && (datos.solo || datos.conLuz(p[2], p[3])) ? 1 : 0)),
        actual = prendidos.join('') + puertas.map(p => p[2]).join();
      if (actual === firma) return;
      firma = actual;
      prendidos.forEach((v, i) => vidrios.setColorAt(i, new THREE.Color(v ? '#ffffff' : '#0a0a0a')));
      if (vidrios.instanceColor) vidrios.instanceColor.needsUpdate = true;
      pintaLuzDeLaCalle(pincel, faroles, prendidos, puertas);
      textura.needsUpdate = true;
    }
  };
}
