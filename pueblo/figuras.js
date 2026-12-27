/* Economía Espejo · figuras: aspecto(p, mes) dice cómo es cada persona. El cuerpo y la cara los arman `tres/gente.js` y `tres/rostros.js`. */
(() => {
  const PIEL = ['#f0c8a4', '#e2b088', '#c98f66', '#a8714a', '#8a5a3a'],
    PELO = ['#2a1c14', '#4a2f1c', '#6f4a26', '#a8783c', '#1c1a1c', '#7a4527'];
  const REMERA = ['#c8553d', '#2f6f8f', '#e0b04a', '#4f7f52', '#7b5a94', '#d9d4c6', '#345078', '#b8456a', '#3f8a86', '#e58a5a'],
    ABAJO = ['#2c3e5a', '#3b4a52', '#5b4a3c', '#1f2a36', '#6d7480', '#7a6a4a'];
  const memo = {};
  const FIJO = {
    piel: '#dcab87',
    pelo: '#2b1d15',
    corte: 'corto',
    peinado: 'short01',
    arriba: '#26314a',
    abajo: '#2f3b4e',
    larga: true,
    falda: false,
    barba: false,
    ropa: 'buzo',
    zap: '#e8e6e0',
    ancho: 1.03,
    ceja: 7,
    cejas: 0.9,
    sombra: 0.16,
    ojos: '#33200f',
    tipos: [0.84, 0.06, 0.1],
    rasgos: {
      '=nose': 0,
      '=mouth': 0,
      '=chin': 0,
      '=head': 0,
      '=forehead': 0,
      '=eye': 0,
      '=cheek': 0,
      'nose-width1-incr': 0.2,
      'nose-width2-incr': 0.35,
      'nose-width3-incr': 0.35,
      'nose-point-width-incr': 0.55,
      'nose-volume-incr': 0.3,
      'nose-nostrils-width-incr': 0.2,
      'nose-hump-decr': 0.15,
      'mouth-lowerlip-volume-incr': 0.55,
      'mouth-upperlip-volume-incr': 0.45,
      'mouth-cupidsbow-incr': 0.25,
      'mouth-angles-up': 0.15,
      'cheek-volume-incr': 0.35,
      'cheek-inner-incr': 0.2,
      'chin-width-incr': 0.1,
      'chin-prominent-decr': 0.1,
      'head-oval': 0.45,
      'head-fat-incr': 0.12,
      'eye-eyefold-down': 0.35,
      'eye-height2-decr': 0.15,
      'eye-scale-incr': 0.1,
      'eyebrows-trans-down': 0.15,
      '@sonrie': 0.22
    }
  };
  function aspecto(persona, mes = 0) {
    // fijo para cada persona, salvo que se lo cambien
    const clave =
      persona.id +
      '|' +
      persona.age +
      '|' +
      mes +
      '|' +
      (persona.asp ? JSON.stringify(persona.asp) : '') +
      (persona.fijo || '') +
      '|' +
      (persona.ge || '') +
      '|' +
      (persona.pa || '');
    if (memo[clave]) return memo[clave];
    const semilla = (persona.id * 7919) % 9973,
      sortea = (opciones, divisor) => Math.floor(semilla / divisor) % opciones,
      largo = mujer(persona),
      frio = mes > 3 && mes < 8,
      z = persona.asp || {},
      viejo = persona.age >= 64;
    const rasgos = {
      padres: persona.pa && persona.pa.length ? [persona.pa[0] + 1, persona.pa[persona.pa.length - 1] + 1] : undefined,
      piel: persona.ge ? PIEL[persona.ge[0]] : PIEL[sortea(20, 3) < 8 ? 0 : sortea(20, 3) < 14 ? 1 : sortea(20, 3) < 18 ? 2 : 3],
      pelo: viejo
        ? ['#d8d8d4', '#b9b9b6', '#efeeea'][sortea(3, 5)]
        : persona.age > 50 && sortea(3, 7)
          ? '#7d7670'
          : PELO[persona.ge ? persona.ge[1] : sortea(6, 11)],
      corte: largo
        ? ['largo', 'cola', 'rodete', 'largo', 'melena'][viejo ? 2 + (sortea(3, 13) % 3) : sortea(4, 13)]
        : persona.age > 48 && sortea(3, 17) === 0
          ? 'pelado'
          : ['corto', 'corto', 'rulos', 'raya'][sortea(4, 13)],
      arriba: REMERA[sortea(10, 19)],
      abajo: ABAJO[sortea(6, 23)],
      falda: largo && persona.age > 4 && sortea(4, 29) === 0,
      larga: frio || sortea(4, 31) === 0,
      barba: !largo && persona.age > 24 && sortea(4, 37) === 0,
      ancho: persona.age < 14 ? 0.94 : [0.94, 1, 1.06, 1.16][sortea(4, 41)],
      zap: ['#2b2b2e', '#5a3a26', '#e8e6e0', '#7a2f2a'][sortea(4, 43)],
      edad: persona.age
    };
    if (/7a4527|a8783c/.test(rasgos.pelo) && rasgos.piel !== PIEL[0] && rasgos.piel !== PIEL[1]) rasgos.pelo = PELO[0];
    if (persona.fijo) Object.assign(rasgos, FIJO);
    if (z.piel) rasgos.piel = z.piel;
    if (z.pelo) rasgos.pelo = z.pelo;
    if (z.corte) {
      rasgos.corte = z.corte;
    }
    if (z.arriba) rasgos.arriba = z.arriba;
    if (z.barba) rasgos.barba = z.barba === 'si';
    return (memo[clave] = rasgos);
  }
  const talla = edad => (edad >= 17 ? 1 : edad < 1 ? 0.4 : 0.47 + edad * 0.0312); // la altura según la edad
  const tono = {};
  function osc(color, factor) {
    const clave = color + factor;
    if (tono[clave]) return tono[clave];
    const canales = /^rgb/.test(color) ? color.match(/[\d.]+/g).map(Number) : [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    return (tono[clave] = `rgb(${canales
      .slice(0, 3)
      .map(v => Math.round(Math.max(0, Math.min(255, v * factor))))
      .join()})`);
  }
  window.Figuras = { aspecto, talla, osc };
})();
