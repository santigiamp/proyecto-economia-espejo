/* Economía Espejo · Proveedor: Claude, con el paquete oficial de Anthropic. La credencial sale de la clave del .env, de ANTHROPIC_API_KEY o de `ant auth login`. */
import Anthropic from '@anthropic-ai/sdk';

// dólares por millón de tokens: [lo que lee, lo que escribe]. Fuente: platform.claude.com/docs/en/about-claude/pricing, 25 de diciembre de 2026
const MODELOS = [
  { k: 'opus', id: 'claude-opus-5-6', n: 'Opus 5.6', p: [4, 20] },
  { k: 'sonnet', id: 'claude-sonnet-5-6', n: 'Sonnet 5.6', p: [2, 10] },
  { k: 'haiku', id: 'claude-haiku-5-5', n: 'Haiku 5.5', p: [0.1, 0.5], largo: [0.5, 2.5] } // con más de 100.000 tokens de entrada cuesta más
];
const CARO = [5, 25],
  SALIDA = 32000; // si contesta un modelo que no está en la lista (el reemplazo que elige la API), se cuenta al precio de los Opus anteriores

function cuesta(id, lee, esc) {
  const modelo = MODELOS.find(x => x.id === id),
    precio = !modelo ? CARO : modelo.largo && lee > 100000 ? modelo.largo : modelo.p;
  return (lee * precio[0] + esc * precio[1]) / 1e6;
}
const leyo = uso => (uso.input_tokens || 0) + (uso.cache_creation_input_tokens || 0) + (uso.cache_read_input_tokens || 0);
function cuenta(respuesta) {
  // si un modelo no quiso contestar y siguió otro, cada intento se cobra a su precio
  const intentos = respuesta.usage.iterations && respuesta.usage.iterations.length ? respuesta.usage.iterations : [respuesta.usage],
    total = { usd: 0, lee: 0, esc: 0 };
  for (const uso of intentos) {
    total.usd += cuesta(uso.model || respuesta.model, leyo(uso), uso.output_tokens || 0);
    total.lee += leyo(uso);
    total.esc += uso.output_tokens || 0;
  }
  return total;
}
function porque(error) {
  // qué pasó, en los códigos que entiende el juego
  if (error instanceof Anthropic.APIUserAbortError) return { code: 'cancelled' };
  if (error instanceof Anthropic.AuthenticationError) return { code: 'clave_mala' };
  if (error instanceof Anthropic.PaymentRequiredError) return { code: 'sin_saldo' };
  if (error instanceof Anthropic.RateLimitError)
    return { code: error.errorCode === 'enforced_spend_limit_reached' ? 'sin_saldo' : 'muchas' };
  if (error instanceof Anthropic.APIConnectionError) return { code: 'sin_red' };
  if (error instanceof Anthropic.APIError)
    return error.type === 'overloaded_error'
      ? { code: 'ocupado' }
      : {
          code: 'api',
          detalle: (error.error && error.error.error && error.error.error.message) || error.type || String(error.status || '')
        };
  if (error instanceof Anthropic.AnthropicError) return { code: 'sin_clave' }; // sin credencial, el paquete avisa antes de mandar nada
  return null;
}

export default function claude(env) {
  let abierto = null;
  const cliente = () =>
    (abierto ||= new Anthropic({
      maxRetries: 4,
      ...(env.ANTHROPIC_API_KEY ? { apiKey: env.ANTHROPIC_API_KEY } : {}),
      ...(env.ANTHROPIC_BASE_URL ? { baseURL: env.ANTHROPIC_BASE_URL } : {})
    }));
  return {
    id: 'claude',
    nombre: 'Claude',
    modelos: MODELOS,
    liviano: 'haiku',
    cuesta: (clave, lee, esc) => cuesta(MODELOS.find(m => m.k === clave).id, lee, esc),
    async prueba() {
      try {
        await cliente().models.list({ limit: 1 }, { timeout: 15000, maxRetries: 1 });
      } catch (error) {
        abierto = null;
        throw porque(error) || error;
      }
    }, // pedir la lista de modelos es gratis y dice si la credencial sirve
    async pide({ k: clave, t: texto, liviano, corta }) {
      const modelo = MODELOS.find(x => x.k === clave);
      let flujo = null,
        escrito = 0;
      try {
        flujo = cliente().beta.messages.stream({
          model: modelo.id,
          max_tokens: SALIDA,
          messages: [{ role: 'user', content: texto }],
          output_config: { effort: liviano ? 'low' : 'medium' },
          ...(clave === 'haiku' ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) // si el modelo se niega, la API prueba con otro en el mismo pedido
        });
        flujo.on('text', x => {
          escrito += x.length;
        });
        corta(() => flujo.abort());
        const mensaje = await flujo.finalMessage();
        return {
          txt: mensaje.content
            .filter(b => b.type === 'text')
            .map(b => b.text)
            .join(''),
          negada: mensaje.stop_reason === 'refusal',
          ...cuenta(mensaje)
        };
      } catch (error) {
        const motivo = porque(error);
        if (!motivo) throw error;
        if (motivo.code === 'clave_mala' || motivo.code === 'sin_clave') abierto = null;
        const empezado = flujo && flujo.currentMessage;
        if (empezado || motivo.code === 'cancelled') {
          const lee = empezado ? leyo(empezado.usage) : Math.ceil(texto.length / 3),
            esc = Math.max(empezado ? empezado.usage.output_tokens : 0, Math.ceil(escrito / 3));
          motivo.gasto = { usd: cuesta(modelo.id, lee, esc), lee, esc };
        } // lo que ya se había empezado se cobra igual: se anota estimado
        throw motivo;
      }
    }
  };
}
