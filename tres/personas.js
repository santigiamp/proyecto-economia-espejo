/* Economía Espejo · las personas de Microsoft Rocketbox con el esqueleto del juego.
   Una persona es un cuerpo vestido y una cabeza. La cabeza es siempre la misma; el cuerpo cambia con la ropa que le toca (entrecasa, uniforme, pijama).
   `gente.js` los mueve con las mismas poses de siempre. Acá se elige cuál le toca a cada uno, se bajan solo los que se usan y se tiñen la ropa, el pelo y la piel.
   Los modelos están en modelos/personas/ y se rehacen con modelos/hacer-personas.mjs. */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { habita } from './pisos.js';
import { DETALLE_ASPEREZA, DETALLE_CONTORNO, DETALLE_DATOS, DETALLE_RELIEVE, creaDetalle } from './piel.js';
import { PROP, azar, lineal, pieza, luzDelCuerpo, GLSL_HUESOS, GLSL_PROPIO } from './esqueleto.js';

const CABEZA = 4, // el hueso
  CORONILLA = 0.215, // metros de la base de la cabeza a la coronilla, en los modelos de adultos
  CARPETA = new URL('./modelos/personas/', import.meta.url).href,
  A_LA_VEZ = 6, // cuántos modelos se bajan juntos
  LADO_COMUN = 512, // píxeles por baldosa de la imagen de siempre; de muy cerca se usa la entera, de 1024
  FINAS = [4, 8, 16, 60], // cuántos modelos tienen a la vez la imagen entera, según el nivel de calidad
  APAGA_LA_PIEL = 0.2, // cuánto se le baja la intensidad al color de la piel: las fotos son más coloradas que una persona al sol
  CLARO_DE_FOTO = 1.3; // las pieles fotografiadas son más oscuras que las de la paleta del juego: por cuánto se comparan

const claridad = color => color[0] * 0.2126 + color[1] * 0.7152 + color[2] * 0.0722;
const claridadHex = hex => {
  const numero = parseInt(hex.slice(1), 16);
  return claridad([(numero >> 16) / 255, ((numero >> 8) & 255) / 255, (numero & 255) / 255]);
};

// ───── el sombreado ─────
const VERTICES = `
attribute vec4 _hueso; attribute vec4 _peso; attribute vec4 _parpado; attribute float fila;
#ifdef CERCA
attribute vec4 _boca; attribute vec4 _sonrisa;
#endif
uniform sampler2D tH; uniform float corrido; uniform vec3 frente;${GLSL_HUESOS}
// los gestos corren los puntos de la cara; con gorro puesto, el pelo que sobresale se aplasta
vec3 gesto_(vec3 punto) {
	int renglon = int(fila + .5);
	float zona = floor(_parpado.w * 127. / 30. + .5);
	punto += _parpado.xyz * corrido * texelFetch(tH, ivec2(${PROP + 4}, renglon), 0).w;
	#ifdef CERCA
	punto += _boca.xyz * corrido * texelFetch(tH, ivec2(${PROP + 10}, renglon), 0).z;
	punto += _sonrisa.xyz * corrido * texelFetch(tH, ivec2(${PROP + 9}, renglon), 0).x;
	#endif
	if (zona > 2.5 && texelFetch(tH, ivec2(${PROP + 13}, renglon), 0).w > .5) {
		vec3 desde = punto - frente;
		punto = frente + desde * mix(1., .8, smoothstep(-.02, .04, desde.y));
	}
	return punto;
}`;

const VERTICES_COLOR = `
flat varying float vFi; varying vec3 vZona; uniform float esCabeza;`;

// Donde la piel del cuello y la ropa casi se tocan, gana la ropa: esa piel se da por un poco más lejos de lo que está, sin moverla en la imagen
const DETRAS_DE_LA_ROPA = `
	{
		float delCuello = esCabeza * step(zona_, 2.5) * smoothstep(-.16, -.19, position.y - frente.y);
		vec4 corrida = projectionMatrix * vec4(mvPosition.xyz * (1. + .018 * delCuello / max(.3, length(mvPosition.xyz))), 1.);
		gl_Position.z = corrida.z / corrida.w * gl_Position.w;
	}`;

const FRAGMENTOS = `
uniform sampler2D tH; uniform vec3 medias; uniform float esCabeza;
flat varying float vFi; varying vec3 vZona; float piel_ = 0.;${GLSL_PROPIO}
// cambia el color de una tela y le deja las arrugas y el dibujo de la foto
vec3 tine_(vec3 color, vec4 tinta, float claroMedio, float cuanto) {
	float claro = min(dot(color, vec3(.2126, .7152, .0722)) / claroMedio, 2.6);
	return mix(color, tinta.rgb * claro, cuanto * tinta.w);
}
// el pelo, con menos diferencia entre lo claro y lo oscuro: teñido de blanco, los brillos de la foto parecerían una gorra
vec3 tinePelo_(vec3 color, vec4 tinta, float claroMedio, float cuanto) {
	float claro = pow(min(dot(color, vec3(.2126, .7152, .0722)) / claroMedio, 4.), .5);
	return mix(color, tinta.rgb * claro, cuanto * tinta.w);
}`;

// En el cuerpo, lo medio transparente de la imagen marca la piel; en los mechones, es la transparencia de verdad.
// La del relieve dice de qué ropa es cada punto: arriba, abajo o, en el medio, ninguna
const PINTA = `
	vec4 foto_ = texture2D(map, vMapUv);
	if (vZona.z > .5 && foto_.a < .42) discard;
	float esPiel_ = vZona.z > .5 ? 0. : smoothstep(.9, .6, foto_.a);
	piel_ = step(.5, esPiel_);
	vec3 co_ = foto_.rgb;
	float ropa_ = (texture2D(normalMap, vNormalMapUv).a - .565) * 2.3;
	co_ = tine_(co_, pr(2), medias.x, vZona.x * (1. - esCabeza) * clamp(ropa_, 0., 1.) * (1. - esPiel_));
	co_ = tine_(co_, pr(8), medias.y, vZona.x * clamp(-ropa_, 0., 1.) * (1. - esPiel_));
	co_ = tinePelo_(co_, pr(1), medias.z, max(vZona.z, esCabeza * clamp(ropa_, 0., 1.)) * (1. - esPiel_));
	co_ *= mix(vec3(1.), esCabeza > .5 ? pr(13).rgb : pr(12).rgb, esPiel_);
	co_ = mix(co_, vec3(dot(co_, vec3(.2126, .7152, .0722))), ${APAGA_LA_PIEL.toFixed(3)} * esPiel_);
	diffuseColor.rgb *= co_;`;

// el relieve trae dos lados de la normal y, en el tercero, la aspereza
const relieve = (THREE, detalle) =>
  THREE.ShaderChunk.normal_fragment_maps.replace(
    'mapN.xy *= normalScale;',
    `mapN.xy *= normalScale; ${detalle ? DETALLE_RELIEVE : ''} mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));`
  );

const ASPEREZA = `
	float roughnessFactor = clamp(texture2D(normalMap, vNormalMapUv).b, .38, 1.);`;

// `cerca`: la cara hace gestos. `detalle`: además, poros, trama y brillo en los ojos
function armaMaterial(THREE, propios, { cerca = false, detalle = false }) {
  const material = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    shadowSide: THREE.FrontSide,
    map: propios.color,
    normalMap: propios.relieve
  });
  if (cerca) material.defines = { ...material.defines, CERCA: 1 };
  material.onBeforeCompile = sombreado => {
    Object.assign(sombreado.uniforms, propios.uniforms);
    sombreado.vertexShader = sombreado.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERTICES + VERTICES_COLOR)
      .replace(
        '#include <beginnormal_vertex>',
        `mat4 mH_ = cuerpo_(); vec3 objectNormal = normalize(mat3(mH_) * normal); vFi = fila;
	float zona_ = floor(_parpado.w * 127. / 30. + .5);
	vZona = vec3(zona_ == 1., zona_ > 2.5, zona_ > 3.5);`
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = (mH_ * vec4(gesto_(position), 1.)).xyz;')
      .replace('#include <project_vertex>', '#include <project_vertex>' + DETRAS_DE_LA_ROPA);
    sombreado.fragmentShader = sombreado.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAGMENTOS + (detalle ? DETALLE_DATOS : ''))
      .replace('#include <map_fragment>', PINTA)
      .replace('#include <roughnessmap_fragment>', ASPEREZA + (detalle ? DETALLE_ASPEREZA : ''))
      .replace('#include <normal_fragment_maps>', relieve(THREE, detalle))
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + (detalle ? DETALLE_CONTORNO : ''))
      .replace('#include <lights_physical_pars_fragment>', luzDelCuerpo(THREE, true));
  };
  material.customProgramCacheKey = () => 'persona' + (cerca ? 1 : 0) + (detalle ? 1 : 0);
  return habita(material); // van llegando de a uno, también con alguien adentro de una casa: ya traen la luz de los ambientes
}

function armaSombra(THREE, uniforms) {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  material.onBeforeCompile = sombreado => {
    Object.assign(sombreado.uniforms, uniforms);
    sombreado.vertexShader = sombreado.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERTICES)
      .replace('#include <begin_vertex>', 'vec3 transformed = (cuerpo_() * vec4(gesto_(position), 1.)).xyz;');
  };
  material.customProgramCacheKey = () => 'persona-sombra';
  return material;
}

// ───── bajar los modelos ─────
async function bajaImagen(THREE, ruta, partes, lado, esColor) {
  const respuesta = await fetch(ruta);
  if (!respuesta.ok) throw new Error(ruta + ': ' + respuesta.status);
  const medida = lado ? { resizeWidth: lado * partes, resizeHeight: lado, resizeQuality: 'high' } : {},
    imagen = await createImageBitmap(await respuesta.blob(), { ...medida, premultiplyAlpha: 'none', colorSpaceConversion: 'none' }),
    textura = new THREE.Texture(imagen);
  textura.flipY = false;
  textura.anisotropy = 4;
  if (esColor) textura.colorSpace = THREE.SRGBColorSpace;
  textura.onUpdate = () => {
    imagen.close(); // ya está en la placa: no hace falta tenerla dos veces
    textura.onUpdate = null;
  };
  textura.needsUpdate = true;
  return textura;
}

const sueltaTextura = textura => textura && textura.dispose();

const DE_CERCA = 3; // la pieza de quien está muy cerca: la misma forma que la 0, con el detalle fino
// otra malla con los mismos puntos: no ocupa más memoria
function comparteForma(THREE, geometria) {
  const otra = new THREE.BufferGeometry();
  otra.setIndex(geometria.index);
  for (const nombre in geometria.attributes) otra.setAttribute(nombre, geometria.attributes[nombre]);
  return otra;
}

function ponTexturas(modelo, imagenes) {
  // a media distancia alcanza con la de siempre
  for (const material of [modelo.materiales[0], modelo.materiales[DE_CERCA]]) {
    material.map = imagenes.color;
    material.normalMap = imagenes.relieve;
  }
}

async function bajaModelo(caja, id) {
  const { THREE, lista } = caja,
    ficha = lista.cuerpos[id] || lista.cabezas[id],
    ruta = CARPETA + id,
    esCabeza = !!lista.cabezas[id];
  const [gltf, color, bulto] = await Promise.all([
    caja.lector.loadAsync(ruta + '.glb'),
    bajaImagen(THREE, ruta + '.color.webp', ficha.partes, LADO_COMUN, true),
    bajaImagen(THREE, ruta + '.relieve.webp', ficha.partes, LADO_COMUN, false)
  ]);
  const clara = parte => (ficha[parte] ? Math.max(0.01, claridad(ficha[parte].map(canal => canal ** 2.2))) : 1),
    [, altoCabeza, fondoCabeza] = lista.reposo[ficha.esqueleto][CABEZA],
    uniforms = {
      tH: { value: caja.texHuesos },
      corrido: { value: lista.corrido },
      frente: { value: new THREE.Vector3(0, altoCabeza + 0.12, fondoCabeza + 0.02) }, // de ahí para arriba va el gorro
      medias: { value: new THREE.Vector3(clara('arriba'), clara('abajo'), clara('pelo')) },
      esCabeza: { value: esCabeza ? 1 : 0 },
      ...caja.detalle
    },
    comun = { color, relieve: bulto },
    propios = { uniforms, color, relieve: bulto },
    sombra = armaSombra(THREE, uniforms),
    conGestos = armaMaterial(THREE, propios, { cerca: true }),
    conDetalle = armaMaterial(THREE, propios, { cerca: true, detalle: true }),
    simple = armaMaterial(THREE, propios, {}), // de lejos va con el mismo sombreado que a media distancia
    materiales = [conGestos, simple, simple, conDetalle];
  const modelo = { id, ficha, comun, materiales, fina: null, vista: 0, piezas: [] };
  const agrega = (geometria, nivel) => {
    // la sombra la da solo la de media distancia
    const malla = pieza(THREE, geometria, materiales[nivel], nivel === 1 ? sombra : null, caja.max);
    malla.name = id + '_' + nivel;
    modelo.piezas[nivel] = malla;
    caja.alta(malla);
  };
  gltf.scene.traverse(objeto => objeto.isMesh && agrega(objeto.geometry, +objeto.name.slice(-1)));
  agrega(comparteForma(THREE, modelo.piezas[0].geometry), DE_CERCA);
  return modelo;
}

async function atiendePedidos(caja) {
  while (caja.cola.length && caja.bajando < A_LA_VEZ) {
    const id = caja.cola.shift();
    caja.bajando++;
    bajaModelo(caja, id)
      .then(modelo => {
        caja.modelos.set(id, modelo);
        caja.llego();
      })
      // sin ese modelo, la persona se sigue viendo con el cuerpo de respaldo
      .catch(error => console.warn('persona', id, error.message))
      .finally(() => {
        caja.bajando--;
        atiendePedidos(caja);
      });
  }
}

function pideModelo(caja, id) {
  if (!caja.pedidos.has(id)) {
    caja.pedidos.add(id);
    caja.cola.push(id);
    atiendePedidos(caja);
  }
  return caja.modelos.get(id);
}

// ───── quién se ve cómo ─────
const fueraDeEdad = (ficha, edad) => Math.max(0, ficha.edad[0] - edad, edad - ficha.edad[1]);

// se queda con el de menor puntaje; el azar, fijo para cada persona, desempata
function elige(fichas, semilla, puntaje) {
  let mejor = null,
    menos = Infinity,
    orden = 0;
  for (const id in fichas) {
    const puntos = puntaje(fichas[id], id) + azar(semilla * 53 + ++orden * 7919);
    if (puntos < menos) {
      menos = puntos;
      mejor = id;
    }
  }
  return mejor;
}

const esqueletoDe = ropa => (ropa.a < 13 ? (ropa.mujer ? 'nena' : 'nene') : ropa.mujer ? 'F' : 'M');

// cuánto le falta al cuello de esa cabeza, hacia abajo o hacia los costados, para tapar la abertura de esa ropa
const huecoDelCuello = (cuerpo, cabeza) =>
  Math.max(0, cabeza.escote - cuerpo.escote - HUECO, cuerpo.ancho - Math.max(CUELLO, cabeza.ancho) - HUECO_AL_COSTADO);

// cuántos cuerpos con ropa de entrecasa le van a cada cabeza sin que se vea un hueco en el cuello
function cuentaRoperos(lista) {
  const deCasa = Object.values(lista.cuerpos).filter(ficha => ficha.oficios.includes('')),
    leVa = (ficha, cabeza) => ficha.esqueleto === cabeza.esqueleto && !huecoDelCuello(ficha, cabeza),
    cuenta = ([id, cabeza]) => [id, cabeza.edad[1] < 13 ? 9 : deCasa.filter(ficha => leVa(ficha, cabeza)).length];
  return Object.fromEntries(Object.entries(lista.cabezas).map(cuenta));
}

function eligeCabeza(lista, persona, esqueleto) {
  const { ropa, asp = {} } = persona,
    clara = claridadHex(ropa.tono),
    corte = asp.corte || '';
  return elige(lista.cabezas, persona.sem, (ficha, id) => {
    if (ficha.esqueleto !== esqueleto) return Infinity;
    const otroPelado = (corte === 'pelado') !== (ficha.corte === 'pelado');
    return (
      Math.abs(clara - CLARO_DE_FOTO * claridad(ficha.piel)) * 7 +
      Math.min(3, fueraDeEdad(ficha, ropa.a) * 0.3) +
      Math.max(0, 9 - lista.roperos[id]) * 0.2 + // si casi ninguna ropa le va, que salga menos
      (otroPelado ? 2 : ficha.corte === corte ? 0 : 0.6) +
      // un rubio no se tiñe bien de morocho, ni un morocho de canoso
      (ficha.pelo ? Math.min(1.8, Math.abs(claridad(ficha.pelo) - claridadHex(ropa.pelo)) * 4) : 0) +
      (!!asp.barba === !!ficha.barba ? 0 : 0.8)
    );
  });
}

// Crecer no cambia la cara: se queda con la primera que le tocó, mientras no le quede muy lejos de su edad
const ANIOS_DE_MAS = 12;
function suCabeza(caja, persona, esqueleto) {
  const { lista, caras } = caja,
    clave = persona.sem + esqueleto,
    ficha = lista.cabezas[caras.get(clave)];
  if (!ficha || fueraDeEdad(ficha, persona.ropa.a) > ANIOS_DE_MAS) caras.set(clave, eligeCabeza(lista, persona, esqueleto));
  return caras.get(clave);
}

function eligeCuerpo(lista, persona, esqueleto, cabeza) {
  const { ropa } = persona,
    motivo = persona.oficio === 'pijama' ? 'pijama' : ropa.r,
    tieneUniforme = Object.values(lista.cuerpos).some(ficha => ficha.esqueleto === esqueleto && ficha.oficios.includes(motivo)),
    oficio = tieneUniforme ? motivo : '',
    suCara = lista.cabezas[cabeza];
  return elige(lista.cuerpos, persona.sem + 101, ficha => {
    if (ficha.esqueleto !== esqueleto || !ficha.oficios.includes(oficio)) return Infinity;
    const hueco = huecoDelCuello(ficha, suCara);
    return Math.min(3, fueraDeEdad(ficha, ropa.a) * 0.3) + (hueco ? 1 + hueco * 40 : 0);
  });
}

// ───── los colores ─────
const NEGRO = '#17171a',
  GUARDAPOLVO = '#e6e6e1',
  HUECO = 0.02, // metros que le pueden faltar al cuello antes de que se note
  HUECO_AL_COSTADO = 0.01, // a los costados se nota antes: se ve el revés de la ropa
  CUELLO = 0.075, // medio ancho de un cuello: algunas cabezas se cortan más arriba y miden menos
  TENIDO = 0.88; // cuánto manda el color elegido sobre el de la foto

// las telas y el pelo de verdad son menos vivos que la paleta del juego
const apaga = color => {
  const gris = claridad(color);
  return color.map(canal => (gris + (canal - gris) * 0.6) * 0.8);
};

function coloresDe(THREE, persona, cuerpo, cabeza, tela) {
  const { ropa, sem } = persona,
    esCura = ropa.r === 'cura',
    [arriba, abajo] = esCura ? [NEGRO, NEGRO] : [ropa.nino && persona.mochila ? GUARDAPOLVO : ropa.c1, ropa.c2],
    tenido = esCura ? 1 : TENIDO,
    entero = esCura || persona.oficio === 'pijama', // las dos prendas hacen juego
    // cuatro de cada diez prendas quedan del color que traen
    seTine = letra => cuerpo.tela.includes(letra) && (entero || azar(sem * 17 + letra.charCodeAt(0)) > 0.4),
    // el color que ya trae la foto, para verla igual de lejos cuando no se tiñe
    deFoto = color => (color || [0.3, 0.3, 0.3]).map(canal => canal ** 2.2);
  const aclara = Math.max(0.86, Math.min(1.16, claridadHex(ropa.tono) / (CLARO_DE_FOTO * claridad(cabeza.piel)))),
    pielCabeza = deFoto(cabeza.piel),
    pielCuerpo = deFoto(cuerpo.piel);
  return {
    piel: pielCabeza.map(canal => canal * aclara),
    pelo: [cabeza.pelo ? apaga(lineal(THREE, ropa.pelo)) : pielCabeza, cabeza.pelo && cabeza.seTine ? 0.72 : 0],
    arriba: seTine('a') ? [apaga(tela(arriba)), tenido] : [deFoto(cuerpo.arriba), 0],
    abajo: seTine('b') ? [apaga(tela(abajo)), tenido] : [deFoto(cuerpo.abajo), 0],
    manos: pielCabeza.map((canal, i) => (canal / pielCuerpo[i]) * aclara),
    cara: [aclara, aclara, aclara],
    gorro: cuerpo.gorro ? 1 : 0
  };
}

// ───── lo que se ofrece ─────
/* `alta` recibe cada malla nueva para sumarla a la escena; `llego` avisa que terminó de bajar un modelo.
   Quien tiene la cara escrita a mano (`rasgos`) y los bebés siguen con los cuerpos de gente.js. */
export async function creaPersonas(THREE, { texHuesos, max, nivel, alta, llego }) {
  const respuesta = await fetch(CARPETA + 'lista.json');
  if (!respuesta.ok) throw new Error('lista de personas: ' + respuesta.status);
  const caja = {
    THREE,
    detalle: creaDetalle(THREE),
    texHuesos,
    max,
    alta,
    llego,
    lista: await respuesta.json(),
    lector: new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
    modelos: new Map(),
    pedidos: new Set(),
    caras: new Map(), // la cabeza que le tocó a cada uno
    cola: [],
    bajando: 0,
    turno: 0,
    nivel
  };
  const { lista } = caja;
  lista.roperos = cuentaRoperos(lista);
  return {
    // el cuerpo y la cabeza que le tocan; null si no hay para esa persona o si todavía no bajaron
    busca(persona) {
      const { ropa, asp } = persona;
      if (ropa.a < 1 || (asp && asp.rasgos)) return { hay: false };
      const esqueleto = esqueletoDe(ropa),
        idCabeza = suCabeza(caja, persona, esqueleto),
        cabeza = pideModelo(caja, idCabeza),
        cuerpo = pideModelo(caja, eligeCuerpo(lista, persona, esqueleto, idCabeza));
      return { hay: true, cuerpo, cabeza, esqueleto, reposo: lista.reposo[esqueleto] };
    },
    colores: (persona, visto, tela) => coloresDe(THREE, persona, visto.cuerpo.ficha, visto.cabeza.ficha, tela),
    reposos: lista.reposo,
    altoDe: reposo => reposo[CABEZA][1] + CORONILLA,
    faltan: () => caja.cola.length + caja.bajando,
    calidad: elegida => (caja.nivel = elegida),
    // quiénes están tan cerca que se les ve la trama de la ropa: a esos modelos se les pone la imagen entera
    acerca(personas) {
      caja.turno++;
      for (const persona of personas) for (const modelo of [persona.visto.cabeza, persona.visto.cuerpo]) modelo.vista = caja.turno;
      afina(caja);
    }
  };
}

function afina(caja) {
  const { THREE, modelos } = caja,
    tope = FINAS[caja.nivel],
    pedidos = [...modelos.values()].filter(modelo => modelo.vista === caja.turno).slice(0, tope),
    conFina = [...modelos.values()].filter(modelo => modelo.fina);
  for (const modelo of pedidos) {
    if (modelo.fina || modelo.afinando) continue;
    modelo.afinando = true;
    const ruta = CARPETA + modelo.id,
      { partes } = modelo.ficha;
    Promise.all([
      bajaImagen(THREE, ruta + '.color.webp', partes, 0, true),
      bajaImagen(THREE, ruta + '.relieve.webp', partes, 0, false)
    ])
      .then(([color, bulto]) => {
        modelo.fina = { color, relieve: bulto };
        ponTexturas(modelo, modelo.fina);
      })
      .catch(error => console.warn('imagen de cerca', modelo.id, error.message)) // queda la de siempre
      .finally(() => (modelo.afinando = false));
  }
  if (conFina.length <= tope) return;
  // sobra alguna: se suelta la que hace más que no se mira
  const vieja = conFina.reduce((una, otra) => (otra.vista < una.vista ? otra : una));
  if (vieja.vista === caja.turno) return;
  ponTexturas(vieja, vieja.comun);
  Object.values(vieja.fina).forEach(sueltaTextura);
  vieja.fina = null;
}
