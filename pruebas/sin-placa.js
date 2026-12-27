/* Economía Espejo · pruebas: cómo se abre Chrome, con placa de video o sin ella.
   Con SIN_PLACA=1 dibuja el procesador (SwiftShader), a mitad de definición, sin sombras ni efectos finales. Así alcanza para ver
   si cada cosa está en su lugar, pero no sirve para juzgar la luz, los colores finos ni la velocidad: eso se mira en una máquina con placa. */
'use strict';
const SIN_PLACA = process.env.SIN_PLACA === '1';
const PACIENCIA = SIN_PLACA ? 4 : 1; // por cuánto se multiplican los topes de tiempo
const DEFINICION = SIN_PLACA ? 0.5 : 1;

function graficosDeChrome() {
  if (SIN_PLACA) return ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  return process.platform === 'linux' ? ['--use-angle=vulkan', '--enable-features=Vulkan'] : [];
}

function opcionesDeChrome(perfil) {
  const esAdministrador = process.getuid && process.getuid() === 0; // como administrador, Chrome no abre con su encierro puesto
  return [
    '--headless=new',
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    ...graficosDeChrome(),
    ...(esAdministrador ? ['--no-sandbox'] : []),
    '--remote-debugging-port=0',
    '--user-data-dir=' + perfil,
    '--no-first-run',
    '--hide-scrollbars',
    'about:blank'
  ];
}

const medidaDePantalla = (width, height) => ({ width, height, deviceScaleFactor: DEFINICION, mobile: false });

// Corre dentro de la página: apenas abre el 3D, cambia el dibujo con todos sus pases por uno directo
const ACES = 4; // el número de THREE.ACESFilmicToneMapping
const DIBUJO_DIRECTO = `{
  const mira = setInterval(() => {
    if (!(window.Pueblo && Pueblo.vista3)) return;
    clearInterval(mira);
    const { ren, esc, X: efectos } = Pueblo.vista3._g;
    Pueblo.vista3.calidad(0);
    ren.shadowMap.enabled = false;
    esc.traverse(objeto => { if (objeto.isLight) objeto.castShadow = false; });
    ren.toneMapping = ${ACES};
    efectos.dibuja = (escena, camara) => {
      ren.toneMappingExposure = efectos.F.expo.value;
      ren.setRenderTarget(null);
      ren.render(escena, camara);
    };
  }, 20);
}`;
const ANTES_SIN_PLACA = SIN_PLACA ? DIBUJO_DIRECTO : '';

module.exports = { SIN_PLACA, PACIENCIA, opcionesDeChrome, medidaDePantalla, ANTES_SIN_PLACA };
