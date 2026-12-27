/* Economía Espejo en 3D · El cielo y la luz: sol y luna según la hora y la época del año, nubes, estrellas y el reflejo del ambiente. */
import * as T from 'three';
import { RUIDO, acota, mezcla, suave } from './util.js';

export function cielo(ren, esc) {
  const U = {
    sol: { value: new T.Vector3(0, 1, 0) },
    dia: { value: 1 },
    oro: { value: 0 },
    t: { value: 0 },
    nub: { value: 0.5 },
    gris: { value: 0 }
  };
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
    uniforms: U,
    vertexShader:
      'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 sol;uniform float dia,oro,t,nub,gris;\n${RUIDO}
    float nubes(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*nn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sol),0.);
    vec3 c=mix(vec3(.62,.74,.86),vec3(.085,.21,.50),pow(y,.48))*dia+mix(vec3(.022,.034,.066),vec3(.004,.009,.028),pow(y,.5))*(1.-dia);
    c=mix(c,mix(vec3(1.15,.50,.20),vec3(.50,.32,.46),smoothstep(0.,.42,y)),oro*(.22+.78*pow(s,2.5))*exp(-3.*y));
    c+=vec3(1.,.86,.62)*(smoothstep(.99985,.99995,s)*30.+pow(s,900.)*1.6+pow(s,26.)*.10*(1.-gris))*step(-.05,sol.y)*(1.-gris*.9);
    vec3 ln=normalize(vec3(-.45,.62,-.5));float lu=dot(v,ln);if(sol.y<.05){float di=smoothstep(.99955,.99965,lu);c+=(vec3(.95,.95,.86)*di*(.75+.35*nn(v.xy*260.))*1.4+vec3(.16,.20,.30)*pow(max(lu,0.),60.)*.35)*(1.-dia);}
    if(v.y>.015){vec2 p=v.xz/(v.y+.16)*1.25+vec2(t*.0045,t*.002);float q=nubes(p),k=smoothstep(.62-nub*.28,.86-nub*.14,q)*smoothstep(.015,.16,v.y);float l=nubes(p+normalize(sol.xz+.001)*.10),som=clamp((q-l)*3.4+.55,0.,1.);
      vec3 cl0=mix(vec3(.56,.62,.70),vec3(1.12,1.10,1.06),som);cl0=mix(cl0,mix(vec3(.62,.40,.44),vec3(1.35,.74,.42),som),oro);cl0=mix(cl0,vec3(.40,.43,.47)*(.75+som*.5),gris);cl0=mix(vec3(.018,.024,.040)*(1.+som),cl0,dia);cl0+=vec3(1.,.85,.6)*pow(s,10.)*.35*(1.-k)*dia;c=mix(c,cl0,k*.93);
      vec2 g=v.xz/(v.y+.45)*95.,e=floor(g),o=vec2(hh(e+1.7),hh(e+9.2))*.7+.15;float b=hh(e+4.4);c+=step(.91,hh(e))*smoothstep(.10,.01,length(fract(g)-o))*pow(1.-dia,6.)*(1.-k)*vec3(.85,.9,1.)*(.2+1.5*b*b);}
    if(v.y<0.)c=mix(c,vec3(.22,.25,.16)*(dia*.9+.03),smoothstep(0.,-.12,v.y));gl_FragColor=vec4(c,1.);}`
  });
  const domo = new T.Mesh(new T.SphereGeometry(10, 48, 24), mat);
  domo.frustumCulled = false;
  domo.renderOrder = 12;
  esc.add(domo);
  const sol = new T.DirectionalLight(0xffffff, 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(4096, 4096);
  sol.shadow.bias = -0.0003;
  sol.shadow.normalBias = 0.1;
  sol.shadow.radius = 2.2;
  esc.add(sol, sol.target);
  const amb = new T.HemisphereLight(0xcfe0f5, 0x8a8560, 0.4);
  esc.add(amb);
  const pm = new T.PMREMGenerator(ren),
    aparte = new T.Scene();
  let envR = null,
    ult = [-9, -9],
    dir = new T.Vector3(0, 1, 0);
  return {
    domo,
    sol,
    amb,
    U,
    get dir() {
      return dir;
    },
    noche: 0,
    niebla: new T.Color(),
    oro: 0,
    dia: 1,
    pone(h, mes, gris) {
      // la hora y el mes dicen dónde está el sol
      const largo = 12 + 2.2 * Math.cos((mes / 6) * Math.PI),
        s0 = 13 - largo / 2,
        u = (h - s0) / largo,
        top = mezcla(0.62, 0.96, (largo - 9.8) / 4.4),
        al = u > -0.12 && u < 1.12 ? Math.sin(u * Math.PI) * top : -0.4,
        a = acota(u, -0.1, 1.1) * Math.PI;
      const x = Math.cos(a),
        alt = Math.asin(acota(al, -0.5, 0.99));
      dir
        .set(x * 0.92, 0, 0.46 + 0.1 * x)
        .normalize()
        .multiplyScalar(Math.cos(alt));
      dir.y = Math.sin(alt);
      dir.normalize();
      const dia = suave(-0.13, 0.2, al),
        oro = suave(-0.18, 0.03, al) * (1 - suave(0.1, 0.46, al)) * (1 - gris * 0.8),
        noche = 1 - suave(-0.06, 0.12, al);
      Object.assign(this, { noche, oro, dia });
      U.sol.value.copy(dir);
      U.dia.value = dia;
      U.oro.value = oro;
      U.gris.value = gris;
      U.nub.value = 0.42 + gris * 0.6;
      const luna = al < -0.03,
        d = (this.luz = luna ? new T.Vector3(-0.45, 0.62, -0.5).normalize() : dir.clone());
      if (luna) {
        sol.color.setRGB(0.55, 0.68, 1);
        sol.intensity = 0.5 * suave(-0.03, -0.14, al);
      } else {
        sol.color.setRGB(1, 0.94 - 0.34 * oro, 0.84 - 0.56 * oro);
        sol.intensity = 4.3 * suave(-0.03, 0.22, al) * (1 - gris * 0.82);
      }
      amb.intensity = 0.085 + 0.305 * dia;
      amb.color.setRGB(0.74 + 0.22 * oro, 0.84, 1);
      amb.groundColor.setRGB(0.42, 0.39, 0.27);
      esc.environmentIntensity = mezcla(4.6, 0.92, dia);
      this.niebla.setRGB(mezcla(0.02, 0.5 + 0.4 * oro, dia), mezcla(0.03, 0.66 - 0.08 * oro, dia), mezcla(0.056, 0.88 - 0.4 * oro, dia));
      if (gris) this.niebla.lerp(new T.Color(0.42, 0.45, 0.48).multiplyScalar(0.05 + dia), gris * 0.7);
      if (Math.abs(al - ult[0]) > 0.035 || Math.abs(gris - ult[1]) > 0.2 || Math.sign(x) !== ult[2]) {
        ult = [al, gris, Math.sign(x)];
        aparte.add(domo);
        const s = U.sol.value.y;
        const n = pm.fromScene(aparte, 0, 1, 40, { size: 128 });
        U.sol.value.y = s;
        esc.add(domo);
        if (envR) envR.dispose();
        envR = n;
        esc.environment = n.texture;
      }
    }
  };
}
