"""Herramientas para modelar por guion: volúmenes por distancia, malla, reducción y archivo .glb.
Medidas en metros; x = izquierda del cuerpo, y = arriba, z = adelante."""
import numpy as np, json, struct
F = np.float32
V = lambda *a: np.array(a, F)

def suave(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def une(a, b, k=.02):
    h = np.clip(k - np.abs(a - b), 0, None); return np.minimum(a, b) - h * h / (4 * k)
def corta(a, b, k=.004):  # intersección con canto redondeado
    h = np.clip(k - np.abs(a - b), 0, None); return np.maximum(a, b) + h * h / (4 * k)
def resta(a, b, k=.004): return corta(a, -b, k)
def unen(l, k):
    d = l[0]
    for e in l[1:]: d = une(d, e, k)
    return d
def largo(v): return np.sqrt((v * v).sum(-1))

def bola(P, c, r): return largo(P - V(*c)) - r
def elipse(P, c, r, giro=None):
    q = P - V(*c)
    if giro is not None: q = q @ giro.astype(F)
    r = V(*r); a = largo(q / r); b = largo(q / (r * r)); return a * (a - 1) / np.maximum(b, 1e-6)
def caja(P, c, m, r=.005, giro=None):
    q = P - V(*c)
    if giro is not None: q = q @ giro.astype(F)
    q = np.abs(q) - (V(*m) - r); return largo(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def cono(P, a, b, ra, rb):  # tronco redondeado entre dos puntos
    a, b = V(*a), V(*b); d = b - a; t = np.clip(((P - a) @ d) / float(d @ d), 0, 1); return largo(P - (a + t[:, None] * d)) - (ra + (rb - ra) * t)
def giroX(g): c, s = np.cos(g), np.sin(g); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def giroY(g): c, s = np.cos(g), np.sin(g); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def giroZ(g): c, s = np.cos(g), np.sin(g); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

def curva(x, xs, ys):  # pasa por los puntos sin quiebres (Hermite monótona a trozos)
    xs, ys = np.asarray(xs, float), np.asarray(ys, float); h = np.diff(xs); s = np.diff(ys) / h; m = np.zeros(len(xs)); m[0], m[-1] = s[0], s[-1]
    for i in range(1, len(xs) - 1): m[i] = 0 if s[i - 1] * s[i] <= 0 else 2 * s[i - 1] * s[i] / (s[i - 1] + s[i])
    x = np.clip(x, xs[0], xs[-1]); i = np.clip(np.searchsorted(xs, x, side='right') - 1, 0, len(h) - 1); t = (x - xs[i]) / h[i]; t2, t3 = t * t, t * t * t
    return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1]).astype(F)
def tubo(P, eje, tabla, n=2., frente=(0, 0, 1), punta=True):
    """Volumen alrededor de una línea quebrada. tabla: filas [largo recorrido, radio adelante, atrás, afuera(+x), adentro(-x)]. Devuelve distancia y recorrido."""
    eje = [V(*e) for e in eje]; tabla = np.array(tabla, float); mejor = np.full(len(P), 1e9, F); s = np.zeros(len(P), F); C = np.zeros_like(P); D = np.zeros_like(P); L = 0
    for i in range(len(eje) - 1):
        a, b = eje[i], eje[i + 1]; d = b - a; l = float(np.sqrt(d @ d)); u = d / l; t = (P - a) @ u
        if i > 0: t = np.maximum(t, 0)
        elif punta: t = np.maximum(t, 0)
        if i < len(eje) - 2 or punta: t = np.minimum(t, l)
        c = a + t[:, None] * u; e = largo(P - c); m = e < mejor; mejor = np.where(m, e, mejor); s = s + np.clip(t, 0, l); C[m] = c[m]; D[m] = u; L += l
    f = V(*frente); f = f - D * (D @ f)[:, None]; f /= np.maximum(largo(f), 1e-6)[:, None]; o = np.cross(D, f) * -1  # hacia afuera
    q = P - C; cf, co = (q * f).sum(-1), (q * o).sum(-1); w = np.sqrt(cf * cf + co * co) + 1e-9; cf, co = cf / w, co / w
    r = [curva(s, tabla[:, 0], tabla[:, j]) for j in range(1, 5)]; rf = np.where(cf > 0, r[0], r[1]); ro = np.where(co > 0, r[2], r[3])
    R = (np.abs(cf / rf) ** n + np.abs(co / ro) ** n) ** (-1 / n); q2 = largo(q); return (q2 - R).astype(F), s

# ruido suave en tres dimensiones, siempre igual
_p = np.random.RandomState(11).permutation(256); _p = np.concatenate([_p, _p, _p]); _g = np.random.RandomState(5).normal(size=(256, 3)); _g /= np.linalg.norm(_g, axis=1)[:, None]
def ruido(P, f=1.):
    q = P * np.asarray(f, float); i = np.floor(q).astype(int); t = q - i; i &= 255; w = t * t * t * (t * (t * 6 - 15) + 10); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = _p[_p[_p[i[:, 0] + a] + i[:, 1] + b] + i[:, 2] + c]; o = o + (w[:, 0] if a else 1 - w[:, 0]) * (w[:, 1] if b else 1 - w[:, 1]) * (w[:, 2] if c else 1 - w[:, 2]) * (_g[h] * (t - (a, b, c))).sum(-1)
    return o.astype(F)

def malla(f, caja_, h, pasos=3):
    """Malla cerrada de f = 0 (redes de superficie) y proyección de cada vértice sobre la forma exacta."""
    a, b = V(*caja_[0]) - 2 * h, V(*caja_[1]) + 2 * h; n = np.ceil((b - a) / h).astype(int) + 1; K = 4; m = np.ceil(n / K).astype(int) + 1
    ej = [a[i] + np.arange(m[i]) * h * K for i in range(3)]; G = np.stack(np.meshgrid(*ej, indexing='ij'), -1).reshape(-1, 3).astype(F); g = f(G).reshape(m)
    n = (m - 1) * K + 1; cerca = np.zeros(m - 1, bool); dm = np.abs(g) < h * K * 2.4
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): cerca |= dm[x:m[0] - 1 + x, y:m[1] - 1 + y, z:m[2] - 1 + z]
    D = np.repeat(np.repeat(np.repeat(np.where(g[:-1, :-1, :-1] < 0, -1, 1).astype(F), K, 0), K, 1), K, 2); D = np.pad(D, ((0, 1),) * 3, mode='edge')
    M = np.pad(np.repeat(np.repeat(np.repeat(cerca, K, 0), K, 1), K, 2), ((0, 1),) * 3); M[1:] |= M[:-1].copy(); M[:, 1:] |= M[:, :-1].copy(); M[:, :, 1:] |= M[:, :, :-1].copy()
    I = np.argwhere(M); val = np.empty(len(I), F)
    for k in range(0, len(I), 400000): val[k:k + 400000] = f((a + I[k:k + 400000] * h).astype(F))
    D[M] = val; S = D < 0; nx, ny, nz = D.shape
    celda = np.full((nx - 1, ny - 1, nz - 1), -1, np.int64); suma = np.zeros((nx - 1, ny - 1, nz - 1, 3), F); cu = np.zeros((nx - 1, ny - 1, nz - 1), F); caras = []
    aristas = []
    for e in range(3):
        s0 = [slice(None)] * 3; s1 = [slice(None)] * 3; s0[e] = slice(0, -1); s1[e] = slice(1, None); A = np.argwhere(S[tuple(s0)] != S[tuple(s1)]); B = A.copy(); B[:, e] += 1
        da, db = D[A[:, 0], A[:, 1], A[:, 2]], D[B[:, 0], B[:, 1], B[:, 2]]; t = da / (da - db); p = A.astype(F); p[:, e] += t; u, v = (e + 1) % 3, (e + 2) % 3; ok = (A[:, u] > 0) & (A[:, v] > 0) & (A[:, u] < D.shape[u] - 1) & (A[:, v] < D.shape[v] - 1); A, p, da = A[ok], p[ok], da[ok]; aristas.append((A, da < 0, u, v))
        for i in (0, 1):
            for j in (0, 1): q = A.copy(); q[:, u] -= i; q[:, v] -= j; np.add.at(suma, (q[:, 0], q[:, 1], q[:, 2]), p); np.add.at(cu, (q[:, 0], q[:, 1], q[:, 2]), 1)
    on = cu > 0; celda[on] = np.arange(on.sum()); X = (a + suma[on] / cu[on][:, None] * h).astype(F)
    for A, neg, u, v in aristas:
        q = []
        for i, j in ((0, 0), (1, 0), (1, 1), (0, 1)): z = A.copy(); z[:, u] -= i; z[:, v] -= j; q.append(celda[z[:, 0], z[:, 1], z[:, 2]])
        q = np.stack(q, 1); q[~neg] = q[~neg][:, ::-1]; caras.append(q)
    for _ in range(pasos): X = proyecta(f, X, h)
    return X, np.concatenate(caras)
def grad(f, X, e):
    g = np.empty_like(X)
    for i in range(3): d = np.zeros(3, F); d[i] = e; g[:, i] = f(X + d) - f(X - d)
    return g / (2 * e)
def proyecta(f, X, h): g = grad(f, X, h * .3); d = f(X); return X - (np.clip(d, -h, h) / np.maximum((g * g).sum(-1), .3))[:, None] * g * .9
def normales(f, X, e): g = grad(f, X, e); return g / np.maximum(largo(g), 1e-6)[:, None]

def reduce(X, C, meta, peso=None):
    """Baja la malla a unos `meta` triángulos (colapso de aristas de Blender). peso: 0 a 1, dónde conservar más detalle."""
    import bpy
    me = bpy.data.meshes.new('m'); me.from_pydata(X.tolist(), [], C.tolist()); me.update(); ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob); tri = sum(len(c) - 2 for c in C)
    if meta < tri:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = meta / tri
        if peso is not None:
            g = ob.vertex_groups.new(name='p'); w = np.round(np.clip(1 - peso * .8, .1, 1), 1)
            for x in np.unique(w): g.add(np.nonzero(w == x)[0].tolist(), float(x), 'REPLACE')
            m.vertex_group = 'p'; m.vertex_group_factor = 1.
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles(); Y = np.empty(len(q.vertices) * 3, F); q.vertices.foreach_get('co', Y); T = np.empty(len(q.loop_triangles) * 3, np.int32); q.loop_triangles.foreach_get('vertices', T); e.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return Y.reshape(-1, 3), T.reshape(-1, 3)
def junta(l):  # une piezas {atributo: matriz, 'tri': triángulos}
    o, n = {}, 0
    for p in l:
        for k, v in p.items(): o.setdefault(k, []).append(v + n if k == 'tri' else v)
        n += len(p['POSITION'])
    return {k: np.concatenate(v) for k, v in o.items()}
def quita(p, fuera):  # saca los triángulos marcados y los vértices que quedan sueltos
    t = p['tri'][~fuera]; u, i = np.unique(t, return_inverse=True); o = {k: v[u] for k, v in p.items() if k != 'tri'}; o['tri'] = i.reshape(-1, 3); return o

def glb(ruta, piezas, extra=None):
    """piezas: {nombre: {POSITION f4x3, NORMAL i1x4 normalizada, ..., tri}}"""
    j = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'buffers': [{}]}
    if extra: j['scenes'][0]['extras'] = extra
    bin_ = bytearray(); TI = {'f4': 5126, 'i1': 5120, 'u1': 5121, 'u2': 5123, 'u4': 5125, 'i2': 5122}
    def agrega(a, norm, destino):
        while len(bin_) % 4: bin_.append(0)
        v = {'buffer': 0, 'byteOffset': len(bin_), 'byteLength': a.nbytes, 'target': destino}
        if destino == 34962: v['byteStride'] = a.shape[1] * a.itemsize
        bin_.extend(a.tobytes()); j['bufferViews'].append(v); c = {'bufferView': len(j['bufferViews']) - 1, 'componentType': TI[a.dtype.str[1:]], 'count': len(a), 'type': 'SCALAR' if a.ndim == 1 else 'VEC%d' % a.shape[1]}
        if norm: c['normalized'] = True
        if a.dtype == np.float32 and a.ndim == 2: c['min'] = a.min(0).tolist(); c['max'] = a.max(0).tolist()
        j['accessors'].append(c); return len(j['accessors']) - 1
    for nom, p in piezas.items():
        at = {k: agrega(np.ascontiguousarray(v), k in ('NORMAL', '_PESO', '_DATO', '_LW', 'COLOR_0'), 34962) for k, v in p.items() if k != 'tri'}; t = p['tri'].reshape(-1); i = agrega(t.astype(np.uint16 if len(p['POSITION']) < 65535 else np.uint32), False, 34963)
        j['meshes'].append({'name': nom, 'primitives': [{'attributes': at, 'indices': i}]}); j['nodes'].append({'name': nom, 'mesh': len(j['meshes']) - 1}); j['scenes'][0]['nodes'].append(len(j['nodes']) - 1)
    while len(bin_) % 4: bin_.append(0)
    j['buffers'][0]['byteLength'] = len(bin_); s = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); s += b' ' * (-len(s) % 4)
    with open(ruta, 'wb') as h: h.write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(bin_)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(bin_), 0x004E4942) + bin_)
def n8(N): o = np.zeros((len(N), 4), np.int8); o[:, :3] = np.clip(np.round(N * 127), -127, 127); return o
