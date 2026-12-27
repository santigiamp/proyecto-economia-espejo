/* Economía Espejo en 3D · Materiales y luz de adentro.
   El uv de las piezas está en metros y el color va en los vértices. La luz de cada ambiente se calcula en cada punto: entra por sus ventanas y sale de sus lámparas, sin pasar las paredes.
   habita(material) le enseña esa luz a cualquier material común; con U.hab en 0 no hace nada, así la gente usa el mismo material afuera y adentro. */
import * as THREE from 'three';
import { pideTela } from './materiales.js';

export const MAXL = 10,
  MAXV = 12;
const vectores4 = cantidad => ({ value: Array.from({ length: cantidad }, () => new THREE.Vector4()) });
export const UNIFORMES = {
  hab: { value: 0 },
  cMa: { value: new THREE.Matrix4() },
  nLa: { value: 0 },
  laP: vectores4(MAXL),
  laR: vectores4(MAXL),
  laC: { value: new THREE.Color(1, 0.77, 0.51) },
  nVe: { value: 0 },
  veP: vectores4(MAXV),
  veN: vectores4(MAXV),
  veR: vectores4(MAXV),
  cieC: { value: new THREE.Color() },
  basC: { value: new THREE.Color() },
  tvP: { value: new THREE.Vector4() },
  tvC: { value: new THREE.Color() },
  dirN: { value: 0 },
  brE: { value: 1 }
};
const DECL = `uniform float hab,dirN,brE;uniform mat4 cMa;uniform int nLa,nVe;uniform vec4 laP[${MAXL}],laR[${MAXL}],veP[${MAXV}],veN[${MAXV}],veR[${MAXV}],tvP;uniform vec3 laC,cieC,basC,tvC;
float en_(vec4 r,vec2 p){vec2 a=smoothstep(r.xy-.14,r.xy-.02,p)*smoothstep(r.zw+.14,r.zw+.02,p);return mix(.05,1.,a.x*a.y);}
`,
  ANTES = `
vec3 irr_=vec3(0.),wP_=vec3(0.),wN_=vec3(0.,1.,0.);float dirK_=1.;
if(hab>.5){wP_=(cMa*vec4(-vViewPosition,1.)).xyz;wN_=normalize(mat3(cMa)*normal);vec2 q_=wP_.xz+wN_.xz*.10;
#ifdef AFUERA
  irr_=cieC*.62+basC*.2;dirK_=1.-dirN;
#else
  float ar_=.5+.5*wN_.y;irr_=basC*mix(.62,1.,ar_);
  for(int i=0;i<nVe;i++){vec3 d=veP[i].xyz-wP_;float hw=veP[i].w*.5,hh=veN[i].z*.5;vec2 ej=vec2(-veN[i].y,veN[i].x);float lu=clamp(dot(d.xz,ej),-hw,hw);d.xz-=ej*lu;d.y-=clamp(d.y,-hh,hh);float d2=dot(d,d)+.06;vec3 l=d/sqrt(d2);float a=veP[i].w*veN[i].z,cs=max(0.,dot(wN_,l)*.68+.32),cv=max(.10,-dot(l.xz,veN[i].xy));irr_+=cieC*veN[i].w*en_(veR[i],q_)*a*cv*cs/(3.1416*d2+a*.8)*3.1416;}
  if(dirN>.5)dirK_=0.;
#endif
}`,
  DESPUES = `
#ifndef AFUERA
if(hab>.5){
  for(int i=0;i<nLa;i++){float k=laP[i].w*en_(laR[i],q2_);if(k<.004)continue;vec3 d=laP[i].xyz-wP_;float d2=dot(d,d)+.10;vec3 l=d/sqrt(d2);directLight.direction=normalize((viewMatrix*vec4(l,0.)).xyz);directLight.color=laC*k*3.1/(d2+.35);directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);irr_+=laC*k*.34*(.7+.3*wN_.y);}
  if(tvP.w>.01){vec3 d=tvP.xyz-wP_;float d2=dot(d,d)+.15;vec3 l=d/sqrt(d2);irr_+=tvC*tvP.w*max(0.,dot(wN_,l)*.7+.3)*max(0.,.25-l.x*.75)/(d2+.4);}
}
#endif
`;
export function habita(material, clave = '') {
  const anterior = material.onBeforeCompile,
    claveAnterior = material.customProgramCacheKey;
  if (material.userData.hab) return material;
  material.userData.hab = 1;
  material.onBeforeCompile = function (programa, dibujante) {
    anterior.call(material, programa, dibujante);
    Object.assign(programa.uniforms, UNIFORMES);
    let luces = THREE.ShaderChunk.lights_fragment_begin;
    const marca = 'getDirectionalLightInfo( directionalLight, directLight );';
    luces = luces.split(marca).join(marca + 'directLight.color*=dirK_;');
    const solDeNoche = `if(dirN>.5&&hab>.5){
#ifndef AFUERA
for(int i=0;i<nLa;i++){vec2 e=laP[i].xz-wP_.xz;dirK_+=laP[i].w*en_(laR[i],q2_)/(1.+dot(e,e)*.16);}
#endif
}`;
    programa.fragmentShader =
      DECL +
      programa.fragmentShader
        .replace('#include <lights_fragment_begin>', ANTES + 'vec2 q2_=wP_.xz+wN_.xz*.10;' + solDeNoche + luces + DESPUES)
        .replace(
          '#include <lights_fragment_maps>',
          '#include <lights_fragment_maps>\nif(hab>.5){irradiance+=irr_;radiance*=brE*(.04+dot(irr_,vec3(.11)));iblIrradiance*=0.;}'
        );
  };
  material.customProgramCacheKey = () => (claveAnterior ? claveAnterior.call(material) : '') + '|hab' + clave;
  material.needsUpdate = true;
  return material;
}

/* materialesDeCasa(aire, ani) → { nombre: material }. Se calculan de a uno, con pausas, para no trabar el juego. */
export async function materialesDeCasa(aire, anisotropia = 8) {
  const materiales = {},
    estandar = opciones => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, ...opciones });
  for (const [nombre, relieve, extra] of [
    ['parquet', 1],
    ['ceramica', 1],
    ['cemento', 1],
    ['azulejo', 1],
    ['pared', 0.8],
    ['tablas', 1],
    ['mueble', 1],
    ['pano', 1, { side: THREE.DoubleSide }],
    ['pelo', 1],
    ['piedra', 1]
  ]) {
    const laminas = await pideTela(nombre === 'piedra' ? 'marmol' : nombre);
    for (const j in laminas) laminas[j].anisotropy = anisotropia;
    materiales[nombre] = estandar({ ...laminas, aoMap: laminas.roughnessMap, normalScale: new THREE.Vector2(relieve, relieve), ...extra });
    await aire();
  }
  materiales.liso = estandar({ roughness: 0.48 });
  materiales.brillo = estandar({ roughness: 0.1 });
  materiales.metal = estandar({ roughness: 0.24, metalness: 1 });
  materiales.negro = estandar({ roughness: 0.22 });
  materiales.pinta = estandar({ roughness: 0.62, side: THREE.DoubleSide });
  materiales.hoja = estandar({ roughness: 0.46, side: THREE.DoubleSide });
  materiales.espejo = estandar({ roughness: 0.03, metalness: 1 });
  materiales.papel = estandar({ roughness: 0.8, side: THREE.DoubleSide });
  materiales.vidrio = estandar({ roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  materiales.cortina = estandar({
    map: materiales.pano.map,
    normalMap: materiales.pano.normalMap,
    roughness: 0.95,
    side: THREE.DoubleSide
  });
  materiales.pasto = estandar({ roughness: 1 });
  materiales.pasto.defines = { ...materiales.pasto.defines, AFUERA: 1 };
  for (const nombre in materiales) {
    materiales[nombre].name = 'casa_' + nombre;
    habita(materiales[nombre], nombre === 'pasto' ? 'afuera' : '');
  }
  return materiales;
}
