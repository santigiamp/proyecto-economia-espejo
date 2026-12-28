/* Economía Espejo · lo que comparten todos los cuerpos que se mueven: la gente, su ropa y los animales.
   Los huesos de cada uno van en un renglón de una textura (`tH`): 23 huesos y, después, sus colores y gestos (`PROP`). La placa mueve la malla con eso,
   así que muchas personas con el mismo modelo se dibujan de una sola vez. */
export const HUESOS = 23,
  ANCHO = 84, // columnas del renglón de cada uno: tres por hueso y quince de colores y gestos
  PROP = HUESOS * 3; // desde qué columna van los colores y los gestos

export const azar = semilla => {
  semilla = Math.imul((semilla ^ 0x9e3779b9) >>> 0, 0x85ebca6b);
  semilla ^= semilla >>> 13;
  semilla = Math.imul(semilla, 0xc2b2ae35);
  return ((semilla ^ (semilla >>> 16)) >>> 0) / 4294967296;
}; // un número fijo para cada semilla

export const lineal = (THREE, color, brillo = 1) => {
  const tono = new THREE.Color(color);
  return [tono.r * brillo, tono.g * brillo, tono.b * brillo];
};

// lee los huesos de la textura y mezcla los que mueven cada punto
export const GLSL_HUESOS = `
mat4 hueso_(float i) { int c = int(i + .5) * 3, r = int(fila + .5); vec4 a = texelFetch(tH, ivec2(c, r), 0), b = texelFetch(tH, ivec2(c + 1, r), 0), d = texelFetch(tH, ivec2(c + 2, r), 0); return mat4(a.x, b.x, d.x, 0., a.y, b.y, d.y, 0., a.z, b.z, d.z, 0., a.w, b.w, d.w, 1.); }
mat4 cuerpo_() { mat4 m = hueso_(_hueso.x) * _peso.x; if (_peso.y > .003) m += hueso_(_hueso.y) * _peso.y; if (_peso.z > .003) m += hueso_(_hueso.z) * _peso.z; if (_peso.w > .003) m += hueso_(_hueso.w) * _peso.w; return m; }`;

// un dato del renglón de esta persona
export const GLSL_PROPIO = `
vec4 pr(int i) { return texelFetch(tH, ivec2(${PROP} + i, int(vFi + .5)), 0); }`;

// Con el sol detrás, el canto del cuerpo y del pelo se enciende y separa a la persona del fondo. La luz ya trae la sombra descontada
const LUZ_DE_BORDE = `
	float canto_ = pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 3.) * smoothstep(-.1, .9, dot(-geometryViewDir, directLight.direction));
	reflectedLight.directDiffuse += canto_ * directLight.color * BRDF_Lambert(material.diffuseColor * 1.6 + .10);`;

// en la piel (`piel_`) la luz pasa un poco para el lado de la sombra, más la roja. Si la roja pasa mucho más que las otras, la cara se ve naranja
const LUZ_EN_LA_PIEL = `
	if (piel_ > .5) {
		float nl_ = dot(geometryNormal, directLight.direction);
		vec3 w_ = vec3(.17, .11, .085);
		irradiance = clamp((nl_ + w_) / (1. + w_), 0., 1.) * directLight.color;
	}`;

// la cuenta de la luz de Three.js, con la piel y el borde
export function luzDelCuerpo(THREE, conPiel) {
  const difusa = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
  return THREE.ShaderChunk.lights_physical_pars_fragment.replace(difusa, (conPiel ? LUZ_EN_LA_PIEL : '') + '\n' + difusa + LUZ_DE_BORDE);
}

/* Una pieza repetida muchas veces. Lo que se ve y lo que da sombra no son los mismos: `n` se dibujan y `ns` dan sombra. */
export function pieza(THREE, geo, mat, som, max) {
  const fila = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  fila.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('fila', fila);
  const malla = new THREE.InstancedMesh(geo, mat, max);
  malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malla.frustumCulled = false;
  malla.receiveShadow = true;
  malla.castShadow = !!som;
  malla.raycast = () => {};
  malla.count = 0;
  malla.n = malla.ns = 0;
  malla.visible = false;
  if (som) {
    malla.customDepthMaterial = som;
    malla.onBeforeShadow = () => {
      malla.count = malla.ns;
    };
    malla.onAfterShadow = () => {
      malla.count = malla.n;
    };
  }
  malla.suma = (matriz, renglon) => {
    const puesto = malla.ns++;
    malla.instanceMatrix.array.set(matriz, puesto * 16);
    fila.array[puesto] = renglon;
  };
  malla.cierra = () => {
    malla.count = malla.n;
    malla.visible = malla.ns > 0;
    if (malla.ns) {
      malla.instanceMatrix.clearUpdateRanges();
      malla.instanceMatrix.addUpdateRange(0, malla.ns * 16);
      malla.instanceMatrix.needsUpdate = true;
      fila.clearUpdateRanges();
      fila.addUpdateRange(0, malla.ns);
      fila.needsUpdate = true;
    }
  };
  return malla;
}
