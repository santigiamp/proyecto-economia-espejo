/* Economía Espejo · Proveedor: cualquier otro que entienda el formato de chat que comparten casi todos (POST …/chat/completions).
   Sirve para servicios de internet y para modelos que corren en la propia computadora (Ollama, LM Studio). Se configura en el .env: IA_URL, IA_CLAVE, IA_MODELO, IA_MODELO_LIVIANO, IA_PRECIO e IA_PRECIO_LIVIANO. */
import http from 'node:http';
import https from 'node:https';

const espera = ms => new Promise(r => setTimeout(r, ms)),
  DE_ACA = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;
const precio = t => {
  const l = String(t || '')
    .split(/[;,\s]+/)
    .filter(Boolean)
    .map(Number);
  return l.length === 2 && l.every(x => x >= 0) ? l : null;
}; // «2.5, 10»: dólares por millón de tokens, lo que lee y lo que escribe
const codigo = n =>
  n === 401 || n === 403 ? 'clave_mala' : n === 402 ? 'sin_saldo' : n === 429 ? 'muchas' : n === 503 || n === 529 ? 'ocupado' : 'api';

export default function otro(env) {
  let base = null;
  try {
    base = new URL(String(env.IA_URL || '').replace(/\/*$/, '/'));
    if (!/^https?:$/.test(base.protocol)) base = null;
  } catch {
    base = null;
  }
  const aca = !!base && DE_ACA.test(base.hostname),
    gratis = aca ? [0, 0] : null,
    id = env.IA_MODELO || '',
    chico = env.IA_MODELO_LIVIANO || '';
  const modelos = [
    { k: 'comun', id, n: id, p: precio(env.IA_PRECIO) || gratis },
    ...(chico && chico !== id ? [{ k: 'liviano', id: chico, n: chico, p: precio(env.IA_PRECIO_LIVIANO) || gratis }] : [])
  ];
  const listo = () => {
    if (!base || !id) throw { code: 'sin_clave' };
    if (base.protocol === 'http:' && !aca && env.IA_CLAVE) throw { code: 'sin_https' };
    if (modelos.some(m => !m.p)) throw { code: 'sin_precio' };
  }; // una clave no viaja sin cifrar, y sin precio el tope no puede frenar nada
  const manda = (metodo, ruta, d, corta, plazo) =>
    new Promise((si, no) => {
      // sin límite de tiempo: un modelo en casa puede tardar varios minutos
      const b = d ? JSON.stringify(d) : null,
        u = new URL(ruta, base),
        q = (u.protocol === 'https:' ? https : http).request(
          u,
          {
            method: metodo,
            headers: {
              accept: 'application/json',
              ...(b ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) } : {}),
              ...(env.IA_CLAVE ? { authorization: 'Bearer ' + env.IA_CLAVE } : {})
            }
          },
          r => {
            const l = [];
            r.on('data', x => l.push(x));
            r.on('error', no);
            r.on('end', () => {
              let j = null;
              try {
                j = JSON.parse(Buffer.concat(l).toString('utf8'));
              } catch {
                /* no mandó datos */
              }
              si({ n: r.statusCode, j, en: +r.headers['retry-after'] });
            });
          }
        );
      q.on('error', no);
      if (plazo) q.setTimeout(plazo, () => q.destroy(new Error('tardó')));
      if (corta) corta(() => q.destroy(new Error('frenada')));
      q.end(b || undefined);
    });
  const dice = j => {
    const e = [].concat(j || [])[0];
    return String((e && e.error && (e.error.message || e.error)) || (e && e.message) || '').slice(0, 300);
  };
  return {
    id: 'otro',
    nombre: base ? base.host : '',
    modelos,
    liviano: modelos.at(-1).k,
    cuesta: (k, lee, esc) => {
      const p = modelos.find(m => m.k === k).p || [0, 0];
      return (lee * p[0] + esc * p[1]) / 1e6;
    },
    async prueba() {
      listo();
      let r;
      try {
        r = await manda('GET', 'models', null, null, 15000);
      } catch {
        throw { code: aca ? 'modelo_cerrado' : 'sin_red' };
      }
      if (r.n === 401 || r.n === 403) throw { code: 'clave_mala' };
    }, // hay quien no publica la lista: alcanza con que conteste
    async pide({ k, t, corta }) {
      listo();
      const m = modelos.find(x => x.k === k);
      let frenada = false,
        mata = null;
      corta(() => {
        frenada = true;
        if (mata) mata();
      });
      for (let i = 0; ; i++) {
        let r;
        const tira = z => {
          throw frenada
            ? { code: 'cancelled', gasto: { lee: Math.ceil(t.length / 3), esc: 0, usd: this.cuesta(k, Math.ceil(t.length / 3), 0) } }
            : z;
        };
        if (frenada) tira();
        try {
          r = await manda('POST', 'chat/completions', { model: m.id, messages: [{ role: 'user', content: t }] }, f => {
            mata = f;
          });
        } catch {
          tira({ code: aca ? 'modelo_cerrado' : 'sin_red' });
        }
        if (r.n !== 200) {
          if (i < 4 && (r.n === 429 || r.n >= 500)) {
            await espera(Math.min(60, r.en > 0 ? r.en : 2 ** i) * 1000);
            continue;
          }
          tira({ code: codigo(r.n), detalle: dice(r.j) || `error ${r.n}` });
        }
        const c = r.j && r.j.choices && r.j.choices[0],
          x = c && c.message && c.message.content,
          txt = (Array.isArray(x) ? x.map(b => b.text || '').join('') : String(x || '')).replace(/<think>[\s\S]*?<\/think>/g, ''),
          u = (r.j && r.j.usage) || {}; // algunos modelos cuentan lo que piensan: no es la respuesta
        const lee = u.prompt_tokens ?? Math.ceil(t.length / 3),
          esc = u.completion_tokens ?? Math.ceil(txt.length / 3);
        return { txt, negada: !!c && c.finish_reason === 'content_filter', usd: this.cuesta(k, lee, esc), lee, esc };
      }
    }
  };
}
