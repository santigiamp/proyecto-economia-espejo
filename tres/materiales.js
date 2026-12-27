/* Economía Espejo · materiales del pueblo en 3D.
   Todas las texturas se calculan acá, con su relieve y su rugosidad, y se repiten: el uv de las piezas está en metros.
   El color de cada pieza va en sus vértices y multiplica a la textura, así una sola textura sirve para muchos colores. */
import * as T from 'three';

import { azar, fbm, lamina, dado, sua, acota, tela } from './telas.js';
export { azar };
const lamas = ({ n, S, A, V, Z }) => {
  const t = (d, c) => {
    const q = new T.DataTexture(d, n, n, T.RGBAFormat);
    q.wrapS = q.wrapT = T.RepeatWrapping;
    q.magFilter = T.LinearFilter;
    q.minFilter = T.LinearMipmapLinearFilter;
    q.generateMipmaps = true;
    if (c) q.colorSpace = T.SRGBColorSpace;
    q.repeat.set(1 / S, 1 / S);
    q.needsUpdate = true;
    return q;
  };
  return { map: t(A, 1), normalMap: t(V), roughnessMap: t(Z) };
};
export const pideTela = async k => lamas((window.Telar && (await window.Telar.pide(k))) || tela(k)); // si no hay quien la haga aparte, se hace acá

const vitral = () => {
  // vidrio emplomado: rombos de color, sin figuras
  const n = 512,
    P = [
      [0.16, 0.24, 0.55],
      [0.55, 0.13, 0.14],
      [0.7, 0.5, 0.16],
      [0.14, 0.4, 0.34],
      [0.42, 0.22, 0.46],
      [0.62, 0.6, 0.48],
      [0.2, 0.38, 0.6]
    ],
    a = fbm(n, 30, 30, 3, 201);
  return lamas(
    lamina(n, 1.6, (o, k, x, y) => {
      const p = (x + y) / 0.2,
        q = (x - y) / 0.2 + 16,
        i = Math.floor(p),
        j = Math.floor(q),
        fp = p - i,
        fq = q - j,
        m = sua(0.05, 0.09, Math.min(fp, 1 - fp, fq, 1 - fq)),
        c = P[Math.floor(dado(i % 8, j % 8, 5) * 7)],
        w = (0.75 + (a[k] - 0.5) * 0.7) * m,
        l = 0.05 * (1 - m);
      o.h = (1 - m) * 0.006 + a[k] * 0.003;
      o.r = c[0] * w + l;
      o.g = c[1] * w + l;
      o.b = c[2] * w + l;
      o.ru = 0.25 + (1 - m) * 0.5;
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
  cruz(g, w, h) {
    const s = h * 0.8,
      k = s * 0.3;
    g.fillRect((w - k) / 2, (h - s) / 2, k, s);
    g.fillRect((w - s) / 2, (h - k) / 2, s, k);
  },
  flecha(g, w, h) {
    g.lineWidth = h * 0.13;
    g.beginPath();
    g.moveTo(w * 0.2, h / 2);
    g.lineTo(w * 0.76, h / 2);
    g.moveTo(w * 0.62, h * 0.16);
    g.lineTo(w * 0.78, h / 2);
    g.lineTo(w * 0.62, h * 0.84);
    g.stroke();
  },
  reloj(g, w, h) {
    const r = h * 0.47,
      circ = (q, l) => {
        g.lineWidth = l;
        g.beginPath();
        g.arc(0, 0, q, 0, 7);
        g.stroke();
      },
      raya = (a, b, c, l) => {
        g.lineWidth = l;
        g.beginPath();
        g.moveTo(Math.cos(a) * r * b, Math.sin(a) * r * b);
        g.lineTo(Math.cos(a) * r * c, Math.sin(a) * r * c);
        g.stroke();
      };
    g.translate(w / 2, h / 2);
    g.fillStyle = '#f3efe2';
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
    g.strokeStyle = '#1d2226';
    circ(r * 0.93, 3);
    circ(r * 0.7, 1.2);
    for (let i = 0; i < 60; i++) raya((i * Math.PI) / 30, i % 5 ? 0.88 : 0.73, 0.91, i % 5 ? 0.8 : 4);
    raya(-0.45, -0.16, 0.82, 3.4);
    raya(2.5, -0.14, 0.55, 5);
    g.fillStyle = '#1d2226';
    g.beginPath();
    g.arc(0, 0, 4.5, 0, 7);
    g.fill();
  },
  rayas(g, w, h) {
    for (let i = -2; i < 10; i++) {
      g.beginPath();
      g.moveTo(i * 64, h);
      g.lineTo(i * 64 + 32, h);
      g.lineTo(i * 64 + 32 + h, 0);
      g.lineTo(i * 64 + h, 0);
      g.fill();
    }
  },
  sol(g, w, h) {
    g.translate(w / 2, h / 2);
    for (let i = 0; i < 16; i++) {
      g.rotate(Math.PI / 8);
      g.beginPath();
      g.moveTo(-5, 22);
      g.lineTo(0, 56);
      g.lineTo(5, 22);
      g.fill();
    }
    g.beginPath();
    g.arc(0, 0, 26, 0, 7);
    g.fill();
  },
  menu(g, w, h) {
    g.fillStyle = '#23302b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8e4d4';
    for (let i = 0; i < 7; i++) {
      g.fillRect(20, 14 + i * 15, 60 + dado(i, 3) * 190, 4);
      g.fillRect(420 - dado(i, 5) * 20, 14 + i * 15, 60, 4);
    }
  },
  afiches(g) {
    const C = ['#c8b48a', '#7f9a9c', '#b8705a', '#d9d2c0', '#8a9a6c', '#6b7f9a'];
    for (let i = 0; i < 6; i++) {
      g.fillStyle = C[i];
      g.fillRect(i * 85 + 4, 6, 76, 116);
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.fillRect(i * 85 + 10, 12, 64, 44);
      g.fillStyle = 'rgba(40,40,40,.6)';
      for (let j = 0; j < 5; j++) g.fillRect(i * 85 + 12, 64 + j * 11, 30 + dado(i, j) * 30, 4);
    }
  }
};
const NOMBRES = [...PALABRAS.map(p => p.replace('*', '')), ...Object.keys(DIBUJOS)];
export const cartelUV = p => {
  const i = NOMBRES.indexOf(p),
    c = i % COLS,
    f = Math.floor(i / COLS);
  return i < 0 ? null : [c / COLS + 0.002, 1 - (f + 1) / FILAS + 0.002, (c + 1) / COLS - 0.002, 1 - f / FILAS - 0.002];
}; // cada celda es cuatro veces más ancha que alta
const letras = () => {
  const c = document.createElement('canvas'),
    W = 512,
    H = 128;
  c.width = W * COLS;
  c.height = H * FILAS;
  const g = c.getContext('2d');
  NOMBRES.forEach((p, i) => {
    const x = (i % COLS) * W,
      y = Math.floor(i / COLS) * H;
    g.save();
    g.beginPath();
    g.rect(x + 2, y + 2, W - 4, H - 4);
    g.clip();
    g.translate(x, y);
    g.fillStyle = g.strokeStyle = '#fff';
    if (DIBUJOS[p]) DIBUJOS[p](g, W, H);
    else {
      g.font =
        PALABRAS[i][0] === '*' ? '600 100px "Liberation Serif","Times New Roman",serif' : '700 104px "Liberation Sans",Arial,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const k = Math.min(1, (W - 28) / g.measureText(p).width);
      g.translate(W / 2, H / 2 + 6);
      g.scale(k, Math.min(1, k * 1.7));
      g.fillText(p, 0, 0);
    }
    g.restore();
  });
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const follaje = () => {
  const n = 256,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d'),
    R = azar(5);
  for (let i = 0; i < 190; i++) {
    const a = R() * 6.283,
      r = Math.sqrt(R()) * n * 0.41,
      l = 8 + R() * 9,
      v = (120 + R() * 135) | 0;
    g.save();
    g.translate(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r);
    g.rotate(R() * 6.283);
    g.fillStyle = `rgb(${v},${v},${(v * 0.9) | 0})`;
    g.beginPath();
    g.moveTo(-l, 0);
    g.quadraticCurveTo(0, -l * 0.6, l, 0);
    g.quadraticCurveTo(0, l * 0.6, -l, 0);
    g.fill();
    g.restore();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

// ───── el paso del tiempo: manchas grandes, barro al pie, chorreados y verdín. Sale de la posición en el mundo, así nada se repite ─────
const VMUNDO = 'varying vec3 vMundo;varying vec3 vNMundo;\n',
  PMUNDO = `
vec4 pMu=vec4(transformed,1.);vec3 nMu=objectNormal;
#ifdef USE_INSTANCING
pMu=instanceMatrix*pMu;nMu=mat3(instanceMatrix)*nMu;
#endif
vMundo=(modelMatrix*pMu).xyz;vNMundo=normalize(mat3(modelMatrix)*nMu);`;
const tras = (s, nombre, mas) => s.replace(`#include <${nombre}>`, `#include <${nombre}>\n${mas}`);
const gasta = (m, U, { macro = 0.16, base = 0.5, chorro = 0.25, musgo = 0, oxido = 0 } = {}) => {
  const f = v => v.toFixed(3);
  m.onBeforeCompile = s => {
    s.uniforms.uRuido = U.uRuido;
    s.vertexShader = VMUNDO + tras(s.vertexShader, 'project_vertex', PMUNDO);
    s.fragmentShader =
      VMUNDO +
      'uniform sampler2D uRuido;\n' +
      tras(
        s.fragmentShader,
        'color_fragment',
        `
      float pared=smoothstep(.62,.35,abs(vNMundo.y)),largo=dot(vMundo.xz,normalize(vec2(-vNMundo.z,vNMundo.x)+1e-4));vec2 pu=mix(vMundo.xz,vec2(largo,vMundo.y),pared);
      float g1=texture2D(uRuido,pu*.023).r,g2=texture2D(uRuido,pu*.13+.37).g;diffuseColor.rgb*=mix(${f(1 - macro)},${f(1 + macro * 0.55)},g1*.55+g2*.45);
      ${base ? `diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.52,.43),pared*smoothstep(1.15,0.,vMundo.y+(g2-.5)*1.5)*${f(base)});` : ''}
      ${chorro ? `float ch=texture2D(uRuido,vec2(largo*.42,vMundo.y*.022+.2)).b*.7+g1*.3;diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.62,.57),pared*smoothstep(.50,.80,ch)*${f(chorro)});` : ''}
      ${musgo ? `diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.52,.42)+vec3(.010,.013,.004),(1.-pared*.8)*smoothstep(.50,.74,g2*.6+g1*.4)*${f(musgo)});` : ''}
      ${oxido ? `float ox=smoothstep(.60,.86,g2*.5+texture2D(uRuido,pu*.31).b*.32+g1*.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.085,.04),ox*${f(oxido)});` : ''}`
      );
  };
  m.customProgramCacheKey = () => 'gasta' + [macro, base, chorro, musgo, oxido];
  return m;
};

// ───── vidrio: detrás de cada ventana hay un cuarto con paredes, muebles, cortinas o persiana, y de noche una luz a su hora ─────
/* Atributos propios: aLuz (0 a 1, en qué momento de la noche se prende; más de .68, no se prende) y aHoja (ancho, alto, tipo, semilla).
   Tipo: 0 casa, 1 local, 2 oficina, 3 galpón, 4 cerrada; con 10 más dibuja también el marco, para la versión de lejos. uv en metros desde abajo a la izquierda. */
const vidriera = (m, U) => {
  m.onBeforeCompile = s => {
    s.uniforms.uNoche = U.uNoche;
    s.uniforms.uTarde = U.uTarde;
    s.vertexShader =
      VMUNDO +
      'attribute float aLuz;attribute vec4 aHoja;varying float vLuz;varying vec4 vHoja;varying vec2 vPos;varying vec3 vMira;\n' +
      tras(
        s.vertexShader,
        'project_vertex',
        PMUNDO +
          `
      vLuz=aLuz;vHoja=aHoja;vPos=uv;vec3 cM=vMundo-cameraPosition,tM=normalize(abs(vNMundo.y)>.95?vec3(1.,0.,0.):vec3(vNMundo.z,0.,-vNMundo.x)),bM=cross(vNMundo,tM);vMira=vec3(dot(cM,tM),dot(cM,bM),-dot(cM,vNMundo));`
      );
    s.fragmentShader =
      VMUNDO +
      `uniform float uNoche,uTarde;varying float vLuz;varying vec4 vHoja;varying vec2 vPos;varying vec3 vMira;
      float hz(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 cosas(vec2 k,float s){float a=hz(floor(k)+s);return mix(vec3(.30+.5*a),vec3(.30+.5*hz(floor(k)+s+3.1),.28+.4*a,.24+.4*hz(floor(k)+s+7.7)),.45)*(.55+.45*step(fract(k.y),.55+.4*a));}
      vec3 cuarto(vec2 p,vec3 d,float tipo,float se,float W,float H,out float dist){
        bool casa=tipo<.5,local=!casa&&tipo<1.5;float lado=casa?1.+se:.35,A=casa?H+.45:H+.5,B=casa?-.95:-.25,F=casa?3.2+se*1.4:(local?5.:6.5);d.z=max(d.z,.02);
        float tx=(d.x>0.?W+lado-p.x:-lado-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=(d.y>0.?A-p.y:B-p.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=F/d.z,t=min(tx,min(ty,tz));vec3 q=vec3(p,0.)+d*t,c;dist=q.z/F;
        vec3 pa=casa?mix(vec3(.80,.74,.62),vec3(.62,.70,.70),step(.5,fract(se*7.3))):vec3(.80,.80,.76);
        if(t==ty){c=d.y>0.?vec3(.86):mix(vec3(.42,.28,.17),vec3(.50,.47,.42),step(.6,fract(se*3.7)));if(d.y>0.&&!casa)c+=1.6*step(.8,fract(q.z*.55))*step(.35,abs(fract(q.x*.42)-.5));}
        else if(t==tz){c=pa*.9;
          if(casa){c=mix(c,vec3(.24,.16,.11),step(abs(q.x-W*.5-(se-.5)*1.6),.75)*step(q.y,.55));c=mix(c,vec3(.35,.40,.42)*(.6+se),step(abs(q.x-W*.5+(se-.5)*1.5),.38)*step(abs(q.y-1.05),.27));}
          else if(local){vec2 k=vec2(q.x*4.6,q.y*2.4);c=mix(vec3(.45,.40,.34),cosas(k,se),step(.10,fract(k.y))*step(.12,fract(k.x))*step(q.y,2.1));}
          else c=mix(c,vec3(.30,.33,.36),step(q.y,.8)*step(.2,fract(q.x*.5)));}
        else{c=pa*.72;if(local){vec2 k=vec2(q.z*4.6,q.y*2.4);c=mix(vec3(.4,.36,.3),cosas(k,se*3.),step(.10,fract(k.y))*step(.12,fract(k.x))*step(q.y,2.1));}}
        return c;}
      ` +
      tras(
        tras(
          tras(
            tras(
              tras(
                s.fragmentShader,
                'color_fragment',
                `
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
      vec3 calida=tipo>.5?vec3(1.,.90,.74):mix(vec3(1.,.66,.34),vec3(1.,.80,.56),fract(se*6.1)),brillo=dentro*((tipo>.5&&tipo<2.5?.40:.19)*(1.-uNoche)+calida*prende*(tipo>.5?.95:1.15))*(1.-tapado)*mix(1.,.55,sucio);`
              ),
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
  m.customProgramCacheKey = () => 'vidriera';
  return m;
};

/* materiales(ren) → objeto con cada MeshStandardMaterial por su nombre (sin acentos; «hormigón» y «adoquín» también andan) y noche(k, tarde).
   k: 0 de día, 1 de noche. tarde (opcional, 0 a 1): a medida que se hace tarde se apagan las ventanas. */
export async function materiales(ren) {
  const ani = Math.min(8, ren ? ren.capabilities.getMaxAnisotropy() : 8),
    U = { uNoche: { value: 0 }, uTarde: { value: 0 }, uRuido: { value: null } },
    M = {};
  {
    const n = 256,
      C = [fbm(n, 6, 6, 5, 1), fbm(n, 9, 9, 5, 2), fbm(n, 24, 24, 3, 3)],
      d = new Uint8Array(n * n * 4).fill(255);
    C.forEach((c, j) => {
      for (let i = 0; i < n * n; i++) d[i * 4 + j] = acota((c[i] - 0.5) * 1.7 + 0.5) * 255;
    });
    const t = new T.DataTexture(d, n, n, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    U.uRuido.value = t;
  }
  const std = o => new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, ...o });
  const van = [],
    de = (nombre, g, { nor = 1, ...r } = {}, t = nombre) => {
      van.push([nombre, g, nor, r, pideTela(t)]);
    },
    llega = async () => {
      for (const [nombre, g, nor, r, q] of van) {
        const L = await q;
        for (const k in L) L[k].anisotropy = ani;
        M[nombre] = gasta(std({ ...L, aoMap: L.roughnessMap, normalScale: new T.Vector2(nor, nor), ...r }), U, g);
      }
    };
  de('revoque', { macro: 0.12, base: 0.45, chorro: 0.22 });
  de('ladrillo', { macro: 0.16, base: 0.4, chorro: 0.28 });
  de('bloque', { macro: 0.2, base: 0.5, chorro: 0.3 });
  de('piedra', { macro: 0.2, base: 0.45, chorro: 0.5 });
  de('teja', { macro: 0.24, base: 0, chorro: 0, musgo: 0.55 }, { nor: 1.1 });
  de('pizarra', { macro: 0.2, base: 0, chorro: 0.1, musgo: 0.35 });
  de('chapa', { macro: 0.2, base: 0.2, chorro: 0.3, musgo: 0.1, oxido: 0.8 }, { metalness: 0.35 });
  de('madera', { macro: 0.14, base: 0.3, chorro: 0.15 });
  de('hormigon', { macro: 0.2, base: 0.3, chorro: 0.55, musgo: 0.22 });
  de('losa', { macro: 0.2, base: 0, chorro: 0, musgo: 0.4 });
  de('metal', { macro: 0.1, base: 0.22, chorro: 0.16 }, { metalness: 0.3 });
  de('roca', { macro: 0.25, base: 0.1, chorro: 0.3, musgo: 0.25 }, { nor: 1.2 });
  de('asfalto', { macro: 0.2, base: 0, chorro: 0 });
  de('vereda', { macro: 0.16, base: 0, chorro: 0, musgo: 0.18 });
  de('adoquin', { macro: 0.18, base: 0, chorro: 0, musgo: 0.2 });
  de('pasto', { macro: 0.34, base: 0, chorro: 0 });
  de('tierra', { macro: 0.26, base: 0, chorro: 0 });
  de('grava', { macro: 0.2, base: 0, chorro: 0 });
  de('arena', { macro: 0.16, base: 0, chorro: 0 });
  de('tela', { macro: 0.1, base: 0, chorro: 0.15 }, { side: T.DoubleSide });
  de('agua', { macro: 0.05, base: 0, chorro: 0 }, { roughness: 0.5, nor: 0.35 }, 'onda');
  await llega();
  M.agua.color.set(0x6a8a90);
  M.agua.envMapIntensity = 0.7;
  M.liso = gasta(std({ map: M.revoque.map, normalMap: M.revoque.normalMap, normalScale: new T.Vector2(0.4, 0.4), roughness: 0.7 }), U, {
    macro: 0.1,
    base: 0.3,
    chorro: 0.3
  }); // pintura: marcos, molduras y piezas chicas
  M.vidrio = vidriera(std({ roughness: 0.05 }), U);
  {
    const L = vitral();
    M.vitral = std({ ...L, emissive: 0xffb070, emissiveMap: L.map, emissiveIntensity: 0.05 });
  }
  {
    const t = letras();
    M.cartel = std({
      map: t,
      alphaTest: 0.42,
      roughness: 0.55,
      emissive: 0xffffff,
      emissiveMap: t,
      emissiveIntensity: 0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2
    });
    M.cartel.onBeforeCompile = s => {
      s.fragmentShader = tras(s.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance*=vColor;');
    };
    M.cartel.customProgramCacheKey = () => 'cartel';
  }
  M.hoja = std({ map: follaje(), alphaTest: 0.35, side: T.DoubleSide, roughness: 0.8 });
  M.hoja.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;float faceDirection=1.;'
    );
  };
  M.hoja.customProgramCacheKey = () => 'hoja';
  M.lampara = std({ roughness: 0.35, emissive: 0xffd9a0, emissiveIntensity: 0 });
  M.lampara.onBeforeCompile = s => {
    s.fragmentShader = tras(s.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance*=vColor*vColor;');
  };
  M.lampara.customProgramCacheKey = () => 'lampara';
  for (const k in M) M[k].name = k;
  const noche = (k, tarde = 0) => {
    U.uNoche.value = k;
    U.uTarde.value = tarde;
    M.vitral.emissiveIntensity = 0.05 + k * 1.5;
    M.cartel.emissiveIntensity = k * 0.75;
    M.lampara.emissiveIntensity = k * 3.2;
  };
  Object.defineProperties(M, { noche: { value: noche }, hormigón: { value: M.hormigon }, adoquín: { value: M.adoquin } });
  return M; // estos no salen al recorrer los materiales
}
