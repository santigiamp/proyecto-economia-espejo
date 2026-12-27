/* Economía Espejo en 3D · las telas: de cada pared, techo o piso, tres láminas de números (color, relieve, y rugosidad con sombra).
   No usa la placa ni la página, así que también corre aparte: app.js abre este archivo en otros núcleos apenas arranca y se las pide de a una. */
// ───── azar con semilla y ruido que se repite sin costura ─────
export const azar = semilla => {
  let estado = (semilla * 2654435761) >>> 0 || 1;
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let mezcla = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    mezcla = (mezcla + Math.imul(mezcla ^ (mezcla >>> 7), 61 | mezcla)) ^ mezcla;
    return ((mezcla ^ (mezcla >>> 14)) >>> 0) / 4294967296;
  };
};
const haceCapa = (lado, celdasX, celdasY, semilla) => {
  // ruido suave de cx × cy celdas en una lámina de n × n
  const suerte = azar(semilla),
    nudos = new Float32Array(celdasX * celdasY).map(() => suerte()),
    capaHecha = new Float32Array(lado * lado),
    celdaIzq = new Int32Array(lado),
    celdaDer = new Int32Array(lado),
    pesoX = new Float32Array(lado);
  for (let x = 0; x < lado; x++) {
    const enCelda = (x / lado) * celdasX,
      i = Math.floor(enCelda),
      resto = enCelda - i;
    celdaIzq[x] = i % celdasX;
    celdaDer[x] = (i + 1) % celdasX;
    pesoX[x] = resto * resto * (3 - 2 * resto);
  }
  for (let y = 0, indice = 0; y < lado; y++) {
    const enCelda = (y / lado) * celdasY,
      j = Math.floor(enCelda),
      resto = enCelda - j,
      pesoY = resto * resto * (3 - 2 * resto),
      filaArriba = (j % celdasY) * celdasX,
      filaAbajo = ((j + 1) % celdasY) * celdasX;
    for (let x = 0; x < lado; x++, indice++) {
      const arribaIzq = nudos[filaArriba + celdaIzq[x]],
        arribaDer = nudos[filaArriba + celdaDer[x]],
        abajoIzq = nudos[filaAbajo + celdaIzq[x]],
        abajoDer = nudos[filaAbajo + celdaDer[x]],
        arriba = arribaIzq + (arribaDer - arribaIzq) * pesoX[x],
        abajo = abajoIzq + (abajoDer - abajoIzq) * pesoX[x];
      capaHecha[indice] = arriba + (abajo - arriba) * pesoY;
    }
  }
  return capaHecha;
};
export const fbm = (lado, celdasX, celdasY, octavas, semilla) => {
  const suma = new Float32Array(lado * lado);
  let peso = 1,
    pesoTotal = 0;
  for (let i = 0; i < octavas; i++) {
    if (celdasX << i > lado || celdasY << i > lado) break;
    const octava = haceCapa(lado, celdasX << i, celdasY << i, semilla + i * 17);
    for (let indice = 0; indice < suma.length; indice++) suma[indice] += octava[indice] * peso;
    pesoTotal += peso;
    peso *= 0.5;
  }
  for (let indice = 0; indice < suma.length; indice++) suma[indice] /= pesoTotal;
  return suma;
};
const borra = (alturas, lado, radio) => {
  // desenfoque de caja que da la vuelta por los bordes
  const enX = new Float32Array(alturas.length),
    enXY = new Float32Array(alturas.length),
    reparto = 1 / (2 * radio + 1),
    mascara = lado - 1;
  for (let y = 0; y < lado; y++) {
    let acumulado = 0;
    const fila = y * lado;
    for (let x = -radio; x <= radio; x++) acumulado += alturas[fila + (x & mascara)];
    for (let x = 0; x < lado; x++) {
      enX[fila + x] = acumulado * reparto;
      acumulado += alturas[fila + ((x + radio + 1) & mascara)] - alturas[fila + ((x - radio) & mascara)];
    }
  }
  for (let x = 0; x < lado; x++) {
    let acumulado = 0;
    for (let y = -radio; y <= radio; y++) acumulado += enX[(y & mascara) * lado + x];
    for (let y = 0; y < lado; y++) {
      enXY[y * lado + x] = acumulado * reparto;
      acumulado += enX[((y + radio + 1) & mascara) * lado + x] - enX[((y - radio) & mascara) * lado + x];
    }
  }
  return enXY;
};
export const acota = (x, minimo = 0, maximo = 1) => (x < minimo ? minimo : x > maximo ? maximo : x),
  sua = (desde, hasta, x) => {
    x = acota((x - desde) / (hasta - desde));
    return x * x * (3 - 2 * x);
  };
export const dado = (columna, fila, semilla = 0) => {
  let revuelto = Math.imul(columna + 1, 374761393) ^ Math.imul(fila + 1, 668265263) ^ Math.imul(semilla + 1, 2246822519);
  revuelto = Math.imul(revuelto ^ (revuelto >>> 13), 1274126177);
  return ((revuelto ^ (revuelto >>> 16)) >>> 0) / 4294967296;
};

// ───── de una función por punto a tres láminas: color, relieve y rugosidad con sombra de rendijas ─────
export const lamina = (lado, metros, pinta, { som = 1, rad = 0.02 } = {}) => {
  // S: metros que cubre; h, en metros
  const cuantos = lado * lado,
    mascara = lado - 1,
    A = new Uint8Array(cuantos * 4),
    normales = new Uint8Array(cuantos * 4),
    aspereza = new Uint8Array(cuantos * 4),
    alturas = new Float32Array(cuantos),
    punto = { h: 0, r: 1, g: 1, b: 1, ru: 0.9 };
  for (let y = 0, indice = 0; y < lado; y++)
    for (let x = 0; x < lado; x++, indice++) {
      pinta(punto, indice, (x / lado) * metros, (y / lado) * metros);
      alturas[indice] = punto.h;
      const i = indice * 4;
      A[i] = acota(punto.r) * 255;
      A[i + 1] = acota(punto.g) * 255;
      A[i + 2] = acota(punto.b) * 255;
      A[i + 3] = 255;
      aspereza[i + 1] = acota(punto.ru) * 255;
      aspereza[i + 2] = 255;
      aspereza[i + 3] = 255;
    }
  const escala = lado / metros / 2,
    B = borra(alturas, lado, Math.max(1, Math.round((rad / metros) * lado)));
  for (let y = 0, indice = 0; y < lado; y++)
    for (let x = 0; x < lado; x++, indice++) {
      const subeX = (alturas[y * lado + ((x + 1) & mascara)] - alturas[y * lado + ((x - 1) & mascara)]) * escala,
        subeY = (alturas[((y + 1) & mascara) * lado + x] - alturas[((y - 1) & mascara) * lado + x]) * escala,
        inverso = 1 / Math.sqrt(subeX * subeX + subeY * subeY + 1),
        i = indice * 4;
      normales[i] = (-subeX * inverso * 0.5 + 0.5) * 255;
      normales[i + 1] = (-subeY * inverso * 0.5 + 0.5) * 255;
      normales[i + 2] = (inverso * 0.5 + 0.5) * 255;
      normales[i + 3] = 255;
      aspereza[i] = acota(1 - ((B[indice] - alturas[indice]) / rad) * 3.2 * som, 0.15, 1) * 255;
    }
  return { n: lado, S: metros, A, V: normales, Z: aspereza };
};

const TELAS = {
  // cada una arma sus tres láminas
  revoque() {
    const lado = 1024,
      grano = fbm(lado, 128, 128, 3, 3),
      manchas = fbm(lado, 5, 7, 4, 5),
      vetas = fbm(lado, 40, 26, 3, 8);
    return lamina(
      lado,
      2.5,
      (punto, indice) => {
        const claro = 0.92 + (grano[indice] - 0.5) * 0.1 + (manchas[indice] - 0.5) * 0.08;
        punto.h = grano[indice] * 0.0019 + vetas[indice] * 0.0024 + manchas[indice] * 0.004;
        punto.r = claro;
        punto.g = claro * 0.995;
        punto.b = claro * 0.985;
        punto.ru = 0.86 + (vetas[indice] - 0.5) * 0.16;
      },
      { rad: 0.012 }
    );
  },
  ladrillo() {
    const lado = 1024,
      metros = 2,
      grano = fbm(lado, 90, 90, 4, 11),
      manchas = fbm(lado, 24, 24, 3, 12),
      W = 0.25,
      A = metros / 24;
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const fila = Math.floor(y / A),
          corrido = x + ((fila % 2) * W) / 2,
          i = Math.floor(corrido / W) % 8,
          enX = ((corrido / W) % 1) * W,
          enY = y - fila * A,
          pieza = sua(0, 0.0035, Math.min(enX, W - enX, enY, A - enY) - 0.0052 + (manchas[indice] - 0.5) * 0.006),
          suerte = dado(i, fila),
          granulado = grano[indice] - 0.5;
        punto.h = pieza * (0.0065 + dado(i, fila, 2) * 0.0025) + grano[indice] * 0.0032;
        const brillo = (0.94 + granulado * 0.35) * (0.8 + suerte * 0.34) * (suerte > 0.9 ? 0.62 : 1),
          mortero = 0.62 + granulado * 0.3,
          matiz = dado(i, fila, 5);
        punto.r = mortero * (1 - pieza) + 0.66 * brillo * pieza;
        punto.g = mortero * 0.96 * (1 - pieza) + (0.375 + matiz * 0.05) * brillo * pieza;
        punto.b = mortero * 0.88 * (1 - pieza) + (0.275 + matiz * 0.03) * brillo * pieza;
        punto.ru = 0.9 - pieza * 0.06;
      },
      { rad: 0.014 }
    );
  },
  bloque() {
    const lado = 512,
      metros = 2,
      grano = fbm(lado, 80, 80, 3, 21),
      manchas = fbm(lado, 20, 20, 3, 22),
      W = metros / 6,
      A = metros / 10;
    return lamina(lado, metros, (punto, indice, x, y) => {
      const fila = Math.floor(y / A),
        corrido = x + ((fila % 2) * W) / 2,
        i = Math.floor(corrido / W) % 6,
        enX = ((corrido / W) % 1) * W,
        enY = y - fila * A,
        pieza = sua(0, 0.006, Math.min(enX, W - enX, enY, A - enY) - 0.007 + (manchas[indice] - 0.5) * 0.014),
        claro = (0.88 + (grano[indice] - 0.5) * 0.3) * (0.86 + dado(i, fila) * 0.18);
      punto.h =
        pieza * (0.006 + Math.max(0, Math.sin((enY / A) * Math.PI * 12)) * 0.0028) +
        grano[indice] * 0.004 +
        (1 - pieza) * sua(0.5, 0.8, manchas[indice]) * 0.008;
      punto.r = pieza * claro + (1 - pieza) * 0.7;
      punto.g = pieza * claro * 0.99 + (1 - pieza) * 0.72;
      punto.b = pieza * claro * 0.97 + (1 - pieza) * 0.76;
      punto.ru = 0.92;
    });
  },
  piedra() {
    // sillares de largo desparejo
    const lado = 1024,
      metros = 3,
      grano = fbm(lado, 100, 100, 4, 31),
      manchas = fbm(lado, 12, 12, 5, 32),
      A = metros / 8,
      hiladas = Array.from({ length: 8 }, (_, hilada) => {
        const suerte = azar(300 + hilada),
          largos = Array.from({ length: 5 + (hilada % 2) }, () => 0.7 + suerte() * 0.8),
          total = largos.reduce((p, q) => p + q);
        let avance = suerte() * 0.5;
        return largos.map(largo => {
          const sillar = [avance, (largo / total) * metros];
          avance += sillar[1];
          return sillar;
        });
      });
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const fila = Math.floor(y / A) % 8,
          sillares = hiladas[fila],
          corridoX = x < sillares[0][0] ? x + metros : x;
        let i = sillares.length - 1;
        while (i > 0 && corridoX < sillares[i][0]) i--;
        const enX = corridoX - sillares[i][0],
          enY = y - Math.floor(y / A) * A,
          pieza = sua(0, 0.011, Math.min(enX, sillares[i][1] - enX, enY, A - enY) - 0.004 + (manchas[indice] - 0.5) * 0.006),
          tono = dado(i, fila, 9),
          matiz = dado(i, fila, 4),
          claro = (0.86 + tono * 0.11 + (grano[indice] - 0.5) * 0.2 + (manchas[indice] - 0.5) * 0.18) * (0.76 + 0.24 * pieza);
        punto.h = pieza * (0.01 + tono * 0.004) + grano[indice] * 0.0045 * (0.6 + tono) + manchas[indice] * 0.007;
        punto.r = claro;
        punto.g = claro * (0.965 - matiz * 0.035);
        punto.b = claro * (0.9 - matiz * 0.09);
        punto.ru = 0.92 - manchas[indice] * 0.1;
      },
      { rad: 0.022 }
    );
  },
  teja() {
    // colonial: una de tapa y una canal, montadas de a hileras
    const lado = 1024,
      metros = 2,
      grano = fbm(lado, 90, 90, 4, 41),
      manchas = fbm(lado, 9, 9, 4, 42),
      W = metros / 10,
      A = metros / 6;
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const i = Math.floor(x / W),
          enX = x / W - i,
          fila = Math.floor(y / A),
          subida = y / A - fila + dado(i, fila, 1) * 0.09,
          enY = subida % 1,
          filaTeja = (subida >= 1 ? fila + 1 : fila) % 6,
          curva = (enX - 0.5) / (0.35 - enY * 0.035),
          deTapa = Math.abs(curva) < 1,
          tono = dado(i, filaTeja, deTapa ? 2 : 3),
          borde = Math.min(enX, 1 - enX) / 0.15,
          matiz = dado(i, filaTeja, 7);
        punto.h =
          (deTapa ? 0.02 + 0.044 * Math.sqrt(1 - curva * curva) : 0.016 * borde * borde) + 0.017 * (1 - enY) + grano[indice] * 0.0028;
        const claro =
          (0.74 + tono * 0.3 + (grano[indice] - 0.5) * 0.26 + (manchas[indice] - 0.5) * 0.22) *
          (deTapa ? 1 : 0.66) *
          (1 - sua(0.1, 0, enY) * 0.12);
        punto.r = claro;
        punto.g = claro * (0.93 + matiz * 0.08);
        punto.b = claro * (0.88 + matiz * 0.12);
        punto.ru = 0.82 + (grano[indice] - 0.5) * 0.2;
      },
      { rad: 0.035, som: 0.8 }
    );
  },
  pizarra() {
    const lado = 512,
      metros = 2,
      grano = fbm(lado, 70, 70, 3, 51),
      manchas = fbm(lado, 60, 6, 3, 52),
      W = 0.25,
      A = 0.2;
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const fila = Math.floor(y / A),
          corrido = x + ((fila % 2) * W) / 2,
          i = Math.floor(corrido / W) % 8,
          enX = ((corrido / W) % 1) * W,
          enY = y - fila * A,
          pieza = sua(0, 0.003, Math.min(enX, W - enX) - 0.0035),
          tono = dado(i, fila, 1),
          claro = (0.74 + tono * 0.28 + (grano[indice] - 0.5) * 0.2 + (manchas[indice] - 0.5) * 0.16) * (0.5 + 0.5 * pieza);
        punto.h = pieza * 0.004 + 0.011 * (1 - enY / A) + manchas[indice] * 0.003 + grano[indice] * 0.0015 + tono * 0.002;
        punto.r = claro;
        punto.g = claro;
        punto.b = claro * 1.01;
        punto.ru = 0.62 + tono * 0.2;
      },
      { rad: 0.012 }
    );
  },
  chapa() {
    // acanalada, con solapes, tornillos y algo de óxido
    const lado = 512,
      grano = fbm(lado, 60, 60, 3, 61),
      manchas = fbm(lado, 24, 3, 4, 62),
      vetas = fbm(lado, 8, 8, 4, 63);
    return lamina(
      lado,
      2,
      (punto, indice, x, y) => {
        const enY = y % 1,
          tornillo = Math.hypot((x % 0.2) - 0.075, enY - 0.5),
          solape = sua(0.015, 0, enY);
        punto.h =
          Math.sin((x / 0.1) * Math.PI * 2) * 0.0092 + (x % 1 < 0.05 ? 0.0035 : 0) + solape * 0.003 + (tornillo < 0.011 ? 0.006 : 0);
        const oxido = 0.75 * sua(0.5, 0.8, vetas[indice] * 0.3 + manchas[indice] * 0.3 + sua(0.05, 0, tornillo) * 0.3 + solape * 0.14),
          claro = 0.86 + (grano[indice] - 0.5) * 0.08 + (manchas[indice] - 0.5) * 0.12;
        punto.r = claro * (1 - oxido) + oxido * 0.6;
        punto.g = claro * (1 - oxido) + oxido * 0.4;
        punto.b = claro * (1 - oxido) + oxido * 0.29;
        punto.ru = 0.5 + oxido * 0.4 + (manchas[indice] - 0.5) * 0.2;
      },
      { rad: 0.03, som: 0.7 }
    );
  },
  madera() {
    // tablas a lo largo de v
    const lado = 512,
      metros = 1.2,
      grano = fbm(lado, 64, 4, 4, 71),
      manchas = fbm(lado, 128, 128, 2, 72),
      W = 0.12;
    return lamina(
      lado,
      metros,
      (punto, indice, x) => {
        const i = Math.floor(x / W) % 10,
          enX = x - Math.floor(x / W) * W,
          pieza = sua(0.0015, 0.0045, Math.min(enX, W - enX)),
          tono = dado(i, 1, 3),
          veta = grano[(indice + i * 37 * lado) % (lado * lado)],
          claro = (0.72 + tono * 0.2 + (veta - 0.5) * 0.5 + (manchas[indice] - 0.5) * 0.06) * (0.4 + 0.6 * pieza);
        punto.h = pieza * 0.005 + veta * 0.0014 + tono * 0.0006;
        punto.r = claro;
        punto.g = claro * (0.95 + tono * 0.03);
        punto.b = claro * (0.9 + tono * 0.04);
        punto.ru = 0.66 + (veta - 0.5) * 0.3;
      },
      { rad: 0.008 }
    );
  },
  hormigon() {
    const lado = 512,
      grano = fbm(lado, 90, 90, 3, 81),
      manchas = fbm(lado, 4, 4, 5, 82),
      poros = haceCapa(lado, 170, 170, 83);
    return lamina(lado, 3, (punto, indice, x, y) => {
      const j = sua(0.006, 0, Math.min(x % 1.5, 1.5 - (x % 1.5), y % 1, 1 - (y % 1))),
        poro = sua(0.93, 0.99, poros[indice]),
        claro = 0.8 + (grano[indice] - 0.5) * 0.12 + (manchas[indice] - 0.5) * 0.3 - j * 0.16 - poro * 0.15;
      punto.h = grano[indice] * 0.0016 + manchas[indice] * 0.004 - j * 0.004 - poro * 0.004;
      punto.r = claro;
      punto.g = claro * 0.99;
      punto.b = claro * 0.965;
      punto.ru = 0.88;
    });
  },
  losa() {
    // baldosa de azotea
    const lado = 512,
      metros = 3,
      grano = fbm(lado, 90, 90, 3, 91),
      manchas = fbm(lado, 6, 6, 4, 92),
      W = 0.2;
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const i = Math.floor(x / W + 1e-6),
          fila = Math.floor(y / W + 1e-6),
          enX = x - i * W,
          enY = y - fila * W,
          pieza = sua(0, 0.003, Math.min(enX, W - enX, enY, W - enY) - 0.003),
          tono = dado(i, fila, 2),
          claro = (0.8 + tono * 0.14 + (grano[indice] - 0.5) * 0.12 + (manchas[indice] - 0.5) * 0.34) * (0.72 + 0.28 * pieza);
        punto.h = pieza * 0.003 + grano[indice] * 0.001 + tono * 0.001;
        punto.r = claro;
        punto.g = claro * 0.985;
        punto.b = claro * 0.96;
        punto.ru = 0.84;
      },
      { rad: 0.012 }
    );
  },
  metal() {
    const lado = 256,
      grano = fbm(lado, 60, 60, 2, 101),
      manchas = fbm(lado, 5, 5, 4, 102);
    return lamina(lado, 1, (punto, indice) => {
      punto.h = grano[indice] * 0.0004 + manchas[indice] * 0.0003;
      punto.r = punto.g = punto.b = 0.93 + (manchas[indice] - 0.5) * 0.04 + (grano[indice] - 0.5) * 0.04;
      punto.ru = 0.5 + (manchas[indice] - 0.5) * 0.14;
    });
  },
  roca() {
    const lado = 512,
      metros = 6,
      grano = fbm(lado, 50, 50, 4, 111),
      manchas = fbm(lado, 6, 14, 5, 112),
      grietas = fbm(lado, 9, 7, 5, 113);
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const filo = 1 - Math.abs(grietas[indice] - 0.5) * 2,
          estrato = Math.abs((((((y / metros) * 7 + (manchas[indice] - 0.5) * 1.4) % 1) + 1) % 1) - 0.5) * 2,
          claro = 0.52 + manchas[indice] * 0.5 + (grano[indice] - 0.5) * 0.3 - Math.pow(filo, 9) * 0.28;
        punto.h = Math.pow(filo, 5) * -0.09 + manchas[indice] * 0.3 + grano[indice] * 0.05 + sua(0, 0.4, estrato) * 0.07;
        punto.r = claro;
        punto.g = claro * 0.95;
        punto.b = claro * 0.86;
        punto.ru = 0.95;
      },
      { rad: 0.12 }
    );
  },
  asfalto() {
    const lado = 512,
      piedritas = haceCapa(lado, 256, 256, 121),
      grano = fbm(lado, 128, 128, 2, 122),
      manchas = fbm(lado, 5, 5, 5, 123),
      rajas = fbm(lado, 4, 4, 6, 124);
    return lamina(lado, 4, (punto, indice) => {
      const raja = sua(0.006, 0, Math.abs(rajas[indice] - 0.5)) * sua(0.5, 0.62, manchas[indice]),
        claro = 0.3 + (piedritas[indice] - 0.5) * 0.16 + (manchas[indice] - 0.5) * 0.16 - raja * 0.14;
      punto.h = piedritas[indice] * 0.004 + grano[indice] * 0.003 - raja * 0.008;
      punto.r = punto.g = claro;
      punto.b = claro * 1.015;
      punto.ru = 0.92 - (manchas[indice] - 0.5) * 0.2;
    });
  },
  vereda() {
    // baldosa de 40 con surcos
    const lado = 512,
      W = 0.4,
      grano = fbm(lado, 100, 100, 3, 131),
      manchas = fbm(lado, 5, 5, 5, 132),
      bordeDeSurco = donde => {
        const fase = ((donde / W) * 3) % 1;
        return (Math.min(fase, 1 - fase) * W) / 3;
      };
    return lamina(
      lado,
      2,
      (punto, indice, x, y) => {
        const i = Math.floor(x / W + 1e-6),
          fila = Math.floor(y / W + 1e-6),
          enX = x - i * W,
          enY = y - fila * W,
          pieza = sua(0, 0.004, Math.min(enX, W - enX, enY, W - enY) - 0.004),
          tono = dado(i, fila, 2),
          surco = sua(0.001, 0.006, Math.min(bordeDeSurco(enX), bordeDeSurco(enY))),
          claro =
            (0.68 + tono * 0.09 + (grano[indice] - 0.5) * 0.14 + (manchas[indice] - 0.5) * 0.28) *
            (0.66 + 0.34 * pieza) *
            (0.92 + 0.08 * surco);
        punto.h = pieza * 0.004 + pieza * surco * 0.002 + grano[indice] * 0.0012 + tono * 0.0015;
        punto.r = claro;
        punto.g = claro * 0.975;
        punto.b = claro * 0.93;
        punto.ru = 0.9;
      },
      { rad: 0.014 }
    );
  },
  adoquin() {
    const lado = 512,
      W = 0.2,
      A = 0.1,
      grano = fbm(lado, 90, 90, 3, 141),
      manchas = fbm(lado, 6, 6, 4, 142);
    return lamina(
      lado,
      2,
      (punto, indice, x, y) => {
        const fila = Math.floor(y / A + 1e-6),
          corrido = x + ((fila % 2) * W) / 2,
          i = Math.floor(corrido / W) % 10,
          enX = ((corrido / W) % 1) * W,
          enY = y - fila * A,
          borde = Math.min(enX, W - enX, enY, A - enY) - 0.004 + (grano[indice] - 0.5) * 0.004,
          tono = dado(i, fila, 2),
          claro = (0.42 + tono * 0.18 + (grano[indice] - 0.5) * 0.2 + (manchas[indice] - 0.5) * 0.2) * (0.5 + 0.5 * sua(0, 0.006, borde));
        punto.h = sua(0, 0.018, borde) * 0.012 + grano[indice] * 0.003 + tono * 0.003;
        punto.r = claro;
        punto.g = claro * 0.97;
        punto.b = claro * 0.92;
        punto.ru = 0.85;
      },
      { rad: 0.018 }
    );
  },
  pasto() {
    const lado = 1024,
      briznas = fbm(lado, 256, 170, 3, 151),
      briznasFinas = haceCapa(lado, 340, 150, 155),
      manchas = fbm(lado, 7, 7, 5, 152),
      vetas = fbm(lado, 22, 22, 4, 153);
    return lamina(
      lado,
      5,
      (punto, indice) => {
        const mata = briznas[indice] * 0.6 + briznasFinas[indice] * 0.4,
          seco = sua(0.5, 0.85, vetas[indice] * 0.5 + manchas[indice] * 0.5),
          claro = 0.3 + mata * 0.42 + (manchas[indice] - 0.5) * 0.12;
        punto.h = mata * 0.035 + vetas[indice] * 0.02;
        punto.r = claro * (0.76 + seco * 0.2);
        punto.g = claro * (0.88 + seco * 0.02);
        punto.b = claro * (0.44 + seco * 0.1);
        punto.ru = 0.96;
      },
      { rad: 0.03, som: 0.8 }
    );
  },
  tierra() {
    const lado = 512,
      grano = fbm(lado, 128, 128, 3, 161),
      manchas = fbm(lado, 6, 6, 5, 162),
      vetas = haceCapa(lado, 90, 90, 163);
    return lamina(
      lado,
      4,
      (punto, indice) => {
        const piedrita = sua(0.8, 0.95, vetas[indice]),
          claro = 0.5 + (grano[indice] - 0.5) * 0.24 + (manchas[indice] - 0.5) * 0.32 + piedrita * 0.1;
        punto.h = grano[indice] * 0.012 + manchas[indice] * 0.05 + piedrita * 0.012;
        punto.r = claro * 1.08;
        punto.g = claro * 0.9;
        punto.b = claro * 0.7;
        punto.ru = 0.96;
      },
      { rad: 0.04 }
    );
  },
  grava() {
    const lado = 512,
      metros = 1.5,
      PIEDRAS = 44,
      grano = fbm(lado, 60, 60, 3, 171);
    return lamina(lado, metros, (punto, indice, x, y) => {
      const celdaX = (x / metros) * PIEDRAS,
        celdaY = (y / metros) * PIEDRAS,
        i = Math.floor(celdaX),
        j = Math.floor(celdaY);
      let cercana = 9,
        id = 0;
      for (let pasoX = -1; pasoX < 2; pasoX++)
        for (let pasoY = -1; pasoY < 2; pasoY++) {
          const vecinaX = (i + pasoX + PIEDRAS) % PIEDRAS,
            vecinaY = (j + pasoY + PIEDRAS) % PIEDRAS,
            separaX = i + pasoX + 0.15 + dado(vecinaX, vecinaY, 1) * 0.7 - celdaX,
            separaY = j + pasoY + 0.15 + dado(vecinaX, vecinaY, 2) * 0.7 - celdaY,
            distancia = separaX * separaX + separaY * separaY;
          if (distancia < cercana) {
            cercana = distancia;
            id = dado(vecinaX, vecinaY, 3);
          }
        }
      const piedra = Math.sqrt(Math.max(0, 1 - cercana * 1.5)),
        claro = (0.44 + id * 0.34 + (grano[indice] - 0.5) * 0.1) * (0.45 + 0.55 * piedra);
      punto.h = piedra * 0.014 + id * 0.005;
      punto.r = claro;
      punto.g = claro * 0.97;
      punto.b = claro * 0.91;
      punto.ru = 0.9;
    });
  },
  arena() {
    const lado = 512,
      grano = fbm(lado, 200, 200, 2, 181),
      manchas = fbm(lado, 9, 9, 5, 182);
    return lamina(
      lado,
      3,
      (punto, indice) => {
        const claro = 0.8 + (grano[indice] - 0.5) * 0.12 + (manchas[indice] - 0.5) * 0.16;
        punto.h = grano[indice] * 0.002 + manchas[indice] * 0.05;
        punto.r = claro;
        punto.g = claro * 0.9;
        punto.b = claro * 0.72;
        punto.ru = 0.95;
      },
      { rad: 0.04 }
    );
  },
  tela() {
    const lado = 256,
      metros = 0.5,
      manchas = fbm(lado, 4, 4, 4, 192);
    return lamina(lado, metros, (punto, indice, x, y) => {
      const trama = Math.sin((x / metros) * 402) * Math.sin((y / metros) * 402);
      punto.h = trama * 0.0002 + manchas[indice] * 0.012;
      punto.r = punto.g = punto.b = 0.92 + trama * 0.03 + (manchas[indice] - 0.5) * 0.16;
      punto.ru = 0.9;
    });
  },
  onda() {
    const lado = 256,
      grano = fbm(lado, 7, 9, 4, 195),
      manchas = fbm(lado, 19, 14, 3, 196);
    return lamina(lado, 4, (punto, indice) => {
      punto.h = grano[indice] * 0.1 + manchas[indice] * 0.03;
      punto.r = punto.g = punto.b = 0.92 + (grano[indice] - 0.5) * 0.1;
      punto.ru = 0.1;
    });
  },
  // pisos y muebles de adentro de las casas
  parquet() {
    // tablas a lo largo de u, trabadas
    const lado = 1024,
      metros = 2.4,
      W = 0.12,
      grano = fbm(lado, 6, 170, 4, 301),
      manchas = fbm(lado, 12, 60, 3, 302),
      vetas = fbm(lado, 9, 9, 3, 303);
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const fila = Math.floor(y / W + 1e-6),
          corrido = (x + [0, 0.7, 0.25, 0.95][fila % 4]) % metros,
          i = Math.floor(corrido / 1.2),
          enX = corrido - i * 1.2,
          enY = y - fila * W,
          pieza = sua(0, 0.0016, Math.min(enX, 1.2 - enX, enY, W - enY) - 0.0005),
          tono = dado(i, fila, 3),
          matiz = dado(i, fila, 7),
          veta = grano[(indice + (i * 311 + fila * 97) * lado) % (lado * lado)],
          vetaAncha = manchas[(indice + fila * 131) % (lado * lado)],
          claro = (0.84 + (tono - 0.5) * 0.22 + (veta - 0.5) * 0.42 + (vetaAncha - 0.5) * 0.16) * (0.45 + 0.55 * pieza);
        punto.h = pieza * 0.0011 + veta * 0.00016;
        punto.r = claro * 1.02;
        punto.g = claro * (0.965 + matiz * 0.04);
        punto.b = claro * (0.9 + matiz * 0.07);
        punto.ru = 0.36 + (veta - 0.5) * 0.22 + (vetas[indice] - 0.5) * 0.18 + (1 - pieza) * 0.4;
      },
      { rad: 0.004 }
    );
  },
  ceramica() {
    const lado = 1024,
      metros = 1.8,
      W = 0.45,
      grano = fbm(lado, 9, 9, 5, 311),
      manchas = fbm(lado, 60, 60, 2, 312);
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const i = Math.floor(x / W + 1e-6),
          fila = Math.floor(y / W + 1e-6),
          enX = x - i * W,
          enY = y - fila * W,
          pieza = sua(0.0012, 0.0036, Math.min(enX, W - enX, enY, W - enY)),
          tono = dado(i, fila, 2),
          claro =
            0.92 +
            (tono - 0.5) * 0.05 +
            (grano[(indice + i * 77 + fila * 131 * lado) % (lado * lado)] - 0.5) * 0.17 +
            (manchas[indice] - 0.5) * 0.02;
        punto.h = pieza * 0.0018;
        punto.r = claro * pieza + 0.62 * (1 - pieza);
        punto.g = claro * 0.995 * pieza + 0.6 * (1 - pieza);
        punto.b = claro * 0.985 * pieza + 0.56 * (1 - pieza);
        punto.ru = pieza * (0.17 + grano[indice] * 0.12) + (1 - pieza) * 0.85;
      },
      { rad: 0.006 }
    );
  },
  cemento() {
    const lado = 512,
      grano = fbm(lado, 5, 5, 5, 321),
      manchas = fbm(lado, 70, 70, 3, 322);
    return lamina(lado, 2.6, (punto, indice) => {
      const claro = 0.88 + (grano[indice] - 0.5) * 0.34 + (manchas[indice] - 0.5) * 0.08;
      punto.h = manchas[indice] * 0.0007 + grano[indice] * 0.002;
      punto.r = claro;
      punto.g = claro * 0.985;
      punto.b = claro * 0.95;
      punto.ru = 0.62 + (grano[indice] - 0.5) * 0.4;
    });
  },
  azulejo() {
    const lado = 512,
      metros = 0.6,
      W = 0.15,
      A = 0.075,
      grano = fbm(lado, 8, 8, 3, 331);
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const fila = Math.floor(y / A + 1e-6),
          corrido = (x + ((fila % 2) * W) / 2) % metros,
          i = Math.floor(corrido / W),
          enX = corrido - i * W,
          enY = y - fila * A,
          borde = Math.min(enX, W - enX, enY, A - enY),
          pieza = sua(0.0006, 0.0022, borde),
          tono = dado(i, fila, 4);
        punto.h = sua(0.0006, 0.008, borde) * 0.002 + grano[indice] * 0.0006;
        const claro = 0.95 + (tono - 0.5) * 0.06;
        punto.r = claro * pieza + 0.74 * (1 - pieza);
        punto.g = claro * pieza + 0.73 * (1 - pieza);
        punto.b = claro * pieza + 0.7 * (1 - pieza);
        punto.ru = pieza * 0.1 + (1 - pieza) * 0.8;
      },
      { rad: 0.004 }
    );
  },
  pared() {
    const lado = 512,
      grano = fbm(lado, 110, 110, 3, 341),
      manchas = fbm(lado, 5, 5, 4, 342);
    return lamina(lado, 1.6, (punto, indice) => {
      const claro = 0.965 + (manchas[indice] - 0.5) * 0.05 + (grano[indice] - 0.5) * 0.02;
      punto.h = grano[indice] * 0.0009 + manchas[indice] * 0.0022;
      punto.r = claro;
      punto.g = claro;
      punto.b = claro * 0.995;
      punto.ru = 0.86 + (grano[indice] - 0.5) * 0.1;
    });
  },
  tablas() {
    const lado = 512,
      metros = 1.5,
      W = 0.15,
      grano = fbm(lado, 90, 5, 4, 351),
      manchas = fbm(lado, 6, 6, 4, 352);
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const i = Math.floor(x / W + 1e-6),
          enX = x - i * W,
          pieza = sua(0, 0.004, Math.min(enX, W - enX) - 0.001),
          tono = dado(i, 1, 3),
          veta = grano[(indice + i * 61 * lado) % (lado * lado)],
          claro = (0.84 + (tono - 0.5) * 0.22 + (veta - 0.5) * 0.4 + (manchas[indice] - 0.5) * 0.16) * (0.38 + 0.62 * pieza);
        punto.h = pieza * 0.003 + veta * 0.0009;
        punto.r = claro;
        punto.g = claro * 0.96;
        punto.b = claro * 0.9;
        punto.ru = 0.8;
      },
      { rad: 0.006 }
    );
  },
  mueble() {
    const lado = 512,
      metros = 1,
      grano = fbm(lado, 3, 70, 5, 361),
      manchas = fbm(lado, 2, 12, 3, 362),
      vetas = fbm(lado, 20, 150, 2, 363);
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const veta = grano[indice],
          claro = 0.95 + (veta - 0.5) * 0.4 + (manchas[indice] - 0.5) * 0.22 - sua(0.72, 0.9, vetas[indice]) * 0.1;
        punto.h = veta * 0.00018 - sua(0.72, 0.9, vetas[indice]) * 0.00016;
        punto.r = claro;
        punto.g = claro * 0.985;
        punto.b = claro * 0.955;
        punto.ru = 0.42 + (veta - 0.5) * 0.2;
      },
      { som: 0 }
    );
  },
  pano() {
    const lado = 512,
      metros = 0.32,
      HILOS = 80,
      manchas = fbm(lado, 4, 4, 4, 371),
      vetas = fbm(lado, 90, 90, 2, 372);
    return lamina(
      lado,
      metros,
      (punto, indice, x, y) => {
        const hiloU = (x / metros) * HILOS,
          hiloV = (y / metros) * HILOS,
          i = Math.floor(hiloU),
          j = Math.floor(hiloV),
          cruce = (i + j) % 2,
          enU = hiloU - i - 0.5,
          enV = hiloV - j - 0.5,
          relieve = cruce
            ? (1 - enU * enU * 4) * (0.7 + 0.3 * (1 - enV * enV * 4))
            : (1 - enV * enV * 4) * (0.7 + 0.3 * (1 - enU * enU * 4));
        punto.h = relieve * 0.0007 + vetas[indice] * 0.0005 + manchas[indice] * 0.003;
        const claro = 0.84 + relieve * 0.12 + (vetas[indice] - 0.5) * 0.16 + (manchas[indice] - 0.5) * 0.08;
        punto.r = claro;
        punto.g = claro;
        punto.b = claro * 0.99;
        punto.ru = 0.95;
      },
      { rad: 0.003 }
    );
  },
  pelo() {
    const lado = 512,
      metros = 0.6,
      grano = fbm(lado, 150, 150, 2, 381),
      manchas = fbm(lado, 14, 14, 3, 382);
    return lamina(
      lado,
      metros,
      (punto, indice) => {
        punto.h = grano[indice] * 0.006 + manchas[indice] * 0.004;
        const claro = 0.8 + (grano[indice] - 0.5) * 0.55 + (manchas[indice] - 0.5) * 0.18;
        punto.r = claro;
        punto.g = claro * 0.99;
        punto.b = claro * 0.97;
        punto.ru = 1;
      },
      { rad: 0.006 }
    );
  },
  marmol() {
    const lado = 512,
      metros = 0.8,
      grano = fbm(lado, 130, 130, 2, 391),
      manchas = fbm(lado, 6, 6, 5, 392);
    return lamina(
      lado,
      metros,
      (punto, indice) => {
        const claro = 0.92 + (manchas[indice] - 0.5) * 0.22 - sua(0.62, 0.78, grano[indice]) * 0.22 + sua(0.3, 0.18, grano[indice]) * 0.1;
        punto.h = 0;
        punto.r = claro;
        punto.g = claro * 0.99;
        punto.b = claro * 0.97;
        punto.ru = 0.16 + manchas[indice] * 0.12;
      },
      { som: 0 }
    );
  }
};
export const tela = clave => TELAS[clave]();
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope)
  onmessage = evento => {
    const clave = evento.data,
      hechas = tela(clave);
    postMessage({ k: clave, l: hechas }, [hechas.A.buffer, hechas.V.buffer, hechas.Z.buffer]);
  };
