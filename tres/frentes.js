/* Economía Espejo en 3D · La vereda que sigue hasta la puerta de los comercios: la usan el suelo, el pasto y quien camina por ahí. */
const DAN_A_LA_VEREDA = ['local', 'super', 'inmo', 'tele', 'farm', 'bolsa', 'banco', 'clin', 'bar', 'tecno', 'hosp', 'dist'],
  MEDIA_CALLE = 0.5, // en casillas: ahí termina la vereda de todas las calles
  DE_MAS = 0.21; // lo que sigue a cada lado, para que dos comercios vecinos queden unidos
export const ALTO_EN_LA_PUERTA = 0.03;

// hacia dónde mira y a qué calle da. Los lugares puestos a mano no lo dicen: se saca de por dónde se entra, de la puerta a la calle
function calleDelFrente({ q: mira, road: calle, acc: entrada }) {
  if (mira !== undefined) return { mira, calle };
  const [puertaX, puertaY] = entrada[0],
    [calleX, calleY] = entrada[entrada.length - 1];
  if (Math.abs(calleY - puertaY) > Math.abs(calleX - puertaX)) return { mira: calleY > puertaY ? 0 : 2, calle: calleY };
  return { mira: calleX > puertaX ? 3 : 1, calle: calleX };
}
// el ancho del frente, con la puerta adentro aunque esté en un costado
const anchoDelFrente = (desde, hasta, puerta) => [Math.min(desde - DE_MAS, puerta - DE_MAS), Math.max(hasta + DE_MAS, puerta + DE_MAS)];

// [desde x, desde y, hasta x, hasta y] en casillas y hacia dónde mira: 0 al sur, 1 al oeste, 2 al norte, 3 al este
export function frentesDeComercios(datos) {
  const frentes = [];
  for (const id in datos.PLACES) {
    const { t: tipo, acc: entrada } = datos.PLACES[id];
    if (!DAN_A_LA_VEREDA.includes(tipo) || !entrada || datos.away(id) || datos.campo(id)) continue;
    const { mira, calle } = calleDelFrente(datos.PLACES[id]),
      [puertaX, puertaY] = entrada[0],
      pared = datos.caj(datos.PLACES[id]), // [oeste, norte, este, sur]
      [oeste, este] = anchoDelFrente(pared[0], pared[2], puertaX),
      [norte, sur] = anchoDelFrente(pared[1], pared[3], puertaY);
    // si la puerta está en un costado, el piso sigue hasta ella
    if (mira === 0) frentes.push([oeste, Math.min(pared[3], puertaY - DE_MAS), este, calle - MEDIA_CALLE, mira]);
    if (mira === 1) frentes.push([calle + MEDIA_CALLE, norte, Math.max(pared[0], puertaX + DE_MAS), sur, mira]);
    if (mira === 2) frentes.push([oeste, calle + MEDIA_CALLE, este, Math.max(pared[1], puertaY + DE_MAS), mira]);
    if (mira === 3) frentes.push([Math.min(pared[2], puertaX - DE_MAS), norte, calle - MEDIA_CALLE, sur, mira]);
  }
  return frentes;
}

// cuánto se avanzó de la vereda a la puerta en ese punto, de 0 a 1; null si no cae en ningún frente
export function avanceHaciaLaPuerta(frentes, x, y) {
  const avances = frentes
    .filter(([oeste, norte, este, sur]) => x >= oeste && x <= este && y >= norte && y <= sur)
    .map(frente => avanceEnFrente(frente, x, y));
  // donde se cruzan dos rampas se pisa la más alta, que es la que se ve
  return avances.length ? Math.min(...avances) : null;
}
function avanceEnFrente([oeste, norte, este, sur, mira], x, y) {
  if (mira === 0) return (sur - y) / (sur - norte);
  if (mira === 1) return (x - oeste) / (este - oeste);
  if (mira === 2) return (y - norte) / (sur - norte);
  return (este - x) / (este - oeste);
}
