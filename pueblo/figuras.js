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
  function aspecto(p, mes = 0) {
    // fijo para cada persona, salvo que se lo cambien
    const k =
      p.id +
      '|' +
      p.age +
      '|' +
      mes +
      '|' +
      (p.asp ? JSON.stringify(p.asp) : '') +
      (p.fijo || '') +
      '|' +
      (p.ge || '') +
      '|' +
      (p.pa || '');
    if (memo[k]) return memo[k];
    const n = (p.id * 7919) % 9973,
      h = (m, s) => Math.floor(n / s) % m,
      largo = mujer(p),
      frio = mes > 3 && mes < 8,
      z = p.asp || {},
      viejo = p.age >= 64;
    const L = {
      padres: p.pa && p.pa.length ? [p.pa[0] + 1, p.pa[p.pa.length - 1] + 1] : undefined,
      piel: p.ge ? PIEL[p.ge[0]] : PIEL[h(20, 3) < 8 ? 0 : h(20, 3) < 14 ? 1 : h(20, 3) < 18 ? 2 : 3],
      pelo: viejo ? ['#d8d8d4', '#b9b9b6', '#efeeea'][h(3, 5)] : p.age > 50 && h(3, 7) ? '#7d7670' : PELO[p.ge ? p.ge[1] : h(6, 11)],
      corte: largo
        ? ['largo', 'cola', 'rodete', 'largo', 'melena'][viejo ? 2 + (h(3, 13) % 3) : h(4, 13)]
        : p.age > 48 && h(3, 17) === 0
          ? 'pelado'
          : ['corto', 'corto', 'rulos', 'raya'][h(4, 13)],
      arriba: REMERA[h(10, 19)],
      abajo: ABAJO[h(6, 23)],
      falda: largo && p.age > 4 && h(4, 29) === 0,
      larga: frio || h(4, 31) === 0,
      barba: !largo && p.age > 24 && h(4, 37) === 0,
      ancho: p.age < 14 ? 0.94 : [0.94, 1, 1.06, 1.16][h(4, 41)],
      zap: ['#2b2b2e', '#5a3a26', '#e8e6e0', '#7a2f2a'][h(4, 43)],
      edad: p.age
    };
    if (/7a4527|a8783c/.test(L.pelo) && L.piel !== PIEL[0] && L.piel !== PIEL[1]) L.pelo = PELO[0];
    if (p.fijo) Object.assign(L, FIJO);
    if (z.piel) L.piel = z.piel;
    if (z.pelo) L.pelo = z.pelo;
    if (z.corte) {
      L.corte = z.corte;
    }
    if (z.arriba) L.arriba = z.arriba;
    if (z.barba) L.barba = z.barba === 'si';
    return (memo[k] = L);
  }
  const talla = a => (a >= 17 ? 1 : a < 1 ? 0.4 : 0.47 + a * 0.0312); // la altura según la edad
  const tono = {};
  function osc(col, f) {
    const k = col + f;
    if (tono[k]) return tono[k];
    const m = /^rgb/.test(col) ? col.match(/[\d.]+/g).map(Number) : [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16));
    return (tono[k] = `rgb(${m
      .slice(0, 3)
      .map(v => Math.round(Math.max(0, Math.min(255, v * f))))
      .join()})`);
  }
  window.Figuras = { aspecto, talla, osc };
})();
