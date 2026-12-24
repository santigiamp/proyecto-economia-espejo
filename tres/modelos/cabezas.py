"""Cabezas, peinados, cejas, pestañas y pieles, a partir de los modelos libres de MakeHuman (CC0, makehumancommunity.org).
Lo llama hacer_gente.py. Para rehacer todo hacen falta dos carpetas que no están en el repo; las rutas van en MH y MHP:
  MH   makehuman/data de github.com/makehumancommunity/makehuman (3dobjs/base.obj y targets/)
  MHP  skins, eyebrows, eyelashes y hair del paquete «MakeHuman system assets», cada archivo con sus barras cambiadas por __
Hay una sola cabeza. Lo que hace distinta a cada persona son desplazamientos: caras.bin guarda cada rasgo como cuánto mueve a cada punto, y gente.js los mezcla.
Cada vértice de cabeza, pelo, cejas o barba lleva _LIGA (tres puntos de la cabeza) y _LW (cuánto lo mueve cada uno): así todo acompaña a la cara.
Uso para las imágenes solas:  MH=... MHP=... blender -b --factory-startup -P cabezas.py -- pieles pelos"""
import sys, os, json, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
AQUI = os.path.dirname(os.path.abspath(__file__)); MH = os.environ.get('MH', '') + '/'; MHP = os.environ.get('MHP', '') + '/'; F = np.float32
C0 = np.array([0, 1.627, .012]); suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); largo = lambda v: np.sqrt((v * v).sum(-1))
UV0, UVT = np.array([.636, .145]), np.array([.364, .680])  # recorte de la cabeza en la piel
PELOS = ['short01', 'short02', 'short03', 'short04', 'afro01', 'bob01', 'bob02', 'long01', 'ponytail01', 'braid01']
CEJAS = ['001', '002', '003', '004', '005', '008', '009', '012']; PESTA = ['eyelashes01', 'eyelashes02']
PAREDES = {}  # la geometría ya leída

def obj(f):
    V, VT, G, g = [], [], {}, 'x'
    for l in open(f, errors='replace'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1] if len(p) > 1 else 'x'
        elif p[0] == 'f': G.setdefault(g, []).append([[int(y) - 1 for y in x.split('/')[:2]] for x in p[1:]])
    return np.array(V), np.array(VT), G
def tris(caras): return np.array([[c[0], c[i], c[i + 1]] for c in caras for i in range(1, len(c) - 1)])  # (n, 3, 2): vértice y uv
def normal(P, T): n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); o = np.zeros_like(P); [np.add.at(o, T[:, i], n) for i in range(3)]; return o / np.maximum(largo(o), 1e-12)[:, None]

class Cara:
    def __init__(s):
        s.V, s.VT, G = obj(MH + '3dobjs/base.obj'); s.lee = {}
        t = s.t; R = s.V + .5 * t('macrodetails/caucasian-male-young') + .5 * t('macrodetails/caucasian-female-young'); s.Rm = R; s.oy = R[14598:14670, 1].mean()
        s.R = s.lleva(R); q = s.R; cu = tris(G['body']); al = q[cu[:, :, 0], 1].min(1); isla = s.VT[cu[:, :, 1]].mean(1)
        cab = (isla[:, 0] > .636) & (isla[:, 1] > .145) & (isla[:, 1] < .825) & (al > -.23); cue = ~cab & (al > -.23) & (isla[:, 1] > .2) & (isla[:, 0] < .755) & (np.abs(q[cu[:, :, 0], 0]).max(1) < .13); boca = (isla[:, 0] > .757) & (isla[:, 1] < .14) & (q[cu[:, :, 0], 2].min(1) > -.02)
        z = np.zeros(len(cu), int); z[cab] = 1; z[cue] = 13; z[boca] = 10; ok = z > 0; T = [cu[ok]]; Z = [z[ok]]
        for g, k in (('helper-l-eye', 2), ('helper-r-eye', 2), ('helper-upper-teeth', 11)): a = tris(G[g]); T.append(a); Z.append(np.full(len(a), k))
        s.T = np.concatenate(T); s.Z = np.concatenate(Z); s.usa = np.unique(s.T[:, :, 0]); s.de = np.full(len(s.V), -1); s.de[s.usa] = np.arange(len(s.usa)); s.n = len(s.usa)
        s.tri = s.de[s.T[:, :, 0]]; s.P = s.cuello(q, 'M')[s.usa] * .5 + s.cuello(q, 'F')[s.usa] * .5; s.N = s.normales(s.P); s.piel = np.isin(s.Z, (1, 13)); s.bvh = BVHTree.FromPolygons([Vector(p) for p in s.P], s.tri[s.piel].tolist()); s.bt = s.tri[s.piel]
        print('cabeza', len(s.T), 'triángulos', s.n, 'puntos', {int(k): int((s.Z == k).sum()) for k in np.unique(s.Z)}, 'ojo', s.P[s.de[14598:14670]].mean(0).round(4), flush=True)
    def t(s, n):
        d = np.zeros_like(s.V)
        for l in open(MH + 'targets/' + n + '.target'):
            if l[0] != '#' and l.strip(): p = l.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
        return d
    def lleva(s, P): return (P - [0, s.oy, 0]) * .1 + [0, .008, -.068]  # de sus unidades a las nuestras, con el centro en C0
    def normales(s, P):
        o = np.zeros_like(P)
        for k in (1, 2, 10, 11):
            m = s.Z == k if k > 1 else np.isin(s.Z, (1, 13))
            if m.any(): n = normal(P, s.tri[m]); u = np.unique(s.tri[m]); o[u] = np.where((o[u] ** 2).sum(1)[:, None] > 0, o[u], n[u])
        return o
    def cuello(s, q, t):  # abajo, el cuello tiene que calzar en el de los cuerpos
        k1, k2 = dict(M=(.0555, .0600), F=(.0460, .0505), N=(.0425, .0455))[t]; o = q.copy(); y = q[:, 1] + C0[1]; w = suave(1.535, 1.462, y) * (np.abs(q[:, 0]) < .14); ys = [1.36, 1.405, 1.455, 1.505, 1.605]; f = np.interp(y, ys, [1.16, 1.10, 1.0, .96, .95]); g = np.interp(y, ys, [1.30, 1.24, 1.05, 1., 1.]); cz = np.interp(y, [1.36, 1.405, 1.5, 1.6], [-.046, -.040, -.026, -.010]) - C0[2]
        a = np.arctan2(q[:, 0], q[:, 2] - cz); o[:, 0] = np.sin(a) * k1 * f * 1.02; o[:, 2] = cz + np.cos(a) * k2 * np.where(np.cos(a) > 0, f, g); return q + (o - q) * w[:, None]
    def alinea(s, P):  # cada edad y sexo, con el cráneo en el mismo lugar y del mismo tamaño
        R = s.Rm; m = np.zeros(len(P), bool); m[s.usa[s.usa < 13380]] = 1; m &= (R[:, 1] > s.oy + .25) & (np.abs(R[:, 0]) < .8); a, b = P[m], R[m]; ca, cb = a.mean(0), b.mean(0); k = ((a - ca) * (b - cb)).sum() / ((a - ca) ** 2).sum(); return (P - ca) * k + cb, k
    def liga(s, P, sube=True):  # a qué tres puntos de la cabeza sigue cada punto suelto
        I, W = np.zeros((len(P), 3), int), np.zeros((len(P), 3))
        for i, p in enumerate(P):
            q = Vector((p[0], max(p[1], -.075) if sube else p[1], p[2])); c, n, k, d = s.bvh.find_nearest(q); t = s.bt[k]; a, b, e = s.P[t]; v0, v1, v2 = b - a, e - a, np.array(c) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; de = d00 * d11 - d01 * d01 or 1e-12; v = (d11 * d20 - d01 * d21) / de; w = (d00 * d21 - d01 * d20) / de; I[i] = t; W[i] = np.clip([1 - v - w, v, w], 0, 1)
        return I, W / W.sum(1)[:, None]

def paquete(I, W, x=0):
    w = np.clip(np.round(W * 255), 0, 255).astype(int); w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1); L = np.zeros((len(I), 4), np.uint16); L[:, :3] = I; Q = np.zeros((len(I), 4), np.uint8); Q[:, :3] = np.clip(w, 0, 255); Q[:, 3] = np.clip(np.round(np.broadcast_to(x, len(I)) * 255), 0, 255); return L, Q
def sombra(P, N, bvhs, n=40, lejos=.07):  # cuánta luz del ambiente le llega a cada punto
    g = np.arange(n) + .5; th = np.pi * (1 + 5 ** .5) * g; z = 1 - g / n; r = np.sqrt(1 - z * z); D = np.stack([np.cos(th) * r, np.sin(th) * r, z], 1); o = np.ones(len(P))
    for i in range(len(P)):
        n_ = N[i]; a = np.cross(n_, [0, 1, 0] if abs(n_[1]) < .9 else [1, 0, 0]); a /= largo(a) + 1e-9; b = np.cross(n_, a); d = D @ np.stack([a, b, n_]); p = Vector(P[i] + n_ * .0012); s = 0; t = 0
        for k in range(n):
            w = z[k]; t += w; h = 0
            for B in bvhs:
                r_ = B.ray_cast(p, Vector(d[k]), lejos)
                if r_[0] is not None: h = max(h, 1 - r_[3] / lejos)
            s += w * h
        o[i] = 1 - s / t
    return np.clip(o, .1, 1)
def reduce(P, T, U, Z, meta, guarda=None):  # baja la malla sin perder los bordes de la textura
    me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], T.tolist()); uv = me.uv_layers.new(name='u'); uv.data.foreach_set('uv', U.reshape(-1).astype(F))
    for k in range(int(Z.max()) + 1): me.materials.append(bpy.data.materials.new('z%d' % k))
    me.polygons.foreach_set('material_index', Z.astype(np.int32)); me.update(); ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, meta / len(T))
    if guarda is not None:
        g = ob.vertex_groups.new(name='p'); w = np.round(np.clip(1 - guarda * .85, .1, 1), 1); [g.add(np.nonzero(w == x)[0].tolist(), float(x), 'REPLACE') for x in np.unique(w)]; m.vertex_group = 'p'
    q = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q.calc_loop_triangles(); a = lambda c, k, n, t=F: (lambda b: (c.foreach_get(k, b), b)[1])(np.empty(n, t)); nv, nt = len(q.vertices), len(q.loop_triangles)
    Y = a(q.vertices, 'co', nv * 3).reshape(-1, 3); L = a(q.loop_triangles, 'loops', nt * 3, np.int32).reshape(-1, 3); T2 = a(q.loop_triangles, 'vertices', nt * 3, np.int32).reshape(-1, 3); M = a(q.loop_triangles, 'material_index', nt, np.int32); W = a(q.uv_layers['u'].data, 'uv', len(q.loops) * 2).reshape(-1, 2)[L]; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return Y.astype(float), T2, W, M
def separa(T, U, Z):  # un vértice por cada par punto–textura
    k = np.concatenate([T.reshape(-1, 1), np.round(U.reshape(-1, 2) * 8192).astype(int), np.repeat(Z, 3)[:, None]], 1); u, i = np.unique(k, axis=0, return_inverse=True); return u[:, 0], u[:, 1:3] / 8192, u[:, 3], i.reshape(-1, 3)

def arma(PIEZAS, p_cabeza, p_largo, pesos, n8, TIPO):
    c = Cara(); g = lambda P, N, U, I, W, x, z, ao, aux, tipo, T, pz=p_cabeza: (lambda h, l: {'POSITION': (P + C0).astype(F), 'NORMAL': n8(N), 'TEXCOORD_0': U.astype(F), '_HUESO': h[0], '_PESO': h[1], '_LIGA': l[0], '_LW': l[1], '_DATO': np.stack([z, ao * 255, aux, np.full(len(P), tipo)], 1).round().clip(0, 255).astype(np.uint8), 'tri': T})(pesos(pz(P + C0)), paquete(I, W, x))
    U = c.VT[c.T[:, :, 1]]; rec = c.Z == 1; U2 = np.where(rec[:, None, None], (U - UV0) / UVT, U); ref = c.P; vis = c.bvh; q = ref; a = np.abs(q[:, 0])
    ao0 = np.ones(c.n); pv = np.unique(c.tri[c.piel]); ao0[pv] = sombra(ref[pv], c.N[pv], [vis]); ojo = np.array([.0290, .008]); cara = np.maximum(np.exp(-(largo(np.stack([a, q[:, 1]], 1) - ojo) / .020) ** 4) * (q[:, 2] > .03), np.maximum(.95 * np.exp(-((a / .034) ** 4 + ((q[:, 1] + .045) / .03) ** 4)) * (q[:, 2] > .05), .8 * (a > .068) * (q[:, 1] < .045) * (q[:, 1] > -.05)))
    for nv, meta in ((3, 0), (0, 3300), (1, 1000), (2, 200)):
        m = np.isin(c.Z, (1, 2, 13) + ((10, 11) if nv in (0, 3) else ()))
        if nv == 3: P, T, W, Z = ref, c.tri[m], U2[m], c.Z[m]
        else: P, T, W, Z = reduce(ref, c.tri[m], U2[m], c.Z[m], meta, cara if nv < 2 else None)
        i, u, z, T = separa(T, W, Z); X = P[i]
        if nv == 3: I = np.stack([i] * 3, 1); L = np.tile([1., 0, 0], (len(i), 1)); N = c.N[i]
        else:
            I = np.zeros((len(i), 3), int); L = np.zeros((len(i), 3)); s = np.isin(z, (1, 13)); I[s], L[s] = c.liga(X[s], False)
            for k in (2, 10, 11):
                s = np.nonzero(z == k)[0]
                if len(s): f = np.unique(c.tri[c.Z == k]); d = largo(X[s][:, None] - ref[f][None]); I[s] = f[d.argmin(1)][:, None]; L[s] = [1, 0, 0]
            N = (c.N[I] * L[:, :, None]).sum(1); N /= np.maximum(largo(N), 1e-9)[:, None]
        ao = (ao0[I] * L).sum(1); PIEZAS['cab_%d' % nv] = g(X, N, u, I, L, 0, z, ao, np.zeros(len(X)), TIPO['cab'], T); print('cab', nv, len(T), len(X), flush=True)
    # ───── lo que va pegado: cejas, pestañas y peinados ─────
    def suelto(f):
        V, VT, G = obj(MHP + f + '.obj'); L = []; k = {}; on = 0
        for l in open(MHP + f + '.mhclo', errors='replace'):
            p = l.split()
            if p and p[0].endswith('_scale'): k[p[0][0]] = (int(p[1]), int(p[2]), float(p[3]))
            if p and p[0] == 'verts': on = 1; continue
            if on and p and not p[0].lstrip('-').isdigit():
                if len(L) >= len(V): break
                continue
            if on and p: L.append([int(p[0])] * 3 + [1, 0, 0, 0, 0, 0] if len(p) == 1 else [int(x) for x in p[:3]] + [float(x) for x in p[3:9]])
        L = np.array(L[:len(V)]); I = L[:, :3].astype(int); s = [abs(c.Rm[k[e][0], j] - c.Rm[k[e][1], j]) / k[e][2] if e in k else 1 for j, e in enumerate('xyz')]; X = (c.Rm[I] * L[:, 3:6, None]).sum(1) + L[:, 6:9] * s; T = tris([q for v in G.values() for q in v]); return c.lleva(X), I, L[:, 3:6], T, VT
    for k, n in enumerate(CEJAS + PESTA):
        ce = k < len(CEJAS); X, I, W, T, VT = suelto('eyebrows__eyebrow%s__eyebrow%s' % (n, n) if ce else 'eyelashes__%s__%s' % (n, n)); u = VT[T[:, :, 1]]; u = (u + [k % 4, 0 if k > 3 else 1]) * [.25, .25] + [0, .5] if ce else (u + [k - len(CEJAS), 0]) * .5; i, u, z, t = separa(T[:, :, 0], u, np.zeros(len(T), int)); N = normal(X, T[:, :, 0])[i]; N *= np.sign((N * (X[i] - [0, 0, -.02])).sum(1))[:, None]; J, L = c.liga(X, False); d = c.de[I]; b = (d >= 0).all(1); J[b] = d[b]; L[b] = np.clip(W[b], 0, 1); L /= L.sum(1)[:, None]
        if ce: N = (c.N[J[i]] * L[i][:, :, None]).sum(1); X = X + (c.N[J] * L[:, :, None]).sum(1) * .0004
        for nv in (3, 0, 1) if ce else (3, 0): PIEZAS['%s%d_%d' % ('ceja' if ce else 'pesta', k if ce else k - len(CEJAS), nv)] = g(X[i], N, u, J[i], L[i], 0, np.full(len(i), 12), np.ones(len(i)), np.full(len(i), 0 if ce else 1), 31, t)
    pbv = c.bvh
    for k, n in enumerate(PELOS + ['rodete']):
        X, _, _, T, VT = suelto('hair__%s__%s' % ((n,) * 2 if n != 'rodete' else ('ponytail01',) * 2)); t0 = T[:, :, 0]; u = VT[T[:, :, 1]]; lay = PELOS.index(n) if n in PELOS else PELOS.index('ponytail01')
        if n == 'rodete': f = X[t0].mean(1); X, t0, u = rodete(X, t0[(f[:, 2] > -.118) & (f[:, 1] > -.10)], u[(f[:, 2] > -.118) & (f[:, 1] > -.10)])
        y = X[:, 1]; print(n, 'y', X.min(0).round(3), X.max(0).round(3), len(t0), flush=True)
        if n in ('long01', 'braid01', 'ponytail01'): b = np.clip(-.11 - y, 0, None); f = dict(long01=.40, braid01=.42, ponytail01=.62)[n]; X[:, 1] = y + b * (1 - f); X[:, 2] -= (.055 if n == 'ponytail01' else .095) * suave(.0, .10, b * f)
        for nv, r in ((0, 1), (1, .34)):
            P, t, w, z = (X, t0, u, np.zeros(len(t0), int)) if r == 1 else reduce(X, t0, u, np.zeros(len(t0), int), max(260, len(t0) * r)); i, w, z, t = separa(t, w, z); N = normal(P, t0 if r == 1 else reduce_t(t, i))[i]; N *= np.where((N * (P[i] - [0, .02, -.015])).sum(1) < 0, -1, 1)[:, None]; J, L = c.liga(P); J, L = J[i], L[i]; yo = BVHTree.FromPolygons([Vector(p) for p in P], (t0 if r == 1 else i[t]).tolist()); ao = sombra(P[i], N, [yo, pbv], 20, .035)
            Pi = P[i]; fn = np.cross(Pi[t[:, 1]] - Pi[t[:, 0]], Pi[t[:, 2]] - Pi[t[:, 0]]); rev = (fn * N[t].sum(1)).sum(1) < 0; t = np.where(rev[:, None], t[:, ::-1], t)
            PIEZAS['pelo_%s_%d' % (n, nv)] = g(P[i], N, w, J, L, 0, np.full(len(i), 3), .35 + .65 * ao, np.full(len(i), lay), 0, t, p_largo if n in ('long01', 'braid01', 'ponytail01') else (lambda X: [('cabeza', np.ones(len(X), F))]))
    # barba: varias capas sobre la piel, cada una un poco más afuera
    b = barba(ref); T = c.tri[c.Z == 1]; ok = b[T].max(1) > .02; T = T[ok]; u = U2[c.Z == 1][ok]
    for nv, capas in ((3, 7), (0, 5), (1, 2)):
        Ps = []
        for k in range(capas): i, w, z, t = separa(T, u, np.zeros(len(T), int)); Ps.append((i, w, t + k * len(i), np.full(len(i), (k + .5) / capas)))
        i = np.concatenate([p[0] for p in Ps]); PIEZAS['barba_%d' % nv] = g(ref[i], c.N[i], np.concatenate([p[1] for p in Ps]), np.stack([i] * 3, 1), np.tile([1., 0, 0], (len(i), 1)), np.concatenate([p[3] for p in Ps]), np.full(len(i), 14), ao0[i], b[i] * 255, 32, np.concatenate([p[2] for p in Ps]))
    escribe(c)
def reduce_t(t, i): return i[t]
def barba(q):  # dónde crece: patilla, mandíbula, mentón, bigote y arriba del cuello, sin los labios
    x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; an = np.arctan2(x, z + .012); lin = np.interp(an, [0, .25, .45, .75, 1.05, 1.25, 1.36], [-.036, -.036, -.043, -.052, -.030, .004, .006]); lab = np.sqrt((x / .0265) ** 2 + ((y + .0560) / .0088) ** 2); return suave(-.001, .010, lin - y) * suave(-.150, -.122, y) * suave(1.40, 1.32, an) * suave(.95, 1.2, lab) * (1 - .8 * np.exp(-(x / .006) ** 2 - ((y + .038) / .006) ** 2))
def rodete(X, t, u):
    n, m = 18, 10; P, Q, w = [], [], []; c = np.array([0, .062, -.128]); r = np.array([.036, .034, .027])
    for i in range(m + 1):
        for k in range(n + 1): f, g_ = np.pi * i / m, 2 * np.pi * k / n; d = np.array([np.sin(f) * np.cos(g_), np.sin(f) * np.sin(g_), -np.cos(f)]); P.append(c + d * r * (1 + .05 * np.sin(g_ * 3 + f * 5))); w.append([.17 + .20 * abs(2 * ((k / n * 3 + i / m * 2) % 1) - 1), .48 + .22 * i / m])
    for i in range(m):
        for k in range(n): a = i * (n + 1) + k; Q += [(a, a + n + 1, a + 1), (a + 1, a + n + 1, a + n + 2)]
    Q = np.array(Q); w = np.array(w); return np.concatenate([X, P]), np.concatenate([t, Q + len(X)]), np.concatenate([u, w[Q]])

# ───── rasgos ─────
RASGOS = ['nose/nose-' + a + '-' + b for a, l in (('base', 'down up'), ('curve', 'concave convex'), ('flaring', 'decr incr'), ('greek', 'decr incr'), ('hump', 'decr incr'), ('nostrils-width', 'decr incr'), ('point', 'down up'), ('point-width', 'decr incr'), ('scale-depth', 'decr incr'), ('scale-horiz', 'decr incr'), ('scale-vert', 'decr incr'), ('septumangle', 'decr incr'), ('volume', 'decr incr'), ('width1', 'decr incr'), ('width2', 'decr incr'), ('width3', 'decr incr'), ('trans', 'down up')) for b in l.split()]
RASGOS += ['mouth/mouth-' + a + '-' + b for a, l in (('angles', 'down up'), ('cupidsbow', 'decr incr'), ('dimples', 'in out'), ('laugh-lines', 'in out'), ('lowerlip-height', 'decr incr'), ('lowerlip-volume', 'decr incr'), ('upperlip-height', 'decr incr'), ('upperlip-volume', 'decr incr'), ('philtrum-volume', 'decr incr'), ('scale-horiz', 'decr incr'), ('scale-vert', 'decr incr'), ('trans', 'down up backward forward')) for b in l.split()]
RASGOS += ['chin/chin-' + a + '-' + b for a in ('bones', 'cleft', 'height', 'jaw-drop', 'prognathism', 'prominent', 'width') for b in ('decr', 'incr')] + ['chin/chin-triangle'] + ['head/head-' + a for a in ('age-decr', 'age-incr', 'fat-decr', 'fat-incr', 'diamond', 'invertedtriangular', 'oval', 'rectangular', 'round', 'square', 'triangular', 'scale-horiz-decr', 'scale-horiz-incr', 'scale-vert-decr', 'scale-vert-incr')]
RASGOS += ['forehead/forehead-' + a for a in ('nubian-decr', 'nubian-incr', 'temple-decr', 'temple-incr', 'trans-backward', 'trans-forward', 'scale-vert-decr', 'scale-vert-incr')] + ['eyebrows/eyebrows-' + a for a in ('angle-down', 'angle-up', 'trans-down', 'trans-up', 'trans-forward', 'trans-backward')] + ['neck/neck-double-incr']
LADOS = ['eyes/@-eye-' + a for a in ('bag-incr', 'bag-decr', 'corner1-down', 'corner1-up', 'corner2-down', 'corner2-up', 'epicanthus-in', 'epicanthus-out', 'eyefold-angle-down', 'eyefold-angle-up', 'eyefold-concave', 'eyefold-convex', 'eyefold-down', 'eyefold-up', 'height1-decr', 'height1-incr', 'height2-decr', 'height2-incr', 'height3-decr', 'height3-incr', 'push1-in', 'push1-out', 'scale-decr', 'scale-incr', 'trans-in', 'trans-out', 'trans-down', 'trans-up')] + ['cheek/@-cheek-' + a for a in ('bones-decr', 'bones-incr', 'inner-decr', 'inner-incr', 'trans-down', 'trans-up', 'volume-decr', 'volume-incr')] + ['ears/@-ear-' + a for a in ('lobe-decr', 'lobe-incr', 'scale-decr', 'scale-incr', 'scale-vert-decr', 'scale-vert-incr', 'wing-decr', 'wing-incr', 'rot-backward', 'rot-forward', 'shape-pointed', 'shape-round', 'shape-square', 'shape-triangle')]
def escribe(c):
    """caras.bin: largo del índice, índice (JSON) y datos: puntos de la cabeza, triángulos de la piel y, por rasgo, qué puntos mueve y cuánto."""
    b = bytearray(); L = []; vale = 1 - suave(1.535, 1.462, c.P[:, 1] + C0[1])
    t = c.tri[c.piel]; ar = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); gr = np.bincount(ar.reshape(-1), minlength=c.n); x, y, z = c.P.T; cuero = (np.maximum(suave(.055, .085, y), suave(.02, -.02, z) * suave(-.03, .0, y)) * suave(.078, .072, np.abs(x)) * (gr > 0))[:, None]
    def alisa(D):  # abajo del pelo los rasgos originales dan saltos: se emparejan
        for _ in range(40): m = np.zeros_like(D); np.add.at(m, ar[:, 0], D[ar[:, 1]]); np.add.at(m, ar[:, 1], D[ar[:, 0]]); D = D + (m / np.maximum(gr, 1)[:, None] - D) * cuero * .8
        return D
    def pone(n, D, fijo=False):
        D = alisa(D if fijo else D * vale[:, None]); k = np.nonzero(largo(D) > 2.5e-5)[0]
        if not len(k): print('vacío', n); return
        e = float(np.abs(D).max()); L.append([n, len(k), e, len(b)]); b.extend(k.astype(np.uint16).tobytes()); b.extend(np.round(D[k] / e * 32767).astype(np.int16).tobytes()); b.extend(b'\0' * (-len(b) % 4))
    L.append(['@P', c.n, 1, 0]); b.extend(c.P.astype(F).tobytes()); t = c.tri[c.piel]; L.append(['@T', len(t), 1, len(b)]); b.extend(t.astype(np.uint16).tobytes()); b.extend(b'\0' * (-len(b) % 4)); t = c.tri[c.Z == 2]; L.append(['@O', len(t), 1, len(b)]); b.extend(t.astype(np.uint16).tobytes()); b.extend(b'\0' * (-len(b) % 4))
    for r in ('caucasian', 'asian', 'african'):
        for s in ('male', 'female'):
            for e in ('child', 'young', 'old'): P, k = c.alinea(c.V + c.t('macrodetails/%s-%s-%s' % (r, s, e))); q = c.cuello(c.lleva(P), 'N' if e == 'child' else s[0].upper().replace('M', 'M')); pone('%s-%s-%s' % (r[:2], s[0], e), q[c.usa] - c.P, True)
    for n in RASGOS: pone(n.split('/')[1], c.t(n)[c.usa] * .1)
    for n in LADOS: pone(n.split('/')[1][2:], (c.t(n.replace('@', 'l')) + c.t(n.replace('@', 'r')))[c.usa] * .1)
    u = 'expression/units/caucasian/'; pone('@cierra', (c.t(u + 'eye-left-closure') + c.t(u + 'eye-right-closure'))[c.usa] * .1); pone('@abre', c.t(u + 'mouth-open')[c.usa] * .1); pone('@sonrie', c.t(u + 'mouth-corner-puller')[c.usa] * .1); pone('@entorna', (c.t(u + 'eye-left-slit') + c.t(u + 'eye-right-slit'))[c.usa] * .1)
    h = json.dumps({'n': c.n, 'l': L}, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); open(os.path.join(AQUI, 'caras.bin'), 'wb').write(struct.pack('<I', len(h)) + h + b); print('caras.bin', len(h) + len(b), len(L), 'rasgos', flush=True)

# ───── imágenes ─────
def imagen(f): m = bpy.data.images.load(f, check_existing=False); m.colorspace_settings.name = 'Non-Color'; w, h = m.size; a = np.empty(w * h * 4, F); m.pixels.foreach_get(a); bpy.data.images.remove(m); return a.reshape(h, w, 4)
def achica(a, w, h):  # promedio de lo que cae en cada punto
    H, W = a.shape[:2]; y = np.linspace(0, H, h + 1); x = np.linspace(0, W, w + 1); S = np.pad(np.cumsum(np.cumsum(a.astype(np.float64), 0), 1), ((1, 0), (1, 0), (0, 0)))
    def en(y, x): i, j = np.floor(y).astype(int), np.floor(x).astype(int); i1, j1 = np.minimum(i + 1, H), np.minimum(j + 1, W); u, v = (y - i)[:, None, None], (x - j)[None, :, None]; return (S[i][:, j] * (1 - u) + S[i1][:, j] * u) * (1 - v) + (S[i][:, j1] * (1 - u) + S[i1][:, j1] * u) * v
    I = en(y, x); return ((I[1:, 1:] - I[:-1, 1:] - I[1:, :-1] + I[:-1, :-1]) / ((H / h) * (W / w))).astype(F)
def guarda(a, f, q=88):
    h, w = a.shape[:2]; m = bpy.data.images.new('s', w, h, alpha=False); m.colorspace_settings.name = 'Non-Color'; p = np.ones((h, w, 4), F); p[:, :, :3] = np.clip(a, 0, 1); m.pixels.foreach_set(p.reshape(-1)); m.file_format = 'WEBP'; m.filepath_raw = os.path.join(AQUI, f); m.save(quality=q); bpy.data.images.remove(m); print(f, os.path.getsize(os.path.join(AQUI, f)), flush=True)
def pieles(l=range(8)):
    N = ['young_caucasian_male', 'middleage_caucasian_male', 'old_caucasian_male', 'young_caucasian_female', 'middleage_caucasian_female', 'old_caucasian_female', 'middleage_african_male', 'middleage_african_female']; import glob as gl
    for k in l:
        a = imagen(gl.glob(MHP + 'skins__%s__*.png' % N[k])[0])[:, :, :3]; H, W = a.shape[:2]; x0, x1 = int(UV0[0] * W), int(round((UV0[0] + UVT[0]) * W)); y0, y1 = int(UV0[1] * H), int(round((UV0[1] + UVT[1]) * H)); c = np.clip(a[y0:y1, x0:x1], 0, 1) ** 2.2; c = achica(c, 640, 1216); y, x = np.mgrid[0:1216, 0:640]; u = UV0[0] + x / 640 * UVT[0]; v = UV0[1] + y / 1216 * UVT[1]
        m = (u > .82) & (u < .90) & (np.abs(np.abs(v - .4835) - .075) < .03); med = np.median(c[m], 0); print(N[k], med.round(3)); guarda((c / med / 2.5) ** (1 / 2.2), 'piel%d.webp' % k, 86)
def pelos(l=range(11)):
    for k in l:
        o = np.zeros((1024, 2048, 3), F)
        if k < len(PELOS): a = imagen(MHP + 'hair__%s__%s_diffuse.png' % (PELOS[k], PELOS[k].replace('afro01', 'afro'))); L = (np.clip(a[:, :, :3], 0, 1) ** 2.2) @ np.array([.3, .55, .15], F); al = a[:, :, 3]; b = achica(np.stack([L * al, al], 2), 1024, 1024); L = b[:, :, 0] / np.maximum(b[:, :, 1], .02); f_ = (b[:, :, 1] > .8) & (np.abs(L - L[3, 3]) > .004 if b[3, 3, 1] > .8 else True); m = max(np.median(L[f_]), np.percentile(L[f_], 96) / 2.3); print(PELOS[k], 'claridad', round(float(m), 4)); o[:, :1024] = (np.clip(L / m / 4, 0, 1) ** .5)[:, :, None]; o[:, 1024:] = b[:, :, 1:2]
        else:
            o[:, :1024] = .5
            for j, n in enumerate(CEJAS): b = achica(imagen(MHP + 'eyebrows__eyebrow%s__eyebrow%s.png' % (n, n)), 256, 256)[:, :, 3:]; x, y = j % 4 * 256, 512 + (0 if j > 3 else 256); o[y:y + 256, 1024 + x:1280 + x] = b
            for j, n in enumerate(PESTA): b = imagen(MHP + 'eyelashes__%s__%s.png' % (n, n))[:, :, 3:]; o[:512, 1024 + j * 512:1536 + j * 512] = b
        guarda(o, 'pelo%d.webp' % k, 84)
if __name__ == '__main__' and '--' in sys.argv:
    p = sys.argv[sys.argv.index('--') + 1:]
    if 'pieles' in p: pieles()
    if 'pelos' in p: pelos()
