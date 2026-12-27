/* Economía Espejo en 3D · Materiales y luz de adentro.
   El uv de las piezas está en metros y el color va en los vértices. La luz de cada ambiente se calcula en cada punto: entra por sus ventanas y sale de sus lámparas, sin pasar las paredes.
   habita(material) le enseña esa luz a cualquier material común; con U.hab en 0 no hace nada, así la gente usa el mismo material afuera y adentro. */
import * as T from 'three';
import { pideTela } from './materiales.js';

export const MAXL = 10,
  MAXV = 12;
const v4 = n => ({ value: Array.from({ length: n }, () => new T.Vector4()) });
export const UNIFORMES = {
  hab: { value: 0 },
  cMa: { value: new T.Matrix4() },
  nLa: { value: 0 },
  laP: v4(MAXL),
  laR: v4(MAXL),
  laC: { value: new T.Color(1, 0.77, 0.51) },
  nVe: { value: 0 },
  veP: v4(MAXV),
  veN: v4(MAXV),
  veR: v4(MAXV),
  cieC: { value: new T.Color() },
  basC: { value: new T.Color() },
  tvP: { value: new T.Vector4() },
  tvC: { value: new T.Color() },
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
export function habita(m, clave = '') {
  const a = m.onBeforeCompile,
    k = m.customProgramCacheKey;
  if (m.userData.hab) return m;
  m.userData.hab = 1;
  m.onBeforeCompile = function (s, r) {
    a.call(m, s, r);
    Object.assign(s.uniforms, UNIFORMES);
    let c = T.ShaderChunk.lights_fragment_begin;
    const marca = 'getDirectionalLightInfo( directionalLight, directLight );';
    c = c.split(marca).join(marca + 'directLight.color*=dirK_;');
    const la = `if(dirN>.5&&hab>.5){
#ifndef AFUERA
for(int i=0;i<nLa;i++){vec2 e=laP[i].xz-wP_.xz;dirK_+=laP[i].w*en_(laR[i],q2_)/(1.+dot(e,e)*.16);}
#endif
}`;
    s.fragmentShader =
      DECL +
      s.fragmentShader
        .replace('#include <lights_fragment_begin>', ANTES + 'vec2 q2_=wP_.xz+wN_.xz*.10;' + la + c + DESPUES)
        .replace(
          '#include <lights_fragment_maps>',
          '#include <lights_fragment_maps>\nif(hab>.5){irradiance+=irr_;radiance*=brE*(.04+dot(irr_,vec3(.11)));iblIrradiance*=0.;}'
        );
  };
  m.customProgramCacheKey = () => (k ? k.call(m) : '') + '|hab' + clave;
  m.needsUpdate = true;
  return m;
}

/* materialesDeCasa(aire, ani) → { nombre: material }. Se calculan de a uno, con pausas, para no trabar el juego. */
export async function materialesDeCasa(aire, ani = 8) {
  const M = {},
    std = o => new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, ...o });
  for (const [k, nor, o] of [
    ['parquet', 1],
    ['ceramica', 1],
    ['cemento', 1],
    ['azulejo', 1],
    ['pared', 0.8],
    ['tablas', 1],
    ['mueble', 1],
    ['pano', 1, { side: T.DoubleSide }],
    ['pelo', 1],
    ['piedra', 1]
  ]) {
    const L = await pideTela(k === 'piedra' ? 'marmol' : k);
    for (const j in L) L[j].anisotropy = ani;
    M[k] = std({ ...L, aoMap: L.roughnessMap, normalScale: new T.Vector2(nor, nor), ...o });
    await aire();
  }
  M.liso = std({ roughness: 0.48 });
  M.brillo = std({ roughness: 0.1 });
  M.metal = std({ roughness: 0.24, metalness: 1 });
  M.negro = std({ roughness: 0.22 });
  M.pinta = std({ roughness: 0.62, side: T.DoubleSide });
  M.hoja = std({ roughness: 0.46, side: T.DoubleSide });
  M.espejo = std({ roughness: 0.03, metalness: 1 });
  M.papel = std({ roughness: 0.8, side: T.DoubleSide });
  M.vidrio = std({ roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide });
  M.cortina = std({ map: M.pano.map, normalMap: M.pano.normalMap, roughness: 0.95, side: T.DoubleSide });
  M.pasto = std({ roughness: 1 });
  M.pasto.defines = { ...M.pasto.defines, AFUERA: 1 };
  for (const k in M) {
    M[k].name = 'casa_' + k;
    habita(M[k], k === 'pasto' ? 'afuera' : '');
  }
  return M;
}
