/* Economía Espejo en 3D · Lo que se ve en la vidriera de cada comercio. Cada oficio acomoda lo suyo sobre la tarima, entre el vidrio y el fondo.
   Reciben el `taller` de edificios.js y la tarima: { x, y, w, h }, en el marco de la pared. Solo se dibuja de cerca. */
const { max, round, PI, sin: seno, cos: coseno } = Math;

export const HONDO_VIDRIERA = 0.78; // lo que hay entre el vidrio y el fondo de la vidriera
const FONDO = -0.42, // el medio de la tarima, en metros detrás del vidrio
  CARTONES = ['#c4a06c', '#b98f5a', '#d0b183'],
  VIVOS = ['#b8483c', '#d9a441', '#4f7f5a', '#3f6f94', '#d8d2c0', '#7d4a6a'],
  TELAS = ['#7f3f3a', '#d3c7ae', '#43596b', '#a9803f', '#5f6f52', '#8c6b7a', '#2f3a44'];

// reparte cosas a lo ancho de la tarima: arma(centro, número)
const reparte = ({ x, w: ancho }, separacion, arma) => {
  const cuantas = max(1, round(ancho / separacion));
  for (let i = 0; i < cuantas; i++) arma(x - ancho / 2 + (ancho * (i + 0.5)) / cuantas, i);
};
const caja = (taller, x, y, z, ancho, alto, fondo, col, material = 'liso') =>
  taller.caja(material, x, y, z, ancho, alto, fondo, { col, sin: 'n' });
const frasco = (taller, x, y, z, radio, alto, col) =>
  taller.torno(
    'liso',
    x,
    y,
    z,
    [
      [radio, 0],
      [radio, alto * 0.68],
      [radio * 0.4, alto * 0.82],
      [radio * 0.4, alto],
      [0, alto]
    ],
    7,
    { col }
  );
const estante = (taller, { x, w: ancho }, y, z = FONDO - 0.12, col = '#cfd4d3') =>
  caja(taller, x, y, z, ancho * 0.94, 0.03, 0.26, col, 'metal');

// un maniquí sin cabeza, con la ropa puesta
function maniqui(taller, x, y, z, abrigo, abajo) {
  const cuerpo = (perfil, col, altura) => taller.torno('tela', x, y + altura, z, perfil, 9, { col, suave: 1 });
  taller.cil('metal', x, y, z, 0.15, 0.02, 10, { col: '#8d9294' });
  taller.cil('metal', x, y, z, 0.014, 0.75, 5, { col: '#8d9294', tapa: 0 });
  cuerpo(
    [
      [0.2, 0],
      [0.17, 0.35],
      [0.13, 0.62]
    ],
    abajo,
    0.3
  );
  cuerpo(
    [
      [0.17, 0],
      [0.13, 0.16],
      [0.17, 0.4],
      [0.16, 0.5],
      [0.05, 0.57],
      [0.045, 0.62]
    ],
    abrigo,
    0.86
  );
  for (const lado of [-1, 1])
    taller.tubo(
      'tela',
      [
        [x + lado * 0.15, y + 1.32, z],
        [x + lado * 0.23, y + 1.05, z + 0.02],
        [x + lado * 0.2, y + 0.82, z + 0.06]
      ],
      0.042,
      6,
      { col: abrigo }
    );
}
function pantalla(taller, x, y, z, ancho) {
  const alto = ancho * 0.58;
  caja(taller, x, y, z, ancho * 0.4, 0.03, 0.2, '#1c1f21');
  caja(taller, x, y + 0.03, z, 0.06, 0.12, 0.05, '#1c1f21');
  caja(taller, x, y + 0.14, z, ancho, alto, 0.05, '#15181a');
  taller.caja('lampara', x, y + 0.17, z + 0.026, ancho - 0.06, alto - 0.06, 0.006, { col: '#41617c', sin: 'n' });
}

const MERCADERIA = {
  ropa(taller, tarima) {
    reparte(tarima, 0.75, (x, i) => maniqui(taller, x, tarima.y, FONDO, TELAS[(i * 3) % 7], TELAS[(i * 5 + 2) % 7]));
    reparte(tarima, 0.38, (x, i) => i % 2 && caja(taller, x, tarima.y, -0.22, 0.26, 0.09, 0.2, TELAS[(i * 2 + 1) % 7], 'tela'));
  },
  remedios(taller, tarima) {
    for (const [piso, alto] of [0, 0.42, 0.84].entries()) {
      if (piso) estante(taller, tarima, tarima.y + alto - 0.03);
      reparte(tarima, 0.24, (x, i) => {
        const col = ['#e9e8e2', '#4f8f74', '#d9dfe2', '#5f86a8', '#e2c9a0', '#c56a5a'][(i * 5 + piso * 2) % 6];
        if ((i + piso) % 3) caja(taller, x, tarima.y + alto, FONDO - 0.1, 0.16, 0.16 + ((i * 7) % 4) * 0.035, 0.1, col);
        else frasco(taller, x, tarima.y + alto, FONDO - 0.1, 0.055, 0.24, col);
      });
    }
  },
  peinados(taller, tarima) {
    reparte(tarima, 1.05, (x, i) => {
      caja(taller, x, tarima.y, FONDO - 0.18, 0.72, 1.5, 0.04, '#cfd8da', 'metal');
      caja(taller, x, tarima.y + 0.52, FONDO, 0.8, 0.04, 0.28, '#7a5236', 'madera');
      for (let j = 0; j < 4; j++)
        frasco(taller, x - 0.27 + j * 0.18, tarima.y + 0.56, FONDO, 0.038, 0.2 + (j % 2) * 0.05, VIVOS[(i + j * 2) % 6]);
    });
  },
  bidones(taller, tarima) {
    for (const alto of [0, 0.5]) {
      if (alto) estante(taller, tarima, tarima.y + alto - 0.03);
      reparte(tarima, 0.27, (x, i) =>
        frasco(taller, x, tarima.y + alto, FONDO, alto ? 0.07 : 0.1, alto ? 0.27 : 0.36, VIVOS[(i * 5 + (alto ? 1 : 0)) % 6])
      );
    }
    reparte(tarima, 1.3, x => {
      taller.tubo(
        'madera',
        [
          [x, tarima.y, -0.2],
          [x + 0.14, tarima.y + 1.35, FONDO - 0.2]
        ],
        0.014,
        5,
        { col: '#c9a267' }
      );
      caja(taller, x, tarima.y, -0.2, 0.3, 0.12, 0.06, '#b8483c');
    });
  },
  almacen(taller, tarima) {
    reparte(tarima, 0.62, (x, i) => {
      caja(taller, x, tarima.y, FONDO + 0.05, 0.5, 0.24, 0.4, CARTONES[i % 3], 'madera');
      for (let fila = 0; fila < 4; fila++)
        for (let j = 0; j < 2; j++)
          taller.torno(
            'liso',
            x - 0.17 + fila * 0.115,
            tarima.y + 0.23,
            FONDO - 0.02 + j * 0.13,
            [
              [0.05, 0],
              [0.05, 0.04],
              [0, 0.08]
            ],
            6,
            { col: ['#b8502f', '#c99a3a', '#6d8f42', '#a33a30', '#cbbf8a'][i % 5], suave: 1 }
          );
    });
    estante(taller, tarima, tarima.y + 0.72);
    reparte(tarima, 0.15, (x, i) =>
      taller.cil('liso', x, tarima.y + 0.75, FONDO - 0.12, 0.05, 0.13 + (i % 3) * 0.02, 8, { col: VIVOS[(i >> 1) % 6] })
    );
  },
  botellas(taller, tarima) {
    for (const alto of [0.35, 0.8]) {
      estante(taller, tarima, tarima.y + alto - 0.03, FONDO - 0.12, '#6b4a30');
      reparte(tarima, 0.13, (x, i) =>
        frasco(taller, x, tarima.y + alto, FONDO - 0.12, 0.036, 0.31, ['#2f4a36', '#6b3a24', '#b99a5c', '#35506b', '#d8d2c0'][(i * 7) % 5])
      );
    }
  },
  aparatos(taller, tarima) {
    reparte(tarima, 1, (x, i) => {
      if (i % 2) {
        caja(taller, x, tarima.y, FONDO, 0.58, 0.84, 0.4, '#e9e9e5');
        taller.en(x, tarima.y + 0.42, FONDO + 0.2, 0, () => taller.cil('metal', 0, 0, 0, 0.19, 0.025, 14, { col: '#54606a' }), PI / 2);
        caja(taller, x, tarima.y + 0.84, FONDO, 0.42, 0.26, 0.3, '#2b2f31');
      } else {
        caja(taller, x, tarima.y, FONDO, 0.8, 0.4, 0.34, '#8a6a4a', 'madera');
        pantalla(taller, x, tarima.y + 0.4, FONDO, 0.86);
      }
    });
  },
  redes(taller, tarima) {
    reparte(tarima, 0.95, (x, i) => {
      caja(taller, x, tarima.y, FONDO, 0.5, 0.62, 0.34, '#e4e2ea');
      if (i % 2) pantalla(taller, x, tarima.y + 0.62, FONDO, 0.5);
      else {
        caja(taller, x, tarima.y + 0.62, FONDO, 0.3, 0.05, 0.2, '#1f2224');
        for (const lado of [-0.11, 0.11]) caja(taller, x + lado, tarima.y + 0.67, FONDO - 0.08, 0.02, 0.24, 0.02, '#1f2224');
      }
    });
  },
  avisos(taller, tarima) {
    // las fotos de las casas en alquiler, colgadas en hileras
    for (const alto of [0.35, 0.95])
      reparte(tarima, 1.6, x => taller.letras('afiches', x, tarima.y + alto, -0.14, 0.46, '#ffffff', { w: 1.45 }));
  },
  escritorio(taller, tarima) {
    reparte(tarima, 1.7, x => {
      caja(taller, x, tarima.y + 0.42, FONDO - 0.05, 1.2, 0.05, 0.42, '#8a6242', 'madera');
      for (const lado of [-0.54, 0.54]) caja(taller, x + lado, tarima.y, FONDO - 0.05, 0.06, 0.42, 0.38, '#6e4d33', 'madera');
      for (let i = 0; i < 6; i++) caja(taller, x - 0.45 + i * 0.075, tarima.y + 0.47, FONDO - 0.1, 0.06, 0.29, 0.22, VIVOS[(i * 5) % 6]);
      taller.mata(x + 0.35, tarima.y + 0.5, FONDO, 0.16, 0.38, '#5c7a42', 6);
    });
  },
  repuestos(taller, tarima) {
    reparte(tarima, 0.72, (x, i) => {
      if (i % 2) caja(taller, x, tarima.y, FONDO, 0.42, 0.3, 0.32, CARTONES[i % 3]);
      else
        taller.en(x, tarima.y + 0.3, FONDO, 0, () =>
          taller.tubo(
            'liso',
            Array.from({ length: 13 }, (_, j) => [coseno((j * PI) / 6) * 0.22, seno((j * PI) / 6) * 0.22, 0]),
            0.08,
            6,
            { col: '#26292b' }
          )
        );
    });
  }
};

// la vidriera entera, en el vano que le dejó la pared: tarima, luz, lo que se vende, marco y vidrio. El vano va sin marco y con HONDO_VIDRIERA de fondo
export function ponVidriera(taller, { x, y, w: ancho, h: alto }, vende, marco) {
  if (!taller.d) return;
  taller.caja('madera', x, y - 0.05, -HONDO_VIDRIERA / 2, ancho, 0.06, HONDO_VIDRIERA, { col: '#a98a62', sin: 'n' });
  taller.caja('lampara', x, y + alto - 0.06, -0.3, ancho * 0.86, 0.04, 0.1, { col: '#f6ead0', piso: 1 });
  MERCADERIA[vende](taller, { x, y: y + 0.01, w: ancho - 0.2, h: alto });
  const paños = max(2, round(ancho / 1.25)),
    travesaño = y + alto * 0.8;
  for (let i = 0; i <= paños; i++)
    taller.caja('metal', x - ancho / 2 + 0.03 + ((ancho - 0.06) * i) / paños, y, -0.06, 0.055, alto, 0.07, { col: marco, sin: 'nt' });
  for (const altura of [y, travesaño, y + alto - 0.06])
    taller.caja('metal', x, altura, -0.06, ancho, 0.06, 0.075, { col: marco, sin: 'neo', piso: 1 });
  taller.poli(
    'luna',
    [
      [x - ancho / 2, y, -0.05],
      [x + ancho / 2, y, -0.05],
      [x + ancho / 2, y + alto, -0.05],
      [x - ancho / 2, y + alto, -0.05]
    ],
    { col: '#ffffff' }
  );
}
