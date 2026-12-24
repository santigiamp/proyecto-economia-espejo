"""Modela los vehículos y la vaca y guarda vehiculos.glb. Uso, desde esta carpeta:  blender -b --factory-startup -P hacer_vehiculos.py [-- pieza ...]
La carrocería sale de tres perfiles (de costado, de arriba y de frente) que se cortan entre sí con cantos redondeados. z = adelante. Las ventanas, puertas y luces las pinta vehiculos.js con las mismas medidas."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from formas import *
AQUI = os.path.dirname(os.path.abspath(__file__)); PIDE = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; PIEZAS = {}
CHAPA, CAUCHO, LLANTA, NEGRO, VIDRIO, BARRA, BLANCO, COLOR2, FONDO, CUBIERTA, INTERIOR, ACERO, CUERO = range(13)

def redondea(p, r, n=14):  # polígono con las esquinas redondeadas; cada punto puede traer su propio radio
    o = []; m = len(p)
    for i in range(m):
        a, b, c = np.array(p[i - 1][:2], float), np.array(p[i][:2], float), np.array(p[(i + 1) % m][:2], float); q = p[i][2] if len(p[i]) > 2 else r; u, v = a - b, c - b; lu, lv = np.hypot(*u), np.hypot(*v); u /= lu; v /= lv; d = min(q, lu * .48, lv * .48)
        for t in np.linspace(0, 1, n): o.append((1 - t) ** 2 * (b + u * d) + 2 * t * (1 - t) * b + t * t * (b + v * d))
    return np.array(o)
class Perfil:  # distancia a un polígono, muestreada en una grilla
    def __init__(s, p, r=.05, paso=.012, m=.5):
        q = redondea(p, r); s.a = q.min(0) - m; s.p = paso; n = np.ceil((q.max(0) + m - s.a) / paso).astype(int) + 1; g = np.stack(np.meshgrid(s.a[0] + np.arange(n[0]) * paso, s.a[1] + np.arange(n[1]) * paso, indexing='ij'), -1).reshape(-1, 2); d = np.full(len(g), 1e9); den = np.zeros(len(g), bool)
        for i in range(len(q)):
            a, b = q[i - 1], q[i]; e = b - a; l = e @ e
            if l < 1e-12: continue
            w = g - a; t = np.clip((w @ e) / l, 0, 1); d = np.minimum(d, ((w - t[:, None] * e) ** 2).sum(1)); c = (a[1] > g[:, 1]) != (b[1] > g[:, 1]); x = a[0] + (g[:, 1] - a[1]) * e[0] / (e[1] if abs(e[1]) > 1e-12 else 1e-12); den ^= c & (g[:, 0] < x)
        s.g = np.where(den, -np.sqrt(d), np.sqrt(d)).reshape(n).astype(F); s.n = n
    def __call__(s, u, v):
        x, y = (u - s.a[0]) / s.p, (v - s.a[1]) / s.p; fx, fy = np.clip(x, 0, s.n[0] - 1.001), np.clip(y, 0, s.n[1] - 1.001); i, j = fx.astype(int), fy.astype(int); a, b = fx - i, fy - j; g = s.g; r = (g[i, j] * (1 - a) + g[i + 1, j] * a) * (1 - b) + (g[i, j + 1] * (1 - a) + g[i + 1, j + 1] * a) * b
        return (r + np.hypot(x - fx, y - fy) * s.p).astype(F)
def simetrico(p): return p + [(-q[0], *q[1:]) for q in reversed(p)]
def cil(P, c, r, m, k=.01):  # cilindro acostado a lo ancho
    d = np.stack([np.hypot(P[:, 1] - c[1], P[:, 2] - c[2]) - r, np.abs(P[:, 0] - c[0]) - m], 1) + k; return largo(np.maximum(d, 0)) + np.minimum(d.max(1), 0) - k
ab = lambda P: np.concatenate([np.abs(P[:, :1]), P[:, 1:]], 1)

def dato(Y, N, z, ao, w=0): return np.stack([np.broadcast_to(z, len(Y)), ao * 255, np.zeros(len(Y)), np.broadcast_to(w, len(Y))], 1).round().clip(0, 255).astype(np.uint8)
def ao_de(f, X, N, esc=1.):
    o = 0
    for h, k in ((.03, .5), (.08, .5), (.2, .4), (.45, .3)): h = h * esc; o = o + k * np.clip(1 - f(X + N * h) / h, 0, 1.2)
    s = np.clip(1 - np.clip(X[:, 1] / (.7 * esc), 0, 1), 0, 1) * np.clip(.5 - N[:, 1], 0, 1); return np.clip(1 - o * .55 - s * .45, .08, 1)
def hace(nom, f, caja_, h, tris, zona, eps=None, det=None, esc=1.):
    if PIDE and nom not in PIDE: return
    t0 = time.time(); X, Q = malla(f, caja_, h); r = []
    for k, meta in enumerate(tris):
        Y, T = reduce(X, Q, meta, det(X) if det else None); Y = proyecta(f, Y, h) if k == 0 else Y; N = normales(f, Y, (eps or max(h * .8, .028 * esc if esc >= 1 else 0)) * (1 if k == 0 else 2.5)); fn = np.cross(Y[T[:, 1]] - Y[T[:, 0]], Y[T[:, 2]] - Y[T[:, 0]]); sn = np.zeros_like(Y); [np.add.at(sn, T[:, i], fn) for i in range(3)]; sn /= np.maximum(largo(sn), 1e-12)[:, None]; malo = (N * sn).sum(-1) < .4; N[malo] = sn[malo]
        zt_ = np.broadcast_to(zona(Y[T].mean(1), fn / np.maximum(largo(fn), 1e-12)[:, None]) if callable(zona) else zona, len(T)).astype(int); u, iv = np.unique(T * 16 + zt_[:, None], return_inverse=True); vi = u // 16; T = iv.reshape(-1, 3)
        PIEZAS['%s_%d' % (nom, k)] = {'POSITION': Y[vi].astype(F), 'NORMAL': n8(N[vi]), '_DATO': dato(Y[vi], N[vi], u % 16, ao_de(f, Y, N, esc)[vi]), 'tri': T}; r.append(len(T))
    print('%-12s %7d → %s  %.1f s' % (nom, len(Q) * 2, r, time.time() - t0), flush=True)

# ───── autos ─────
def auto(largo_, ancho, bajo, techo, frente, ruedas, r, k=.055, caja_b=None, hombro=.62, cint=.93, suelo=.19, atecho=.60, trompa=.16):
    """bajo: perfil lateral de la carrocería; techo: perfil lateral de la cabina; ruedas: z de cada eje; r: radio de rueda"""
    L, A = largo_ / 2, ancho / 2; lat, cab = Perfil(bajo, .08), Perfil(techo, .10)
    arr = Perfil(simetrico([(A * .72, L, .16), (A * .955, L - .28, .5), (A, L * .45, .6), (A, -L * .45, .6), (A * .965, -L + .22, .4), (A * .80, -L, .16)]), .1); fre = Perfil(simetrico([(A * .86, suelo, .06), (A * .985, suelo + .16, .14), (A, hombro, .10), (A * .945, cint, .12), (A * .80, cint + .10, .1)]), .06)
    fc = Perfil(simetrico([(A * .925, cint - .20, .02), (A * .915, cint, .06), (A * atecho * 1.09, frente - .075, .14), (A * atecho * .55, frente + .004, .3)]), .05); ac = Perfil(simetrico([(A * .80, max(q[0] for q in techo) + .02, .25), (A * .97, max(q[0] for q in techo) - .55, .5), (A * .97, min(q[0] for q in techo) + .5, .5), (A * .82, min(q[0] for q in techo) - .02, .25)]), .1)
    def f(P):
        a = ab(P); x, y, z = a[:, 0], a[:, 1], a[:, 2]; d = corta(corta(lat(z, y), arr(x, z), k), fre(x, y), k); c = corta(corta(cab(z, y), ac(x, z), .05), fc(x, y), .05); d = une(d, c, .022); d = d - .012 * np.exp(-((y - hombro - .02) / .055) ** 2) * suave(L - .1, L - .9, np.abs(z)) * suave(A * .7, A * .95, x)  # nervio del costado
        for w in ruedas:
            q = np.hypot(y - r, z - w); d = une(d, np.maximum(np.maximum(np.abs(q - r * 1.19) - .024, np.abs(x - A + .050) - .060), suelo + .07 - y), .05); d = resta(d, np.maximum(q - r * 1.15, A - .30 - x), .016)
        d = resta(d, np.maximum(y - suelo - .035, np.abs(x) - A * .74), .02)
        if caja_b: d = resta(d, caja(P, caja_b[0], caja_b[1], .03), .012)
        m = V(A + .075, cint + .055, max(q[0] for q in techo) - .62); d = np.minimum(d, une(elipse(a, m, (.10, .070, .055)), cono(a, (A * .90, cint - .005, m[2] + .02), (A + .03, cint + .03, m[2] + .01), .022, .018), .02)); return d
    return f
AUTOS = {
 # largo, ancho, perfil bajo (z, y, radio), cabina, altura, ejes, radio de rueda
 'sedan': dict(largo_=4.46, ancho=1.78, bajo=[(2.17, .22, .10), (2.23, .46, .10), (2.17, .70, .12), (1.75, .83, .5), (.95, .955, .4), (-1.5, .985, .4), (-2.10, .965, .16), (-2.21, .72, .10), (-2.23, .42, .10), (-2.12, .24, .1)], techo=[(1.12, .86, .05), (.20, 1.435, .34), (-.55, 1.45, .5), (-1.72, .95, .12), (-1.6, .7, .05), (1.0, .7, .05)], frente=1.445, ruedas=(1.36, -1.30), r=.318),
 'compacto': dict(largo_=3.92, ancho=1.72, bajo=[(1.92, .22, .10), (1.96, .46, .10), (1.90, .74, .14), (1.50, .88, .4), (.88, .985, .3), (-1.5, 1.02, .4), (-1.90, .98, .10), (-1.95, .60, .12), (-1.96, .40, .10), (-1.86, .24, .1)], techo=[(1.12, .90, .05), (.25, 1.475, .30), (-.95, 1.49, .5), (-1.55, 1.43, .14), (-1.90, .96, .10), (-1.7, .7, .05), (1.0, .7, .05)], frente=1.492, ruedas=(1.24, -1.24), r=.305, cint=.955, hombro=.66),
 'suv': dict(largo_=4.42, ancho=1.84, bajo=[(2.15, .28, .10), (2.20, .55, .10), (2.14, .86, .14), (1.70, 1.00, .4), (1.05, 1.08, .3), (-1.6, 1.10, .4), (-2.12, 1.08, .10), (-2.20, .70, .12), (-2.20, .46, .10), (-2.08, .30, .1)], techo=[(1.18, .98, .05), (.38, 1.635, .28), (-1.0, 1.66, .5), (-1.80, 1.60, .16), (-2.13, 1.06, .10), (-1.9, .8, .05), (1.0, .8, .05)], frente=1.658, ruedas=(1.33, -1.32), r=.352, cint=1.045, hombro=.75, suelo=.25, atecho=.64),
 'camioneta': dict(largo_=5.24, ancho=1.88, bajo=[(2.55, .34, .10), (2.61, .62, .10), (2.56, .95, .12), (2.15, 1.05, .3), (1.42, 1.11, .2), (-.70, 1.11, .1), (-2.55, 1.10, .05), (-2.60, .80, .05), (-2.60, .52, .08), (-2.48, .38, .1)], techo=[(1.55, 1.0, .05), (.80, 1.70, .26), (-.35, 1.755, .4), (-.72, 1.70, .12), (-.86, 1.05, .05), (-.8, .8, .05), (1.4, .8, .05)], frente=1.752, ruedas=(1.62, -1.55), r=.378, cint=1.075, hombro=.80, suelo=.32, atecho=.66, caja_b=((0, 1.05, -1.70), (.72, .42, .80))),
 'furgon': dict(largo_=5.45, ancho=1.98, bajo=[(2.62, .28, .10), (2.71, .55, .12), (2.66, .92, .16), (2.25, 1.14, .25), (1.70, 1.30, .2), (-2.66, 1.30, .05), (-2.70, .80, .05), (-2.70, .46, .08), (-2.60, .30, .08)], techo=[(2.02, 1.12, .05), (1.28, 2.05, .34), (.70, 2.26, .4), (-2.50, 2.30, .16), (-2.69, 1.9, .5), (-2.69, .9, .03), (1.8, .9, .05)], frente=2.295, ruedas=(1.80, -1.65), r=.352, cint=1.20, hombro=.86, suelo=.26, atecho=.80),
}
def zona_auto(o):
    A = o['ancho'] / 2; s = o.get('suelo', .19)
    def z(Y, N): d = np.min([np.hypot(Y[:, 1] - o['r'], Y[:, 2] - w) for w in o['ruedas']], 0); return np.where(((d < o['r'] * 1.158) & (np.abs(Y[:, 0]) < A + .02) & (Y[:, 1] < o['r'] * 2.4) & (np.abs(N[:, 0]) < .6)) | (Y[:, 1] < s + .06) & (N[:, 1] < -.5) | ((np.abs(Y[:, 0]) < A - .25) & (Y[:, 1] < o['r'] * 2.1) & (np.abs(Y[:, 2]) < o['largo_'] / 2 - .3)), NEGRO, CHAPA)
    return z
for n, o in AUTOS.items(): L, A = o['largo_'] / 2, o['ancho'] / 2; hace(n, auto(**o), ((-A - .22, .1, -L - .08), (A + .22, o['frente'] + .06, L + .08)), .018, (7600, 1700, 420), zona_auto(o), det=lambda X, o=o: np.maximum(.25 + .35 * suave(.0, .3, np.abs(X[:, 2]) - 1.0), np.max([suave(1.45, 1.25, np.hypot(X[:, 1] - o['r'], X[:, 2] - w) / o['r']) for w in o['ruedas']], 0) * (np.abs(X[:, 0]) > o['ancho'] / 2 - .1)))

# ───── colectivo y camiones ─────
def bus(P):
    a = ab(P); x, y, z = a[:, 0], a[:, 1], a[:, 2]; d = corta(corta(LB(z, y), AB_(x, z), .07), FB(x, y), .07)
    for w in (3.15, -2.55): q = np.hypot(y - .48, z - w); d = resta(d, np.maximum(q - .60, .92 - x), .03)
    d = une(d, caja(P, (0, 3.06, -1.6), (.80, .13, 1.5), .08), .03); d = np.minimum(d, unen([cono(a, (1.16, 2.60, 5.28), (1.32, 2.45, 5.62), .025, .025), caja(a, (1.33, 2.20, 5.62), (.10, .22, .06), .04)], .02)); return d
LB = Perfil([(5.42, .30, .1), (5.50, .80, .15), (5.44, 1.6, .8), (5.22, 2.86, .30), (4.6, 3.02, .4), (-5.2, 3.02, .2), (-5.44, 2.75, .3), (-5.46, .60, .1), (-5.36, .36, .1)], .1); AB_ = Perfil(simetrico([(.98, 5.50, .5), (1.25, 5.0, .4), (1.25, -5.1, .4), (1.05, -5.46, .3)]), .1); FB = Perfil(simetrico([(1.18, .28, .06), (1.25, .6, .2), (1.25, 1.6, .4), (1.20, 2.70, .2), (1.02, 3.03, .2)]), .1)
def zona_rec(w, r, A): return lambda Y, N: np.where((np.min([np.hypot(Y[:, 1] - r, Y[:, 2] - q) for q in w], 0) < r * 1.27) & ((np.abs(N[:, 0]) < .6) & (np.abs(Y[:, 0]) < A + .01) | (np.abs(Y[:, 0]) < A - .12)) & (Y[:, 1] < r * 2.5), NEGRO, CHAPA)
hace('colectivo', bus, ((-1.46, .2, -5.55), (1.46, 3.25, 5.75)), .034, (6500, 1500, 300), zona_rec((3.15, -2.55), .48, 1.25), esc=1.5)
LC = Perfil([(4.02, .42, .1), (4.12, .75, .12), (4.10, 1.45, .3), (3.86, 2.52, .28), (3.4, 2.72, .3), (2.35, 2.72, .15), (2.28, 2.3, .1), (2.28, .60, .1), (2.6, .42, .1)], .1); AC = Perfil(simetrico([(1.02, 4.11, .28), (1.19, 3.7, .3), (1.19, 2.28, .05)]), .05); FC = Perfil(simetrico([(1.10, .40, .08), (1.20, .7, .2), (1.19, 1.5, .4), (1.10, 2.45, .25), (.90, 2.73, .2)]), .1)
def cabina(P):
    a = ab(P); x, y, z = a[:, 0], a[:, 1], a[:, 2]; d = corta(corta(LC(z, y), AC(x, z), .06), FC(x, y), .06); q = np.hypot(y - .48, z - 3.02); d = resta(d, np.maximum(q - .60, .80 - x), .03); d = une(d, caja(P, (0, 2.78, 2.95), (.88, .22, .55), .16), .10)
    return np.minimum(d, unen([cono(a, (1.12, 2.20, 3.80), (1.36, 2.24, 3.92), .022, .022), cono(a, (1.12, 1.60, 3.86), (1.36, 1.66, 3.94), .022, .022), caja(a, (1.38, 1.95, 3.93), (.095, .26, .055), .04)], .02))
hace('cabina', cabina, ((-1.52, .35, 2.2), (1.52, 3.08, 4.2)), .024, (5200, 1200, 200), zona_rec((3.02,), .48, 1.2), esc=1.2)
def chasis(P):
    a = ab(P); d = np.minimum(caja(a, (.42, .78, -.75), (.05, .12, 3.25), .01), caja(P, (0, .78, -3.95), (1.15, .06, .05), .01)); d = np.minimum(d, caja(a, (1.02, .72, .95), (.20, .24, .52), .10)); d = np.minimum(d, caja(a, (1.0, .52, -3.98), (.16, .06, .03), .01)); d = np.minimum(d, cil(P, (0, .48, -2.2), .10, .9)); d = np.minimum(d, np.minimum(caja(a, (1.15, .62, -.55), (.02, .025, .9), .008), caja(a, (1.15, .82, -.55), (.02, .025, .9), .008))); q = np.hypot(P[:, 1] - .48, P[:, 2] + 2.2); return np.minimum(d, np.maximum(np.maximum(np.abs(q - .60) - .018, np.abs(a[:, 0] - .97) - .24), .62 - P[:, 1]))
hace('chasis', chasis, ((-1.3, .36, -4.1), (1.3, 1.15, 2.6)), .026, (3600, 700, 120), NEGRO)
def furgon_c(P): a = ab(P); d = caja(P, (0, 2.18, -.98), (1.24, 1.22, 3.10), .035); d = np.minimum(d, caja(a, (1.235, 2.18, -4.06), (.03, 1.23, .035), .01)); d = d + .006 * (np.abs(((P[:, 2] / .62) % 1) - .5) > .47) * (a[:, 0] > 1.2) * (np.abs(P[:, 1] - 2.18) < 1.1); return d
hace('caja', furgon_c, ((-1.30, .92, -4.15), (1.30, 3.45, 2.18)), .042, (1600, 420, 80), COLOR2, esc=1.5)
def tolva(P):
    a = ab(P); d = np.maximum(caja(P, (0, 1.72, -.98), (1.24, .76, 3.10), .04), -caja(P, (0, 1.88, -.98), (1.17, .80, 3.03), .04)); n = np.abs(((P[:, 2] + .98) / .885 % 1) - .5); d = np.minimum(d, np.maximum(np.maximum((.5 - n) * .885 - .045, np.abs(a[:, 0] - 1.265) - .035), np.abs(P[:, 1] - 1.72) - .72)); d = np.minimum(d, caja(a, (1.25, 2.47, -.98), (.05, .045, 3.12), .02)); gr = np.maximum(P[:, 1] - 2.36 - .10 * np.cos(P[:, 0] * 1.4) * np.cos((P[:, 2] + .98) * .55) - .05 * ruido(P, 2.2), caja(P, (0, 1.6, -.98), (1.19, 1.2, 3.05), .02)); return np.minimum(d, gr)
hace('tolva', tolva, ((-1.34, .92, -4.15), (1.34, 2.62, 2.2)), .036, (3400, 700, 100), lambda Y, N: np.where((np.abs(Y[:, 0]) < 1.165) & (np.abs(Y[:, 2] + .98) < 3.02) & (Y[:, 1] > 1.5), INTERIOR, COLOR2), esc=1.5)
def cisterna(P):
    a = ab(P); q = P - V(0, 1.98, -.98); r = np.sqrt((q[:, 0] / 1.18) ** 2 + (q[:, 1] / .95) ** 2); d = np.maximum((r - 1) * 1.0, np.abs(q[:, 2]) - 3.02 + (r ** 2) * .16) - .02; d = d - .014 * (np.abs(((q[:, 2] / 1.0) % 1) - .5) > .46); d = une(d, caja(P, (0, 2.93, -.98), (.32, .06, 2.3), .03), .03)
    for z in (-2.4, -.98, .45): d = np.minimum(d, np.maximum(np.hypot(P[:, 0], P[:, 2] - z) - .24, np.abs(P[:, 1] - 3.02) - .08) - .01)
    return np.minimum(np.minimum(d, caja(a, (.55, 1.0, -.98), (.06, .16, 2.7), .02)), caja(a, (1.1, 1.18, -.98), (.12, .02, 2.8), .01))
hace('cisterna', cisterna, ((-1.32, .8, -4.15), (1.32, 3.2, 2.2)), .036, (3000, 650, 100), COLOR2, esc=1.5)

# ───── ruedas ─────
def rueda(P, r, m, tipo):
    x = P[:, 0]; ro = np.hypot(P[:, 1], P[:, 2]); an = np.arctan2(P[:, 1], P[:, 2]); g = np.stack([np.abs(x) - m, ro - r], 1) + r * .11; t = largo(np.maximum(g, 0)) + np.minimum(g.max(1), 0) - r * .11; li = .66 if tipo == 'auto' else .60 if tipo == 'camion' else .56; t = resta(t, np.maximum(ro - r * li, -(x - m * .10)), .006 * r / .3)
    if tipo == 'tractor': t = t - .055 * r * (np.sin(an * 22 + np.sign(x) * np.abs(x) * 9 / m) > .15) * suave(r * .84, r * .93, ro)
    else: t = t + .007 * r / .32 * (np.abs(np.abs(x) - m * .38) < m * .07) * (ro > r * .9) 
    if tipo == 'auto': s = np.abs(((an / (2 * np.pi / 10)) % 1) - .5); disco = np.maximum(np.abs(x - m * .62 + .05 * (1 - ro / r) * .6) - .012, np.maximum(ro - r * .66, np.where(ro > r * .20, (np.abs((an / (2 * np.pi / 5)) % 1 - .5) - (.17 + .10 * np.clip((ro / r - .45) / .2, 0, 1))) * ro * 1.0, -1))); d = une(disco, np.maximum(np.abs(ro - r * .635) - .009, np.abs(x - m * .45) - m * .50), .012); d = une(d, bola(P, (m * .50, 0, 0), r * .12), .01); d = np.minimum(d, np.maximum(ro - r * .44, np.abs(x - m * .05) - .012))
    elif tipo == 'camion': d = np.abs(x - m * .15 - .16 * suave(r * .46, r * .24, ro)) - .012; d = np.maximum(d, ro - r * .58); d = une(d, np.maximum(np.abs(ro - r * .575) - .012, np.abs(x - m * .55) - m * .45), .012); d = np.maximum(d, -np.maximum((np.hypot(ro * np.cos((an % (np.pi / 4)) - np.pi / 8) - r * .46, ro * np.sin((an % (np.pi / 4)) - np.pi / 8)) - .035), -1)); d = np.minimum(d, np.maximum(ro - r * .15, np.abs(x - .13) - .09) - .008); tu = np.hypot(ro * np.cos((an % (np.pi / 5)) - np.pi / 10) - r * .27, ro * np.sin((an % (np.pi / 5)) - np.pi / 10)) - .014; d = np.minimum(d, np.maximum(tu, np.abs(x - m * .15 - .15) - .035))
    else: d = np.maximum(np.abs(x - m * .1 - .12 * suave(r * .45, r * .2, ro) * r) - .016, ro - r * .54); d = une(d, np.maximum(np.abs(ro - r * .535) - .014, np.abs(x) - m * .9), .015); d = np.minimum(d, np.maximum(ro - r * .13, np.abs(x) - m * .5) - .01)
    return np.minimum(t, d)
for n, r, m, t, tr in (('rueda', .32, .105, 'auto', (2600, 420, 60)),):
    li = {'auto': .665, 'camion': .605, 'tractor': .565}[t]; hace(n, lambda P: rueda(P, r, m, t), ((-m - .03, -r - .03, -r - .03), (m + .03, r + .03, r + .03)), r / 58, tr, lambda Y, N: np.where(np.hypot(Y[:, 1], Y[:, 2]) < r * li, LLANTA, CAUCHO), esc=.4)

# ───── tractor ─────
HT = Perfil([(1.95, .78, .06), (2.02, 1.25, .16), (1.86, 1.42, .2), (.55, 1.56, .1), (.50, .80, .05)], .05); CT = Perfil([(.62, 1.45, .05), (.52, 2.52, .10), (-.72, 2.55, .10), (-.92, 1.45, .06), (-.6, .85, .1), (.45, .85, .1)], .08)
def tractor(P):
    a = ab(P); x, y, z = a[:, 0], a[:, 1], a[:, 2]; d = corta(HT(z, y), x - .36 + .04 * suave(1.2, 2.0, z), .06); c = corta(CT(z, y), x - .72 + .07 * suave(1.4, 2.5, y), .05); d = une(d, c, .02); d = une(d, caja(P, (0, 2.62, -.12), (.76, .065, .84), .05), .02); q = np.hypot(y - .82, z + .72); d = une(d, np.maximum(np.maximum(np.abs(q - .95) - .022, np.abs(x - .93) - .25), np.maximum(.75 - y + (z + .72) * .4, -1)), .03)
    d = np.minimum(d, caja(P, (0, .70, .55), (.26, .20, 1.35), .06)); d = np.minimum(d, cil(P, (0, .52, 1.35), .07, .78)); d = np.minimum(d, cil(P, (0, .82, -.72), .14, .75)); d = np.minimum(d, np.minimum(cono(P, (.30, 1.4, 1.05), (.30, 2.35, 1.05), .045, .045), cono(P, (.30, 1.6, 1.05), (.30, 1.95, 1.05), .075, .075))); d = np.minimum(d, unen([caja(a, (.62, .62, .20), (.14, .03, .2), .015), caja(a, (.62, .92, .10), (.14, .03, .2), .015)], .01)); return np.minimum(d, caja(a, (.12, .60, -1.35), (.03, .05, .35), .02))
def zt(Y, N): x, y, z = np.abs(Y[:, 0]), Y[:, 1], Y[:, 2]; return np.where((y < .92) & (x < .85) & ~((q := np.hypot(y - .82, z + .72)) > .90) | (y < .75), NEGRO, np.where((np.abs(Y[:, 0] - .30) < .09) & (y > 1.58) & (z > .9), ACERO, CHAPA))
hace('tractor', tractor, ((-1.24, .4, -1.78), (1.24, 2.74, 2.1)), .026, (6500, 1500, 300), zt)

# ───── barras de luces ─────
hace('barral', lambda P: une(caja(P, (0, .055, 0), (.56, .052, .13), .045), caja(P, (0, .01, 0), (.48, .03, .08), .01), .01), ((-.6, -.03, -.16), (.6, .13, .16)), .011, (500, 120), lambda Y, N: np.where((np.abs(Y[:, 0]) > .10) & (Y[:, 1] > .025), BARRA, NEGRO))

# ───── avión y barco: superficies regladas ─────
def tira(rings, tapas=True, zona=BLANCO, cerr=True):  # une anillos de puntos con el mismo número de lados
    R = np.array(rings, F); m, n = R.shape[:2]; X = R.reshape(-1, 3); T = []
    for i in range(m - 1):
        for k in range(n if cerr else n - 1): a, b = i * n + k, i * n + (k + 1) % n; T += [(a, b, a + n), (b, b + n, a + n)]
    if tapas:
        for i, s in ((0, 1), (m - 1, -1)): c = len(X); X = np.concatenate([X, R[i].mean(0)[None]]); T += [((i * n + (k + 1) % n), i * n + k, c) if s > 0 else (i * n + k, i * n + (k + 1) % n, c) for k in range(n)]
    return pone(X, np.array(T), zona)
def pone(X, T, zona, duro=.75):  # normales suaves salvo en los cantos vivos
    X = np.asarray(X, F); f = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); f = np.nan_to_num(f); l = largo(f); ok = l > 1e-9; T, f, l = T[ok], f[ok], l[ok]; u = f / l[:, None]; key = np.round(X, 4); _, ix = np.unique(key, axis=0, return_inverse=True); ix = ix.reshape(-1); por = {}
    for t in range(len(T)):
        for v in T[t]: por.setdefault(ix[v], []).append(t)
    Y, N, O, ya = [], [], [], {}
    for t in range(len(T)):
        r = []
        for v in T[t]:
            n = sum((f[q] for q in por[ix[v]] if u[q] @ u[t] > duro), np.zeros(3)); n = n / max(np.sqrt(n @ n), 1e-9); k = (ix[v], *np.round(n, 2))
            if k not in ya: ya[k] = len(Y); Y.append(X[v]); N.append(n)
            r.append(ya[k])
        O.append(r)
    Y, N = np.array(Y, F), np.array(N, F); return {'POSITION': Y, 'NORMAL': n8(N), '_DATO': dato(Y, N, zona, np.ones(len(Y))), 'tri': np.array(O, np.int32)}
def bloque(c, m, zona, bisel=0, arriba=1.): # caja con cantos biselados y, si se quiere, más angosta arriba
    x, y, z = m; b = bisel; an = [(x, z - b), (x - b, z), (-x + b, z), (-x, z - b), (-x, -z + b), (-x + b, -z), (x - b, -z), (x, -z + b)] if b else [(x, z), (-x, z), (-x, -z), (x, -z)]; an = an[::-1]; an = an[::-1]; r = [[(c[0] + p * e, c[1] + s * y, c[2] + q * e) for p, q in an] for s, e in ((-1, 1), (1, arriba))]; return tira(r, True, zona)
def palo(a, b, r, zona, n=8, r2=None):
    a, b = V(*a), V(*b); u = (b - a) / largo(b - a); s = np.cross(u, V(0, 1, 0) if abs(u[1]) < .9 else V(1, 0, 0)); s /= largo(s); w = np.cross(u, s); return tira([[p + (s * np.cos(g) + w * np.sin(g)) * q for g in np.linspace(0, 2 * np.pi, n, endpoint=False)] for p, q in ((a, r), (b, r if r2 is None else r2))], True, zona)
def espeja(p): q = {k: v.copy() for k, v in p.items()}; q['POSITION'][:, 0] *= -1; q['NORMAL'][:, 0] *= -1; q['tri'] = q['tri'][:, ::-1].copy(); return q
def aro(z, rx, ry, y, n): g = np.linspace(0, 2 * np.pi, n, endpoint=False); return [(-np.cos(t) * rx, y + np.sin(t) * ry, z) for t in g]
def ala(p0, p1, c0, c1, e, zona, n=9, vert=False, paso=5):  # superficie con perfil de ala entre raíz y punta
    s = np.linspace(0, np.pi, n); xs = .5 * (1 + np.cos(s)); pf = [(x, .6 * (.2969 * np.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1015 * x ** 4) * 1.0) for x in xs]; pf = [(x, t * 1.1) for x, t in pf] + [(x, -t * .8) for x, t in pf[-2:0:-1]]; r = []
    for k in np.linspace(0, 1, paso): p = V(*p0) + (V(*p1) - V(*p0)) * k; c = c0 + (c1 - c0) * k; w = e / .12 * (1 - .35 * k); r.append([(p[0] + (t * c * w if vert else 0), p[1] + (0 if vert else t * c * w), p[2] + (.35 - x) * c) for x, t in pf])
    r.append([tuple(V(*p1) * np.array([1, 1, 1]) + V(.06 if not vert else 0, .02 if not vert else .06, (.35 - x) * c1 * .8)) for x, t in pf]); q = tira(r, True, zona); return q
def avion(d):
    n = (28, 14)[d]; pr = [(12.6, .05, .06, 2.02), (12.45, .28, .26, 2.02), (12.0, .62, .55, 2.06), (11.2, 1.0, .92, 2.16), (10.2, 1.25, 1.24, 2.30), (9.0, 1.36, 1.38, 2.38), (4, 1.38, 1.40, 2.40), (-4, 1.38, 1.40, 2.40), (-6.5, 1.32, 1.30, 2.50), (-9.0, 1.02, .98, 2.76), (-11.2, .58, .60, 3.06), (-12.6, .24, .28, 3.28), (-13.0, .08, .10, 3.34)]
    l = [tira([aro(z, a, b, y, n) for z, a, b, y in pr], True, BLANCO)]
    w = ala((1.0, 1.62, 1.4), (12.6, 2.25, -1.6), 4.1, 1.35, .13, ACERO, (11, 7)[d]); l += [w, espeja(w)]; t = ala((.35, 3.20, -10.7), (4.5, 3.45, -12.1), 2.0, .95, .10, ACERO, (9, 5)[d]); l += [t, espeja(t)]; l.append(ala((0, 3.2, -9.6), (0, 7.1, -12.3), 3.6, 1.5, .11, COLOR2, (9, 5)[d], True)); l.append(ala((0, 2.9, -7.4), (0, 4.0, -9.3), 3.4, 1.4, .07, COLOR2, 5, True, 2))
    q = tira([aro(z, a, a, 1.02, (18, 10)[d]) for z, a in ((2.95, .52), (3.10, .62), (2.8, .72), (1.6, .74), (.4, .58), (.0, .44))], False, BLANCO); q = junta([q, tira([aro(z, a, a, 1.02, (18, 10)[d]) for z, a in ((2.95, .53), (2.3, .50), (2.28, .05))], False, NEGRO), tira([aro(z, a, a, 1.02, 12) for z, a in ((.9, .40), (-.5, .22), (-.9, .05))], False, ACERO), bloque((0, 1.60, 1.4), (.07, .30, 1.0), BLANCO)]); q['POSITION'][:, 0] += 4.3; q['POSITION'][:, 1] += .02; l += [q, espeja(q)]
    for x, z, r in ((0, 9.2, .30), (2.0, -.6, .42), (-2.0, -.6, .42)):
        l.append(palo((x, r, z), (x * .98, 1.7, z + .1), .07, ACERO, 8)); 
        for s in (-1, 1): l.append(palo((x + s * .10, r, z), (x + s * (.28 if r > .35 else .22), r, z), r, CAUCHO, (18, 10)[d])); l.append(palo((x + s * (.281 if r > .35 else .221), r, z), (x + s * (.285 if r > .35 else .225), r, z), r * .5, LLANTA, 10))
    return junta(l)
def barco(d):  # granelero chico, de unos cuarenta metros. La línea de flotación está en y = 0
    n = (15, 9)[d]; r = []
    for z, w, q, h, f in ((20.4, .06, .02, 4.6, 0), (19.2, 1.30, .22, 4.45, .2), (17.4, 2.55, .90, 4.25, .5), (14.8, 3.45, 2.2, 3.7, .8), (11.5, 3.90, 3.25, 3.0, 1), (6, 4.0, 3.75, 2.75, 1), (-4, 4.0, 3.80, 2.7, 1), (-13, 4.0, 3.55, 2.7, 1), (-16.8, 3.80, 2.4, 2.9, .9), (-19.0, 3.45, 1.1, 3.1, .6), (-20.2, 2.9, .3, 3.2, .2)):
        y0 = -2.2 if f > .9 else -2.2 + (1 - f) * 1.7; pt = [(0, y0), (q * .7, y0), (q, y0 + .35), ((q + w) / 2 if f < 1 else w * .985, -.6), (w * (.9 + .1 * f), .35), (w, h * .6), (w, h)]; k = np.linspace(0, len(pt) - 1, n); m = [(np.interp(j, range(len(pt)), [p[0] for p in pt]), np.interp(j, range(len(pt)), [p[1] for p in pt])) for j in k]; r.append([(-a, b, z) for a, b in m[::-1]] + [(a, b, z) for a, b in m[1:]])
    c = tira(r, False, CHAPA, False); c['tri'] = c['tri'][:, ::-1] if False else c['tri']; l = [c, tira([[(-a, b, r[-1][0][2]) for a, b, _ in r[-1]], [(0, b, r[-1][0][2]) for a, b, _ in r[-1]]], False, CHAPA, False)]
    cu = []; T = []
    for i, a in enumerate(r): cu += [(-a[-1][0] * .985, a[-1][1] - .75, a[0][2]), (a[-1][0] * .985, a[-1][1] - .75, a[0][2])]
    for i in range(len(r) - 1): T += [(2 * i, 2 * i + 1, 2 * i + 2), (2 * i + 1, 2 * i + 3, 2 * i + 2)]
    l.append(pone(cu, np.array(T), CUBIERTA)); l.append(pone([p for p in cu], np.array(T)[:, ::-1], CUBIERTA))
    b_ = [(p[-1][0], p[-1][1], p[0][2]) for p in r]
    for i in range(len(b_) - 1):
        for s in (1, -1): l.append(palo((s * b_[i][0], b_[i][1], b_[i][2]), (s * b_[i + 1][0], b_[i + 1][1], b_[i + 1][2]), .075, CHAPA, 5))
    for z in (10.4, 4.4, -1.6, -7.6): l.append(bloque((0, 2.72, z), (2.85, .72, 2.45), COLOR2, .12)); l.append(bloque((0, 3.52, z), (2.98, .12, 2.58), COLOR2, .12)); l += [bloque((x, 3.70, z), (.05, .07, 2.5), COLOR2) for x in (-1.9, -.95, 0, .95, 1.9)] if d == 0 else []
    for y, x, z0, z1 in ((3.35, 3.35, -18.6, -12.6), (5.75, 3.2, -18.0, -12.9), (8.05, 3.05, -17.4, -13.1)): l.append(bloque((0, y, (z0 + z1) / 2), (x, 1.2, (z1 - z0) / 2), BLANCO, .15)); l.append(bloque((0, y + 1.22, (z0 + z1) / 2 + .1), (x + .22, .05, (z1 - z0) / 2 + .35), BLANCO, .15))
    l.append(bloque((0, 9.35, -13.9), (4.15, .06, .9), BLANCO)); l.append(bloque((0, 10.2, -17.2), (1.0, 1.6, 1.1), COLOR2, .35, .88)); l.append(bloque((0, 11.85, -17.2), (.92, .16, 1.0), NEGRO, .3)); l.append(palo((0, 9.3, -14.6), (0, 13.6, -14.8), .09, BLANCO, 8, .05)); l.append(palo((-1.2, 12.1, -14.7), (1.2, 12.1, -14.7), .04, BLANCO, 6)); l.append(bloque((0, 12.75, -14.6), (.7, .07, .09), NEGRO))
    l.append(palo((0, 3.4, 16.6), (0, 9.2, 16.6), .11, BLANCO, 8, .06)); l.append(bloque((0, 4.1, 17.2), (1.1, .4, .5), CUBIERTA, .1))
    for z in (7.4, -4.6): l.append(palo((0, 2, z), (0, 8.3, z), .34, COLOR2, 12, .28)); l.append(bloque((0, 8.0, z), (.62, .75, .62), COLOR2, .12)); l.append(palo((.0, 8.0, z + .4), (0, 9.6, z + 7.6 if z > 0 else z + 7.2), .16, COLOR2, 8, .09)); l.append(palo((0, 8.7, z), (0, 9.6, z + 7.4 if z > 0 else z + 7.0), .02, NEGRO, 4))
    for s in (1, -1):
        for i in range(0, 25) if d == 0 else []: z = -12 + i * 1.12; l.append(palo((s * 3.93, 2.6, z), (s * 3.93, 3.55, z), .025, BLANCO, 4))
        for y in (3.1, 3.55): l.append(palo((s * 3.93, y, -12.3), (s * 3.93, y, 14.0 if False else 12.0), .025, BLANCO, 4))
        l.append(tira([[(s * 3.62 + a, 6.2 + b, z) for a, b in ((.5, 0), (.35, .32), (-.35, .32), (-.5, 0), (-.3, -.45), (.3, -.45))][::1] for z in (-17.5, -17.2, -15.2, -14.9)], True, INTERIOR)); 
        for y in (9.35, 9.8, 10.2): l.append(palo((s * 3.0, y, -17.2), (s * 3.0, y, -13.3), .022, BLANCO, 4))
    return junta(l)
for n, f, e in (('avion', avion, 1), ('barco', barco, 1)):
    if PIDE and n not in PIDE: continue
    for d in (0, 1): PIEZAS['%s_%d' % (n, d)] = f(d); print(n, len(PIEZAS['%s_%d' % (n, d)]['tri']))

# ───── ruedas de camión y de tractor, torneadas ─────
def torno(pf, n, zona): g = np.linspace(0, 2 * np.pi, n, endpoint=False); return tira([[(x, ro * np.cos(t), ro * np.sin(t)) for t in g] for x, ro in pf], False, zona)
def rueda_g(d, tr):
    n = (36, 18, 10)[d]; r, m = (.82, .22) if tr else (.48, .145); li = r * (.56 if tr else .60)
    cu = [(-m * .80, li), (-m * .98, r * .74), (-m, r * .84), (-m * .90, r * (.93 if tr else .965)), (-m * .72, r * (.955 if tr else .995)), (m * .72, r * (.955 if tr else .995)), (m * .90, r * (.93 if tr else .965)), (m, r * .84), (m * .98, r * .74), (m * .80, li)]
    if d == 0 and not tr: cu[5:5] = [(x * m, r * k) for x, k in ((-.44, .995), (-.40, .965), (-.34, .965), (-.30, .995), (-.05, .995), (-.03, .965), (.03, .965), (.05, .995), (.30, .995), (.34, .965), (.40, .965), (.44, .995))]
    if d == 2: cu = [cu[0], cu[2], cu[4], cu[5], cu[7], cu[9]] if tr or d else cu
    ll = [(m * .80, li), (m * .84, li * .97), (m * .78, li * .93), (m * .10, li * .88), (m * .02, li * .80), (m * .30, li * .55), (m * .62, li * .40), (m * .64, li * .33)] if not tr else [(m * .80, li), (m * .84, li * .97), (m * .5, li * .90), (m * .05, li * .84), (m * .05, li * .62), (m * .32, li * .46), (m * .34, li * .30)]
    if d == 2: ll = [ll[0], ll[4], ll[-1]]
    cu, ll = cu[::-1], ll[::-1]; l = [torno(cu, n, CAUCHO), torno(ll, n, LLANTA), torno([(-m * .5, 1e-3), (-m * .5, li * .9), (-m * .80, li)][::-1], n, NEGRO)]; h = li * .33; x0 = ll[0][0]; l.append(torno([(x0 + .05 * r, 1e-3), (x0 + .05 * r, h * .72), (x0 + .03 * r, h * .86), (x0 - .01, h * .9), (x0, h * 1.02)], n, LLANTA if not tr else NEGRO))
    if d == 0:
        for i in range(10 if not tr else 8): t = 2 * np.pi * i / (10 if not tr else 8); c = np.array([np.cos(t), np.sin(t)]) * li * (.475 if not tr else .54); x = np.interp(li * (.475 if not tr else .54), [q[1] for q in ll], [q[0] for q in ll]); l.append(palo((x - .01, *c), (x + .022, *c), .014 if not tr else .020, ACERO, 6))
    if d < 2 and not tr:
        for i in range(8):  # aberturas del disco
            t = 2 * np.pi * (i + .5) / 8; g = np.linspace(0, 2 * np.pi, 8, endpoint=False); y = li * .70 + np.cos(g) * .030; w = np.sin(g) * .042; x = np.interp(y, [q[1] for q in ll], [q[0] for q in ll]) + .004; p = [(a, b * np.cos(t) - c * np.sin(t), b * np.sin(t) + c * np.cos(t)) for a, b, c in zip(x, y, w)]; l.append(pone(p, np.array([(0, k, k + 1) for k in range(1, 7)]), NEGRO)); l.append(pone(p, np.array([(0, k + 1, k) for k in range(1, 7)]), NEGRO))
    if tr and d < 2:
        for i in range(20):
            for s in (1, -1):
                t0 = 2 * np.pi * (i + (.5 if s < 0 else 0)) / 20; p = []
                for x, ro, dt in ((-.012 * s, r * .935, 0), (m * .72, r * .935, .17), (m * 1.02, r * .84, .23)):
                    for k, e in ((.0, -.034), (.0, .034), (.062, .026), (.062, -.026)): t = t0 + dt + e; R_ = ro + k * r * (1 if x < m * .9 else .55); p.append((s * x * (1 + (k > 0) * .02) if x > 0 else s * -abs(x), R_ * np.cos(t), R_ * np.sin(t)))
                T = []
                for a in (0, 4):
                    for k in range(4): T += [(a + k, a + (k + 1) % 4, a + 4 + k), (a + (k + 1) % 4, a + 4 + (k + 1) % 4, a + 4 + k)]
                T += [(0, 2, 1), (0, 3, 2), (8, 9, 10), (8, 10, 11)]; p, T = np.array(p), np.array(T); fc_ = np.cross(p[T[:, 1]] - p[T[:, 0]], p[T[:, 2]] - p[T[:, 0]]); vol = (fc_ * (p[T].mean(1) - p.mean(0))).sum(); l.append(pone(p, T if vol > 0 else T[:, ::-1], CAUCHO))
    q = junta(l); X = q['POSITION']; ro = np.hypot(X[:, 1], X[:, 2]); z = q['_DATO'][:, 0]; q['_DATO'][:, 1] = np.where(z == LLANTA, 90 + 165 * np.clip(X[:, 0] / (m * .8), 0, 1), np.where((z == CAUCHO) & (ro > r * .975) if not tr else ro > r * .95, 255, 170)).astype(np.uint8); return q
for n, tr in (('ruedac', False), ('ruedat', True)):
    if PIDE and n not in PIDE: continue
    for d in (0, 1, 2): PIEZAS['%s_%d' % (n, d)] = rueda_g(d, tr); print(n, len(PIEZAS['%s_%d' % (n, d)]['tri']))

# ───── vaca ─────
HV = ['cuerpo', 'pecho', 'cuello', 'cabeza', 'brazoI', 'canaI', 'brazoD', 'canaD', 'musloI', 'garronI', 'musloD', 'garronD', 'cola']
RV = dict(cuerpo=(0, 1.08, -.35), pecho=(0, 1.08, .25), cuello=(0, 1.16, .66), cabeza=(0, 1.36, 1.12), brazoI=(.17, .86, .50), canaI=(.17, .44, .50), musloI=(.17, .92, -.62), garronI=(.18, .50, -.74), cola=(0, 1.32, -.93)); RV.update(brazoD=(-.17, .86, .50), canaD=(-.17, .44, .50), musloD=(-.17, .92, -.62), garronD=(-.18, .50, -.74))
def vaca(P):
    a = ab(P); x, y, z = a[:, 0], a[:, 1], a[:, 2]; q = P[:, [0, 2, 1]].copy(); d, _ = tubo(P, [(0, 1.06, -.86), (0, 1.03, -.1), (0, 1.05, .66)], [(0, .17, .20, .19, .19), (.12, .26, .27, .24, .24), (.40, .30, .33, .27, .27), (.80, .28, .40, .325, .325), (1.15, .29, .37, .27, .27), (1.42, .28, .32, .19, .19), (1.53, .20, .22, .13, .13)], 2.4, (0, 1, 0))
    d = une(d, cono(a, (.0, 1.315, -.80), (0, 1.33, .45), .035, .05), .10); d = une(d, bola(a, (.20, 1.27, -.52), .055), .08); d = une(d, bola(a, (.07, 1.26, -.86), .05), .06); d = une(d, elipse(a, (.17, 1.0, -.64), (.10, .23, .20)), .06); d = une(d, elipse(a, (.17, 1.0, .46), (.09, .24, .15)), .06)
    c, _ = tubo(P, [(0, 1.10, .50), (0, 1.24, .86), (0, 1.39, 1.10)], [(0, .19, .26, .13, .13), (.20, .17, .24, .105, .105), (.42, .13, .16, .085, .085), (.68, .10, .11, .075, .075)], 2.1, (0, 1, 0)); d = une(d, c, .10); d = une(d, cono(P, (0, .70, .56), (0, 1.10, 1.0), .030, .026), .07); d = une(d, elipse(P, (0, .80, .66), (.075, .13, .11)), .06); d = une(d, elipse(P, (0, 1.36, .40), (.06, .045, .20)), .07)
    h, _ = tubo(P, [(0, 1.42, 1.07), (0, 1.31, 1.27), (0, 1.17, 1.44)], [(0, .098, .11, .108, .108), (.11, .100, .135, .118, .118), (.25, .076, .112, .088, .088), (.36, .066, .082, .076, .076), (.43, .066, .070, .084, .084), (.49, .045, .046, .062, .062)], 2.4, (0, .85, .5)); d = une(d, h, .05); d = une(d, elipse(a, (.070, 1.29, 1.17), (.034, .085, .085)), .03); d = une(d, elipse(P, (0, 1.165, 1.475), (.076, .056, .046)), .025); d = une(d, elipse(a, (.082, 1.418, 1.165), (.030, .018, .040)), .018); d = resta(d, caja(P, (0, 1.128, 1.50), (.060, .0025, .05), .002), .004); d = une(d, elipse(a, (.100, 1.380, 1.185), (.024, .030, .034)), .02); d = resta(d, elipse(a, (.042, 1.195, 1.500), (.017, .016, .017)), .006)
    o = elipse(a - V(.19, 1.405, 1.07), (0, 0, 0), (.105, .022, .058), giroZ(-.22).T); d = une(d, o, .02); d = np.minimum(d, unen([cono(a, (.055, 1.48, 1.085), (.13, 1.545, 1.10), .022, .018), cono(a, (.13, 1.545, 1.10), (.155, 1.62, 1.14), .018, .006)], .01))
    for r, w in (([(.15, .92, .50), (.17, .66, .51), (.17, .44, .50), (.17, .17, .50), (.17, .06, .53)], [(0, .12, .13, .08, .08), (.22, .092, .095, .074, .070), (.40, .060, .060, .054, .054), (.47, .060, .054, .054, .054), (.56, .046, .046, .042, .042), (.70, .042, .046, .040, .040), (.80, .054, .056, .050, .050), (.87, .058, .058, .053, .053)]), ([(.16, .98, -.62), (.18, .72, -.60), (.18, .50, -.74), (.18, .18, -.70), (.18, .06, -.67)], [(0, .20, .21, .11, .10), (.22, .16, .16, .098, .088), (.42, .082, .080, .062, .056), (.52, .058, .072, .052, .050), (.62, .046, .052, .044, .044), (.80, .044, .048, .042, .042), (.88, .054, .058, .050, .050), (.95, .058, .058, .053, .053)])): d = une(d, tubo(a, r, w, 2.)[0], .05)
    for zz in (.545, -.655): d = np.minimum(d, resta(np.maximum(cono(a, (.17 if zz > 0 else .18, .015, zz + .010), (.17 if zz > 0 else .18, .09, zz - .012), .058, .045), -y), caja(a, (.17 if zz > 0 else .18, .02, zz + .07), (.004, .05, .05), .002), .004))
    d = une(d, elipse(P, (0, .74, -.42), (.125, .115, .15)), .06); d = np.minimum(d, unen([cono(a, (.055, .68, zz), (.058, .60, zz + .005), .014, .010) for zz in (-.36, -.47)], .001)); t = unen([cono(P, (0, 1.33, -.90), (0, 1.20, -1.02), .028, .022), cono(P, (0, 1.20, -1.02), (0, .72, -1.02), .020, .013), elipse(P, (0, .60, -1.02), (.035, .13, .035))], .02); return une(d, t, .01)
def peso_v(X):
    x, y, z = np.abs(X[:, 0]), X[:, 1], X[:, 2]; W = {h: np.zeros(len(X), F) for h in HV}; izq = X[:, 0] >= 0; cola = (z < -.88) * suave(1.36, 1.24, y + (z + .93) * -1.0) * (x < .06) * suave(-.93, -.99, z); r = 1 - cola; ca = suave(1.10, 1.17, z + (y - 1.36) * .35) * suave(.98, 1.03, z + (y > 1.5) * .3); cu = suave(.58, .86, z + (y - 1.16) * .5); ce = suave(-.35, .25, z)
    pd = (z > .2) * suave(1.0, .78, y) * suave(.02, .09, x) * (z < .75) * suave(.72, .62, z); pt = (z < -.2) * suave(1.06, .82, y) * suave(.05, .10, x) * suave(-.40, -.50, z); kd, kt = suave(.50, .38, y), suave(.56, .44, y); rd = r * (1 - pd) * (1 - pt); W['cola'] = cola; W['cabeza'] = rd * ca; W['cuello'] = rd * (1 - ca) * cu; W['pecho'] = rd * (1 - ca) * (1 - cu) * ce; W['cuerpo'] = rd * (1 - ca) * (1 - cu) * (1 - ce)
    for l, e in (('I', izq), ('D', ~izq)): W['brazo' + l] = r * pd * (1 - kd) * e; W['cana' + l] = r * pd * kd * e; W['muslo' + l] = r * pt * (1 - kt) * e; W['garron' + l] = r * pt * kt * e
    M = np.stack([W[h] for h in HV], 1); i = np.argsort(-M, 1)[:, :4]; w = np.take_along_axis(M, i, 1); w /= np.maximum(w.sum(1), 1e-6)[:, None]; w = np.round(w * 255).astype(int); w[:, 0] += 255 - w.sum(1); return i.astype(np.uint8), w.astype(np.uint8)
hace('vaca', vaca, ((-.37, 0, -1.14), (.37, 1.70, 1.66)), .0112, (9000, 1500, 280), lambda Y, N: np.where((Y[:, 1] < .080), 2, np.where((Y[:, 2] > 1.425 + (Y[:, 1] - 1.2) * .4) & (Y[:, 1] < 1.32), 1, np.where((Y[:, 1] > 1.485) & (np.abs(Y[:, 0]) > .06), 3, np.where((Y[:, 1] < .76) & (np.abs(Y[:, 2] + .42) < .17) & (np.abs(Y[:, 0]) < .115), 1, 0)))), det=lambda X: .3 + .7 * suave(.9, 1.1, X[:, 2]))
for k in list(PIEZAS):
    if k.startswith('vaca'): i, w = peso_v(PIEZAS[k]['POSITION']); PIEZAS[k]['_HUESO'] = i; PIEZAS[k]['_PESO'] = w
EX = {'vaca': {'huesos': HV, 'rest': [list(map(float, RV[h])) for h in HV]}}
sal = os.path.join(AQUI, 'vehiculos.glb' if not PIDE else 'prueba.glb'); glb(sal, PIEZAS, EX); print('bytes', os.path.getsize(sal))
