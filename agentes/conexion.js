/* Economía Espejo · Con qué se conectan los agentes. En la computadora de quien juega, con el servidor local (servidor/servidor.mjs), que habla con el proveedor que cada uno elija. Si la página que lo muestra ya trae su propia IA, con esa. En los textos no se nombra ninguna marca: los detalles de cada proveedor están en docs/CONECTAR.md. */
'use strict';
const CX = { e: null, va: null, mal: '' }; // e: lo que dice el servidor local (credencial, modelo, gasto y tope)
const enLocal = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname),
  uss = x => 'US$ ' + nf(x, x && x < 0.1 ? 3 : 2);
const pideCX = async (ruta, d, signal) => {
  const r = await fetch(
    ruta,
    d ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d), signal } : { signal }
  );
  return JSON.parse(await r.text());
};
function miraCX() {
  // pregunta una vez y se queda con la respuesta; si el servidor es otro, no hay conexión
  if (!enLocal()) return Promise.resolve(null);
  return (CX.va =
    CX.va ||
    pideCX('ia/estado')
      .then(
        e => {
          CX.e = e && e.local ? e : null;
        },
        () => {
          CX.e = null;
        }
      )
      .then(() => {
        CX.va = null;
        return CX.e;
      }));
}
const porLocal = {
  async json(t, o) {
    let z;
    try {
      z = await pideCX('ia/pide', { t, tier: o.modelTier }, o.signal);
    } catch (e) {
      throw { code: o.signal && o.signal.aborted ? 'cancelled' : 'sin_servidor' };
    }
    if (CX.e && z.usd !== undefined) Object.assign(CX.e, { usd: z.usd, tope: z.tope, n: z.n });
    if (z.code) {
      if (z.code === 'api') FALLA.api = `El proveedor no pudo contestar. Dijo: «${esc(z.detalle || '')}»`;
      if (z.code === 'clave_mala' || z.code === 'sin_clave') CX.e.clave = z.code;
      throw { code: z.code };
    }
    return z.r;
  }
};
async function conLocal() {
  const e = CX.e && CX.e.clave === 'ok' ? CX.e : await miraCX();
  if (!e) return null;
  if (e.clave !== 'ok') throw { code: e.clave };
  return porLocal;
}
const CORTAN = [
  'rate_limited',
  'cancelled',
  'not_granted',
  'sampling_disabled',
  'session_expired',
  'sin',
  'sin_clave',
  'clave_mala',
  'sin_saldo',
  'muchas',
  'tope',
  'sin_servidor',
  'sin_red',
  'sin_precio',
  'sin_https',
  'modelo_cerrado',
  'api'
]; // con esto no tiene sentido seguir preguntando
const gratisCX = () => CX.e.modelos.every(m => m.p && !m.p[0] && !m.p[1]),
  precioCX = x => nf(x, x % 1 ? 2 : 0);
const conQue = () =>
  CX.e
    ? CX.e.clave === 'ok'
      ? gratisCX()
        ? 'Contesta el modelo de tu computadora: no se paga.'
        : `Las consultas se pagan con tu cuenta de IA: van ${uss(CX.e.usd)} de un tope de ${uss(CX.e.tope)}.`
      : 'Falta conectar una IA: está en el menú, en «Conexión con la IA».'
    : enLocal()
      ? 'Necesita una IA: está en el menú, en «Conexión con la IA».'
      : 'Usa tu cuenta de IA: la primera vez te pide permiso.';
