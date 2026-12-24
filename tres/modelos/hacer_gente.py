"""Modela a la gente y guarda gente.glb. Uso, desde esta carpeta:  blender -b --factory-startup -P hacer_gente.py [-- pieza pieza ...]
Cada prenda, peinado o parte del cuerpo es una pieza aparte, con sus huesos ya repartidos. Las cabezas, los peinados y los sombreros sirven para todos los cuerpos."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else '.')
from formas import *
AQUI = os.path.dirname(os.path.abspath(__file__)); PIDE = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
espejo = lambda c: [c, (-c[0], c[1], c[2])]

# ───── esqueletos en reposo: dónde está cada articulación ─────
HUESOS = ['cadera', 'columna', 'pecho', 'cuello', 'cabeza', 'brazoI', 'anteI', 'manoI', 'dedosI', 'brazoD', 'anteD', 'manoD', 'dedosD', 'musloI', 'piernaI', 'pieI', 'puntaI', 'musloD', 'piernaD', 'pieD', 'puntaD', 'pelo', 'cosa']
def esq(s):
    if s == 'M': J = dict(cadera=(0, .95, 0), columna=(0, 1.07, -.01), pecho=(0, 1.21, -.02), cuello=(0, 1.465, -.03), cabeza=(0, 1.575, -.008), brazo=(.176, 1.398, -.022), ante=(.2540, 1.110, -.024), mano=(.3020, .863, .010), dedos=(.3190, .776, .022), muslo=(.092, .925, 0), pierna=(.1, .495, .010), pie=(.102, .088, -.030), punta=(.108, .022, .105), pelo=(0, 1.56, -.05), cosa=(0, 0, 0))
    else: J = dict(cadera=(0, .885, 0), columna=(0, 1.0, -.01), pecho=(0, 1.13, -.02), cuello=(0, 1.362, -.028), cabeza=(0, 1.467, -.008), brazo=(.148, 1.303, -.022), ante=(.2200, 1.038, -.024), mano=(.2640, .811, .006), dedos=(.2790, .731, .017), muslo=(.088, .862, 0), pierna=(.085, .46, .008), pie=(.086, .082, -.028), punta=(.091, .02, .098), pelo=(0, 1.45, -.05), cosa=(0, 0, 0))
    return J
JM, JF = esq('M'), esq('F')
def rest(s):
    J = esq(s); o = []
    for h in HUESOS:
        if h in J: o.append(J[h])
        else: x, y, z = J[h[:-1]]; o.append((x if h[-1] == 'I' else -x, y, z))
    return o

# ───── cabeza. Centro en C; la misma bóveda para todos, así cada peinado le queda a cualquiera ─────
C0 = V(0, 1.627, .012)
def boveda(q, e=0): return une(elipse(q, (0, .042, -.018), (.0745 + e, .086 + e, .093 + e)), elipse(q, (0, .030, .030), (.063 + e, .070 + e, .058 + e)), .03)
CARA = {
 'M': dict(ojo=(.0315, .008, .0705), r=.0122, ap=.0044, nar=(-.027, .1055, .0095), ala=.0122, boca=-.0555, anch=.0265, lab=(.0042, .0056), ment=(-.0905, .0755, .0165), mand=(.0520, -.050, .008, .0185), mas=(.046, -.034, .030, .0215), pom=(.0390, -.013, .059, .0235), ceja=.0075, cue=(.057, .06), nuez=1),
 'F': dict(ojo=(.0312, .006, .0705), r=.0126, ap=.0051, nar=(-.025, .1025, .0082), ala=.0106, boca=-.0535, anch=.0258, lab=(.0050, .0068), ment=(-.0868, .0735, .0135), mand=(.0465, -.047, .008, .0165), mas=(.0415, -.032, .032, .0215), pom=(.0385, -.012, .059, .0238), ceja=.0045, cue=(.0475, .051), nuez=0),
 'N': dict(ojo=(.0315, -.002, .0705), r=.0138, ap=.0062, nar=(-.029, .0975, .0078), ala=.0098, boca=-.0525, anch=.0220, lab=(.0044, .0058), ment=(-.0785, .0685, .0135), mand=(.0435, -.040, .010, .0205), mas=(.0405, -.030, .034, .0245), pom=(.0385, -.026, .054, .0275), ceja=.002, cue=(.043, .046), nuez=0)}
def cabeza(P, t, oreja=True):
    c = CARA[t]; q = P - C0; a = np.abs(q); a[:, 1:] = q[:, 1:]; ex, ey, ez = c['ojo']; d = boveda(q)
    # mandíbula, mentón y pómulos
    mx, my, mz, mr = c['mand']; hy, hz, hr = c['ment']; d = une(d, elipse(q, (0, -.022, .034), (.058, .060, .052)), .025); d = une(d, elipse(q, (0, -.006, -.016), (.0700, .048, .058)), .02)
    d = une(d, cono(a, (mx, my, mz), (.0, hy + .004, hz - .012), mr, hr * 1.05), .024); d = une(d, elipse(q, (0, hy, hz), (hr * 1.25, hr, hr)), .016)
    d = une(d, elipse(q, (0, -.052, .040), (.042, .034, .036)), .02); d = une(d, bola(a, c['mas'][:3], c['mas'][3]), .028)
    px, py, pz, pr = c['pom']; d = une(d, bola(a, (px, py, pz), pr), .022)
    # frente y arco de las cejas
    d = une(d, cono(a, (.012, ey + .021, .083), (.043, ey + .023, .066), c['ceja'] * .5 + .0055, .006), .02)
    # hueco de los ojos
    d = resta(d, elipse(a, (ex - .001, ey + .001, .0925), (.0185, .0125, .0115)), .016)
    # nariz
    ny, nz, nr = c['nar']; n = cono(q, (0, ey + .012, .0805), (0, ny + .002, nz - .001), .0048, nr * .88); n = une(n, bola(q, (0, ny, nz), nr), .008); n = une(n, elipse(a, (c['ala'] * .82, ny - .002, nz - .0125), (.0062, .0062, .0085)), .006); n = une(n, cono(q, (0, ny - .006, nz - .004), (0, ny - .0125, nz - .017), .0035, .0035), .006)
    d = une(d, n, .013); d = resta(d, elipse(a, (c['ala'] * .5, ny - .0085, nz - .0095), (.0030, .0042, .0046)), .0025)
    # boca: el volumen de los labios sobre los dientes, el corte y el surco
    b, w = c['boca'], c['anch']; ls, li = c['lab']; mz0 = nz - .021 if t != 'N' else nz - .0165; d = une(d, elipse(q, (0, b, mz0 - .021), (.031, .023, .0215)), .016)
    curvaz = lambda x: mz0 - .0015 - (x / w) ** 2 * .0125
    x = np.clip(a[:, 0], 0, w); up = np.sqrt((a[:, 0] - x) ** 2 + (q[:, 1] - (b + .0042 - (x / w) ** 2 * .0026 - .0012 * np.exp(-(x / .003) ** 2))) ** 2 + (q[:, 2] - curvaz(x)) ** 2) - ls * (1 - (x / w) ** 2 * .72)
    lo = np.sqrt((a[:, 0] - x) ** 2 + (q[:, 1] - (b - .0050 + (x / w) ** 2 * .0056)) ** 2 + (q[:, 2] - curvaz(x) + .0004) ** 2) - li * (1 - (x / w) ** 2 * .78)
    d = une(d, up, .0045); d = une(d, lo, .0045)
    ra = np.sqrt((a[:, 0] - x) ** 2 + (q[:, 1] - (b - .0002 + (x / w) ** 2 * .0014)) ** 2 + (q[:, 2] - curvaz(x) - .0052) ** 2) - .0015 * (1 - (x / w) ** 4 * 1.6); d = resta(d, ra, .0030)
    d = resta(d, elipse(q, (0, b - .0165, mz0 + .0045), (.012, .0035, .0045)), .008); d = resta(d, cono(q, (0, ny - .014, nz - .010), (0, b + .010, mz0 + .0055), .0022, .0026), .005)
    # párpados
    e = V(ex, ey, ez); r = c['r']; s = a - e; pa = largo(s) - (r + .0021); th = s[:, 0] / (r * .98); ab = c['ap'] * np.clip(1 - th * th, 0, None) ** .62; hu = np.maximum(s[:, 1] - ab * 1.02 - .0005 - s[:, 0] * .06, -(s[:, 1] + ab * .80 - s[:, 0] * .06)); hu = np.maximum(hu, -s[:, 2]); hu = np.maximum(hu, np.abs(s[:, 0]) - r * .98)
    d = une(d, np.maximum(pa, -s[:, 2] - .004), .0045); d = resta(d, np.maximum(hu, largo(s) - r - .012), .0012); plie = np.abs(largo(s) - (r + .0025)) + np.abs(s[:, 1] - ab * 1.02 - .0050) * .7
    d = d + .0010 * np.exp(-(plie / .0016) ** 2) * (s[:, 2] > 0)
    if oreja:
        o = a - V(.0705, .000, -.010); G = giroY(.34) @ giroX(-.18); o = o @ G.astype(F); y, z = o[:, 1], o[:, 2]; con = np.sqrt((z / np.where(y > 0, .0185, .0150)) ** 2 + (y / .0305) ** 2); hoja = np.maximum(np.abs(o[:, 0] - .004 - .10 * np.abs(z) * (z < 0)) - .0032, (con - 1) * .015); borde = np.sqrt((o[:, 0] - .0065) ** 2 + ((con - .90) * .0165) ** 2) - .0030
        o2 = une(hoja, np.where((z > .009) & (y < .014), 1., borde).astype(F), .005); o2 = une(o2, elipse(o, (.004, -.004, .0125), (.0038, .0060, .0032)), .004); o2 = resta(o2, elipse(o, (.0085, -.003, .003), (.0045, .0105, .0068)), .004); d = une(d, o2, .008)
    # cuello
    k1, k2 = c['cue']; cu, _ = tubo(P, [(0, 1.405, -.040), (0, 1.50, -.026), (0, 1.60, -.010)], [[0, k1 * 1.12, k2 * 1.15, k1 * 1.5, k1 * 1.5], [.05, k1, k2 * 1.05, k1 * 1.10, k1 * 1.10], [.10, k1 * .96, k2, k1, k1], [.2, k1 * .95, k2, k1 * .98, k1 * .98]], 2.1)
    aP = P.copy(); aP[:, 0] = np.abs(P[:, 0]); cu = une(cu, cono(aP, (.055, 1.585, -.012), (.012, 1.452, .012), .010, .008), .02)
    if c['nuez']: cu = une(cu, elipse(P, (0, 1.506, .027), (.008, .012, .008)), .014)
    return une(d, cu, .022)
def ojos(t):  # los globos: solo el casquete que se ve
    c = CARA[t]; ex, ey, ez = c['ojo']; r = c['r']; X, T = [], []; n, m = 12, 7
    for lado in (1, -1):
        b = sum(len(x) for x in X); an = np.linspace(0, 1.45, m)
        for i in range(m):
            for k in range(n): g = 2 * np.pi * k / n; X.append([(np.sin(an[i]) * np.cos(g) * r + lado * ex, np.sin(an[i]) * np.sin(g) * r + ey, np.cos(an[i]) * r + ez)])
        for i in range(m - 1):
            for k in range(n): p, q = b + i * n + k, b + i * n + (k + 1) % n; T += [(p, p + n, q), (q, p + n, q + n)]
    X = np.array(X, F).reshape(-1, 3) + C0; N = np.concatenate([X[:len(X) // 2] - C0 - V(ex, ey, ez), X[len(X) // 2:] - C0 - V(-ex, ey, ez)]) / r; return X, N, np.array(T)

# ───── huesos: a qué articulación acompaña cada punto ─────
H = {h: i for i, h in enumerate(HUESOS)}
def pesos(l):  # l: [(hueso, peso)] → los cuatro que más pesan
    W = np.zeros((len(l[0][1]), len(HUESOS)), F)
    for h, w in l: W[:, H[h]] += w
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= np.maximum(w.sum(1), 1e-6)[:, None]; w = np.round(w * 255).astype(int); w[:, 0] += 255 - w.sum(1); return i.astype(np.uint8), w.astype(np.uint8)
def p_cabeza(X): w = suave(1.485, 1.565, X[:, 1] + (X[:, 2] - .01) * .35 + np.clip(X[:, 2] - .04, 0, None) * 2); return [('cabeza', w), ('cuello', 1 - w)]
def p_fija(h): return lambda X: [(h, np.ones(len(X), F))]

PIEZAS = {}  # tipo de prenda: el sombreado le agrega costuras, botones, cierres o franjas
def ao_de(f, X, N):
    o = 0
    for h, k in ((.008, .9), (.02, .6), (.05, .42), (.1, .30)): o = o + k * np.clip(1 - f(X + N * h) / h, 0, 1.2)
    return np.clip(1 - o * .62, .12, 1)
TIPO = dict(cab=1, brazos=2, remera=3, camisa=4, campera=5, guardapolvo=6, saco=7, pantalon=8, bermuda=8, pollera=9, sotana=10, delantal=11, chaleco=12, zapato=13, bota=14, casco=20, gorra=21, sombrero=22, mochila=23, bolsa=24, valija=25, baston=26, escoba=27, pala=28, piernas=29, cinto=30)
def hace(nom, f, caja_, h, tris, peso, zona, escena=None, extra=None, detalle=None, eps=.0016, saca=None, aux=None):
    """f: la forma; tris: triángulos de cerca, a media distancia; zona(X, N): 0 a 255, de qué material es; aux(X, N): dato libre de 0 a 1"""
    if PIDE and nom not in PIDE: return
    t0 = time.time(); X, Q = malla(f, caja_, h); hi = len(Q) * 2
    for k, meta in enumerate(tris):
        Y, T = reduce(X, Q, meta, detalle(X) if detalle else None); Y = proyecta(f, Y, h) if k == 0 else Y; N = normales(f, Y, max(eps, h) * (1 if k == 0 else 3))
        # si la normal exacta queda al revés de la cara (cantos finos), manda la cara
        fn = np.cross(Y[T[:, 1]] - Y[T[:, 0]], Y[T[:, 2]] - Y[T[:, 0]]); sn = np.zeros_like(Y); [np.add.at(sn, T[:, i], fn) for i in range(3)]; sn /= np.maximum(largo(sn), 1e-12)[:, None]; malo = (N * sn).sum(-1) < .45; N[malo] = sn[malo]
        ao = ao_de(escena or f, Y, N); z = zona(Y, N) if callable(zona) else np.full(len(Y), zona); a = aux(Y, N) if aux else np.zeros(len(Y)); W = peso(Y)
        if extra and k < 2: Y2, N2, T2, z2 = extra; T = np.concatenate([T, T2 + len(Y)]); Y = np.concatenate([Y, Y2]); N = np.concatenate([N, N2]); z = np.concatenate([z, np.full(len(Y2), z2)]); ao = np.concatenate([ao, np.full(len(Y2), .86)]); a = np.concatenate([a, np.zeros(len(Y2))]); W = peso(Y)
        i, w = pesos(W); D = np.stack([z, ao * 255, a * 255, np.full(len(Y), TIPO.get(nom.rstrip('MFN') if nom[:3] != 'cab' else 'cab', 0))], 1).round().clip(0, 255).astype(np.uint8); p = {'POSITION': Y.astype(F), 'NORMAL': n8(N), '_HUESO': i, '_PESO': w, '_DATO': D, 'tri': T}
        if saca is not None: c = Y[T].mean(1); p = quita(p, saca(c, fn / np.maximum(largo(fn), 1e-12)[:, None]))
        PIEZAS['%s_%d' % (nom, k)] = p
    print('%-12s %7d → %s  %.1f s' % (nom, hi, [len(PIEZAS['%s_%d' % (nom, k)]['tri']) for k in range(len(tris))], time.time() - t0), flush=True)

# zonas (el material de cada punto): 0 piel, 1 cara, 2 ojo, 3 pelo, 4 tela principal, 5 segunda tela, 6 cuero, 7 suela, 8 rígido brillante, 9 metal
PIEL, CARA_, OJO, PELO, TELA, TELA2, CUERO, SUELA, DURO, METAL = range(10)

# ───── cabezas ─────
for t, n in (('M', 'cabM'), ('F', 'cabF'), ('N', 'cabN')):
    f = lambda P, t=t: cabeza(P, t); X, N, T = ojos(t)
    cara = lambda X: np.clip(suave(-.01, .05, X[:, 2] - C0[2]) * suave(-.12, -.07, X[:, 1] - C0[1]) * (1 - suave(.035, .06, X[:, 1] - C0[1])), .12, 1)
    hace(n, f, ((-.105, 1.405, -.12), (.105, 1.765, .135)), .0023, (3000, 640, 120), p_cabeza, CARA_, extra=(X, N, T, OJO), detalle=cara, eps=.0012, saca=lambda c, n: c[:, 1] < 1.415)

# ───── cuerpo y ropa. Todo se arma para el hombre y para la mujer con sus propias medidas ─────
def lados(P): a = P.copy(); a[:, 0] = np.abs(P[:, 0]); return a
# torso: altura, medio ancho, adelante, atrás
TOR = {'M': np.array([(.80, .150, .085, .100), (.87, .166, .094, .112), (.93, .170, .098, .114), (1.0, .160, .100, .095), (1.08, .148, .101, .082), (1.16, .151, .106, .086), (1.25, .163, .117, .098), (1.33, .166, .117, .105), (1.39, .150, .104, .102), (1.44, .112, .078, .085), (1.48, .066, .050, .062)], float),
       'F': np.array([(.75, .150, .080, .100), (.82, .176, .090, .118), (.87, .177, .092, .116), (.94, .152, .092, .092), (1.01, .124, .086, .076), (1.08, .128, .088, .078), (1.16, .138, .096, .086), (1.23, .142, .098, .092), (1.29, .126, .080, .090), (1.335, .094, .056, .076), (1.375, .054, .040, .054)], float)}
def cae(t, h, cu):  # la tela cuelga de lo que sobresale más arriba: h, holgura; cu, cuánto vuelve a pegarse por metro
    t = t[::-1].copy(); o = t.copy(); o[:, 1:] += h
    for j in (1, 2, 3):
        for i in range(1, len(t)): o[i, j] = max(t[i, j] + h, o[i - 1, j] - cu * (t[i - 1, 0] - t[i, 0]))
    return o[::-1]
def tronco(P, tab, n=2.35, z=-.012): y0 = tab[0, 0]; return tubo(P, [(0, y0, z), (0, tab[-1, 0], z)], [(y - y0, f, b, a, a) for y, a, f, b in tab], n)[0]
def busto(P, h=0): a = lados(P); return une(elipse(a, (.066, 1.205, .062), (.060 + h, .062 + h, .052 + h)), elipse(a, (.062, 1.235, .045), (.055 + h, .07 + h, .045 + h)), .03)
BR = {'M': [(0, .050, .050, .052, .048), (.08, .054, .052, .053, .048), (.17, .048, .047, .047, .045), (.27, .040, .041, .040, .038), (.31, .040, .042, .041, .038), (.37, .042, .042, .043, .039), (.46, .035, .034, .034, .031), (.53, .029, .028, .025, .023), (.57, .028, .027, .022, .020)]}
BR['F'] = [(a * .92, b * .80, c * .80, d * .80, e * .78) for a, b, c, d, e in BR['M']]
def eje_br(s, mas=0): J = JM if s == 'M' else JF; a, b, c = V(*J['brazo']), V(*J['ante']), V(*J['mano']); return [a, b, c + (c - b) / largo(c - b) * mas]
def brazo(P, s, h=(0, 0, 0, 0), tab=None, n=2.0):  # h: holgura en hombro, codo, antebrazo y muñeca
    t = np.array(tab or BR[s], float); t[:, 1:] += np.interp(t[:, 0] / t[-1, 0], [0, .5, .72, 1], h)[:, None]; return tubo(lados(P), eje_br(s, .02), t, n)
def hombros(P, s, h=0):
    J = JM if s == 'M' else JF; x, y, z = J['brazo']; r = (.052 if s == 'M' else .042) + h; k = 1 if s == 'M' else .9
    return cono(lados(P), (.02, y + .064 * k, z - .012), (x - .014, y + .000, z), .044 * k + h, r - .002)
def pliegue(P, s, c, an, paso, amp, f=3.): return amp * np.exp(-((s - c) / an) ** 2) * np.sin(s * 2 * np.pi / paso + ruido(P, 11) * 7) * (.6 + ruido(P + 3, f * 3))
def arrugas(P, amp, f=(17, 6, 17)): a = ruido(P, f); b = ruido(P + 9.3, np.array(f) * 1.9); return amp * ((1 - np.abs(a) * 3.2) * .6 + b * 1.1)
def boca_(d, dist, lab=.0018, an=.014):  # termina la prenda en dist = 0, con el dobladillo apenas más grueso; la tapa se saca después
    return corta(d - lab * suave(-an - .002, -an, dist), dist, .002)
def tapa(s, manga=0, bajo=0, k=1):  # la tapa de cada borde abierto
    J = JM if s == 'M' else JF
    def f(c, n):
        o = np.zeros(len(c), bool)
        if manga: a = lados(c); m = lados(n) if False else np.stack([n[:, 0] * np.sign(c[:, 0]), n[:, 1], n[:, 2]], 1); e = eje_br(s); L1 = largo(e[1] - e[0]); i = 1 if manga > L1 else 0; w = e[i + 1] - e[i]; w = w / largo(w); o |= ((a - e[i]) @ w - (manga - (L1 if i else 0)) > -.006) & (m @ w > .75)
        if bajo: o |= (c[:, 1] < bajo + .012) & (n[:, 1] < -.75)
        return o
    return f
    return resta(corta(d, dist, k), np.maximum(np.maximum(d + grosor, dist - .02), -dist - hondo), .002)

def mano(P, s):
    J = JM if s == 'M' else JF; k = 1 if s == 'M' else .89; a = lados(P); w = V(*J['mano']); u = V(*J['dedos']) - w; u /= largo(u); f = V(0, 0, 1) - u * u[2]; f /= largo(f); m = np.cross(f, u)  # m: hacia afuera (dorso)
    if m[0] < 0: m = -m
    q = (a - w) / k; q = np.stack([q @ m, q @ -u, q @ f], 1).astype(F)  # x: dorso, y: arriba, z: pulgar
    d = tubo(q, [(0, .03, 0), (0, -.02, 0), (.001, -.088, 0)], [(0, .028, .027, .020, .019), (.05, .031, .029, .0175, .0165), (.09, .040, .037, .0155, .0155), (.118, .040, .038, .0125, .013)], 2.3)[0]
    for z, l, r, y0 in ((.0285, .070, .0088, -.086), (.0095, .078, .0090, -.090), (-.0100, .072, .0086, -.088), (-.0285, .056, .0076, -.081)):
        p0 = (0, y0 + .012, z * .95); p1 = (-.004, y0 - l * .42, z * 1.02); p2 = (-.012, y0 - l * .74, z * 1.0); p3 = (-.022, y0 - l * .97, z * .97); d = une(d, unen([cono(q, p0, p1, r * 1.08, r), cono(q, p1, p2, r, r * .92), cono(q, p2, p3, r * .92, r * .78)], .003), .006)
    d = une(d, elipse(q, (-.012, -.040, .024), (.014, .030, .015)), .012); th = unen([cono(q, (-.010, -.030, .026), (-.012, -.064, .046), .0125, .0105), cono(q, (-.012, -.064, .046), (-.016, -.094, .051), .0102, .0080)], .003); return une(d, th * 1., .008) * k
def p_brazo(s):  # reparto a lo largo del brazo
    J = JM if s == 'M' else JF
    def f(X):
        a = lados(X); h, c, m, d = [V(*J[k]) for k in ('brazo', 'ante', 'mano', 'dedos')]; l1, l2 = largo(c - h), largo(m - c); u1, u2, u3 = (c - h) / l1, (m - c) / l2, (d - m) / largo(d - m)
        t1, t2, t3, t4 = (a - h) @ u1, ((a - c) @ u1 + (a - c) @ u2) / 2, (a - m) @ u2, (a - d) @ u3; w1, w2, w3, w4 = suave(-.055, .055, t1 + (a[:, 0] - h[0]) * .5), suave(-.045, .045, t2), suave(-.02, .03, t3), suave(-.006, .018, t4)
        o = [('pecho', 1 - w1)]
        for l, e in (('I', X[:, 0] >= 0), ('D', X[:, 0] < 0)): o += [('brazo' + l, w1 * (1 - w2) * e), ('ante' + l, w1 * w2 * (1 - w3) * e), ('mano' + l, w1 * w3 * (1 - w4) * e), ('dedos' + l, w1 * w4 * e)]
        return o
    return f
def p_tronco(s, X, abajo=True):  # espalda y cadera, y de ahí a los muslos
    J = JM if s == 'M' else JF; y = X[:, 1]; b, m = J['columna'][1], J['pecho'][1] + .02; w1, w2 = suave(b - .07, b + .05, y), suave(m - .07, m + .07, y); hy = J['muslo'][1]; wl = (1 - suave(hy - .10, hy + .045, y)) * abajo; i = suave(-.028, .028, X[:, 0])
    return [('cadera', (1 - w1) * (1 - wl)), ('columna', w1 * (1 - w2)), ('pecho', w1 * w2), ('musloI', (1 - w1) * wl * i), ('musloD', (1 - w1) * wl * (1 - i))]
def p_arriba(s, h=.014, cu=.16):  # prendas con mangas: es manga lo que está más cerca del brazo que del torso
    J = JM if s == 'M' else JF
    def f(X):
        a = lados(X); b, c = V(*J['brazo']), V(*J['ante']); u = (c - b) / largo(c - b); t = (a - b) @ u; dt = np.minimum(tronco(X, cae(TOR[s], h, cu), 2.4), pant_liso(X, s) - h); dm = brazo(X, s, (h, h + .006, h + .004, h))[0]
        if s == 'F': dt = np.minimum(dt, busto(X, h * .75))
        m = suave(-.016, .016, dt - dm); m = np.where(t < .03, 1, m) * suave(-.055, .065, t + (a[:, 0] - b[0]) * .55); m = np.where((X[:, 1] < J['mano'][1] + .06) & (a[:, 0] < J['mano'][0] - .075), 0, m)
        return [(k, w * m) for k, w in p_brazo(s)(X)] + [(k, w * (1 - m)) for k, w in p_tronco(s, X)]
    return f
p_tronco_x = lambda s: lambda X: p_tronco(s, X)
def p_pierna(s, suelto=0):
    J = JM if s == 'M' else JF; hy, ky, ty = J['muslo'][1], J['pierna'][1], J['pie'][1]
    def f(X):
        o = p_tronco(s, X); w = suave(ky + .05, ky - .05, X[:, 1]) if False else 1 - suave(ky - .05, ky + .05, X[:, 1]); i = suave(-.012, .012, X[:, 0]) * (X[:, 1] < hy - .1) + suave(-.028, .028, X[:, 0]) * (X[:, 1] >= hy - .1); r = []
        for h, p in o:
            if h[:5] == 'muslo': p = (p * 0 + ((1 - suave(hy - .10, hy + .045, X[:, 1])) * (1 - suave(J['columna'][1] - .07, J['columna'][1] + .05, X[:, 1])))) * (i if h[-1] == 'I' else 1 - i); r += [(h, p * (1 - w)), ('pierna' + h[-1], p * w)]
            else: r.append((h, p))
        return r
    return f
PN = {'M': [(0, .096, .108, .080, .080), (.12, .094, .098, .081, .080), (.25, .086, .086, .076, .074), (.40, .066, .066, .060, .060), (.455, .062, .060, .057, .057), (.55, .056, .068, .058, .055), (.66, .050, .066, .054, .050), (.80, .041, .048, .042, .040), (.88, .040, .042, .036, .036), (.93, .042, .044, .036, .036)]}
PN['F'] = [(a * .935, b * .96, c * .98, d * 1.04, e * .97) if a < .3 else (a * .935, b * .87, c * .87, d * .86, e * .86) for a, b, c, d, e in PN['M']]
def eje_pn(s): J = JM if s == 'M' else JF; m, r, p = J['muslo'], J['pierna'], J['pie']; return [(m[0], m[1] + .01, m[2]), r, (p[0], .02, p[2] + .012)]
def pierna(P, s, h=None): t = np.array(PN[s], float); t[:, 1:] += (np.interp(t[:, 0] / t[-1, 0], *h)[:, None] if h else 0); return tubo(lados(P), eje_pn(s), t, 2.05)
def gluteos(P, s, h=0): return elipse(lados(P), (.070, .925, -.062), (.082 + h, .088 + h, .062 + h)) if s == 'M' else elipse(lados(P), (.074, .862, -.062), (.086 + h, .088 + h, .068 + h))
def desnudo(P, s):
    d = tronco(P, TOR[s]); d = une(d, hombros(P, s), .05); d = une(d, brazo(P, s)[0], .04); d = une(d, gluteos(P, s), .04)
    if s == 'F': d = une(d, busto(P), .025)
    return une(d, pierna(P, s)[0], .03)

def prenda(P, s, h, cu, bajo, manga, mh, amp=.0028, puno=0, esc=0):
    """Remera, camisa, campera, saco o guardapolvo. h: holgura; cu: cuánto se ajusta a la cintura; bajo: altura del ruedo; manga: largo; mh: holguras de la manga"""
    J = JM if s == 'M' else JF; tab = cae(TOR[s], h, cu)
    if bajo < tab[0, 0]: y0 = tab[0, 0]; f = (y0 - bajo); tab = np.concatenate([[(bajo, tab[0, 1] + f * .16, tab[0, 2] + f * .15, tab[0, 3] + f * .13)], tab])
    pz = P.copy()
    d = tronco(pz, tab, 2.4)
    if s == 'F': d = une(d, busto(P, h * .75), .045)
    d = une(d, corta(pant_liso(P, s) - .009, P[:, 1] - J['cadera'][1] - .11, .05), .05); d = une(d, hombros(P, s, h * .55), .055)
    y = P[:, 1]; vu = suave(bajo + .32, bajo, y); a = np.arctan2(P[:, 0], P[:, 2]); cin = J['columna'][1]
    d = d - arrugas(P, amp) * suave(J['brazo'][1] + .02, J['brazo'][1] - .12, y) - amp * 1.3 * np.exp(-((y - cin + .02) / .06) ** 2) * np.sin(y * 210 + ruido(P, 9) * 9) * np.abs(np.sin(a)) ** .5
    if vu.any() and bajo < .7: d = d - vu * .010 * np.sin(a * 9 + ruido(P, 5) * 4)
    d = boca_(d, bajo - y + .004 * np.cos(a * 2), .0006)
    m, t = brazo(P, s, mh); u = eje_br(s)[1] - eje_br(s)[0]; L1 = largo(u); m = m - pliegue(P, t, L1 + .0, .055, .030, amp * 1.35) - pliegue(P, t, L1 * 1.7, .11, .042, amp * .9) - arrugas(P, amp * .8, (13, 9, 13)) * suave(0, .08, t)
    if puno: m = une(m, tubo(lados(P), eje_br(s, .02), [(0, .02, .02, .02, .02), (manga - puno - .01, .02, .02, .02, .02), (manga - puno, .036, .034, .030, .028), (manga, .034, .032, .028, .026)], 2.)[0], .012)
    q = lados(P); e = eje_br(s); k = 1 if manga > L1 else 0; o = V(*e[k]); w = V(*e[k + 1]) - o; w /= largo(w); td = (q - o) @ w - (manga - (L1 if k else 0)); m = boca_(m, td)
    d = une(d, m, .002 + .028 * suave(-.01, -.09, td)).astype(F)
    n = V(*J['cuello']); nd = (P - n - V(0, .016 if s == 'M' else .008, 0)) @ V(0, .93, .37 if not esc else .55); d = corta(d, nd, .008)
    return d.astype(F)
def cuello_r(P, s, r=.0055, ho=0):  # borde redondo de una remera
    J = JM if s == 'M' else JF; k = 1 if s == 'M' else .84; q = P - V(*J['cuello']) - V(0, .010 if s == 'M' else .003, .004); q = q @ giroX(.38).astype(F); a = np.sqrt((q[:, 0] / ((.069 + ho) * k)) ** 2 + (q[:, 2] / ((.066 + ho) * k)) ** 2); return np.sqrt(((a - 1) * .066 * k) ** 2 + q[:, 1] ** 2) - r
def cuello_c(P, s, alto=.034, vuelta=.036, g=.0048, ab=.16, lean=.18, ho=0):  # cuello de camisa: banda y hoja doblada, con punta adelante
    J = JM if s == 'M' else JF; k = 1 if s == 'M' else .84; q = (P - V(*J['cuello']) - V(0, .004 if s == 'M' else -.002, .002)) @ giroX(.26).astype(F) / k; an = np.abs(np.arctan2(q[:, 0], q[:, 2])); ro = np.sqrt((q[:, 0] / (.066 + ho)) ** 2 + (q[:, 2] / (.064 + ho)) ** 2) * .065; y = q[:, 1]
    banda = np.maximum(np.abs(ro - .066 + lean * .2 * y) - g, np.maximum(y - alto, -y - .012)); pu = vuelta * (.75 + .85 * np.exp(-((an - .42) / .30) ** 2)); hoja = np.maximum(np.abs(ro - .0715 - (alto - y) * (lean + .28 * np.exp(-((an - .4) / .4) ** 2))) - g, np.maximum(y - alto - .001, alto - pu - y)); return np.maximum(une(banda, hoja, .004), (ab * (1 + (alto - y) * 9) - an) * .06) * k

def pant_liso(P, s):
    ho = ([0, .27, .49, .62, .86, 1], (.012, .014, .012, .010, .022, .026)) if s == 'M' else ([0, .27, .49, .62, .86, 1], (.007, .007, .008, .008, .017, .021)); c = tronco(P, cae(TOR[s], .010, 9)[:7], 2.4); return une(pierna(P, s, ho)[0], une(c, gluteos(P, s, .010), .04), .035)
def vestido(P):  # todo junto, para saber qué le hace sombra a qué
    s = vestido.s; d = np.minimum(desnudo(P, s) - .012, cabeza(P if s == 'M' else (P - V(0, JF['cabeza'][1], JF['cabeza'][2])) / .955 + V(0, JM['cabeza'][1], JM['cabeza'][2]), s, False)); return d
def escena(s):
    def f(P): vestido.s = s; return vestido(P)
    return f
def caja_s(s, y0, y1, x=.42, z=.24): k = 1 if s == 'M' else .93; return ((-x, y0 * k, -z), (x, y1 * k, z))
SX = ('M', 'F')
for s in SX:
    k = 1 if s == 'M' else .932; J = JM if s == 'M' else JF; lm = largo(V(*J['ante']) - V(*J['brazo'])) + largo(V(*J['mano']) - V(*J['ante']))
    # brazos y manos, de la mitad del brazo para abajo
    hace('brazos' + s, lambda P: une(np.minimum(brazo(P, s)[0], 1), mano(P, s), .010), ((-.42, .62 * k, -.10), (.42, 1.45 * k, .12)), .0026, (2300, 420, 120), p_brazo(s), PIEL, lambda P: desnudo(P, s), detalle=lambda X: 1 - suave(J['mano'][1] - .02, J['mano'][1] + .03, X[:, 1]))
    # remera de manga corta
    hace('remera' + s, lambda P: une(prenda(P, s, .012, .16 if s == 'M' else .30, .885 * k, .215 * k, (.012, .024, .02, .02)), cuello_r(P, s), .006), caja_s(s, .80, 1.55), .0062, (2300, 520, 190), p_arriba(s), TELA, escena(s), saca=tapa(s, .215 * k, .885 * k))
    # camisa o blusa de manga larga con cuello y puños
    hace('camisa' + s, lambda P: np.minimum(prenda(P, s, .013, .16 if s == 'M' else .28, .872 * k, lm + .004, (.012, .016, .014, .010), puno=.055), cuello_c(P, s)), caja_s(s, .80, 1.56), .0050, (3000, 640), p_arriba(s), TELA, escena(s), saca=tapa(s, lm + .004, .872 * k))
    # campera: más holgada, con elástico abajo y cuello alto
    def campera(P, s=s, k=k, lm=lm): y = P[:, 1] / k; d = prenda(P, s, .026, .14, .895 * k, lm + .010, (.024, .030, .026, .016), .0040, puno=.05); return np.minimum(d + (.010 * np.exp(-((y - .905) / .022) ** 2) - .006 * np.exp(-((y - .975) / .035) ** 2)) * (np.abs(P[:, 0]) < .24), cuello_c(P, s, .046, .030, .0055, .07, .22, .008))
    hace('campera' + s, campera, caja_s(s, .80, 1.57), .0062, (3000, 640), p_arriba(s, .028), TELA, escena(s), saca=tapa(s, lm + .010, .895 * k))
    # guardapolvo o ambo largo
    hace('guardapolvo' + s, lambda P: np.minimum(prenda(P, s, .024, .16, .52 * k, lm - .004, (.018, .022, .020, .020), .0032), cuello_c(P, s, .030, .050, .0052, .26, .30, .006)), caja_s(s, .48, 1.56), .0060, (3000, 640), p_arriba(s, .024), TELA, escena(s), saca=tapa(s, lm - .004, .52 * k))
    # pantalón
    def pantalon(P, s=s):
        k = 1 if s == 'M' else .932; ho = ([0, .27, .49, .62, .86, 1], (.012, .014, .012, .010, .022, .026)) if s == 'M' else ([0, .27, .49, .62, .86, 1], (.007, .007, .008, .008, .017, .021)); d, t = pierna(P, s, ho); t = t / k; y = P[:, 1] / k
        d = d - pliegue(P, t, .47, .06, .034, .0040) - pliegue(P, t, .84, .06, .030, .0052) - arrugas(P, .0026, (15, 6, 15)); c = tronco(P, cae(TOR[s], .010, 9)[:7], 2.4); c = une(c, gluteos(P, s, .010), .04); c = c - .0030 * np.sin(lados(P)[:, 0] * 120 + (y - .86) * 190) * np.exp(-((y - .865) / .04) ** 2) * (P[:, 2] > 0)
        d = une(d, c, .035) + .010 * suave(.905, .955, y); d = resta(d, np.maximum(np.abs(P[:, 0]) - .0008, P[:, 1] - (.795 * k)), .012); d = corta(d, P[:, 1] - 1.045 * k, .006); return boca_(d, .028 * k - P[:, 1] + np.clip(P[:, 2] - .02, 0, .1) * .22)
    hace('pantalon' + s, pantalon, ((-.23, .0, -.22), (.23, 1.05 * k, .20)), .0060, (2600, 560, 170), p_pierna(s), TELA2, escena(s), saca=lambda c, n: (c[:, 1] < .045) & (n[:, 1] < -.7))

    # bermuda y piernas al aire
    hace('bermuda' + s, lambda P: boca_(resta(np.maximum(pant_liso(P, s) - .006 - .012 * suave(.75 * k, .5 * k, P[:, 1]) - arrugas(P, .003, (15, 6, 15)), P[:, 1] - 1.045 * k), np.maximum(np.abs(P[:, 0]) - .0008, P[:, 1] - .795 * k), .012), .485 * k - P[:, 1]), ((-.24, .44 * k, -.22), (.24, 1.05 * k, .20)), .0060, (1500, 360), p_pierna(s), TELA2, escena(s), saca=lambda c, n: (c[:, 1] < .497 * k) & (n[:, 1] < -.7))
    hace('piernas' + s, lambda P: une(np.maximum(pierna(P, s)[0], P[:, 1] - .72 * k), elipse(lados(P), (J['pierna'][0], J['pierna'][1] + .004, J['pierna'][2] + .042), (.026, .032, .022)), .02), ((-.2, .03, -.14), (.2, .73 * k, .14)), .0055, (1100, 260, 90), p_pierna(s), PIEL, lambda P: pierna(P, s)[0], saca=lambda c, n: c[:, 1] > .71 * k)
# ───── pollera, saco, sotana ─────
def falda(P, s, y1, y0, vuelo, h=.012):
    t = cae(TOR[s], h, .0); t = t[t[:, 0] <= y1 + .05]; a, f, b = t[0, 1:]; q = (t[0, 0] - y0); e = [(y0 + q * x, a + vuelo * (1 - x) ** 1.0, f + .014 + vuelo * .8 * (1 - x), b + vuelo * .55 * (1 - x) + .004) for x in (0, .33, .66)]; d = tronco(P, np.array(e + [tuple(x) for x in t]), 2.15); an = np.arctan2(P[:, 0], P[:, 2] * 1.3); return d - suave(y1 - .10, y0, P[:, 1]) * (.011 * np.sin(an * 11 + ruido(P, 4) * 3) + .004 * np.sin(an * 23))
def p_falda(s, y0):
    J = JM if s == 'M' else JF; hy, ky = J['muslo'][1], J['pierna'][1]
    def f(X):
        i = suave(-.13, .13, X[:, 0]); o = []; g = 1 - suave(ky - .30, ky - .02, X[:, 1]); wl = (1 - suave(hy - .24, hy + .05, X[:, 1])) * .92
        for h, p in p_tronco(s, X, False):
            if h == 'cadera': o += [(h, p * (1 - wl))] + [(b + l, p * wl * q * v) for l, q in (('I', i), ('D', 1 - i)) for b, v in (('muslo', 1 - g * .75), ('pierna', g * .75))]
            else: o.append((h, p))
        return o
    return f
hace('polleraF', lambda P: boca_(np.maximum(falda(P, 'F', .98, .43, .052), P[:, 1] - .985), .43 - P[:, 1]), ((-.27, .4, -.24), (.27, 1.0, .24)), .0062, (1500, 360, 130), p_falda('F', .43), TELA2, escena('F'), saca=lambda c, n: (c[:, 1] < .442) & (n[:, 1] < -.7))
for s in SX:
    k = 1 if s == 'M' else .932; J = JM if s == 'M' else JF; lm = largo(V(*J['ante']) - V(*J['brazo'])) + largo(V(*J['mano']) - V(*J['ante']))
    def saco(P, s=s, k=k, lm=lm):
        d = prenda(P, s, .020, .20, .80 * k, lm - .012, (.018, .019, .017, .015), .0020, esc=1); x, y = np.abs(P[:, 0]), P[:, 1] / k; v = x - (y - 1.13) * .235; de = P[:, 2] > 0
        d = d + de * .006 * (1 - suave(-.004, .003, v)) * suave(1.12, 1.15, y); d = d - de * .0045 * suave(-.001, .003, v) * (1 - suave(.045 * np.clip((y - 1.10) / .15, 0, 1), .045 * np.clip((y - 1.10) / .15, 0, 1) + .004, v)) * suave(1.13, 1.15, y); d = d + de * .010 * (1 - suave(0, .004, np.abs(P[:, 0] + .004) - np.clip(.90 - y, 0, 1) * .55)) * (y < .92)
        return np.minimum(d, cuello_c(P, s, .034, .040, .0048, .10))
    hace('saco' + s, saco, caja_s(s, .76, 1.56), .0055, (3200, 660), p_arriba(s, .020), TELA, escena(s), saca=tapa(s, lm - .012, .80 * k))
    # delantal con pechera y chaleco de trabajo: una capa fina sobre la ropa, que en el borde se mete debajo
    def base_d(P, s=s, k=k): y = P[:, 1]; return une(np.where(y > .85 * k, 1, 1) * tronco(P, np.concatenate([[(.50 * k, *(cae(TOR[s], .034, .0)[1, 1:] + V(.02, .03, 0)))], cae(TOR[s], .030 if s == 'M' else .034, .06)]), 2.4), busto(P, .030) if s == 'F' else np.full(len(P), 1., F), .04)
    base_v = base_d
    def base_d(P, s=s, k=k, b=base_v): return une(b(P), corta(pant_liso(P, s) - .026, P[:, 1] - .95 * k, .05), .05)
    def capa_d(P, s=s, k=k):
        x, y, z = np.abs(P[:, 0]), P[:, 1] / k, P[:, 2]; an = np.where(y > 1.06, .105 + np.clip(1.16 - y, 0, .1) * .7, .175); m = np.minimum(np.minimum(an - x, (1.34 - y)), y - .55); m = np.where(z > .0, m, -.03); cin = np.where(z > 0, .018 - np.abs(y - 1.055), .016 - np.abs(y - 1.055)); tir = np.where((y > 1.32), .013 - np.abs(x - .085 + np.clip(y - 1.33, 0, .2) * .10), -.03); return np.maximum(np.maximum(m, cin), tir)
    def delantal(P, s=s, k=k): m = capa_d(P); y = P[:, 1] / k; d = une(base_d(P), hombros(P, s, .020), .05); return d + .010 - .014 * suave(-.004, .003, m) - suave(1.0, .6, y) * .004 * np.sin(P[:, 0] * 55 + ruido(P, 5) * 4)
    hace('delantal' + s, delantal, caja_s(s, .53, 1.52, .3), .0058, (5200, 1300), p_falda(s, .5), TELA, None, saca=lambda c, n: capa_d(c.astype(F)) < -.0025)
    def capa_c(P, s=s, k=k): x, y, z = np.abs(P[:, 0]), P[:, 1] / k, P[:, 2]; m = np.minimum(y - .90, .145 + np.clip(1.30 - y, 0, .10) * .75 - x); return np.minimum(m, np.where(z > -.02, x - np.clip(y - 1.20, 0, 1) * .27, x - np.clip(y - 1.42, 0, 1) * 1.1 - .0))
    def chaleco(P, s=s, k=k): return prenda(P, s, .030, .10, .80 * k, .1, (.03, .03, .03, .03), .0022) + .004 - .010 * suave(-.004, .003, capa_c(P)) - .003 * suave(.02, .014, capa_c(P)) * suave(.001, .004, capa_c(P))
    hace('chaleco' + s, chaleco, caja_s(s, .87, 1.52, .3), .0060, (3000, 760), p_tronco_x(s), TELA, None, saca=lambda c, n: capa_c(c.astype(F)) < -.0025)
    # cinto con hebilla y funda
    hace('cinto' + s, lambda P: np.minimum(np.maximum(np.maximum(tronco(P, cae(TOR[s], .038, .05), 2.4), np.abs(P[:, 1] - 1.01 * k) - .022), -(tronco(P, cae(TOR[s], .010, .05), 2.4))), np.minimum(caja(P, (-.205 * (1 if s == 'M' else .95), .955 * k, 0), (.018, .060, .030), .010), caja(P, (.195 * (1 if s == 'M' else .95), .975 * k, .02), (.016, .040, .026), .008))), caja_s(s, .88, 1.05, .25), .0065, (500, 160), lambda X, s=s: p_tronco(s, X), CUERO, None)
hace('sotanaM', lambda P: np.minimum(prenda(P, 'M', .022, .10, .10, .548, (.018, .022, .022, .022), .0032), cuello_c(P, 'M', .036, .006, .005, .02, .05, .003)), caja_s('M', .08, 1.56, .46, .34), .0078, (3400, 760), lambda X: [(h, p) for h, p in p_arriba('M', .022, .10)(X) if 'muslo' not in h] if False else (lambda A, B, w: [(h, p * w) for h, p in A] + [(h, p * (1 - w)) for h, p in B])(p_arriba('M', .022, .10)(X), p_falda('M', .1)(X), suave(.98, 1.08, X[:, 1]) * 1. + (np.abs(X[:, 0]) > .235) * (X[:, 1] > .80) * (1 - suave(.98, 1.08, X[:, 1]))), TELA, escena('M'), saca=tapa('M', .548, .10))

# ───── calzado ─────
def planta(q, e=0): z = np.clip(q[:, 2], -.062, .212); c = curva(z, [-.062, -.02, .03, .09, .15, .212], [0, 0, .001, .003, .001, -.010]); w = curva(z, [-.062, -.050, -.03, .02, .06, .11, .15, .182, .203, .212], [.010, .025, .0325, .0315, .0365, .0445, .0440, .034, .018, .006]) + e; return np.maximum(np.abs(q[:, 0] - c) - w, np.abs(q[:, 2] - .075) - .137 - e), c, w
def calzado(P, s, bota):
    J = JM if s == 'M' else JF; k = 1 if s == 'M' else .91; a = lados(P); q = ((a - V(J['pie'][0], 0, J['pie'][2])) @ giroY(.12).astype(F)) / k; d2, c, w = planta(q); z = q[:, 2]; y = q[:, 1]
    top = curva(z, [-.065, -.03, .02, .06, .10, .15, .19, .215], [.070, .082, .092, .083, .064, .052, .046, .030]) * (1.06 if bota else 1); n = (np.clip(np.abs(q[:, 0] - c) / w, 0, 3) ** 2.3 + np.clip(np.maximum(y, 0) / top, 0, 3) ** 2.6) ** (1 / 2.35); up = np.maximum((n - 1) * np.minimum(w, top) * .9, np.maximum(-y, np.abs(z - .075) - .137)); up = up - .0013 * np.sin(z * 420) * ((z > .035) & (z < .095) & (np.abs(q[:, 0] - c) < .016)) * (y > .04)
    ca, _ = tubo(q, [(0, .05, -.012), (0, .11, -.012), (0, .27, -.014)], [[0, .040, .040, .034, .034], [.05, .040, .040, .034, .034], [.13, .043, .046, .041, .041], [.22, .050, .054, .049, .049]], 2.1); up = une(up, np.maximum(ca - (.004 if bota else 0), y - (.235 if bota else .098)), .022 if bota else .014)
    al = .024 if bota else .018; su, _, _ = planta(q, .0035); h = np.stack([su, np.abs(y - al / 2) - al / 2], 1) + .004; su = largo(np.maximum(h, 0)) + np.minimum(h.max(1), 0) - .004; su = resta(su, np.maximum(np.maximum(y - .007, np.abs(z - .028) - .030), -y - .01), .006); return np.minimum(up, su) * k
def p_pie(s):
    J = JM if s == 'M' else JF; pz, uz = J['pie'], J['punta']
    def f(X): i = X[:, 0] >= 0; u = suave(uz[2] - .022, uz[2] + .022, X[:, 2]); c = suave(pz[1] + .015, pz[1] + .10, X[:, 1]); return [(b + l, w * e) for l, e in (('I', i), ('D', ~i)) for b, w in (('punta', u), ('pie', (1 - u) * (1 - c)), ('pierna', (1 - u) * c))]
    return f
for s in SX:
    for nom, bo in (('zapato', 0), ('bota', 1)): hace(nom + s, lambda P: calzado(P, s, bo), ((-.19, 0, -.11), (.19, .27 if bo else .11, .20)), .0036, (1000, 240, 60) if not bo else (1100, 260), p_pie(s), lambda X, N, bo=bo: np.where(X[:, 1] < (.0215 if bo else .0165), SUELA, CUERO), lambda P: np.minimum(calzado(P, s, bo), P[:, 1]))

# ───── pelo y sombreros, en el espacio de la cabeza ─────
AN = lambda q: np.arctan2(np.abs(q[:, 0]), q[:, 2] + .012)
LINEA = ([0, .35, .62, .92, 1.14, 1.32, 1.52, 1.78, 2.1, 2.5, 3.2], [.074, .076, .070, .040, -.008, -.012, .026, .008, -.030, -.052, -.060])
def cuero(q): return une(une(boveda(q), elipse(q, (0, -.006, -.016), (.0700, .048, .058)), .02), elipse(q, (0, -.045, -.030), (.052, .05, .05)), .02)
def mechas(q, f, amp, ro=1.): an = np.arctan2(q[:, 0], q[:, 2] + .012); return amp * (np.sin(an * f + ruido(q, (22, 9, 22)) * 5) * .6 + ruido(q, (90, 22, 90)) * 1.2 * ro)
def casquete(q, T, li=LINEA, borde=.026): m = q[:, 1] - curva(AN(q), *li); return cuero(q) + .004 - (T + .004) * suave(-.003, borde, m), m
def saca_pelo(li=LINEA): return lambda c, n: (c - C0)[:, 1] < curva(AN(c - C0), *li) - .0035
arr = lambda q: suave(.045, .115, q[:, 1])
def corto(P): q = P - C0; T = .0065 + arr(q) * .014 + arr(q) * suave(0, .09, q[:, 2]) * .007; return casquete(q, T + mechas(q, 26, .0022) + ruido(q, (70, 30, 45)) * .006 * arr(q))[0]
def raya(P): q = P - C0; x = q[:, 0] - .030; T = .008 + arr(q) * (.017 + .010 * np.exp(-((x + .035) / .04) ** 2)) - .012 * np.exp(-(x / .0045) ** 2) * suave(.07, .10, q[:, 1]) * (q[:, 2] > -.03); return casquete(q, T + .0020 * np.sin(q[:, 2] * 260 + q[:, 0] * 90 + ruido(q, 25) * 5) * arr(q) + mechas(q, 30, .0015))[0]
def celdas(q, f):  # rulos: bultos repartidos
    p = q * f; i = np.floor(p).astype(int); m = np.full(len(q), 9., F)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1): j = i + (a, b, c); h = _pm(j); m = np.minimum(m, largo(p - (j + .5 + h * .35)))
    return m
def _pm(j): j = j & 255; h = P_[P_[P_[j[:, 0]] + j[:, 1]] + j[:, 2]]; return G_[h]
import formas; P_, G_ = formas._p, formas._g
def rulos(P): q = P - C0; return casquete(q, .019 + arr(q) * .012 + .013 * (1 - np.clip(celdas(q, 48), 0, 1.1)) - .003, borde=.018)[0]
LARGA = ([0, .35, .62, .92, 1.10, 1.25, 1.52, 1.78, 2.1, 2.5, 3.2], [.076, .075, .064, .028, -.030, -.070, -.070, -.070, -.070, -.070, -.070])
def melena_(q, largo_): x = np.abs(q[:, 0]); return x
def largo_(P):
    q = P - C0; m0, _ = casquete(q, .014 + arr(q) * .008 - .008 * np.exp(-(q[:, 0] / .004) ** 2) * suave(.08, .11, q[:, 1]) * (q[:, 2] > -.02) + mechas(q, 34, .0018), LARGA, .02); e = [(0, .03, -.030), (0, -.06, -.052), (0, -.15, -.098), (0, -.275, -.128)]; t = [(0, .050, .068, .083, .083), (.09, .045, .052, .084, .084), (.16, .034, .040, .086, .086), (.25, .024, .028, .070, .070), (.31, .010, .012, .040, .040)]; c, _ = tubo(q, e, t, 2.2); c = c - .0035 * np.sin(q[:, 0] * 330 + ruido(q, (18, 6, 18)) * 6) - .004 * ruido(q, (60, 12, 40)); return une(m0, c, .02)
def bob(P):
    q = P - C0; m0, _ = casquete(q, .016 + arr(q) * .008 + mechas(q, 34, .0018), LARGA, .02); a = AN(q); an = np.sqrt((q[:, 0] / .086) ** 2 + ((q[:, 2] + .020) / .098) ** 2); c = np.maximum(np.maximum((an - 1) * .09 - .006 - .006 * suave(-.02, -.10, q[:, 1]), -(an - 1) * .09 - .016), np.maximum(q[:, 1] - .03, -.112 - .012 * np.cos(a) - q[:, 1])); c = corta(c, (1.20 - a) * .08, .012) - .0028 * np.sin(np.arctan2(q[:, 0], q[:, 2]) * 34 + ruido(q, (18, 7, 18)) * 5); return une(m0, c, .016)
def tirante(q): return casquete(q, .0075 + arr(q) * .004 + .0014 * np.sin(AN(q) * 40 + ruido(q, 14) * 5))[0]
def cola(P): q = P - C0; c, t = tubo(q, [(0, .040, -.100), (0, .046, -.135), (0, -.02, -.160), (0, -.11, -.158), (0, -.20, -.150)], [(0, .014, .014, .014, .014), (.036, .013, .013, .013, .013), (.07, .021, .021, .024, .024), (.15, .023, .022, .029, .029), (.24, .015, .015, .021, .021), (.29, .004, .004, .006, .006)], 2.); return une(tirante(q), c - .0026 * np.sin(np.arctan2(q[:, 0], q[:, 2] + .15) * 9 + ruido(q, (20, 6, 20)) * 6) * suave(.04, .08, t), .008)
def rodete(P): q = P - C0; b = elipse(q, (0, .066, -.112), (.036, .034, .028)); w = np.arctan2(q[:, 1] - .066, q[:, 0]); return une(tirante(q), b - .0026 * np.sin(w * 3 + largo(q[:, :2] - V(0, .066)) * 420), .006)
CALVA = ([0, .92, 1.10, 1.32, 1.52, 1.78, 2.1, 2.5, 3.2], [.2, .2, .02, -.012, .024, .008, -.030, -.052, -.060])
def pelado(P): q = P - C0; m = np.minimum(q[:, 1] - curva(AN(q), *CALVA), .058 + .01 * np.cos(AN(q)) - q[:, 1]); return cuero(q) + .004 - (.0095 + mechas(q, 30, .001)) * suave(-.003, .02, m)
def barba(P):
    q = P - C0; a = AN(q); y = q[:, 1]; m = curva(a, [0, .25, .45, .75, 1.05, 1.22, 1.35], [-.040, -.041, -.047, -.056, -.032, .000, .000]) - y; m = np.minimum(m, y + .112); m = np.minimum(m, (1.30 - a) * .08); m = np.minimum(m, (np.sqrt((q[:, 0] / .025) ** 2 + ((y + .0575) / .0075) ** 2) - 1) * .012); return cabeza(P, 'M', False) + .003 - (.0085 + mechas(q, 30, .0012)) * suave(-.002, .012, m), m
CJ = ((-.13, 1.50, -.16), (.13, 1.80, .13)); ES = lambda P: np.minimum(cabeza(P, 'M', False) + .001, 1); PC = p_fija('cabeza')
def p_largo(X): y = X[:, 1] - C0[1]; w = suave(-.02, -.12, y); return [('cabeza', 1 - w), ('pelo', w)]
for nom, f, li, pz, cj, tr in (('corto', corto, LINEA, PC, CJ, (1500, 340, 90)), ('raya', raya, LINEA, PC, CJ, (1500, 340)), ('rulos', rulos, LINEA, PC, CJ, (2000, 420)), ('largo', largo_, LARGA, p_largo, ((-.13, 1.32, -.18), (.13, 1.80, .13)), (2000, 460, 130)), ('melena', bob, LARGA, PC, ((-.14, 1.48, -.16), (.14, 1.80, .13)), (1900, 420)), ('cola', cola, LINEA, p_largo, ((-.13, 1.40, -.21), (.13, 1.80, .13)), (1800, 420)), ('rodete', rodete, LINEA, PC, CJ, (1700, 380))):
    hace('pelo_' + nom, f, cj, .0034, tr, pz, PELO, ES, saca=(lambda c, n, li=li: ((c - C0)[:, 1] < curva(AN(c - C0), *li) - .0035) & (np.abs(cuero(c.astype(F) - C0)) < .006)), eps=.002)
hace('pelo_pelado', pelado, CJ, .0034, (2400, 600), PC, PELO, ES, saca=lambda c, n: np.minimum((c - C0)[:, 1] - curva(AN(c - C0), *CALVA), .058 + .01 * np.cos(AN(c - C0)) - (c - C0)[:, 1]) < -.0035, eps=.002)
hace('barba', lambda P: barba(P)[0], ((-.09, 1.50, -.03), (.09, 1.63, .13)), .0028, (2000, 500), p_cabeza, PELO, ES, saca=lambda c, n: barba(c.astype(F))[1] < -.0022, eps=.0018)
def casco(P):
    q = P - C0; d = une(elipse(q, (0, .044, -.016), (.106, .124, .128)), elipse(q, (0, .046, -.016), (.030, .130, .130)), .006); d = corta(d, .036 + .10 * np.clip(-q[:, 2] - .02, -.05, 0) - q[:, 1], .003); v = np.maximum(np.maximum((np.sqrt((q[:, 0] / .112) ** 2 + ((q[:, 2] + .006) / np.where(q[:, 2] > 0, .168, .134)) ** 2) - 1) * .11, np.abs(q[:, 1] - .036 + np.clip(q[:, 2] - .06, 0, 1) * .22) - .0028), -1); d = une(d, v, .010); return resta(d, elipse(q, (0, .030, -.016), (.094, .116, .116)), .003)
hace('casco', casco, ((-.14, 1.63, -.18), (.14, 1.83, .20)), .0034, (1100, 260), PC, DURO, ES)
def gorra(P):
    q = P - C0; d = elipse(q, (0, .050, -.016), (.094, .094, .112)) - .0012 * np.cos(AN(q) * 6) ** 8; d = np.maximum(d, .046 - np.clip(-q[:, 2], 0, 1) * .12 - q[:, 1]); y = .050 - (q[:, 0] / .085) ** 2 * .020 - np.clip(q[:, 2] - .07, 0, 1) * .22; v = np.maximum(np.abs(q[:, 1] - y) - .0036, np.maximum((np.sqrt((q[:, 0] / .082) ** 2 + ((q[:, 2] - .070) / .090) ** 2) - 1) * .085, .05 - q[:, 2])); return resta(np.minimum(une(d, v, .005), bola(q, (0, .145, -.016), .006)), elipse(q, (0, .040, -.016), (.086, .087, .103)), .002)
hace('gorra', gorra, ((-.11, 1.62, -.15), (.11, 1.81, .20)), .0030, (1000, 240), PC, TELA, ES)
def sombrero(P): q = P - C0; r = np.sqrt((q[:, 0] / .92) ** 2 + (q[:, 2] + .012) ** 2); c = une(np.maximum(elipse(q, (0, .070, -.012), (.094, .112, .110)), .06 - q[:, 1]) + .018 * np.exp(-(q[:, 0] / .022) ** 2) * suave(.12, .175, q[:, 1]), np.maximum(np.abs(q[:, 1] - .062 - .9 * np.clip(np.abs(q[:, 0]) - .10, 0, 1) ** 1.3 + .10 * np.clip(q[:, 2] - .10, 0, 1) + .03 * np.clip(-q[:, 2] - .1, 0, 1)) - .0040, r - .185), .012); return resta(c, elipse(q, (0, .040, -.014), (.086, .096, .102)), .002)
hace('sombrero', sombrero, ((-.20, 1.64, -.22), (.20, 1.83, .20)), .0034, (1200, 280), PC, TELA, ES)

# ───── lo que se lleva encima ─────
def mochila(P):
    q = P - V(0, 1.225, -.215); d = caja(q, (0, 0, 0), (.148, .195, .072), .055); d = une(d, caja(q, (0, -.055, -.072), (.112, .090, .032), .028), .010); d = d + .0022 * np.exp(-((q[:, 1] - .095 - .3 * np.abs(q[:, 2])) / .003) ** 2); a = lados(P); t = unen([cono(a, (.085, 1.36, -.155), (.098, 1.455, -.09), .013, .013), cono(a, (.098, 1.462, -.09), (.108, 1.462, .01), .013, .014), cono(a, (.108, 1.462, .01), (.118, 1.37, .113), .014, .014), cono(a, (.118, 1.37, .113), (.142, 1.20, .118), .014, .012), cono(a, (.142, 1.20, .118), (.178, 1.11, .0), .012, .010), cono(a, (.178, 1.11, .0), (.13, 1.07, -.15), .010, .008)], .012); return np.minimum(d, t)
hace('mochila', mochila, ((-.2, .98, -.34), (.2, 1.50, .15)), .0062, (1500, 340), p_fija('pecho'), TELA, None)
def bolsa(P): y = P[:, 1]; b = suave(-.10, -.40, y); d = caja(P, (0, -.29, 0), (.062, .185, .125), .030) - .012 * b - .010 * ruido(P, (12, 9, 12)) - .006 * ruido(P, (30, 14, 30)); r = np.sqrt((np.sqrt((P[:, 2] / .55) ** 2 + (np.clip(y + .10, 0, 1)) ** 2) - .105) ** 2 + (np.abs(P[:, 0]) - .012 - .15 * np.clip(-y, 0, .1)) ** 2) - .0050; return np.minimum(resta(d, caja(P, (0, -.10, 0), (.048, .05, .11), .02), .003), np.maximum(r, -.12 - y))
hace('bolsa', bolsa, ((-.10, -.50, -.16), (.10, .02, .16)), .0050, (1100, 260), p_fija('cosa'), TELA, None)
def valija(P): q = P; d = caja(q, (0, -.50, 0), (.115, .265, .19), .045); d = d + .004 * (np.abs(((q[:, 2] / .038) % 1) - .5) > .36) * (np.abs(q[:, 2]) < .15); t = np.minimum(np.minimum(cono(q, (0, -.25, .062), (0, 0, .062), .0075, .0075), cono(q, (0, -.25, -.062), (0, 0, -.062), .0075, .0075)), cono(q, (0, 0, -.066), (0, 0, .066), .012, .012)); w = np.minimum(np.maximum(np.sqrt((lados(q)[:, 0] - .085) ** 2 + (q[:, 1] + .772) ** 2) - .024, np.abs(np.abs(q[:, 2]) - .15) - .012), 1); return np.minimum(np.minimum(d, t), w)
hace('valija', valija, ((-.13, -.80, -.21), (.13, .02, .21)), .0055, (1300, 300), p_fija('cosa'), lambda X, N: np.where(X[:, 1] < -.752, SUELA, np.where(X[:, 1] > -.225, METAL, DURO)), None)
hace('baston', lambda P: np.minimum(cono(P, (0, -.86, 0), (0, 0, 0), .0095, .011), unen([cono(P, (0, 0, 0), (0, .022, .03), .011, .012), cono(P, (0, .022, .03), (0, .006, .075), .012, .012)], .01)), ((-.03, -.87, -.03), (.03, .05, .10)), .0045, (260, 90), p_fija('cosa'), CUERO, None)
hace('escoba', lambda P: np.minimum(cono(P, (0, -.80, 0), (0, .50, 0), .012, .012), np.maximum(caja(P, (0, -.86, 0), (.15 , .10, .022), .012) - .003 * np.sin(P[:, 0] * 500), np.abs(P[:, 0]) - .06 - np.clip(-.76 - P[:, 1], 0, 1) * .45)), ((-.18, -.98, -.04), (.18, .52, .04)), .0055, (420, 120), p_fija('cosa'), lambda X, N: np.where(X[:, 1] < -.765, TELA, CUERO), None)
hace('pala', lambda P: np.minimum(np.minimum(cono(P, (0, -.72, 0), (0, .36, 0), .015, .015), np.minimum(cono(P, (-.05, .40, 0), (.05, .40, 0), .013, .013), cono(lados(P), (.05, .40, 0), (.0, .33, 0), .010, .010))), np.maximum(np.maximum(np.abs(P[:, 2] + .012 - P[:, 0] ** 2 * 1.4) - .0055, np.abs(P[:, 0]) - .105 + np.clip(-.88 - P[:, 1], 0, 1) ** 2 * 4), np.abs(P[:, 1] + .84) - .145)), ((-.12, -1.0, -.05), (.12, .43, .05)), .0050, (560, 140), p_fija('cosa'), lambda X, N: np.where(X[:, 1] < -.70, METAL, CUERO), None)

# ───── de lejos: la persona entera en una sola pieza ─────
if not PIDE:
    for nom, l in (('lejosM', ['cabM', 'pelo_corto', 'brazosM', 'remeraM', 'pantalonM', 'zapatoM']), ('lejosF', ['cabF', 'pelo_largo', 'brazosF', 'remeraF', 'pantalonF', 'zapatoF']), ('lejosP', ['cabF', 'pelo_largo', 'brazosF', 'remeraF', 'polleraF', 'piernasF', 'zapatoF'])): PIEZAS[nom] = junta([PIEZAS[p + '_2'] for p in l]); print(nom, len(PIEZAS[nom]['tri']))
    for n in [n for n in PIEZAS if n.endswith('_2')]: del PIEZAS[n]

EX = {'huesos': HUESOS, 'M': [list(map(float, p)) for p in rest('M')], 'F': [list(map(float, p)) for p in rest('F')], 'centro': C0.tolist()}
glb(os.path.join(AQUI, 'gente.glb' if not PIDE else 'prueba.glb'), PIEZAS, EX); print('bytes', os.path.getsize(os.path.join(AQUI, 'gente.glb' if not PIDE else 'prueba.glb')))
