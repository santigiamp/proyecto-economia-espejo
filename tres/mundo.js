/* Economía Espejo en 3D · El pueblo entero. No decide nada: en cada cuadro lee de `Pueblo` quién va adónde y lo dibuja.
   Partes: suelo.js, verde.js, cielo.js, efectos.js, adornos.js, edificios.js y materiales.js, gente.js, vehiculos.js. */
import * as T from 'three';
import { METROS, Malla, acota, lin, mezcla, suave } from './util.js';
import { suelo, texturas, AGUA } from './suelo.js';
import { verde } from './verde.js';
import { cielo } from './cielo.js';
import { efectos } from './efectos.js';
import { casas } from './casas.js';
import { andantes } from './andantes.js';
import { lazos } from './lazos.js';
import { luces as faroles } from './luces.js';
import { adornos } from './adornos.js';
import { adentro } from './adentro.js';

// sombra con borde suave y ocho muestras: el filtro que trae la biblioteca usa más del doble
{
  const c = T.ShaderChunk.shadowmap_pars_fragment,
    a = c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),
    b = c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a > 0 && b > a)
    T.ShaderChunk.shadowmap_pars_fragment =
      c.slice(0, a) +
      `#if defined( SHADOWMAP_TYPE_PCF )
  vec2 tx=vec2(1.)/shadowMapSize*shadowRadius;float ru=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;shadow=0.;
#ifdef HOJA
const int NM=3;
#else
const int NM=8;
#endif
for(int i=0;i<NM;i++){float g=ru+float(i)*2.39996,q=sqrt((float(i)+.5)/float(NM));shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(g),sin(g))*q*tx,shadowCoord.z);}shadow/=float(NM);
` +
      c.slice(b);
}
export async function abre(cv, sobre, Pb, op = {}) {
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false });
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = T.PCFShadowMap;
  ren.shadowMap.autoUpdate = false;
  ren.toneMapping = T.NoToneMapping;
  ren.info.autoReset = false;
  const esc = new T.Scene(),
    cam = new T.PerspectiveCamera(40, 1, 0.4, 2600),
    quieto = matchMedia('(prefers-reduced-motion: reduce)').matches,
    avisa = Pb.avisos3;
  let D = Pb.datos3();
  const aire = () => new Promise(r => setTimeout(r, 30)),
    dice3 = op.va || (() => {}),
    tx = texturas();
  dice3(0.15, 'Haciendo el terreno');
  await aire();
  const S = suelo(D, tx);
  esc.add(S.grupo);
  dice3(0.25, 'Plantando los árboles');
  await aire();
  const V = verde(D, S);
  esc.add(V.grupo);
  await aire();
  const C = cielo(ren, esc),
    X = efectos(ren);
  X.F.tN.value = S.texturas.olas;
  X.F.tM.value = S.texturas.manchas;
  X.F.agua.value = AGUA;
  await aire(); // de a partes, para que el juego no se congele mientras carga
  dice3(0.35, 'Levantando las casas');
  const K = await casas(ren, esc, D, S);
  dice3(0.55, 'Llega la gente');
  await aire();
  const G = await andantes(ren, esc, D, S);
  dice3(0.7, 'Amueblando las casas');
  const Z = lazos(esc, D, S, sobre),
    Y = faroles(esc, D, S, X.F),
    A = adornos(esc, D, S, V);
  let DE = null,
    esAd = false;
  await aire();
  try {
    DE = await adentro(ren, X, G.G, C, sobre, aire, G.V);
  } catch (e) {
    console.warn('adentro', e);
  }

  // ───── calidad ─────
  let esca = 1,
    nivel = 2,
    fijo = false,
    tope = 1.5,
    cw = 0,
    ch = 0,
    nc = 0;
  const cadaSombra = [4, 3, 3, 1]; // nivel 3 es «cine»: se dibuja más grande de lo que se ve y con todo al máximo. No se elige solo: es para grabar o para una placa potente
  const mide = () => {
    const r = cv.parentElement.getBoundingClientRect();
    cw = r.width;
    ch = r.height;
    if (!cw || !ch) return;
    const p = Math.min(devicePixelRatio || 1, tope);
    ren.setPixelRatio(p);
    ren.setSize(cw, ch, false);
    X.tam(Math.round(cw * p * esca), Math.round(ch * p * esca));
    sobre.width = Math.round(cw * p);
    sobre.height = Math.round(ch * p);
    Z.escala = p;
    cam.aspect = cw / ch;
    cam.fov = cw < ch ? 52 : 40;
    cam.updateProjectionMatrix();
    if (DE) DE.mide(cw, ch);
  };
  const calidad = n => {
    nivel = n;
    if (DE) DE.calidad(n);
    X.E.ao = n > 0;
    X.F.ssr.value = n > 0 ? 1 : 0;
    tope = [1, 1, 1.5, 2][n];
    X.fino(n > 2);
    esca = n > 2 ? 1.5 : Math.min(esca, 1);
    C.sol.shadow.radius = n > 2 ? 1.7 : 2.2;
    V.calidad(Math.min(n, 2));
    const m = n ? 4096 : 2048;
    if (C.sol.shadow.mapSize.x !== m) {
      C.sol.shadow.mapSize.set(m, m);
      if (C.sol.shadow.map) {
        C.sol.shadow.map.dispose();
        C.sol.shadow.map = null;
      }
    }
    if (cw) mide();
  };
  const ver = new ResizeObserver(mide);
  ver.observe(cv.parentElement);
  calidad(2);

  // ───── cámara: de lejos se gira alrededor de lo que se mira; a la altura de la gente, se mira alrededor ─────
  const plaza = S.m3(10.4, 8.4),
    ob = { x: plaza[0], y: 3, z: plaza[2], r: 165, a: 0.42, e: 0.5 },
    cu = { ...ob, r: 260, e: 0.8 },
    LIM = [-420, 590, -250, 260],
    ojo = o => [o.x + Math.sin(o.a) * Math.cos(o.e) * o.r, o.y + Math.sin(o.e) * o.r, o.z + Math.cos(o.a) * Math.cos(o.e) * o.r];
  if (op.cam && op.cam.r) {
    Object.assign(ob, op.cam);
    Object.assign(cu, op.cam);
  }
  const INI = { x: 21, z: 4, y: 5, r: 86, a: 1.42, e: 0.22 }; // al empezar de cero: la iglesia de frente y, adelante, la plaza
  const choca = p => K.choca(p),
    pie = () => ojo(ob)[1] < 6 && ob.r < 16;
  let sg = null,
    sgA = 0,
    sgE = 0.36,
    sgT = 0,
    plan = [0, 0],
    tPlan = 0,
    viaje = null;
  const gira = (dx, dy) => {
    viaje = null;
    if (sg !== null) {
      sgT = 5;
      sgA -= dx * 0.0055;
      ob.a -= dx * 0.0055;
      sgE = acota(sgE + dy * 0.0045, 0.03, 1.4);
      ob.e = acota(ob.e + dy * 0.0045, 0.03, 1.4);
    } else if (pie()) {
      const o = ojo(ob),
        v = { ...ob };
      ob.a += dx * 0.0045;
      ob.e = acota(ob.e - dy * 0.0035, -0.9, 0.8);
      const c = Math.cos(ob.e) * ob.r;
      ob.x = o[0] - Math.sin(ob.a) * c;
      ob.z = o[2] - Math.cos(ob.a) * c;
      ob.y = o[1] - Math.sin(ob.e) * ob.r;
      for (const i in cu) cu[i] += ob[i] - v[i];
    } else {
      ob.a -= dx * 0.0055;
      ob.e = acota(ob.e + dy * 0.0045, 0.04, 1.45);
    }
  };
  const rayo = new T.Raycaster(),
    llano = new T.Plane(new T.Vector3(0, 1, 0), 0),
    hit = new T.Vector3(),
    nd = new T.Vector2(),
    tira = (x, y) => {
      nd.set((x / cw) * 2 - 1, 1 - (y / ch) * 2);
      rayo.setFromCamera(nd, cam);
      return rayo.ray;
    };
  const zoom = (k, px, py) => {
    viaje = null;
    if (sg !== null) {
      ob.r = acota(ob.r * k, 3, 90);
      return;
    }
    const v = { ...ob },
      n = acota(ob.r * k, 6, 520),
      q = n / ob.r;
    if (q < 1 && px !== undefined) {
      const ra = tira(px, py);
      llano.constant = -ob.y;
      if (ra.intersectPlane(llano, hit) && hit.distanceTo(cam.position) < ob.r * 4) {
        ob.x = acota(hit.x + (ob.x - hit.x) * q, LIM[0], LIM[1]);
        ob.z = acota(hit.z + (ob.z - hit.z) * q, LIM[2], LIM[3]);
      }
    }
    ob.r = n;
    if (q !== 1) ob.y += (1.6 + n * 0.012 - ob.y) * acota(Math.abs(1 - q) * 2.5, 0, 1);
    if (q < 1 && n < 60) ob.e += (0.09 - ob.e) * acota((1 - q) * 2.4 * (1 - n / 75), 0, 1);
    if (q > 1 && n > 9) ob.e = Math.max(ob.e, acota((n - 9) * 0.012, 0, 0.48));
    if (ojo(ob)[1] < 1.5) ob.y += 1.5 - ojo(ob)[1];
    if (choca(ojo(ob)) && !choca(ojo(v))) Object.assign(ob, v);
  };
  const mueve = (ad, la) => {
      viaje = null;
      const c = Math.cos(ob.a),
        s = Math.sin(ob.a),
        dx = la * c - ad * s,
        dz = -la * s - ad * c,
        ya = choca(ojo(ob));
      for (const [x, z] of [
        [dx, dz],
        [dx, 0],
        [0, dz]
      ]) {
        const v = { ...ob };
        ob.x = acota(ob.x + x, LIM[0], LIM[1]);
        ob.z = acota(ob.z + z, LIM[2], LIM[3]);
        if (ya || !choca(ojo(ob))) return;
        Object.assign(ob, v);
      }
    },
    corre = (dx, dy, p) => {
      /* arrastrar: el lugar que se agarró queda abajo del mouse */ if (sg !== null) {
        if (Math.hypot(dx, dy) < 3) return;
        suelta();
      }
      const k = Math.max(ob.r, 14) * 0.0014,
        piso = (x, y) => {
          const r = tira(x, y);
          llano.constant = 0;
          return r.direction.y < -0.12 && r.intersectPlane(llano, hit) ? [hit.x, hit.z] : null;
        },
        a = p && piso(p[0] - dx, p[1] - dy),
        b = a && piso(...p);
      if (!b || Math.hypot(a[0] - b[0], a[1] - b[1]) > Math.hypot(dx, dy) * k * 5) return mueve(dy * k, -dx * k);
      const x = a[0] - b[0],
        z = a[1] - b[1],
        c = Math.cos(ob.a),
        s = Math.sin(ob.a);
      mueve(-x * s - z * c, x * c - z * s);
      for (const i of ['x', 'z']) cu[i] = ob[i];
    };
  const suelta = () => {
      if (sg === null) return;
      sg = null;
      Pb.sigue = null;
    },
    tapa = (p, a, e, r) => {
      let n = 0;
      for (let i = 1; i <= 8; i++) {
        const f = (i / 8) * r,
          x = p.x + Math.sin(a) * Math.cos(e) * f,
          y = p.y + 1.4 + Math.sin(e) * f,
          z = p.z + Math.cos(a) * Math.cos(e) * f;
        if (choca([x, y, z])) n += 3;
        for (const o of cercaV)
          if ((o.x - x) ** 2 + (o.y + 5 * o.e - y) ** 2 + (o.z - z) ** 2 < 6.5 * o.e * o.e) {
            n += 1;
            break;
          }
      }
      return n;
    };
  let cercaV = [],
    lejosE = 0; // lejosE: viene de mirar de lejos, hay que acercarse
  const sigue = dt => {
    if (sg === null) return;
    const p = G.donde(sg) || K.donde(G.lugar(sg));
    if (!p) return;
    const af = p.rumbo !== undefined;
    if (af && (sgT -= dt) < 0 && !dedos.size) {
      const q = Math.min(1, dt * 0.8);
      sgA -= Math.atan2(Math.sin(sgA), Math.cos(sgA)) * q;
      sgE += (0.36 - sgE) * q;
    }
    ob.x = p.x;
    ob.z = p.z;
    ob.y = p.y + (af ? 1.4 : 3);
    if (af && (ob.r > 30 || lejosE)) {
      ob.r = p.auto ? 11 : 6.5;
      lejosE = 0;
    }
    const fin = af ? ob.r : Math.max(ob.r, 34);
    if ((tPlan -= dt) <= 0) {
      tPlan = 0.4;
      cercaV = V.lista.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < fin + 5);
      if (af) {
        let mejor = tapa(p, p.rumbo + Math.PI + sgA + plan[0], sgE + plan[1], fin) * 2 + Math.abs(plan[0]) * 1.8 + Math.abs(plan[1]) - 0.6;
        for (const a of [0, 0.4, -0.4, 0.8, -0.8])
          for (const e of [0, -0.2, 0.3, 0.6, 0.9]) {
            const v = tapa(p, p.rumbo + Math.PI + sgA + a, sgE + e, fin) * 2 + Math.abs(a) * 1.8 + Math.abs(e);
            if (v < mejor) {
              mejor = v;
              plan = [a, e];
            }
          }
      }
    }
    if (!af) {
      lejosE = 1;
      ob.e += (0.62 - ob.e) * Math.min(1, dt);
      ob.r += (fin - ob.r) * Math.min(1, dt);
      return;
    }
    let q = p.rumbo + Math.PI + sgA + plan[0] - ob.a;
    q = Math.atan2(Math.sin(q), Math.cos(q));
    ob.a += q * Math.min(1, dt * 1.4);
    ob.e += (acota(sgE + plan[1], 0.03, 1.4) - ob.e) * Math.min(1, dt * 1.7);
  };
  const va = (p, r, e) => {
      viaje = { x: p.x, z: p.z, y: Math.min(4, p.y || 1.6) + 1.4, r, e };
    },
    TEC = new Set(),
    camina = dt => {
      const ad = TEC.has('KeyW') - TEC.has('KeyS'),
        la = TEC.has('KeyD') - TEC.has('KeyA');
      if (!ad && !la) return;
      suelta();
      const h = ojo(ob)[1],
        v = (acota(2.6 + (h - 2) * 0.62, 2.6, 90) * (TEC.has('ShiftLeft') || TEC.has('ShiftRight') ? 2.5 : 1) * dt) / Math.hypot(ad, la);
      mueve(ad * v, la * v);
    };

  // ───── qué hay debajo del mouse ─────
  const VP = new T.Vector3(),
    enPant = (x, y, z) => {
      VP.set(x, y, z).project(cam);
      return VP.z > 1 ? null : [((VP.x + 1) / 2) * cw, ((1 - VP.y) / 2) * ch];
    };
  function quien(x, y) {
    let b = null,
      m = 1e9;
    avisa().toca(null);
    const ra = tira(x, y),
      techo = K.rayo(ra),
      lim = techo ? techo.d + 2 : 1e9;
    for (const o of G.tocables()) {
      const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
      if (d > lim || d > 420) continue;
      const q = enPant(o.x, o.y + o.alto * 0.5, o.z);
      if (!q) continue;
      const r = Math.max(9, (o.alto * 0.62 * ch) / 2 / Math.tan((cam.fov * Math.PI) / 360) / d),
        e = Math.hypot(q[0] - x, q[1] - y);
      if (e < r && e / r + d * 0.002 < m) {
        m = e / r + d * 0.002;
        b = o;
      }
    }
    if (b) {
      if (b.o) avisa().toca(b.o);
      return b.id;
    }
    if (techo) return techo.id;
    llano.constant = 0;
    if (!ra.intersectPlane(llano, hit) || hit.distanceTo(cam.position) > 1500) return null;
    const X0 = hit.x / METROS,
      Y0 = hit.z / METROS;
    return D.sueloDe(...D.plano(X0, Y0));
  }
  const dedos = new Map();
  let junto = 0,
    apr = null,
    sost = 0,
    ultimo = 0,
    toques = [];
  const at = e => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    },
    oye = (el, n, f0, o) => {
      const f = e => {
        if (esAd && el === cv) DE.ev(n, e, cv);
        else f0(e);
      };
      el.addEventListener(n, f, o);
      return () => el.removeEventListener(n, f, o);
    };
  const fuera = [
    oye(cv, 'pointerdown', e => {
      cv.focus({ preventScroll: true });
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      cv.setPointerCapture(e.pointerId);
      junto = 0;
      apr = dedos.size === 1 ? { x: e.clientX, y: e.clientY, b: e.button } : null;
      if (e.button === 1) e.preventDefault();
      clearTimeout(sost);
      if (e.pointerType !== 'mouse')
        sost = setTimeout(() => {
          if (apr) {
            apr = null;
            avisa().menu(quien(...at(e)), ...at(e));
          }
        }, 520);
    }),
    oye(cv, 'pointermove', e => {
      const p = dedos.get(e.pointerId);
      if (!p) {
        if (e.pointerType === 'mouse' && e.timeStamp - ultimo > 50) {
          ultimo = e.timeStamp;
          const [x, y] = at(e),
            id = quien(x, y);
          cv.style.cursor = id ? 'pointer' : 'grab';
          avisa().hover3(/^p\d/.test(id || '') ? null : id);
          avisa().hover(id, x, y, cw);
        }
        return;
      }
      if (apr) {
        if (Math.hypot(e.clientX - apr.x, e.clientY - apr.y) < 6) return;
        apr = null;
        clearTimeout(sost);
        avisa().hover3(null);
        avisa().hover(null, 0, 0, cw);
        cv.style.cursor = 'grabbing';
      }
      const dx = e.clientX - p[0],
        dy = e.clientY - p[1];
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 2) {
        const [a, b] = [...dedos.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (junto && d > 1) zoom(junto / d);
        junto = d;
        gira(dx / 2, dy / 2);
      } else if (e.buttons & 6 || e.shiftKey) gira(dx, dy);
      else corre(dx, dy, at(e));
    }),
    ...['pointerup', 'pointercancel'].map(n =>
      oye(cv, n, e => {
        clearTimeout(sost);
        if (n === 'pointerup' && apr) {
          const q = at(e);
          if (apr.b === 2) avisa().menu(quien(...q), ...q);
          else if (apr.b === 0) {
            const id = quien(...q);
            toques = [toques[1], { id, t: e.timeStamp }];
            avisa().pick(id, ...q);
          }
        }
        apr = null;
        dedos.delete(e.pointerId);
        junto = 0;
        cv.style.cursor = 'grab';
      })
    ),
    oye(cv, 'pointerleave', () => {
      avisa().toca(null);
      avisa().hover3(null);
      avisa().hover(null, 0, 0, cw);
    }),
    oye(cv, 'contextmenu', e => e.preventDefault()),
    oye(
      cv,
      'wheel',
      e => {
        e.preventDefault();
        zoom(Math.exp(acota(e.deltaMode ? e.deltaY * 32 : e.deltaY, -120, 120) * 0.0013), ...at(e));
      },
      { passive: false }
    ),
    oye(cv, 'dblclick', e => {
      const q = at(e),
        p = toques[0],
        id = p && e.timeStamp - p.t < 800 ? p.id : quien(...q);
      if (!avisa().doble(id)) zoom(0.55, ...q);
    }),
    oye(cv, 'keydown', e => {
      const k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
      if (k) gira(...k);
      else if (e.key === '+' || e.key === '=') zoom(0.85);
      else if (e.key === '-') zoom(1.18);
      else if (e.key === '0') yo.whole();
      else if (e.key === 'Escape') suelta();
      else return;
      e.preventDefault();
    }),
    oye(window, 'keydown', e => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        cv.hidden ||
        /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') ||
        (document.activeElement || {}).isContentEditable
      )
        return;
      if (/^(Key[WASD]|Shift(Left|Right))$/.test(e.code)) TEC.add(e.code);
    }),
    oye(window, 'keyup', e => TEC.delete(e.code)),
    oye(window, 'blur', () => TEC.clear())
  ];

  // ───── lo que cambia de a poco: mes, obras, barrio, luces ─────
  let firma = '',
    t = 0,
    tRev = 0,
    horaL = -9,
    gris = 0;
  const revisa = v => {
    const W = v.W,
      f = [
        D.solo,
        D.loteo(),
        D.month(),
        !!(W.shock && W.shock.sequia),
        D.LOTS.map((_, k) => D.lotUse(k)).join(),
        W.bar && [W.bar.k, !!W.bar.ob, W.bar.cal].join(),
        W.a.h47 && !!W.a.h47.sin,
        Object.keys(W.a).length,
        Object.keys(D.PLACES)
          .filter(id => W.a[id] && (W.a[id].obr || W.a[id].lot))
          .map(id => id + W.a[id].lot + !!W.a[id].obr)
          .join()
      ].join('|');
    if (f !== firma) {
      firma = f;
      S.solo(D.solo);
      V.solo(D.solo);
      A.solo(D.solo);
      S.pinta(W);
      V.mascara(W);
      V.campos(W);
    }
    K.revisa(W, D, C.noche);
    Y.cuadro(D, C.noche, K.puertas());
  };
  const cuadro = dt => {
    if (!cw || !ch) return mide();
    const v = Pb.vivos3(),
      W = v.W,
      h = v.hora;
    D = Pb.datos3();
    t += v.still ? 0 : dt;
    if (v.sky !== undefined) gris = v.sky;
    const llueve = v.cloud && v.cloud.lot === null && /lluv|torm|gran|inun/i.test(v.cloud.k) ? 1 : 0;
    gris += (llueve - gris) * Math.min(1, dt);
    if (Math.abs(h - horaL) > 0.02 || llueve || gris > 0.01) {
      horaL = h;
      C.pone(h, D.month(), gris);
      luces();
    }
    if ((tRev -= dt) <= 0) {
      tRev = K.falta() ? 0.12 : 0.6;
      revisa(v);
    }
    camina(dt);
    if (viaje) {
      const k = 1 - Math.exp(-dt * 3);
      for (const c of ['x', 'y', 'z', 'r', 'e']) ob[c] += (viaje[c] - ob[c]) * k;
      if (Math.abs(viaje.x - ob.x) + Math.abs(viaje.z - ob.z) + Math.abs(viaje.r - ob.r) < 0.5) viaje = null;
    }
    G.cuadro(dt, v, cam, C.noche, K.adentro);
    sigue(dt);
    const k = quieto ? 1 : 1 - Math.exp(-dt * 4.2),
      k1 = sg !== null ? 1 - Math.exp(-dt * 6) : k;
    for (const c in cu) cu[c] += (ob[c] - cu[c]) * (c === 'x' || c === 'y' || c === 'z' ? k1 : k);
    const ce = Math.cos(cu.e),
      r = cu.r;
    cam.position.set(cu.x + Math.sin(cu.a) * ce * r, Math.max(1.05, cu.y + Math.sin(cu.e) * r), cu.z + Math.cos(cu.a) * ce * r);
    const nr = acota(r * 0.02, 0.25, 3);
    if (Math.abs(cam.near - nr) > 0.02) {
      cam.near = nr;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(cu.x, cu.y, cu.z);
    cam.updateMatrixWorld();
    const ins = v.inset[0];
    if (ins !== Z.ins) {
      Z.ins = ins;
    }
    if (ins && cw > 760) cam.setViewOffset(cw, ch, ins / 2, 0, cw, ch);
    else if (cam.view) cam.clearViewOffset();
    S.agua.material.userData.u.t.value = t;
    C.U.t.value = t;
    V.cuadro(
      t,
      { x: cam.position.x, y: cam.position.y, z: cam.position.z, dx: -Math.sin(cu.a) * 24, dz: -Math.cos(cu.a) * 24 },
      [36, 50, 60, 95][nivel]
    );
    K.cuadro(dt, cam, t);
    A.cuadro(t, dt, D, C, ch * esca * Math.min(devicePixelRatio || 1, tope), cam, v.cloud);
    Z.cuadro(dt, v, cam, G, K, enPant, t, C);
    const s = C.sol.shadow.camera,
      R = acota(r * 0.78, 38, 185),
      q = ((R * 2) / C.sol.shadow.mapSize.x) * 8,
      fx = cu.x - Math.sin(cu.a) * R * 0.25,
      fz = cu.z - Math.cos(cu.a) * R * 0.25,
      x = Math.round(fx / q) * q,
      z = Math.round(fz / q) * q;
    if (nc++ % cadaSombra[nivel] === 0) {
      C.sol.target.position.set(x, 0, z);
      C.sol.position.copy(C.sol.target.position).addScaledVector(C.luz, 340);
      if (s.right !== R) {
        s.left = s.bottom = -R;
        s.right = s.top = R;
        s.near = 40;
        s.far = 700;
        s.updateProjectionMatrix();
      }
      ren.shadowMap.needsUpdate = true;
    }
    const F = X.F;
    {
      let n = 0;
      if (C.noche > 0.02) for (const [x, z, a] of G.faros(cu.x, cu.z)) if (n < 14) F.au.value[n++].set(x, z, a, 1);
      F.nA.value = n;
    }
    F.t.value = t;
    F.sol.value.copy(C.dir);
    F.nie.value.copy(C.niebla);
    F.oro.value = C.oro;
    F.noc.value = C.noche;
    F.lluvia.value = gris;
    F.dia.value = C.dia;
    F.nub.value = C.U.nub.value;
    F.ray.value = nivel > 1 ? (0.16 + 0.84 * C.oro) * C.dia * (1 - gris) * acota(C.dir.y * 12, 0, 1) : 0;
    ren.info.reset();
    X.dibuja(esc, cam);
    ritmo(dt);
  };
  function luces() {
    const n = C.noche;
    X.F.expo.value = mezcla(1.62, 2.3, n);
    X.brillo.strength = mezcla(0.16, 0.62, n);
    X.F.den.value = mezcla(0.00046, 0.0006, n) * (1 + C.oro * 0.45 + gris * 1.9);
    K.noche(n);
    V.ambiente
      .setRGB(mezcla(0.052, 0.5 + 0.22 * C.oro, C.dia), mezcla(0.07, 0.56, C.dia), mezcla(0.115, 0.6 - 0.1 * C.oro, C.dia))
      .multiplyScalar(1 - gris * 0.2);
  }
  let prom = 24,
    vistos = 0,
    antes = 0,
    holgura = 0,
    subio = -1e9,
    pide = 480;
  const ritmo = () => {
    const a = performance.now(),
      ms = a - antes;
    antes = a;
    if (fijo || ms > 250) return;
    prom += (ms - prom) * 0.05;
    if (++vistos < 60) return; // si no llega a treinta por segundo, primero baja de a poco la definición; si no alcanza, saca efectos. Cuando la máquina se desahoga, vuelve todo; si al volver se traba otra vez, espera más antes de probar de nuevo
    if (prom > 34) {
      holgura = 0;
      vistos = 0;
      if (nivel > 2) {
        vistos = -60;
        calidad(2);
      } else if (esca > 0.82) {
        esca = Math.max(0.8, esca - 0.1);
        mide();
      } else if (prom > 48 && nivel) {
        vistos = -60;
        if (a - subio < 3e4) pide = Math.min(pide * 3, 40000);
        calidad(nivel - 1);
      }
    } else if (prom < 25 && esca < 1 && ++holgura > 240) {
      holgura = 0;
      vistos = 0;
      esca = Math.min(1, esca + 0.1);
      mide();
    } else if (prom < 22 && esca >= 1 && nivel < 2 && ++holgura > pide) {
      holgura = 0;
      vistos = -60;
      subio = a;
      calidad(nivel + 1);
    }
  };

  // adentro de una casa se dibuja la casa y no el pueblo
  const entra = dt => {
    if (!DE || !cw || !ch) return;
    if (!esAd) {
      esAd = true;
      dedos.clear();
      apr = null;
      clearTimeout(sost);
    }
    const h = Pb.vivos3().hora;
    if (Math.abs(h - horaL) > 0.02) {
      horaL = h;
      C.pone(h, D.month(), gris);
    }
    if (DE.cuadro(dt, TEC, Math.min(devicePixelRatio || 1, tope))) ritmo(dt);
  };

  const yo = {
    adentro: entra,
    cuadro: dt => {
      if (esAd) {
        esAd = false;
        DE.vuelve(esc);
        horaL = -9;
      }
      cuadro(dt);
    },
    zoom: f => zoom(1 / f),
    inicio: ya => {
      suelta();
      const p = K.donde('igl');
      viaje = null;
      Object.assign(ob, INI, { x: p.x + INI.x, z: p.z + INI.z });
      if (ya) Object.assign(cu, ob);
      tRev = 0;
    },
    whole: () => {
      suelta();
      if (Pb.solo) return yo.inicio();
      const p = S.m3(10, 9);
      va({ x: p[0], z: p[2], y: 1 }, 330, 0.78);
    },
    sigue: id => {
      if (id === null || id === undefined) {
        sg = null;
        return;
      }
      if (sg === id) return;
      sg = id;
      sgA = 0;
      sgE = 0.36;
      plan = [0, 0];
      tPlan = 0;
      viaje = null;
      sgT = 0;
      lejosE = 1;
    },
    look: (id, cerca) => {
      if (sg !== null && id === 'p' + sg) return;
      suelta();
      let p = null,
        r = 42;
      if (/^p\d/.test(id)) {
        p = G.donde(+id.slice(1)) || K.donde(G.lugar(+id.slice(1)));
        r = 20;
      } else if (/^auto_/.test(id)) {
        p = G.auto(id.slice(5));
        r = 24;
      } else if (/^(lote|vaca)/.test(id)) {
        const l = D.LOTS[+/\d+/.exec(id)[0]],
          q = S.m3(l.x + l.w / 2, l.y + l.d / 2);
        p = { x: q[0], y: 0, z: q[2] };
      } else {
        p = K.donde(D.real(id));
        if (p) r = Math.max(34, p.alto * 2.6 + 22);
      }
      if (!p) return;
      const q = enPant(p.x, p.y + 1, p.z),
        R = cw - Pb.inset[0];
      if (!cerca && q && q[0] > R * 0.12 && q[0] < R * 0.88 && q[1] > ch * 0.16 && q[1] < ch * 0.84 && ob.r < 230) return;
      va(p, cerca ? r : acota(ob.r, r, 150), acota(ob.e, 0.32, 0.62));
    },
    get cam() {
      return { ...ob };
    },
    calidad: n => {
      fijo = true;
      calidad(n);
    },
    cierra: () => {
      ver.disconnect();
      fuera.forEach(f => f());
      esc.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach(m => m.dispose());
      });
      ren.dispose();
    },
    _g: {
      DE,
      ob,
      cu,
      cam,
      esc,
      ren,
      C,
      S,
      V,
      K,
      G,
      X,
      Z,
      get nivel() {
        return nivel;
      },
      get esca() {
        return esca;
      },
      set esca(v) {
        esca = v;
        mide();
      },
      ya: () => Object.assign(cu, ob),
      quien,
      enPant
    }
  };
  if (/[?&]cine\b/.test(location.search)) yo.calidad(3); // para grabar: la dirección con ?cine abre en la calidad más alta
  if (Pb.solo) yo.inicio(true);
  mide();
  await aire();
  revisa(Pb.vivos3());
  C.pone(Pb.vivos3().hora, D.month(), 0);
  luces();
  await aire();
  return yo;
}
