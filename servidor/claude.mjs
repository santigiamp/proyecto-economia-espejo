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
  const m = MODELOS.find(x => x.id === id),
    p = !m ? CARO : m.largo && lee > 100000 ? m.largo : m.p;
  return (lee * p[0] + esc * p[1]) / 1e6;
}
const leyo = u => (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
function cuenta(r) {
  // si un modelo no quiso contestar y siguió otro, cada intento se cobra a su precio
  const l = r.usage.iterations && r.usage.iterations.length ? r.usage.iterations : [r.usage],
    t = { usd: 0, lee: 0, esc: 0 };
  for (const u of l) {
    t.usd += cuesta(u.model || r.model, leyo(u), u.output_tokens || 0);
    t.lee += leyo(u);
    t.esc += u.output_tokens || 0;
  }
  return t;
}
function porque(e) {
  // qué pasó, en los códigos que entiende el juego
  if (e instanceof Anthropic.APIUserAbortError) return { code: 'cancelled' };
  if (e instanceof Anthropic.AuthenticationError) return { code: 'clave_mala' };
  if (e instanceof Anthropic.PaymentRequiredError) return { code: 'sin_saldo' };
  if (e instanceof Anthropic.RateLimitError) return { code: e.errorCode === 'enforced_spend_limit_reached' ? 'sin_saldo' : 'muchas' };
  if (e instanceof Anthropic.APIConnectionError) return { code: 'sin_red' };
  if (e instanceof Anthropic.APIError)
    return e.type === 'overloaded_error'
      ? { code: 'ocupado' }
      : { code: 'api', detalle: (e.error && e.error.error && e.error.error.message) || e.type || String(e.status || '') };
  if (e instanceof Anthropic.AnthropicError) return { code: 'sin_clave' }; // sin credencial, el paquete avisa antes de mandar nada
  return null;
}

export default function claude(env) {
  let cli = null;
  const c = () =>
    (cli ||= new Anthropic({
      maxRetries: 4,
      ...(env.ANTHROPIC_API_KEY ? { apiKey: env.ANTHROPIC_API_KEY } : {}),
      ...(env.ANTHROPIC_BASE_URL ? { baseURL: env.ANTHROPIC_BASE_URL } : {})
    }));
  return {
    id: 'claude',
    nombre: 'Claude',
    modelos: MODELOS,
    liviano: 'haiku',
    cuesta: (k, lee, esc) => cuesta(MODELOS.find(m => m.k === k).id, lee, esc),
    async prueba() {
      try {
        await c().models.list({ limit: 1 }, { timeout: 15000, maxRetries: 1 });
      } catch (e) {
        cli = null;
        throw porque(e) || e;
      }
    }, // pedir la lista de modelos es gratis y dice si la credencial sirve
    async pide({ k, t, liviano, corta }) {
      const m = MODELOS.find(x => x.k === k);
      let s = null,
        escrito = 0;
      try {
        s = c().beta.messages.stream({
          model: m.id,
          max_tokens: SALIDA,
          messages: [{ role: 'user', content: t }],
          output_config: { effort: liviano ? 'low' : 'medium' },
          ...(k === 'haiku' ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) // si el modelo se niega, la API prueba con otro en el mismo pedido
        });
        s.on('text', x => {
          escrito += x.length;
        });
        corta(() => s.abort());
        const r = await s.finalMessage();
        return {
          txt: r.content
            .filter(b => b.type === 'text')
            .map(b => b.text)
            .join(''),
          negada: r.stop_reason === 'refusal',
          ...cuenta(r)
        };
      } catch (e) {
        const z = porque(e);
        if (!z) throw e;
        if (z.code === 'clave_mala' || z.code === 'sin_clave') cli = null;
        const q = s && s.currentMessage;
        if (q || z.code === 'cancelled') {
          const lee = q ? leyo(q.usage) : Math.ceil(t.length / 3),
            esc = Math.max(q ? q.usage.output_tokens : 0, Math.ceil(escrito / 3));
          z.gasto = { usd: cuesta(m.id, lee, esc), lee, esc };
        } // lo que ya se había empezado se cobra igual: se anota estimado
        throw z;
      }
    }
  };
}
