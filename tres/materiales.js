/* Economía Espejo · materiales del pueblo en 3D.
   Las texturas de METROS_DE_FOTO se bajan de texturas/ y las demás se calculan acá, con su relieve y su rugosidad. Se repiten: el uv de las piezas está en metros.
   El color de cada pieza va en sus vértices y multiplica a la textura, así una sola textura sirve para muchos colores. */
import * as THREE from 'three';

import { pideFoto } from './util.js';
import { azar, fbm, lamina, dado, sua, acota, tela } from './telas.js';
export { azar };
const lamas = ({ n: lado, S: metros, A, V: relieve, Z: rugoso }) => {
  const creaTextura = (datos, esColor) => {
    const textura = new THREE.DataTexture(datos, lado, lado, THREE.RGBAFormat);
    textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
    textura.magFilter = THREE.LinearFilter;
    textura.minFilter = THREE.LinearMipmapLinearFilter;
    textura.generateMipmaps = true;
    if (esColor) textura.colorSpace = THREE.SRGBColorSpace;
    textura.repeat.set(1 / metros, 1 / metros);
    textura.needsUpdate = true;
    return textura;
  };
  return { map: creaTextura(A, 1), normalMap: creaTextura(relieve), roughnessMap: creaTextura(rugoso) };
};
const pideDibujada = async clave => lamas((window.Telar && (await window.Telar.pide(clave))) || tela(clave)); // si no hay quien la haga aparte, se hace acá

// ───── texturas de superficies reales, con los metros que cubre cada una; el resto se dibuja en telas.js ─────
const METROS_DE_FOTO = { revoque: 2, ladrillo: 1, teja: 3.8, pizarra: 3, chapa: 1.12, hormigon: 2 };
export async function pideTela(clave) {
  if (!METROS_DE_FOTO[clave]) return pideDibujada(clave);
  try {
    return await pideFoto(clave, METROS_DE_FOTO[clave]);
  } catch (error) {
    console.warn('No llegó la textura', clave, error); // sin el archivo, el pueblo se arma igual con la dibujada
    return pideDibujada(clave);
  }
}

const vitral = () => {
  // vidrio emplomado: rombos de color, sin figuras
  const lado = 512,
    colores = [
      [0.16, 0.24, 0.55],
      [0.55, 0.13, 0.14],
      [0.7, 0.5, 0.16],
      [0.14, 0.4, 0.34],
      [0.42, 0.22, 0.46],
      [0.62, 0.6, 0.48],
      [0.2, 0.38, 0.6]
    ],
    ruido = fbm(lado, 30, 30, 3, 201);
  return lamas(
    lamina(lado, 1.6, (punto, indice, x, y) => {
      const diagonal = (x + y) / 0.2,
        contra = (x - y) / 0.2 + 16,
        i = Math.floor(diagonal),
        j = Math.floor(contra),
        restoP = diagonal - i,
        restoQ = contra - j,
        vidrio = sua(0.05, 0.09, Math.min(restoP, 1 - restoP, restoQ, 1 - restoQ)),
        color = colores[Math.floor(dado(i % 8, j % 8, 5) * 7)],
        brillo = (0.75 + (ruido[indice] - 0.5) * 0.7) * vidrio,
        plomo = 0.05 * (1 - vidrio);
      punto.h = (1 - vidrio) * 0.006 + ruido[indice] * 0.003;
      punto.r = color[0] * brillo + plomo;
      punto.g = color[1] * brillo + plomo;
      punto.b = color[2] * brillo + plomo;
      punto.ru = 0.25 + (1 - vidrio) * 0.5;
    })
  );
};

// ───── carteles: letras y señales en una sola lámina. Las palabras son genéricas; con * van en letra de edificio público ─────
const FILAS = 16,
  COLS = 4,
  PALABRAS = [
    'SUPERMERCADO',
    'DISTRIBUIDORA',
    'PELUQUERÍA',
    'ESTUDIO CONTABLE',
    'LIMPIEZA',
    'SEGUROS',
    'ROPA',
    'COMISARÍA',
    '*CENSO',
    'FARMACIA',
    'INMOBILIARIA',
    'INTERNET',
    'CLÍNICA',
    'HOSPITAL',
    'GUARDIA',
    'ELECTRO Y AUTOS',
    'BAR',
    'HOTEL',
    'TERMINAL',
    'TALLER',
    'ACEITERA',
    'COOPERATIVA',
    'ESTANCIA',
    'CORRALÓN',
    'CONSTRUCTORA',
    '*BANCO NORTE',
    '*BANCO SUR',
    '*BANCO CENTRAL',
    '*BOLSA DE COMERCIO',
    '*INSTITUTO',
    '*ESCUELA',
    'AEROPUERTO',
    'METALÚRGICA',
    'CENTRAL ELÉCTRICA',
    'AGUA POTABLE',
    'GAS',
    'INFLAMABLE',
    'LIBRE',
    'ABIERTO',
    '*CASA DE GOBIERNO',
    '*CONGRESO',
    'SE ALQUILA',
    'OBRA',
    'PASAJES',
    '1',
    '2',
    '3',
    '4',
    'ALMACÉN',
    'CONSULTORIO',
    'ELECTRO',
    'CERRADO',
    'SALITA'
  ];
const DIBUJOS = {
  cruz(pincel, ancho, alto) {
    const tamaño = alto * 0.8,
      grosor = tamaño * 0.3;
    pincel.fillRect((ancho - grosor) / 2, (alto - tamaño) / 2, grosor, tamaño);
    pincel.fillRect((ancho - tamaño) / 2, (alto - grosor) / 2, tamaño, grosor);
  },
  flecha(pincel, ancho, alto) {
    pincel.lineWidth = alto * 0.13;
    pincel.beginPath();
    pincel.moveTo(ancho * 0.2, alto / 2);
    pincel.lineTo(ancho * 0.76, alto / 2);
    pincel.moveTo(ancho * 0.62, alto * 0.16);
    pincel.lineTo(ancho * 0.78, alto / 2);
    pincel.lineTo(ancho * 0.62, alto * 0.84);
    pincel.stroke();
  },
  reloj(pincel, ancho, alto) {
    const radio = alto * 0.47,
      circ = (radioAro, grosor) => {
        pincel.lineWidth = grosor;
        pincel.beginPath();
        pincel.arc(0, 0, radioAro, 0, 7);
        pincel.stroke();
      },
      raya = (angulo, desde, hasta, grosor) => {
        pincel.lineWidth = grosor;
        pincel.beginPath();
        pincel.moveTo(Math.cos(angulo) * radio * desde, Math.sin(angulo) * radio * desde);
        pincel.lineTo(Math.cos(angulo) * radio * hasta, Math.sin(angulo) * radio * hasta);
        pincel.stroke();
      };
    pincel.translate(ancho / 2, alto / 2);
    pincel.fillStyle = '#f3efe2';
    pincel.beginPath();
    pincel.arc(0, 0, radio, 0, 7);
    pincel.fill();
    pincel.strokeStyle = '#1d2226';
    circ(radio * 0.93, 3);
    circ(radio * 0.7, 1.2);
    for (let i = 0; i < 60; i++) raya((i * Math.PI) / 30, i % 5 ? 0.88 : 0.73, 0.91, i % 5 ? 0.8 : 4);
  },
  rayas(pincel, ancho, alto) {
    for (let i = -2; i < 10; i++) {
      pincel.beginPath();
      pincel.moveTo(i * 64, alto);
      pincel.lineTo(i * 64 + 32, alto);
      pincel.lineTo(i * 64 + 32 + alto, 0);
      pincel.lineTo(i * 64 + alto, 0);
      pincel.fill();
    }
  },
  sol(pincel, ancho, alto) {
    pincel.translate(ancho / 2, alto / 2);
    for (let i = 0; i < 16; i++) {
      pincel.rotate(Math.PI / 8);
      pincel.beginPath();
      pincel.moveTo(-5, 22);
      pincel.lineTo(0, 56);
      pincel.lineTo(5, 22);
      pincel.fill();
    }
    pincel.beginPath();
    pincel.arc(0, 0, 26, 0, 7);
    pincel.fill();
  },
  menu(pincel, ancho, alto) {
    pincel.fillStyle = '#23302b';
    pincel.fillRect(0, 0, ancho, alto);
    pincel.fillStyle = '#e8e4d4';
    for (let i = 0; i < 7; i++) {
      pincel.fillRect(20, 14 + i * 15, 60 + dado(i, 3) * 190, 4);
      pincel.fillRect(420 - dado(i, 5) * 20, 14 + i * 15, 60, 4);
    }
  },
  afiches(pincel) {
    const fondos = ['#c8b48a', '#7f9a9c', '#b8705a', '#d9d2c0', '#8a9a6c', '#6b7f9a'];
    for (let i = 0; i < 6; i++) {
      pincel.fillStyle = fondos[i];
      pincel.fillRect(i * 85 + 4, 6, 76, 116);
      pincel.fillStyle = 'rgba(255,255,255,.75)';
      pincel.fillRect(i * 85 + 10, 12, 64, 44);
      pincel.fillStyle = 'rgba(40,40,40,.6)';
      for (let j = 0; j < 5; j++) pincel.fillRect(i * 85 + 12, 64 + j * 11, 30 + dado(i, j) * 30, 4);
    }
  }
};
const NOMBRES = [...PALABRAS.map(p => p.replace('*', '')), ...Object.keys(DIBUJOS)];
export const cartelUV = nombre => {
  const i = NOMBRES.indexOf(nombre),
    columna = i % COLS,
    fila = Math.floor(i / COLS);
  return i < 0 ? null : [columna / COLS + 0.002, 1 - (fila + 1) / FILAS + 0.002, (columna + 1) / COLS - 0.002, 1 - fila / FILAS - 0.002];
}; // cada celda es cuatro veces más ancha que alta
const letras = () => {
  const lienzo = document.createElement('canvas'),
    W = 512,
    alto = 128;
  lienzo.width = W * COLS;
  lienzo.height = alto * FILAS;
  const pincel = lienzo.getContext('2d');
  NOMBRES.forEach((nombre, i) => {
    const x = (i % COLS) * W,
      y = Math.floor(i / COLS) * alto;
    pincel.save();
    pincel.beginPath();
    pincel.rect(x + 2, y + 2, W - 4, alto - 4);
    pincel.clip();
    pincel.translate(x, y);
    pincel.fillStyle = pincel.strokeStyle = '#fff';
    if (DIBUJOS[nombre]) DIBUJOS[nombre](pincel, W, alto);
    else {
      pincel.font =
        PALABRAS[i][0] === '*' ? '600 100px "Liberation Serif","Times New Roman",serif' : '700 104px "Liberation Sans",Arial,sans-serif';
      pincel.textAlign = 'center';
      pincel.textBaseline = 'middle';
      const escala = Math.min(1, (W - 28) / pincel.measureText(nombre).width);
      pincel.translate(W / 2, alto / 2 + 6);
      pincel.scale(escala, Math.min(1, escala * 1.7));
      pincel.fillText(nombre, 0, 0);
    }
    pincel.restore();
  });
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  return textura;
};
const follaje = () => {
  const lado = 256,
    lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = lado;
  const pincel = lienzo.getContext('2d'),
    azarDe = azar(5);
  for (let i = 0; i < 190; i++) {
    const angulo = azarDe() * 6.283,
      radio = Math.sqrt(azarDe()) * lado * 0.41,
      largo = 8 + azarDe() * 9,
      tono = (120 + azarDe() * 135) | 0;
    pincel.save();
    pincel.translate(lado / 2 + Math.cos(angulo) * radio, lado / 2 + Math.sin(angulo) * radio);
    pincel.rotate(azarDe() * 6.283);
    pincel.fillStyle = `rgb(${tono},${tono},${(tono * 0.9) | 0})`;
    pincel.beginPath();
    pincel.moveTo(-largo, 0);
    pincel.quadraticCurveTo(0, -largo * 0.6, largo, 0);
    pincel.quadraticCurveTo(0, largo * 0.6, -largo, 0);
    pincel.fill();
    pincel.restore();
  }
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
};

// ───── el paso del tiempo: manchas grandes, barro al pie, chorreados y verdín. Sale de la posición en el mundo, así nada se repite ─────
const VMUNDO = 'varying vec3 vMundo;varying vec3 vNMundo;\n',
  PMUNDO = `
vec4 pMu=vec4(transformed,1.);vec3 nMu=objectNormal;
#ifdef USE_INSTANCING
pMu=instanceMatrix*pMu;nMu=mat3(instanceMatrix)*nMu;
#endif
vMundo=(modelMatrix*pMu).xyz;vNMundo=normalize(mat3(modelMatrix)*nMu);`;
const tras = (fuente, nombre, mas) => fuente.replace(`#include <${nombre}>`, `#include <${nombre}>\n${mas}`);
const gasta = (material, comunes, { macro = 0.16, base = 0.5, chorro = 0.25, musgo = 0, oxido = 0 } = {}) => {
  const escribe = numero => numero.toFixed(3);
  material.onBeforeCompile = programa => {
    programa.uniforms.uRuido = comunes.uRuido;
    programa.vertexShader = VMUNDO + tras(programa.vertexShader, 'project_vertex', PMUNDO);
    programa.fragmentShader =
      VMUNDO +
      'uniform sampler2D uRuido;\n' +
      tras(
        programa.fragmentShader,
        'color_fragment',
        `
      float pared=smoothstep(.62,.35,abs(vNMundo.y)),largo=dot(vMundo.xz,normalize(vec2(-vNMundo.z,vNMundo.x)+1e-4));vec2 pu=mix(vMundo.xz,vec2(largo,vMundo.y),pared);
      float g1=texture2D(uRuido,pu*.023).r,g2=texture2D(uRuido,pu*.13+.37).g;diffuseColor.rgb*=mix(${escribe(1 - macro)},${escribe(1 + macro * 0.55)},g1*.55+g2*.45);
      ${base ? `diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.52,.43),pared*smoothstep(1.15,0.,vMundo.y+(g2-.5)*1.5)*${escribe(base)});` : ''}
      ${chorro ? `float ch=texture2D(uRuido,vec2(largo*.42,vMundo.y*.022+.2)).b*.7+g1*.3;diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.62,.57),pared*smoothstep(.50,.80,ch)*${escribe(chorro)});` : ''}
      ${musgo ? `diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.52,.42)+vec3(.010,.013,.004),(1.-pared*.8)*smoothstep(.50,.74,g2*.6+g1*.4)*${escribe(musgo)});` : ''}
      ${oxido ? `float ox=smoothstep(.60,.86,g2*.5+texture2D(uRuido,pu*.31).b*.32+g1*.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.085,.04),ox*${escribe(oxido)});` : ''}`
      );
  };
  material.customProgramCacheKey = () => 'gasta' + [macro, base, chorro, musgo, oxido];
  return material;
};

// ───── vidrio: detrás de cada ventana hay un cuarto con paredes, muebles, cortinas o persiana, y de noche una luz a su hora ─────
/* Atributos propios: aLuz (0 a 1, en qué momento de la noche se prende; más de .68, no se prende) y aHoja (ancho, alto, tipo, semilla).
   Tipo: 0 casa, 1 local, 2 oficina, 3 galpón, 4 cerrada; con 10 más dibuja también el marco, para la versión de lejos. uv en metros desde abajo a la izquierda. */
const VIDRIERA_ATRIBUTOS =
  'attribute float aLuz;attribute vec4 aHoja;varying float vLuz;varying vec4 vHoja;varying vec2 vPos;varying vec3 vMira;\n';
const VIDRIERA_MIRADA = `
      vLuz=aLuz;vHoja=aHoja;vPos=uv;vec3 cM=vMundo-cameraPosition,tM=normalize(abs(vNMundo.y)>.95?vec3(1.,0.,0.):vec3(vNMundo.z,0.,-vNMundo.x)),bM=cross(vNMundo,tM);vMira=vec3(dot(cM,tM),dot(cM,bM),-dot(cM,vNMundo));`;
const VIDRIERA_CUARTO = `uniform float uNoche,uTarde;varying float vLuz;varying vec4 vHoja;varying vec2 vPos;varying vec3 vMira;
      float hz(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      // un estante: tandas de tres cosas del mismo color, de distinto alto, contra una pared clara
      vec3 cosas(vec2 k,float s){float a=hz(floor(k)+s),t=hz(vec2(floor(k.x/3.),floor(k.y))+s);vec3 c=mix(vec3(.74,.70,.62),vec3(.30+.5*t,.30+.35*hz(vec2(t,2.)),.26+.4*hz(vec2(t,5.))),.6);return mix(vec3(.70,.67,.60),c,step(fract(k.y),.38+.38*a)*step(.10,fract(k.x))*step(.12,a));}
      vec3 cuarto(vec2 p,vec3 d,float tipo,float se,float W,float H,out float dist){
        bool casa=tipo<.5,local=!casa&&tipo<1.5;float lado=casa?1.+se:.35,A=casa?H+.45:H+.5,B=casa?-.95:-.25,F=casa?3.2+se*1.4:(local?5.:6.5);d.z=max(d.z,.02);
        float tx=(d.x>0.?W+lado-p.x:lado+p.x)/max(abs(d.x),1e-4),ty=(d.y>0.?A-p.y:p.y-B)/max(abs(d.y),1e-4),tz=F/d.z,t=min(tx,min(ty,tz));vec3 q=vec3(p,0.)+d*t,c;dist=q.z/F;
        vec3 pa=casa?mix(vec3(.80,.74,.62),vec3(.62,.70,.70),step(.5,fract(se*7.3))):vec3(.80,.80,.76);
        if(t==ty){c=d.y>0.?vec3(.86):mix(vec3(.42,.28,.17),vec3(.50,.47,.42),step(.6,fract(se*3.7)));if(d.y>0.&&!casa)c+=1.6*step(.8,fract(q.z*.55))*step(.35,abs(fract(q.x*.42)-.5));}
        else if(t==tz){c=pa*.9;
          if(casa){c=mix(c,vec3(.24,.16,.11),step(abs(q.x-W*.5-(se-.5)*1.6),.75)*step(q.y,.55));c=mix(c,vec3(.35,.40,.42)*(.6+se),step(abs(q.x-W*.5+(se-.5)*1.5),.38)*step(abs(q.y-1.05),.27));}
          else if(local){vec2 k=vec2(q.x*3.1,q.y*2.1);if(q.y<1.9)c=mix(vec3(.40,.33,.25),cosas(k,se),step(.07,fract(k.y)));}
          else c=mix(c,vec3(.30,.33,.36),step(q.y,.8)*step(.2,fract(q.x*.5)));}
        else{c=pa*.72;if(local){vec2 k=vec2(q.z*3.1,q.y*2.1);if(q.y<1.9)c=mix(vec3(.36,.30,.23),cosas(k,se*3.)*.85,step(.07,fract(k.y)));}}
        return c;}
      `;
const VIDRIERA_PANO = `
      float lejos=step(9.5,vHoja.z),tipo=vHoja.z-10.*lejos,se=vHoja.w,W=vHoja.x,H=vHoja.y,opaco=0.,cort=0.,ples=0.,marco=0.,dist;vec3 dentro=cuarto(vPos,normalize(vMira),tipo,se,W,H,dist),tapa=vec3(0.);
      float cerrada=step(3.5,tipo),lama=fract(vPos.y*21.);lama=.55+.45*smoothstep(0.,.35,lama)*smoothstep(1.,.8,lama);
      float prende=(1.-cerrada)*smoothstep(vLuz*.82,vLuz*.82+.12,uNoche)*step(vLuz,.68)*step(uTarde*.9,1.0005-fract(vLuz*17.31)*.999);if(tipo>.5&&tipo<2.5)prende=max(prende,smoothstep(.35,.6,uNoche)*step(vLuz,.8)*step(uTarde,.5));
      if(tipo<.5){float k=fract(se*5.17),ab=k<.25?.5:(k<.8?.10+.22*fract(se*11.3):0.),u=min(vPos.x,W-vPos.x)/W;ples=.5+.5*sin(vPos.x*44.+sin(vPos.y*2.+se*9.)*1.1);cort=smoothstep(ab+.012,ab-.004,u)*step(.001,ab)*(k<.25?.86:1.);
        float pe=fract(se*29.7),ba=pe<.42?0.:(pe<.88?.12+.5*fract(se*41.9):1.);if(vPos.y>H*(1.-ba)){opaco=1.;cort=0.;tapa=mix(vec3(.70,.67,.60),mix(vec3(.42,.35,.27),vec3(.62,.62,.60),fract(se*3.3)),step(.45,fract(se*13.1)))*lama;}}
      else if(tipo>1.5&&tipo<2.5){float pe=fract(se*19.7);if(pe>.45&&vPos.y>H*(1.-pe*.7)){cort=.9*smoothstep(.12,.3,fract(vPos.y*28.));ples=.6;}}
      if(cerrada>.5){opaco=1.;tapa=vec3(.46,.42,.36)*lama;}
      if(lejos>.5){float n=max(2.,floor(W/.95+.5)),c=abs(fract(vPos.x/W*n)-.5)*W/n;marco=max(step(min(min(vPos.x,W-vPos.x),min(vPos.y,H-vPos.y)),.07),step(.5*W/n-c,.035));}
      vec3 cCor=mix(vec3(.80,.77,.70),vec3(.66,.60,.52),fract(se*8.9))*(.62+.38*ples);dentro=mix(dentro*mix(1.,.30,dist),cCor*1.25,cort);
      float sucio=tipo>2.5&&cerrada<.5?.35:.03,tapado=max(opaco,marco);diffuseColor.rgb=mix(mix(mix(vec3(.004)+vec3(.30,.29,.25)*sucio,cCor*.42,cort),tapa,opaco),vec3(.74,.73,.69),marco);
      vec3 calida=tipo>.5?vec3(1.,.90,.74):mix(vec3(1.,.66,.34),vec3(1.,.80,.56),fract(se*6.1)),brillo=dentro*((tipo>.5&&tipo<2.5?.20:.19)*(1.-uNoche)+calida*prende*(tipo>.5?.95:1.15))*(1.-tapado)*mix(1.,.55,sucio);`;
const vidriera = (material, comunes) => {
  material.onBeforeCompile = programa => {
    programa.uniforms.uNoche = comunes.uNoche;
    programa.uniforms.uTarde = comunes.uTarde;
    programa.vertexShader = VMUNDO + VIDRIERA_ATRIBUTOS + tras(programa.vertexShader, 'project_vertex', PMUNDO + VIDRIERA_MIRADA);
    programa.fragmentShader =
      VMUNDO +
      VIDRIERA_CUARTO +
      tras(
        tras(
          tras(
            tras(
              tras(programa.fragmentShader, 'color_fragment', VIDRIERA_PANO),
              'roughnessmap_fragment',
              'roughnessFactor=mix(mix(.045,.35,sucio),.75,tapado);'
            ),
            'normal_fragment_maps',
            'normal=normalize(normal+(1.-tapado)*((vec3(hz(vec2(se,1.)),hz(vec2(se,2.)),.5)-.5)*.035+.006*vec3(sin(vPos.y*3.1+se*20.),sin(vPos.x*2.7+se*30.),0.)));'
          ), // cada paño, apenas torcido
          'emissivemap_fragment',
          'totalEmissiveRadiance+=brillo;'
        ),
        'lights_physical_fragment',
        'material.specularColor=mix(vec3(.10),vec3(.03),tapado);'
      );
  };
  material.customProgramCacheKey = () => 'vidriera';
  return material;
};

// qué material sale de cada tela: su nombre, cuánto lo gasta el tiempo, lo que lo distingue y de qué tela sale (si no, la de su nombre)
const CON_TELA = [
  ['revoque', { macro: 0.12, base: 0.45, chorro: 0.22 }],
  ['ladrillo', { macro: 0.16, base: 0.4, chorro: 0.28 }],
  ['bloque', { macro: 0.2, base: 0.5, chorro: 0.3 }],
  ['piedra', { macro: 0.2, base: 0.45, chorro: 0.5 }],
  ['teja', { macro: 0.24, base: 0, chorro: 0, musgo: 0.55 }, { nor: 1.7 }],
  ['pizarra', { macro: 0.2, base: 0, chorro: 0.1, musgo: 0.35 }],
  ['chapa', { macro: 0.2, base: 0.2, chorro: 0.3, musgo: 0.1, oxido: 0.8 }, { metalness: 0.35 }],
  ['madera', { macro: 0.14, base: 0.3, chorro: 0.15 }],
  ['hormigon', { macro: 0.2, base: 0.3, chorro: 0.55, musgo: 0.22 }],
  ['losa', { macro: 0.2, base: 0, chorro: 0, musgo: 0.4 }],
  ['metal', { macro: 0.1, base: 0.22, chorro: 0.16 }, { metalness: 0.3 }],
  ['roca', { macro: 0.25, base: 0.1, chorro: 0.3, musgo: 0.25 }, { nor: 1.2 }],
  ['asfalto', { macro: 0.2, base: 0, chorro: 0 }],
  ['vereda', { macro: 0.16, base: 0, chorro: 0, musgo: 0.18 }],
  ['adoquin', { macro: 0.18, base: 0, chorro: 0, musgo: 0.2 }],
  ['pasto', { macro: 0.34, base: 0, chorro: 0 }],
  ['tierra', { macro: 0.26, base: 0, chorro: 0 }],
  ['grava', { macro: 0.2, base: 0, chorro: 0 }],
  ['arena', { macro: 0.16, base: 0, chorro: 0 }],
  ['tela', { macro: 0.1, base: 0, chorro: 0.15 }, { side: THREE.DoubleSide }],
  ['agua', { macro: 0.05, base: 0, chorro: 0 }, { roughness: 0.5, nor: 0.35 }, 'onda']
];

// tres ruidos distintos, uno en cada canal, para el paso del tiempo
function creaRuido() {
  const lado = 256,
    ruidos = [fbm(lado, 6, 6, 5, 1), fbm(lado, 9, 9, 5, 2), fbm(lado, 24, 24, 3, 3)],
    datos = new Uint8Array(lado * lado * 4).fill(255);
  ruidos.forEach((ruido, j) => {
    for (let i = 0; i < lado * lado; i++) datos[i * 4 + j] = acota((ruido[i] - 0.5) * 1.7 + 0.5) * 255;
  });
  const textura = new THREE.DataTexture(datos, lado, lado, THREE.RGBAFormat);
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.needsUpdate = true;
  return textura;
}

// pide todas las telas a la vez y arma cada material cuando llega la suya, en el orden de la lista
async function armaConTela(porNombre, std, comunes, ani) {
  const pedidos = CON_TELA.map(([nombre, gasto, { nor = 1, ...aparte } = {}, nombreTela = nombre]) => [
    nombre,
    gasto,
    nor,
    aparte,
    pideTela(nombreTela)
  ]);
  for (const [nombre, gasto, nor, aparte, pedido] of pedidos) {
    const mapas = await pedido;
    for (const clave in mapas) mapas[clave].anisotropy = ani;
    porNombre[nombre] = gasta(
      std({ ...mapas, aoMap: mapas.roughnessMap, normalScale: new THREE.Vector2(nor, nor), ...aparte }),
      comunes,
      gasto
    );
  }
}

function creaVitral(std) {
  const mapas = vitral();
  return std({ ...mapas, emissive: 0xffb070, emissiveMap: mapas.map, emissiveIntensity: 0.05 });
}

function creaCartel(std) {
  const textura = letras();
  const cartel = std({
    map: textura,
    alphaTest: 0.42,
    roughness: 0.55,
    emissive: 0xffffff,
    emissiveMap: textura,
    emissiveIntensity: 0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2
  });
  cartel.onBeforeCompile = programa => {
    programa.fragmentShader = tras(programa.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance*=vColor;');
  };
  cartel.customProgramCacheKey = () => 'cartel';
  return cartel;
}

// las agujas de un reloj: el uv va de -1 a 1 sobre la esfera, y uHora las pone en la hora del pueblo
const AGUJAS = `uniform float uHora;varying vec2 vEsfera;
      float aguja(float vuelta,float hasta,float medio){vec2 rumbo=vec2(sin(vuelta*6.2831853),cos(vuelta*6.2831853));float largo=dot(vEsfera,rumbo),costado=abs(vEsfera.x*rumbo.y-vEsfera.y*rumbo.x);return step(-.13,largo)*step(largo,hasta)*step(costado,medio);}
      `;
function creaAgujas(std, comunes) {
  const agujas = std({ alphaTest: 0.5, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  agujas.onBeforeCompile = programa => {
    programa.uniforms.uHora = comunes.uHora;
    programa.vertexShader = 'varying vec2 vEsfera;\n' + tras(programa.vertexShader, 'begin_vertex', 'vEsfera=uv;');
    programa.fragmentShader =
      AGUJAS +
      tras(
        programa.fragmentShader,
        'color_fragment',
        'diffuseColor=vec4(.012,.016,.02,max(step(length(vEsfera),.06),max(aguja(uHora/12.,.52,.036),aguja(uHora,.77,.024))));'
      );
  };
  agujas.customProgramCacheKey = () => 'agujas';
  return agujas;
}

function creaHoja(std) {
  const hoja = std({ map: follaje(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8 });
  hoja.onBeforeCompile = programa => {
    programa.fragmentShader = programa.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;float faceDirection=1.;'
    );
  };
  hoja.customProgramCacheKey = () => 'hoja';
  return hoja;
}

function creaLampara(std) {
  const lampara = std({ roughness: 0.35, emissive: 0xffd9a0, emissiveIntensity: 0 });
  lampara.onBeforeCompile = programa => {
    programa.fragmentShader = tras(programa.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance*=vColor*vColor;');
  };
  lampara.customProgramCacheKey = () => 'lampara';
  return lampara;
}

/* materiales(ren) → objeto con cada MeshStandardMaterial por su nombre (sin acentos; «hormigón» y «adoquín» también andan) y noche(k, tarde).
   k: 0 de día, 1 de noche. tarde (opcional, 0 a 1): a medida que se hace tarde se apagan las ventanas. */
export async function materiales(ren) {
  const ani = Math.min(8, ren ? ren.capabilities.getMaxAnisotropy() : 8),
    comunes = { uNoche: { value: 0 }, uTarde: { value: 0 }, uHora: { value: 10.15 }, uRuido: { value: null } },
    porNombre = {};
  comunes.uRuido.value = creaRuido();
  const std = opciones => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, ...opciones });
  await armaConTela(porNombre, std, comunes, ani);
  porNombre.agua.color.set(0x6a8a90);
  porNombre.agua.envMapIntensity = 0.7;
  porNombre.liso = gasta(
    std({ map: porNombre.revoque.map, normalMap: porNombre.revoque.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.7 }),
    comunes,
    { macro: 0.1, base: 0.3, chorro: 0.3 }
  ); // pintura: marcos, molduras y piezas chicas
  porNombre.vidrio = vidriera(std({ roughness: 0.05 }), comunes);
  // el vidrio de adelante de una vidriera: se ve lo que hay detrás y apenas refleja
  porNombre.luna = std({ roughness: 0.04, transparent: true, opacity: 0.13, depthWrite: false });
  porNombre.vitral = creaVitral(std);
  porNombre.cartel = creaCartel(std);
  porNombre.agujas = creaAgujas(std, comunes);
  porNombre.hoja = creaHoja(std);
  porNombre.lampara = creaLampara(std);
  for (const clave in porNombre) porNombre[clave].name = clave;
  const noche = (oscuro, tarde = 0) => {
    comunes.uNoche.value = oscuro;
    comunes.uTarde.value = tarde;
    porNombre.vitral.emissiveIntensity = 0.05 + oscuro * 1.5;
    porNombre.cartel.emissiveIntensity = oscuro * 0.75;
    porNombre.lampara.emissiveIntensity = oscuro * 3.2;
  };
  Object.defineProperties(porNombre, {
    noche: { value: noche },
    hora: { value: hora => (comunes.uHora.value = hora) },
    hormigón: { value: porNombre.hormigon },
    adoquín: { value: porNombre.adoquin }
  });
  return porNombre; // estos no salen al recorrer los materiales
}
