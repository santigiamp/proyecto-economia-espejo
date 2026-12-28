/* Economía Espejo en 3D · El cielo y la luz: sol y luna según la hora y la época del año, nubes, estrellas y el reflejo del ambiente. */
import * as THREE from 'three';
import { RUIDO, acota, mezcla, pideLamina, suave } from './util.js';

const CIELO_VERTICES =
  'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}';
const CIELO_COLOR = `varying vec3 d;uniform vec3 sol;uniform float dia,oro,t,nub,gris,hayFoto;uniform vec2 giroFoto;uniform sampler2D fotoDia,fotoTarde;\n${RUIDO}
    // las fotos llegan desde 4,5 grados por debajo del horizonte hasta arriba de todo
    // su sol está a una altura fija: la foto se estira para arriba o para abajo hasta que coincide con la del sol del pueblo
    vec3 foto(sampler2D f,vec3 v,float giro,float altoSol){
      float alto=degrees(asin(clamp(v.y,-.06,1.))),delPueblo=clamp(degrees(asin(clamp(sol.y,0.,1.))),altoSol*.4,80.);
      alto=alto<0.?alto:alto<delPueblo?alto*altoSol/delPueblo:altoSol+(alto-delPueblo)*(90.-altoSol)/(90.-delPueblo);
      return textureLod(f,vec2(atan(v.z,v.x)/6.2831853+giro,(alto+4.5)/94.5),0.).rgb;}
    float nubes(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*nn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sol),0.);
    vec3 c=mix(vec3(.62,.74,.86),vec3(.085,.21,.50),pow(y,.48))*dia+mix(vec3(.022,.034,.066),vec3(.004,.009,.028),pow(y,.5))*(1.-dia);
    c=mix(c,mix(vec3(1.15,.50,.20),vec3(.50,.32,.46),smoothstep(0.,.42,y)),oro*(.22+.78*pow(s,2.5))*exp(-3.*y));
    c+=vec3(1.,.86,.62)*(smoothstep(.99985,.99995,s)*30.+pow(s,900.)*1.6+pow(s,26.)*.10*(1.-gris))*step(-.05,sol.y)*(1.-gris*.9);
    vec3 ln=normalize(vec3(-.45,.62,-.5));float lu=dot(v,ln);if(sol.y<.05){float di=smoothstep(.99955,.99965,lu);c+=(vec3(.95,.95,.86)*di*(.75+.35*nn(v.xy*260.))*1.4+vec3(.16,.20,.30)*pow(max(lu,0.),60.)*.35)*(1.-dia);}
    // contra el horizonte se funde con la bruma dibujada, que es la que toma el terreno a lo lejos; con el sol bajo, menos del lado del sol, donde la foto ya brilla como la bruma
    float haciaElSol=smoothstep(.1,.8,dot(normalize(v.xz+.0001),normalize(sol.xz+.0001)));
    float fo=hayFoto*dia*(1.-gris)*mix(mix(.3,0.,oro)+mix(.7,1.,oro)*smoothstep(0.,mix(.22,.4,oro),v.y),1.,oro*haciaElSol);
    if(v.y>.015&&fo<.99){vec2 p=v.xz/(v.y+.16)*1.25+vec2(t*.0045,t*.002);float q=nubes(p),k=smoothstep(.62-nub*.28,.86-nub*.14,q)*smoothstep(.015,.16,v.y);float l=nubes(p+normalize(sol.xz+.001)*.10),som=clamp((q-l)*3.4+.55,0.,1.);
      vec3 cl0=mix(vec3(.56,.62,.70),vec3(1.12,1.10,1.06),som);cl0=mix(cl0,mix(vec3(.62,.40,.44),vec3(1.35,.74,.42),som),oro);cl0=mix(cl0,vec3(.40,.43,.47)*(.75+som*.5),gris);cl0=mix(vec3(.018,.024,.040)*(1.+som),cl0,dia);cl0+=vec3(1.,.85,.6)*pow(s,10.)*.35*(1.-k)*dia;c=mix(c,cl0,k*.93);
      vec2 g=v.xz/(v.y+.45)*95.,e=floor(g),o=vec2(hh(e+1.7),hh(e+9.2))*.7+.15;float b=hh(e+4.4);c+=step(.91,hh(e))*smoothstep(.10,.01,length(fract(g)-o))*pow(1.-dia,6.)*(1.-k)*vec3(.85,.9,1.)*(.2+1.5*b*b);}
    if(fo>.003){vec3 f=mix(foto(fotoDia,v,giroFoto.x,ALTO_DIA)*FUERZA_DIA,foto(fotoTarde,v,giroFoto.y,ALTO_TARDE)*FUERZA_TARDE,oro);f+=vec3(1.,.86,.62)*(smoothstep(.99985,.99995,s)*30.+pow(s,900.)*1.6)*step(-.05,sol.y);c=mix(c,f,fo);}
    if(v.y<0.)c=mix(c,vec3(.22,.25,.16)*(dia*.9+.03),smoothstep(0.,-.12,v.y));gl_FragColor=vec4(c,1.);}`;

// en qué parte de cada foto está su sol, de 0 a 1 de izquierda a derecha: se la gira para que coincida con el del pueblo
const SOL_EN_LA_FOTO = { dia: 0.597, tarde: 0.635 };
const sinFoto = new THREE.DataTexture(new Uint8Array([128, 160, 200, 255]), 1, 1);

function creaDomo(esc, uniformes) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
    // cuánto alumbra cada foto al lado del resto del pueblo, y a cuántos grados del horizonte está su sol
    defines: { FUERZA_DIA: '1.35', FUERZA_TARDE: '1.15', ALTO_DIA: '47.', ALTO_TARDE: '7.' },
    uniforms: uniformes,
    vertexShader: CIELO_VERTICES,
    fragmentShader: CIELO_COLOR
  });
  const domo = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), material);
  domo.frustumCulled = false;
  domo.renderOrder = 12;
  esc.add(domo);
  return domo;
}

function creaSol(esc) {
  const sol = new THREE.DirectionalLight(0xffffff, 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(4096, 4096);
  sol.shadow.bias = -0.0003;
  sol.shadow.normalBias = 0.1;
  sol.shadow.radius = 2.2;
  esc.add(sol, sol.target);
  return sol;
}

// el reflejo del ambiente se vuelve a sacar del cielo solo cuando cambió bastante
function preparaReflejo(ren, esc, domo, uniformes) {
  const generador = new THREE.PMREMGenerator(ren),
    aparte = new THREE.Scene();
  let anterior = null,
    ultimo = [-9, -9];
  return (altura, gris, lado) => {
    lado += uniformes.hayFoto.value * 9; // al llegar las fotos también hay que rehacerlo
    if (!(Math.abs(altura - ultimo[0]) > 0.035 || Math.abs(gris - ultimo[1]) > 0.2 || lado !== ultimo[2])) return;
    ultimo = [altura, gris, lado];
    aparte.add(domo);
    const solY = uniformes.sol.value.y;
    const reflejo = generador.fromScene(aparte, 0, 1, 40, { size: 128 });
    uniformes.sol.value.y = solY;
    esc.add(domo);
    if (anterior) anterior.dispose();
    anterior = reflejo;
    esc.environment = reflejo.texture;
  };
}

// Mientras no llegan las fotos, o si no se pueden bajar, queda el cielo dibujado
async function traeFotos(uniformes, alLlegar) {
  try {
    const [dia, tarde] = await Promise.all(['cielo-dia', 'cielo-tarde'].map(clave => pideLamina(clave, 'color', 1)));
    for (const foto of [dia, tarde]) {
      foto.generateMipmaps = false; // siempre se ve entera: las versiones chicas solo ocuparían memoria
      foto.minFilter = THREE.LinearFilter;
    }
    uniformes.fotoDia.value = dia;
    uniformes.fotoTarde.value = tarde;
    uniformes.hayFoto.value = 1;
    alLlegar();
  } catch (error) {
    console.info('El cielo queda dibujado: no se pudieron bajar las fotos.', error);
  }
}

function giraFotos(uniformes, direccion) {
  const lado = Math.atan2(direccion.z, direccion.x) / (2 * Math.PI);
  uniformes.giroFoto.value.set(SOL_EN_LA_FOTO.dia - lado, SOL_EN_LA_FOTO.tarde - lado);
}

function apuntaAlSol(direccion, x, altura) {
  const elevacion = Math.asin(acota(altura, -0.5, 0.99));
  direccion
    .set(x * 0.92, 0, 0.46 + 0.1 * x)
    .normalize()
    .multiplyScalar(Math.cos(elevacion));
  direccion.y = Math.sin(elevacion);
  direccion.normalize();
}

function pintaCielo(uniformes, direccion, dia, oro, gris) {
  uniformes.sol.value.copy(direccion);
  uniformes.dia.value = dia;
  uniformes.oro.value = oro;
  uniformes.gris.value = gris;
  uniformes.nub.value = 0.42 + gris * 0.6;
}

function alumbraDesdeArriba(sol, esLuna, altura, oro, gris) {
  if (esLuna) {
    sol.color.setRGB(0.55, 0.68, 1);
    sol.intensity = 1.1 * suave(-0.03, -0.14, altura);
    return;
  }
  sol.color.setRGB(1, 0.94 - 0.34 * oro, 0.84 - 0.56 * oro);
  sol.intensity = 5 * suave(-0.03, 0.22, altura) * (1 - gris * 0.82);
}

function alumbraAmbiente(ambiente, dia, oro) {
  ambiente.intensity = 0.085 + 0.3 * dia;
  ambiente.color.setRGB(0.74 + 0.22 * oro, 0.84, 1);
  ambiente.groundColor.setRGB(0.42, 0.39, 0.27);
}

function tiñeNiebla(niebla, dia, oro, gris) {
  niebla.setRGB(mezcla(0.02, 0.5 + 0.4 * oro, dia), mezcla(0.03, 0.66 - 0.08 * oro, dia), mezcla(0.056, 0.88 - 0.4 * oro, dia));
  if (gris) niebla.lerp(new THREE.Color(0.42, 0.45, 0.48).multiplyScalar(0.05 + dia), gris * 0.7);
}

export function cielo(ren, esc) {
  const uniformesDelCielo = {
    sol: { value: new THREE.Vector3(0, 1, 0) },
    dia: { value: 1 },
    oro: { value: 0 },
    t: { value: 0 },
    nub: { value: 0.5 },
    gris: { value: 0 },
    fotoDia: { value: sinFoto },
    fotoTarde: { value: sinFoto },
    giroFoto: { value: new THREE.Vector2() },
    hayFoto: { value: 0 }
  };
  const domo = creaDomo(esc, uniformesDelCielo);
  const sol = creaSol(esc);
  const amb = new THREE.HemisphereLight(0xcfe0f5, 0x8a8560, 0.4);
  esc.add(amb);
  const reflejaElCielo = preparaReflejo(ren, esc, domo, uniformesDelCielo);
  const direccion = new THREE.Vector3(0, 1, 0);
  let ultima = null; // la última hora, mes y gris que se pintaron
  const firmamento = {
    domo,
    sol,
    amb,
    U: uniformesDelCielo,
    get dir() {
      return direccion;
    },
    noche: 0,
    niebla: new THREE.Color(),
    oro: 0,
    dia: 1,
    pone(hora, mes, gris) {
      ultima = [hora, mes, gris];
      // la hora y el mes dicen dónde está el sol
      const largo = 12 + 2.2 * Math.cos((mes / 6) * Math.PI),
        amanece = 13 - largo / 2,
        tramo = (hora - amanece) / largo,
        cenit = mezcla(0.62, 0.96, (largo - 9.8) / 4.4),
        altura = tramo > -0.12 && tramo < 1.12 ? Math.sin(tramo * Math.PI) * cenit : -0.4,
        angulo = acota(tramo, -0.1, 1.1) * Math.PI;
      const x = Math.cos(angulo);
      apuntaAlSol(direccion, x, altura);
      const dia = suave(-0.13, 0.2, altura),
        oro = suave(-0.18, 0.03, altura) * (1 - suave(0.1, 0.46, altura)) * (1 - gris * 0.8),
        noche = 1 - suave(-0.06, 0.12, altura);
      Object.assign(this, { noche, oro, dia });
      pintaCielo(uniformesDelCielo, direccion, dia, oro, gris);
      giraFotos(uniformesDelCielo, direccion);
      const esLuna = altura < -0.03;
      this.luz = esLuna ? new THREE.Vector3(-0.45, 0.62, -0.5).normalize() : direccion.clone();
      alumbraDesdeArriba(sol, esLuna, altura, oro, gris);
      alumbraAmbiente(amb, dia, oro);
      esc.environmentIntensity = mezcla(4.6, 0.95, dia);
      tiñeNiebla(this.niebla, dia, oro, gris);
      reflejaElCielo(altura, gris, Math.sign(x));
    }
  };
  traeFotos(uniformesDelCielo, () => ultima && firmamento.pone(...ultima));
  return firmamento;
}
