/* Economía Espejo en 3D · Lo que se mueve o aparece según el día: el agua de la fuente, la espuma de la represa, las flores y el árbol de la plaza. */
import * as THREE from 'three';
import { Malla, azar, acota, lin, mezcla } from './util.js';

const GOTA_VERTICES =
  'attribute vec3 vel;attribute vec2 vida;uniform float uT,uE,tam;varying float a;void main(){float u=fract(uT/vida.x+vida.y),t=u*vida.x;vec3 p=position+vel*t;p.y-=4.9*t*t;a=smoothstep(0.,.08,u)*(1.-u*u);vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(90.,tam*(.7+u*1.1)*uE/max(.5,-q.z));}';
const GOTA_COLOR =
  'uniform float uL,fz;uniform vec3 col;varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;gl_FragColor=vec4(col*uL,a*fz*(1.-d));}';
const ESTELA_VERTICES =
  'varying vec2 v;varying vec3 w;void main(){v=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
const ESTELA_COLOR =
  'uniform sampler2D tR;uniform float uT,uL;varying vec2 v;varying vec3 w;void main(){float a=texture2D(tR,vec2(w.x*.035-uT*.09,w.z*.05)).g,b=texture2D(tR,vec2(w.x*.09-uT*.17,w.z*.12+.4)).r,e=smoothstep(0.,.22,v.y)*smoothstep(1.,.78,v.y),k=smoothstep(.36+v.x*.34,.62+v.x*.34,a*.6+b*.4+.22*(1.-v.x));gl_FragColor=vec4(vec3(.86,.91,.9)*uL,k*e*(1.-v.x)*.85);}';
const LLUVIA_VERTICES =
  'attribute float punta;uniform float uT,lar;uniform vec3 uC,uK,vel;varying float a;void main(){vec3 v=vel*(.85+.3*fract(position.x*91.7)),b=(position-.5)*uK+v*uT,c=mod(b-uC+uK*.5,uK)-uK*.5+uC;c-=normalize(vel)*lar*punta;vec4 q=viewMatrix*vec4(c,1.);a=smoothstep(uK.x*.55,uK.x*.38,length(c-uC))*(1.-punta*.7)*step(0.,c.y);gl_Position=projectionMatrix*q;}';
const LLUVIA_COLOR = 'uniform float uL,uA;varying float a;void main(){gl_FragColor=vec4(vec3(.78,.86,.92)*(uL*.9+.05),a*uA);}';
const COLORES_DE_FLOR = ['#b8463e', '#d8a93a', '#b9628a', '#7d64a6', '#e6e0d2'];

// ───── gotas: cada una nace, vuela y cae sola; la placa saca la cuenta con la hora ─────
function creaGotas(grupo, comunes, lista, tamaño, color, fuerza) {
  // lista: [x, y, z, vx, vy, vz, vida, desfase]
  const geometria = new THREE.BufferGeometry(),
    Numeros = THREE.Float32BufferAttribute;
  geometria.setAttribute(
    'position',
    new Numeros(
      lista.flatMap(p => p.slice(0, 3)),
      3
    )
  );
  geometria.setAttribute(
    'vel',
    new Numeros(
      lista.flatMap(p => p.slice(3, 6)),
      3
    )
  );
  geometria.setAttribute(
    'vida',
    new Numeros(
      lista.flatMap(p => [p[6], p[7]]),
      2
    )
  );
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...comunes, tam: { value: tamaño }, col: { value: new THREE.Color(color) }, fz: { value: fuerza } },
    vertexShader: GOTA_VERTICES,
    fragmentShader: GOTA_COLOR
  });
  const puntos = new THREE.Points(geometria, material);
  puntos.frustumCulled = false;
  puntos.renderOrder = 20;
  grupo.add(puntos);
  return puntos;
}

function armaChorros(fuente, azarDe) {
  const chorro = [];
  for (let i = 0; i < 520; i++) {
    const angulo = azarDe() * 6.283,
      empuje = 0.22 + azarDe() * 0.38,
      subida = 3.1 + azarDe() * 1;
    chorro.push([
      fuente[0],
      fuente[1],
      fuente[2],
      Math.cos(angulo) * empuje,
      subida,
      Math.sin(angulo) * empuje,
      subida / 4.9 + 0.06,
      azarDe()
    ]);
  } // el chorro del medio
  for (let i = 0; i < 900; i++) {
    const angulo = (i / 36) * 6.283 + (azarDe() - 0.5) * 0.05,
      empuje = 0.35 + azarDe() * 0.1,
      radio = 0.5;
    chorro.push([
      fuente[0] + Math.cos(angulo) * radio,
      fuente[1] - 0.02,
      fuente[2] + Math.sin(angulo) * radio,
      Math.cos(angulo) * empuje,
      0.1,
      Math.sin(angulo) * empuje,
      0.41,
      azarDe()
    ]);
  } // del plato de arriba al del medio
  for (let i = 0; i < 1300; i++) {
    const angulo = (i / 48) * 6.283 + (azarDe() - 0.5) * 0.05,
      empuje = 0.5 + azarDe() * 0.12,
      radio = 1.03;
    chorro.push([
      fuente[0] + Math.cos(angulo) * radio,
      1.6,
      fuente[2] + Math.sin(angulo) * radio,
      Math.cos(angulo) * empuje,
      0.1,
      Math.sin(angulo) * empuje,
      0.48,
      azarDe()
    ]);
  } // y del medio a la pileta
  return chorro;
}

function armaEspuma(salidas, anchoDePaso, azarDe) {
  const espuma = [];
  for (const salida of salidas)
    for (let i = 0; i < 260; i++) {
      const corrido = (azarDe() - 0.5) * anchoDePaso;
      espuma.push([
        salida[0] + azarDe() * 0.4,
        salida[1] + 0.5 + azarDe() * 0.5,
        salida[2] + corrido,
        2.6 + azarDe() * 2.8,
        1 + azarDe() * 1.5,
        (azarDe() - 0.5) * 0.8,
        0.5 + azarDe() * 0.5,
        azarDe()
      ]);
    }
  return espuma;
}

// la estela blanca sobre el río, que se deshace corriente abajo
function creaEstela(salidas, anchoDePaso, comunes, manchas) {
  const puntos = [],
    uvs = [],
    indices = [];
  for (const salida of salidas) {
    const base = puntos.length / 3,
      largo = 26;
    puntos.push(
      salida[0] - 0.2,
      salida[1] + 0.03,
      salida[2] - anchoDePaso / 2,
      salida[0] - 0.2,
      salida[1] + 0.03,
      salida[2] + anchoDePaso / 2,
      salida[0] + largo,
      salida[1] + 0.03,
      salida[2] + anchoDePaso * 0.9,
      salida[0] + largo,
      salida[1] + 0.03,
      salida[2] - anchoDePaso * 0.9
    );
    uvs.push(0, 0, 0, 1, 1, 1, 1, 0);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
  geometria.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometria.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: comunes.uT, uL: comunes.uL, tR: { value: manchas } },
    vertexShader: ESTELA_VERTICES,
    fragmentShader: ESTELA_COLOR
  });
  const malla = new THREE.Mesh(geometria, material);
  malla.renderOrder = 19;
  return malla;
}

// ───── lluvia, granizo y helada: una caja de gotas que acompaña a la cámara. Si es sobre un solo lote, la caja queda ahí ─────
function creaLluvia(esc, comunes, azarDe) {
  const cantidad = 15000,
    puntos = new Float32Array(cantidad * 6),
    puntas = new Float32Array(cantidad * 2);
  for (let i = 0; i < cantidad; i++) {
    const azarX = azarDe(),
      azarY = azarDe(),
      azarZ = azarDe();
    for (const extremo of [0, 1]) {
      puntos.set([azarX, azarY, azarZ], i * 6 + extremo * 3);
      puntas[i * 2 + extremo] = extremo;
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(puntos, 3));
  geometria.setAttribute('punta', new THREE.BufferAttribute(puntas, 1));
  const uniformes = {
      uT: comunes.uT,
      uL: comunes.uL,
      uC: { value: new THREE.Vector3() },
      uK: { value: new THREE.Vector3(1, 1, 1) },
      uA: { value: 0 },
      vel: { value: new THREE.Vector3() },
      lar: { value: 0.7 }
    },
    material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: uniformes,
      vertexShader: LLUVIA_VERTICES,
      fragmentShader: LLUVIA_COLOR
    });
  const rayas = new THREE.LineSegments(geometria, material);
  rayas.frustumCulled = false;
  rayas.renderOrder = 30;
  rayas.visible = false;
  esc.add(rayas);
  return { rayas, uniformes };
}

function mueveLluvia(lluvia, datos, terreno, nube, cam) {
  const { rayas, uniformes } = lluvia,
    clase = nube && nube.k;
  rayas.visible = !!nube && clase !== 'sequia';
  if (!rayas.visible) return;
  const lote = nube.lot !== null && nube.lot !== undefined ? datos.LOTS[nube.lot] : null,
    altura = Math.max(cam.position.y, 6),
    ladoCaja = lote ? 38 : Math.min(150, 20 + altura * 1.6);
  if (lote) {
    const centro = terreno.m3(lote.x + lote.w / 2, lote.y + lote.d / 2);
    uniformes.uC.value.set(centro[0], 14, centro[2]);
  } else uniformes.uC.value.copy(cam.position);
  uniformes.uK.value.set(ladoCaja, ladoCaja, ladoCaja);
  const escala = lote ? 3 : ladoCaja / 26;
  uniformes.uA.value =
    Math.min(1, nube.u * 6, (1 - nube.u) * 4) * (clase === 'lluvia' || clase === 'tormenta' || clase === 'inundacion' ? 0.55 : 0.95);
  uniformes.lar.value = (clase === 'granizo' ? 0.12 : clase === 'helada' ? 0.08 : 0.5) * escala;
  uniformes.vel.value.set(
    clase === 'tormenta' ? -5 : clase === 'helada' ? 0.5 : -1.2,
    clase === 'helada' ? -1.1 : clase === 'granizo' ? -19 : -16,
    clase === 'helada' ? 0.3 : 1
  );
}

function armaFlor(tallos, flores, x, z, sector, i, azarDe) {
  const alto = 0.2 + azarDe() * 0.16,
    y = 0.17,
    color = lin(COLORES_DE_FLOR[(sector + (azarDe() < 0.16 ? 1 : 0)) % 5]),
    brillo = 0.8 + azarDe() * 0.4;
  for (let j = 0; j < 4; j++) {
    const angulo = azarDe() * 6.283,
      largo = 0.1 + azarDe() * 0.07,
      haciaX = Math.cos(angulo),
      haciaZ = Math.sin(angulo),
      verdor = lin(j % 2 ? '#4f6a34' : '#5f7a3e');
    tallos.cara(
      [x - haciaZ * 0.025, y, z + haciaX * 0.025],
      [x + haciaZ * 0.025, y, z - haciaX * 0.025],
      [x + haciaX * largo + haciaZ * 0.03, y + alto * 0.62, z + haciaZ * largo - haciaX * 0.03],
      [x + haciaX * largo - haciaZ * 0.03, y + alto * 0.62, z + haciaZ * largo + haciaX * 0.03],
      verdor
    );
  }
  const petalos = 6,
    radio = 0.055 + azarDe() * 0.03;
  for (let j = 0; j < petalos; j++) {
    const desde = (j / petalos) * 6.283 + i,
      hasta = desde + (6.283 / petalos) * 0.8,
      centro = [x, y + alto, z],
      punta = [x + Math.cos(desde) * radio, y + alto + 0.025, z + Math.sin(desde) * radio],
      medio = [x + Math.cos((desde + hasta) / 2) * radio * 1.35, y + alto + 0.012, z + Math.sin((desde + hasta) / 2) * radio * 1.35],
      otraPunta = [x + Math.cos(hasta) * radio, y + alto + 0.025, z + Math.sin(hasta) * radio];
    flores.cara(
      centro,
      otraPunta,
      medio,
      punta,
      color.map(k => k * brillo)
    );
  }
}

// ───── canteros de flores alrededor de la fuente ─────
function creaCanteros(grupo, fuente, azarDe) {
  const tallos = new Malla(),
    flores = new Malla();
  for (let sector = 0; sector < 8; sector++)
    for (let i = 0; i < 26; i++) {
      const angulo = (sector * Math.PI) / 4 + Math.PI / 8 + (azarDe() - 0.5) * 0.3,
        radio = 5.75 + azarDe() * 0.95,
        x = fuente[0] + Math.sin(angulo) * radio,
        z = fuente[2] + Math.cos(angulo) * radio;
      armaFlor(tallos, flores, x, z, sector, i, azarDe);
    }
  const creaMaterial = opciones =>
    new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, ...opciones });
  for (const armado of [tallos, flores]) {
    const malla = new THREE.Mesh(armado.geo(), creaMaterial());
    malla.receiveShadow = true;
    grupo.add(malla);
  }
}

function creaPieDelArbol() {
  const armado = new Malla(),
    rojo = lin('#8e2f27');
  armado.tubo([0, 0, 0], [0, 0.42, 0], 0.5, 0.6, 18, rojo);
  armado.tubo([0, 0.36, 0], [0, 0.46, 0], 0.64, 0.64, 18, lin('#c9a04a'));
  const pie = new THREE.Mesh(armado.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  pie.castShadow = pie.receiveShadow = true;
  return pie;
}

function creaBolasYLuces(escala, altoArbol) {
  const cantidad = 150,
    bolas = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.55 }),
      60
    ),
    lucecitas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), cantidad),
    matriz = new THREE.Matrix4(),
    color = new THREE.Color(),
    ubica = (parte, angulo, tamaño) => {
      const radio = 1.9 * escala * (1 - parte * 0.93) * 1.0 + 0.06;
      return matriz
        .makeScale(tamaño, tamaño, tamaño)
        .setPosition(Math.cos(angulo) * radio, 0.95 * escala + 0.35 + (altoArbol - 1.4 * escala) * parte, Math.sin(angulo) * radio);
    };
  for (let i = 0; i < 60; i++) {
    const parte = 1 - Math.sqrt(1 - ((i + 0.5) / 60) * 0.97);
    bolas.setMatrixAt(i, ubica(parte, i * 2.39996, 0.085 + 0.03 * (1 - parte)));
    bolas.setColorAt(i, color.set(['#b8322a', '#d0a040', '#c9ccd0', '#2f5f96'][i % 4]));
  }
  bolas.castShadow = true;
  for (let i = 0; i < cantidad; i++) {
    const parte = 1 - Math.sqrt(1 - ((i + 0.5) / cantidad) * 0.98);
    lucecitas.setMatrixAt(i, ubica(parte, (i * 6.283) / 21.3, 0.03));
    lucecitas.setColorAt(i, color.set(0xffffff));
  }
  return { bolas, lucecitas };
}

function creaEstrella(altoArbol) {
  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angulo = (i * Math.PI) / 5 + Math.PI / 2,
      radio = i % 2 ? 0.15 : 0.36;
    forma[i ? 'lineTo' : 'moveTo'](Math.cos(angulo) * radio, Math.sin(angulo) * radio);
  }
  const estrella = new THREE.Mesh(
    new THREE.ExtrudeGeometry(forma, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 1 }),
    new THREE.MeshStandardMaterial({ color: '#e6b84c', metalness: 0.7, roughness: 0.25, emissive: '#ffb640', emissiveIntensity: 0 })
  );
  estrella.position.set(0, altoArbol + 0.12, 0);
  return estrella;
}

// ───── el árbol de la plaza, del 8 de diciembre al 6 de enero ─────
function creaArbolDeNavidad(datos, terreno, plantas) {
  const arbol = new THREE.Group();
  const [x, , z] = terreno.m3(...datos.ARBOL),
    escala = 0.72,
    altoArbol = 9.6 * escala;
  const pino = plantas.nueva('pino');
  pino.scale.setScalar(escala);
  arbol.add(pino);
  arbol.position.set(x, 0.17, z);
  arbol.add(creaPieDelArbol());
  const { bolas, lucecitas } = creaBolasYLuces(escala, altoArbol);
  arbol.add(bolas, lucecitas);
  const estrella = creaEstrella(altoArbol);
  arbol.add(estrella);
  return { arbol, lucecitas, foco: estrella.material };
}

function titilaArbol(navidad, colores, color, reloj, noche) {
  const fuerza = mezcla(0.9, 5.5, noche);
  for (let i = 0; i < 150; i++)
    navidad.lucecitas.setColorAt(
      i,
      color.copy(colores[i % 4]).multiplyScalar(fuerza * (0.45 + 0.55 * acota(Math.sin(reloj * 1.4 + (i % 4) * 1.57) * 1.4 + 0.6, 0, 1)))
    );
  navidad.lucecitas.instanceColor.needsUpdate = true;
  navidad.foco.emissiveIntensity = noche * 2.2;
}

export function adornos(esc, datos, terreno, plantas) {
  const grupo = new THREE.Group(),
    rio = new THREE.Group(),
    azarDe = azar(23),
    comunes = { uT: { value: 0 }, uL: { value: 1 }, uE: { value: 900 } };
  grupo.name = 'adornos';
  grupo.add(rio);
  esc.add(grupo); // rio: lo de la represa, que al empezar de cero no está

  const fuente = terreno.grupo.userData.fuente;
  if (fuente) creaGotas(grupo, comunes, armaChorros(fuente, azarDe), 0.055, '#e8f4f8', 0.62);
  const salidas = terreno.grupo.userData.salida || [],
    anchoDePaso = terreno.grupo.userData.pasoSalida || 3,
    espuma = armaEspuma(salidas, anchoDePaso, azarDe);
  if (espuma.length) rio.add(creaGotas(grupo, comunes, espuma, 0.34, '#e9f0ee', 0.34));
  if (salidas.length) rio.add(creaEstela(salidas, anchoDePaso, comunes, terreno.texturas.manchas));

  const lluvia = creaLluvia(esc, comunes, azarDe);
  if (fuente) creaCanteros(grupo, fuente, azarDe);

  let navidad = null;
  const coloresDeLuz = ['#ffcf7a', '#ff6a4e', '#7fc4ff', '#fff0c8'].map(q => new THREE.Color(q)),
    color = new THREE.Color();
  let espera = 0;
  return {
    grupo,
    solo(vacio) {
      rio.visible = !vacio;
    },
    cuadro(reloj, segundos, datosDeHoy, firmamento, alto, cam, nube) {
      mueveLluvia(lluvia, datos, terreno, nube, cam);
      comunes.uT.value = reloj;
      comunes.uL.value = mezcla(0.09, 0.95, firmamento.dia);
      comunes.uE.value = (alto / 2 / Math.tan((cam.fov * Math.PI) / 360)) * 1;
      if ((espera -= segundos) <= 0) {
        espera = 0.16;
        const hay = datosDeHoy.hayArbol();
        if (hay && !navidad) {
          navidad = creaArbolDeNavidad(datos, terreno, plantas);
          grupo.add(navidad.arbol);
        }
        if (navidad) {
          navidad.arbol.visible = hay;
          if (hay) titilaArbol(navidad, coloresDeLuz, color, reloj, firmamento.noche);
        }
      }
    }
  };
}
