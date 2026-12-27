/* Economía Espejo en 3D · Lo que se le hace a la imagen al final: sombra en los rincones, reflejos en el río, aire a la distancia, brillo de las luces y color. */
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  PROF = `uniform sampler2D tD;uniform mat4 pI;vec3 vista(vec2 u){float z=texture2D(tD,u).r;vec4 p=pI*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}`;
export function efectos(ren) {
  const A = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4) }),
    O1 = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }),
    O2 = O1.clone(),
    pI = { value: new T.Matrix4() },
    pr = { value: new T.Matrix4() },
    cM = { value: new T.Matrix4() },
    px = { value: new T.Vector2() },
    tD = { value: A.depthTexture };
  const mAO = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    defines: { NA: 11, NR: 12 },
    uniforms: { tD, pI, pr, R: { value: 1.7 }, sp: { value: new T.Vector3() } },
    vertexShader: VS,
    fragmentShader: `varying vec2 vUv;uniform mat4 pr;uniform float R;uniform vec3 sp;${PROF}
    void main(){float z=texture2D(tD,vUv).r,ra=0.,ru=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(sp.z>0.){vec2 st=(sp.xy-vUv)*(.92/float(NR)),u=vUv+st*ru;for(int i=0;i<NR;i++){u+=st;ra+=step(.999999,texture2D(tD,u).r)*(1.-float(i)/float(NR));}ra*=2./float(NR+1)*sp.z;}
    if(z>=.999999){gl_FragColor=vec4(1.,ra,0.,1.);return;}vec3 p=vista(vUv);if(-p.z>420.){gl_FragColor=vec4(1.,ra,0.,1.);return;}vec2 e=1./vec2(textureSize(tD,0));vec3 a=vista(vUv+vec2(e.x,0.))-p,b=p-vista(vUv-vec2(e.x,0.)),c=vista(vUv+vec2(0.,e.y))-p,d=p-vista(vUv-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float r=R*(1.+.012*-p.z),s=r*pr[1][1]/-p.z*.5,o=0.;ru*=6.2831;s=min(s,.16);vec2 as=vec2(pr[0][0]/pr[1][1],1.);for(int i=0;i<NA;i++){float k=(float(i)+.6)/float(NA),g=ru+float(i)*2.39996;vec3 q=vista(vUv+vec2(cos(g),sin(g))*as*s*k)-p;float l=length(q);o+=max(0.,dot(n,q)/(l+.001)-.10)*smoothstep(r*1.7,r*.35,l);}
    gl_FragColor=vec4(pow(clamp(1.-o/float(NA)*2.3,0.,1.),1.25),ra,0.,1.);}`
  });
  const mBl = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { tA: { value: null }, tD, pI, dir: { value: new T.Vector2() } },
    vertexShader: VS,
    fragmentShader: `varying vec2 vUv;uniform sampler2D tA;uniform vec2 dir;${PROF}void main(){float z=vista(vUv).z,w=0.,w2=0.;vec2 s=vec2(0.);for(int i=-3;i<=3;i++){vec2 u=vUv+dir*float(i),a=texture2D(tA,u).rg;float g=exp(-float(i*i)*.16),k=g*step(abs(vista(u).z-z),.06*abs(z)*.2+.35);s+=vec2(a.r*k,a.g*g);w+=k;w2+=g;}gl_FragColor=vec4(s.x/max(w,.001),s.y/w2,0.,1.);}`
  });
  const F = {
    tC: { value: A.texture },
    tO: { value: O1.texture },
    tB: { value: null },
    tN: { value: null },
    tD,
    pI,
    pr,
    cM,
    vP: { value: new T.Matrix4() },
    ojo: { value: new T.Vector3() },
    nie: { value: new T.Color() },
    sol: { value: new T.Vector3() },
    oro: { value: 0 },
    noc: { value: 0 },
    den: { value: 0.0011 },
    expo: { value: 1 },
    t: { value: 0 },
    ao: { value: 1 },
    ssr: { value: 1 },
    agua: { value: -1.15 },
    px,
    lluvia: { value: 0 },
    ray: { value: 0 },
    dia: { value: 1 },
    nub: { value: 0.42 },
    tL: { value: null },
    tM: { value: null },
    nA: { value: 0 },
    au: { value: Array.from({ length: 14 }, () => new T.Vector4()) }
  };
  const mF = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: F,
    vertexShader: VS,
    fragmentShader:
      `varying vec2 vUv;uniform sampler2D tC,tO,tB,tN,tL;uniform int nA;uniform vec4 au[14];uniform mat4 pr,cM,vP;uniform vec3 ojo,nie,sol;uniform float oro,noc,den,exp1,t,ao,ssr,agua,lluvia,dia,nub,ray;uniform float expo;uniform sampler2D tM;${PROF}
    vec3 aces(vec3 v){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(b*v,0.,1.);}
    void main(){vec3 c=texture2D(tC,vUv).rgb;float z=texture2D(tD,vUv).r;vec3 pv=vista(vUv),w=(cM*vec4(pv,1.)).xyz;float di=length(pv);
    if(z<.999999){
      if(noc>.02){vec2 ul=(w.xz-vec2(-360.,-320.))/vec2(680.,500.);vec3 li=vec3(0.);if(ul.x>0.&&ul.x<1.&&ul.y>0.&&ul.y<1.)li=pow(texture2D(tL,ul).rgb,vec3(1.35))*(1.-smoothstep(2.5,8.,w.y))*1.15;
        for(int i=0;i<nA;i++){vec2 e=w.xz-au[i].xy,f=vec2(sin(au[i].z),cos(au[i].z));float a=dot(e,f)-1.6,b=abs(e.x*f.y-e.y*f.x);if(a>0.&&a<26.)li+=vec3(1.,.93,.78)*.85*exp(-a*.13)*smoothstep(1.+a*.34,.3+a*.12,b)*(1.-smoothstep(.8,2.6+a*.05,w.y));}
        c=c*(1.+li*vec3(20.,15.,9.)*noc)+li*vec3(.010,.007,.004)*noc;}
      if(ssr>.5&&abs(w.y-agua)<.06&&di<520.&&w.z>120.){vec2 n=(texture2D(tN,w.xz/9.+vec2(-t*.045,t*.008)).xy*2.-1.)*.035+(texture2D(tN,w.zx/23.+vec2(t*.012,-t*.02)).xy*2.-1.)*.045;n*=1.-smoothstep(60.,420.,di)*.7;vec3 v=normalize(w-ojo),r=reflect(v,normalize(vec3(n.x,1.,n.y)));r.y=abs(r.y);float fr=.03+.97*pow(1.-max(0.,-v.y),4.),pa=.9+di*.012;vec3 q=w;float ok=0.;vec2 uh=vec2(0.);float ru=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));q+=r*pa*ru;
        for(int i=0;i<26;i++){q+=r*pa;pa*=1.13;vec4 s=vP*vec4(q,1.);if(s.w<=0.)break;vec2 u=s.xy/s.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float zz=texture2D(tD,u).r;if(zz>=.999999)continue;float dz=length(vista(u))-distance(q,ojo);if(dz<0.&&dz>-pa*2.6-1.5){vec3 hp=(cM*vec4(vista(u),1.)).xyz;if(hp.y>agua+.12){ok=1.;uh=u;}break;}}
        if(ok>.5){vec2 b=smoothstep(vec2(0.),vec2(.08),uh)*smoothstep(vec2(0.),vec2(.08),1.-uh);c=mix(c,texture2D(tC,uh).rgb*.86,b.x*b.y*clamp(fr*1.7+.06,0.,.82));}}
      float o=mix(1.,texture2D(tO,vUv).r,ao);float lu=dot(c,vec3(.3,.6,.1));c*=mix(o,1.,smoothstep(.9,2.6,lu)*.6);
      if(dia>.05&&di<2400.){vec2 pn=(w.xz+sol.xz/max(sol.y,.12)*(260.-w.y))*.0031+vec2(t*.0075,t*.0033);float nu=smoothstep(.56-nub*.26,.72-nub*.14,texture2D(tM,pn*.125).r);c*=1.-nu*.40*dia*(1.-oro*.7)*(1.-lluvia*.85)*(1.-smoothstep(1300.,2400.,di));}
      vec3 rv=normalize(w-ojo);float hN=max(0.,ojo.y),f=1.-exp2(-pow(di*den,1.25));float ba=exp2(-max(0.,w.y)*.035-hN*.012);f=clamp(f*(.55+.75*ba)+lluvia*.12*(1.-exp2(-di*.012)),0.,.94);vec3 cn=nie+vec3(1.,.62,.32)*pow(max(0.,dot(rv,sol)),6.)*(.10+.5*oro)*(1.-noc);c=mix(c,cn,f);}
    if(ray>.004){float sa=max(0.,dot(normalize(w-ojo),sol));c+=mix(vec3(1.,.86,.66),vec3(1.,.62,.30),oro)*texture2D(tO,vUv).g*(pow(sa,5.)*.13+pow(sa,26.)*.62)*ray;}
    c+=texture2D(tB,vUv).rgb;c*=expo;
    c=aces(c*1.02);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.17-.22*noc);c=mix(c,c*c*(3.-2.*c),.27-.09*noc);c*=mix(vec3(.985,1.,1.02),vec3(1.02,1.,.965),smoothstep(.15,.75,l));vec2 q=vUv-.5;c*=1.-dot(q,q)*.34;
    c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`.replace(
        'den,exp1,t',
        'den,t'
      )
  });
  const Z = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }),
    mZ = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: T.UniformsUtils.clone(FXAAShader.uniforms),
      vertexShader: FXAAShader.vertexShader,
      fragmentShader: FXAAShader.fragmentShader
    });
  mZ.uniforms.tDiffuse.value = Z.texture;
  const brillo = new UnrealBloomPass(new T.Vector2(4, 4), 1, 0.62, 0.95),
    q = new FullScreenQuad(mAO);
  brillo.materialHighPassFilter.fragmentShader =
    'varying vec2 vUv;uniform sampler2D tDiffuse;uniform float luminosityThreshold;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(.3,.59,.11));if(!(l<1e4))c=vec3(0.);c=min(c,vec3(30.));gl_FragColor=vec4(c*smoothstep(luminosityThreshold,luminosityThreshold+.5,l),1.);}';
  for (const m of brillo.separableBlurMaterials) {
    const c = m.uniforms.gaussianCoefficients.value,
      s = c.length / 2.5;
    for (let i = 0; i < c.length; i++) c[i] = Math.exp((-0.5 * i * i) / s / s);
  }
  let W = 4,
    H = 4;
  F.tB.value = brillo.renderTargetsHorizontal[0].texture;
  const caja = brillo.compositeMaterial;
  const E = { ao: true, brillo: true, cine: false },
    fino = v => {
      if (E.cine === v) return;
      E.cine = v;
      mAO.defines.NA = v ? 20 : 11;
      mAO.defines.NR = v ? 28 : 12;
      mAO.needsUpdate = true;
    },
    vS = new T.Vector3(),
    vF = new T.Vector3();
  const negro = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  negro.needsUpdate = true;
  const blanco = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blanco.needsUpdate = true;
  return {
    F,
    E,
    fino,
    brillo,
    A,
    radio: mAO.uniforms.R,
    tam(w, h) {
      W = w;
      H = h;
      A.setSize(w, h);
      Z.setSize(w, h);
      mZ.uniforms.resolution.value.set(1 / w, 1 / h);
      const k = E.cine ? 0 : 1;
      O1.setSize(w >> k, h >> k);
      O2.setSize(w >> k, h >> k);
      brillo.setSize(w >> 1, h >> 1);
    },
    dibuja(esc, cam) {
      ren.setRenderTarget(A);
      ren.clear();
      ren.render(esc, cam);
      pI.value.copy(cam.projectionMatrixInverse);
      pr.value.copy(cam.projectionMatrix);
      cM.value.copy(cam.matrixWorld);
      F.vP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      F.ojo.value.copy(cam.position);
      {
        const s = mAO.uniforms.sp.value;
        vS.copy(F.sol.value);
        const de = vS.dot(cam.getWorldDirection(vF));
        vS.multiplyScalar(1e3).add(cam.position).project(cam);
        s.set(
          vS.x * 0.5 + 0.5,
          vS.y * 0.5 + 0.5,
          de > 0.05 && F.ray.value > 0.004 && E.ao ? Math.max(0, Math.min(1, 2.1 - Math.max(Math.abs(vS.x), Math.abs(vS.y)))) : 0
        );
        if (!E.ao) F.ray.value = 0;
      }
      if (E.ao) {
        q.material = mAO;
        ren.setRenderTarget(O1);
        q.render(ren);
        for (const [a, b, d] of [
          [O1, O2, [(E.cine ? 1 : 2) / W, 0]],
          [O2, O1, [0, (E.cine ? 1 : 2) / H]]
        ]) {
          q.material = mBl;
          mBl.uniforms.tA.value = a.texture;
          mBl.uniforms.dir.value.set(...d);
          ren.setRenderTarget(b);
          q.render(ren);
        }
        F.tO.value = O1.texture;
      } else F.tO.value = blanco;
      if (E.brillo) {
        const b = brillo,
          s = b.fsQuad;
        b.highPassUniforms.tDiffuse.value = A.texture;
        b.highPassUniforms.luminosityThreshold.value = b.threshold;
        s.material = b.materialHighPassFilter;
        ren.setRenderTarget(b.renderTargetBright);
        ren.clear();
        s.render(ren);
        let i0 = b.renderTargetBright;
        for (let i = 0; i < b.nMips; i++) {
          s.material = b.separableBlurMaterials[i];
          s.material.uniforms.colorTexture.value = i0.texture;
          s.material.uniforms.direction.value.set(1, 0);
          ren.setRenderTarget(b.renderTargetsHorizontal[i]);
          ren.clear();
          s.render(ren);
          s.material.uniforms.colorTexture.value = b.renderTargetsHorizontal[i].texture;
          s.material.uniforms.direction.value.set(0, 1);
          ren.setRenderTarget(b.renderTargetsVertical[i]);
          ren.clear();
          s.render(ren);
          i0 = b.renderTargetsVertical[i];
        }
        s.material = caja;
        caja.uniforms.bloomStrength.value = b.strength;
        caja.uniforms.bloomRadius.value = b.radius;
        ren.setRenderTarget(b.renderTargetsHorizontal[0]);
        ren.clear();
        s.render(ren);
        F.tB.value = b.renderTargetsHorizontal[0].texture;
      } else F.tB.value = negro;
      q.material = mF;
      ren.setRenderTarget(E.ao ? Z : null);
      q.render(ren);
      if (E.ao) {
        q.material = mZ;
        ren.setRenderTarget(null);
        q.render(ren);
      }
    }
  };
}
