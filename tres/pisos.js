/* Economía Espejo en 3D · Materiales y luz de adentro.
   El uv de las piezas está en metros y el color va en los vértices. La luz de cada ambiente se calcula en cada punto: entra por sus ventanas y sale de sus lámparas, sin pasar las paredes.
   habita(material) le enseña esa luz a cualquier material común; con U.hab en 0 no hace nada, así la gente usa el mismo material afuera y adentro. */
import * as T from 'three';
import { lamina, fbm, dado, sua } from './materiales.js';

export const MAXL = 10, MAXV = 12;
const v4 = n => ({ value: Array.from({ length: n }, () => new T.Vector4()) });
export const U = { hab: { value: 0 }, cMa: { value: new T.Matrix4() }, nLa: { value: 0 }, laP: v4(MAXL), laR: v4(MAXL), laC: { value: new T.Color(1, .77, .51) }, nVe: { value: 0 }, veP: v4(MAXV), veN: v4(MAXV), veR: v4(MAXV), cieC: { value: new T.Color() }, basC: { value: new T.Color() }, tvP: { value: new T.Vector4() }, tvC: { value: new T.Color() }, dirN: { value: 0 }, brE: { value: 1 } };
const DECL = `uniform float hab,dirN,brE;uniform mat4 cMa;uniform int nLa,nVe;uniform vec4 laP[${MAXL}],laR[${MAXL}],veP[${MAXV}],veN[${MAXV}],veR[${MAXV}],tvP;uniform vec3 laC,cieC,basC,tvC;
float en_(vec4 r,vec2 p){vec2 a=smoothstep(r.xy-.14,r.xy-.02,p)*smoothstep(r.zw+.14,r.zw+.02,p);return mix(.05,1.,a.x*a.y);}
`, ANTES = `
vec3 irr_=vec3(0.),wP_=vec3(0.),wN_=vec3(0.,1.,0.);float dirK_=1.;
if(hab>.5){wP_=(cMa*vec4(-vViewPosition,1.)).xyz;wN_=normalize(mat3(cMa)*normal);vec2 q_=wP_.xz+wN_.xz*.10;
#ifdef AFUERA
  irr_=cieC*.62+basC*.2;dirK_=1.-dirN;
#else
  float ar_=.5+.5*wN_.y;irr_=basC*mix(.62,1.,ar_);
  for(int i=0;i<nVe;i++){vec3 d=veP[i].xyz-wP_;float hw=veP[i].w*.5,hh=veN[i].z*.5;vec2 ej=vec2(-veN[i].y,veN[i].x);float lu=clamp(dot(d.xz,ej),-hw,hw);d.xz-=ej*lu;d.y-=clamp(d.y,-hh,hh);float d2=dot(d,d)+.06;vec3 l=d/sqrt(d2);float a=veP[i].w*veN[i].z,cs=max(0.,dot(wN_,l)*.68+.32),cv=max(.10,-dot(l.xz,veN[i].xy));irr_+=cieC*veN[i].w*en_(veR[i],q_)*a*cv*cs/(3.1416*d2+a*.8)*3.1416;}
  if(dirN>.5)dirK_=0.;
#endif
}`, DESPUES = `
#ifndef AFUERA
if(hab>.5){
  for(int i=0;i<nLa;i++){float k=laP[i].w*en_(laR[i],q2_);if(k<.004)continue;vec3 d=laP[i].xyz-wP_;float d2=dot(d,d)+.10;vec3 l=d/sqrt(d2);directLight.direction=normalize((viewMatrix*vec4(l,0.)).xyz);directLight.color=laC*k*3.1/(d2+.35);directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);irr_+=laC*k*.34*(.7+.3*wN_.y);}
  if(tvP.w>.01){vec3 d=tvP.xyz-wP_;float d2=dot(d,d)+.15;vec3 l=d/sqrt(d2);irr_+=tvC*tvP.w*max(0.,dot(wN_,l)*.7+.3)*max(0.,.25-l.x*.75)/(d2+.4);}
}
#endif
`;
export function habita(m, clave = '') {
  const a = m.onBeforeCompile, k = m.customProgramCacheKey; if (m.userData.hab) return m; m.userData.hab = 1;
  m.onBeforeCompile = function (s, r) {
    a.call(m, s, r); Object.assign(s.uniforms, U); let c = T.ShaderChunk.lights_fragment_begin; const marca = 'getDirectionalLightInfo( directionalLight, directLight );'; c = c.split(marca).join(marca + 'directLight.color*=dirK_;');
    const la = `if(dirN>.5&&hab>.5){
#ifndef AFUERA
for(int i=0;i<nLa;i++){vec2 e=laP[i].xz-wP_.xz;dirK_+=laP[i].w*en_(laR[i],q2_)/(1.+dot(e,e)*.16);}
#endif
}`;
    s.fragmentShader = DECL + s.fragmentShader.replace('#include <lights_fragment_begin>', ANTES + 'vec2 q2_=wP_.xz+wN_.xz*.10;' + la + c + DESPUES).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nif(hab>.5){irradiance+=irr_;radiance*=brE*(.04+dot(irr_,vec3(.11)));iblIrradiance*=0.;}');
  };
  m.customProgramCacheKey = () => (k ? k.call(m) : '') + '|hab' + clave; m.needsUpdate = true; return m;
}

const HECHOS = {
  parquet() { // tablas a lo largo de u, trabadas
    const n = 1024, S = 2.4, W = .12, a = fbm(n, 6, 170, 4, 301), b = fbm(n, 12, 60, 3, 302), c = fbm(n, 9, 9, 3, 303);
    return lamina(n, S, (o, k, x, y) => { const f = Math.floor(y / W + 1e-6), q = (x + [0, .7, .25, .95][f % 4]) % S, i = Math.floor(q / 1.2), fx = q - i * 1.2, fy = y - f * W, m = sua(0, .0016, Math.min(fx, 1.2 - fx, fy, W - fy) - .0005), t = dado(i, f, 3), t2 = dado(i, f, 7), g = a[(k + (i * 311 + f * 97) * n) % (n * n)], h = b[(k + f * 131) % (n * n)], v = (.84 + (t - .5) * .22 + (g - .5) * .42 + (h - .5) * .16) * (.45 + .55 * m); o.h = m * .0011 + g * .00016; o.r = v * 1.02; o.g = v * (.965 + t2 * .04); o.b = v * (.90 + t2 * .07); o.ru = .36 + (g - .5) * .22 + (c[k] - .5) * .18 + (1 - m) * .4; }, { rad: .004 });
  },
  ceramica() { const n = 1024, S = 1.8, W = .45, a = fbm(n, 9, 9, 5, 311), b = fbm(n, 60, 60, 2, 312); return lamina(n, S, (o, k, x, y) => { const i = Math.floor(x / W + 1e-6), f = Math.floor(y / W + 1e-6), fx = x - i * W, fy = y - f * W, m = sua(.0012, .0036, Math.min(fx, W - fx, fy, W - fy)), t = dado(i, f, 2), v = .92 + (t - .5) * .05 + (a[(k + i * 77 + f * 131 * n) % (n * n)] - .5) * .17 + (b[k] - .5) * .02; o.h = m * .0018; o.r = v * m + .62 * (1 - m); o.g = v * .995 * m + .60 * (1 - m); o.b = v * .985 * m + .56 * (1 - m); o.ru = m * (.17 + a[k] * .12) + (1 - m) * .85; }, { rad: .006 }); },
  cemento() { const n = 512, a = fbm(n, 5, 5, 5, 321), b = fbm(n, 70, 70, 3, 322); return lamina(n, 2.6, (o, k) => { const v = .88 + (a[k] - .5) * .34 + (b[k] - .5) * .08; o.h = b[k] * .0007 + a[k] * .002; o.r = v; o.g = v * .985; o.b = v * .95; o.ru = .62 + (a[k] - .5) * .4; }); },
  azulejo() { const n = 512, S = .6, W = .15, A = .075, a = fbm(n, 8, 8, 3, 331); return lamina(n, S, (o, k, x, y) => { const f = Math.floor(y / A + 1e-6), q = (x + (f % 2) * W / 2) % S, i = Math.floor(q / W), fx = q - i * W, fy = y - f * A, e = Math.min(fx, W - fx, fy, A - fy), m = sua(.0006, .0022, e), t = dado(i, f, 4); o.h = sua(.0006, .008, e) * .0020 + a[k] * .0006; const v = .95 + (t - .5) * .06; o.r = v * m + .74 * (1 - m); o.g = v * m + .73 * (1 - m); o.b = v * m + .70 * (1 - m); o.ru = m * .10 + (1 - m) * .8; }, { rad: .004 }); },
  pared() { const n = 512, a = fbm(n, 110, 110, 3, 341), b = fbm(n, 5, 5, 4, 342); return lamina(n, 1.6, (o, k) => { const v = .965 + (b[k] - .5) * .05 + (a[k] - .5) * .02; o.h = a[k] * .0009 + b[k] * .0022; o.r = v; o.g = v; o.b = v * .995; o.ru = .86 + (a[k] - .5) * .1; }); },
  tablas() { const n = 512, S = 1.5, W = .15, a = fbm(n, 90, 5, 4, 351), b = fbm(n, 6, 6, 4, 352); return lamina(n, S, (o, k, x, y) => { const i = Math.floor(x / W + 1e-6), fx = x - i * W, m = sua(0, .004, Math.min(fx, W - fx) - .001), t = dado(i, 1, 3), g = a[(k + i * 61 * n) % (n * n)], v = (.84 + (t - .5) * .22 + (g - .5) * .40 + (b[k] - .5) * .16) * (.38 + .62 * m); o.h = m * .003 + g * .0009; o.r = v; o.g = v * .96; o.b = v * .9; o.ru = .8; }, { rad: .006 }); },
  mueble() { const n = 512, S = 1, a = fbm(n, 3, 70, 5, 361), b = fbm(n, 2, 12, 3, 362), c = fbm(n, 20, 150, 2, 363); return lamina(n, S, (o, k, x, y) => { const g = a[k], v = .95 + (g - .5) * .40 + (b[k] - .5) * .22 - sua(.72, .9, c[k]) * .10; o.h = g * .00018 - sua(.72, .9, c[k]) * .00016; o.r = v; o.g = v * .985; o.b = v * .955; o.ru = .42 + (g - .5) * .20; }, { som: 0 }); },
  pano() { const n = 512, S = .32, H = 80, b = fbm(n, 4, 4, 4, 371), c = fbm(n, 90, 90, 2, 372); return lamina(n, S, (o, k, x, y) => { const u = x / S * H, w = y / S * H, i = Math.floor(u), j = Math.floor(w), s = (i + j) % 2, fu = u - i - .5, fw = w - j - .5, h = s ? (1 - fu * fu * 4) * (.7 + .3 * (1 - fw * fw * 4)) : (1 - fw * fw * 4) * (.7 + .3 * (1 - fu * fu * 4)); o.h = h * .0007 + c[k] * .0005 + b[k] * .003; const v = .84 + h * .12 + (c[k] - .5) * .16 + (b[k] - .5) * .08; o.r = v; o.g = v; o.b = v * .99; o.ru = .95; }, { rad: .003 }); },
  pelo() { const n = 512, S = .6, a = fbm(n, 150, 150, 2, 381), b = fbm(n, 14, 14, 3, 382); return lamina(n, S, (o, k) => { o.h = a[k] * .006 + b[k] * .004; const v = .80 + (a[k] - .5) * .55 + (b[k] - .5) * .18; o.r = v; o.g = v * .99; o.b = v * .97; o.ru = 1; }, { rad: .006 }); },
  piedra() { const n = 512, S = .8, a = fbm(n, 130, 130, 2, 391), b = fbm(n, 6, 6, 5, 392); return lamina(n, S, (o, k) => { const v = .92 + (b[k] - .5) * .22 - sua(.62, .78, a[k]) * .22 + sua(.30, .18, a[k]) * .10; o.h = 0; o.r = v; o.g = v * .99; o.b = v * .97; o.ru = .16 + b[k] * .12; }, { som: 0 }); }
};
/* materialesDeCasa(aire, ani) → { nombre: material }. Se calculan de a uno, con pausas, para no trabar el juego. */
export async function materialesDeCasa(aire, ani = 8) {
  const M = {}, std = o => new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, ...o });
  for (const [k, nor, o] of [['parquet', 1], ['ceramica', 1], ['cemento', 1], ['azulejo', 1], ['pared', .8], ['tablas', 1], ['mueble', 1], ['pano', 1, { side: T.DoubleSide }], ['pelo', 1], ['piedra', 1]]) { const L = HECHOS[k](); for (const j in L) L[j].anisotropy = ani; M[k] = std({ ...L, aoMap: L.roughnessMap, normalScale: new T.Vector2(nor, nor), ...o }); await aire(); }
  M.liso = std({ roughness: .48 }); M.brillo = std({ roughness: .10 }); M.metal = std({ roughness: .24, metalness: 1 }); M.negro = std({ roughness: .22 }); M.pinta = std({ roughness: .62, side: T.DoubleSide }); M.hoja = std({ roughness: .46, side: T.DoubleSide }); M.espejo = std({ roughness: .03, metalness: 1 }); M.papel = std({ roughness: .8, side: T.DoubleSide });
  M.vidrio = std({ roughness: .04, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }); M.cortina = std({ map: M.pano.map, normalMap: M.pano.normalMap, roughness: .95, side: T.DoubleSide }); M.pasto = std({ roughness: 1 }); M.pasto.defines = { ...M.pasto.defines, AFUERA: 1 };
  for (const k in M) { M[k].name = 'casa_' + k; habita(M[k], k === 'pasto' ? 'afuera' : ''); } return M;
}
