# Generador del cuerpo de atleta: python3 tools/gen_atleta.py .0085 10 assets/3d/atleta.bin  (WS=12 por defecto en la difusión de pesos)
import os
# Escultor del cuerpo de FORJA: músculos como formas implícitas unidas suavemente -> malla continua con pesos de piel
import numpy as np, json, struct, sys, math
VOX = float(sys.argv[1]) if len(sys.argv) > 1 else .008
J = {"Hips":[0,1.04,0.021],"Spine":[0,1.142,0.022],"Spine1":[0,1.243,0.012],"Spine2":[0,1.334,-0.002],"Neck":[0,1.5,-0.027],"Head":[0,1.596,-0.01],"HeadTop":[0,1.81,-0.01],
 "LeftShoulder":[0.046,1.443,-0.028],"LeftArm":[0.152,1.438,-0.05],"LeftForeArm":[0.43,1.438,-0.05],"LeftHand":[0.713,1.438,-0.05],
 "LeftUpLeg":[0.082,0.972,0.005],"LeftLeg":[0.082,0.529,0.008],"LeftFoot":[0.082,0.084,-0.022]}
for k in list(J):
    if k.startswith('Left'): J['Right'+k[4:]] = [-J[k][0], J[k][1], J[k][2]]
J = {k: np.array(v, float) for k, v in J.items()}
SEG = {"Hips":("Hips","Spine"),"Spine":("Spine","Spine1"),"Spine1":("Spine1","Spine2"),"Spine2":("Spine2","Neck"),"Neck":("Neck","Head"),"Head":("Head","HeadTop")}
for S in ("Left","Right"):
    SEG[S+"Shoulder"]=(S+"Shoulder",S+"Arm"); SEG[S+"Arm"]=(S+"Arm",S+"ForeArm"); SEG[S+"ForeArm"]=(S+"ForeArm",S+"Hand")
    SEG[S+"UpLeg"]=(S+"UpLeg",S+"Leg"); SEG[S+"Leg"]=(S+"Leg",S+"Foot")
ZON = ['', 'pecho','hombro','biceps','triceps','antebrazo','abdomen','oblicuos','trapecio','dorsal','lumbar','gluteo','cuadriceps','isquios','aductores','gemelo','cabeza']
P = []  # primitivas
def rot(rx=0, ry=0, rz=0):
    a, b, c = map(math.radians, (rx, ry, rz))
    X = np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
    Y = np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]])
    Z = np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]])
    return Z @ Y @ X
# más volumen muscular: físico de culturista natural
GROW = {'hombro':1.14,'biceps':1.16,'triceps':1.14,'antebrazo':1.08,'trapecio':1.12,'pecho':1.08,'dorsal':1.08,'cuadriceps':1.1,'isquios':1.08,'gemelo':1.1,'gluteo':1.04,'aductores':1.06}
def ell(c, r, zone, bones, grp, R=None, k=.012, op='add'):
    if op == 'add': r = np.array(r, float) * GROW.get(zone, 1)
    P.append(dict(t='e', c=np.array(c, float), r=np.array(r, float), R=R if R is not None else np.eye(3), z=zone, bn=bones, g=grp, k=k, op=op))
def cap(a, b, ra, rb, zone, bones, grp, k=.012):
    g = GROW.get(zone, 1); ra, rb = ra * g, rb * g
    P.append(dict(t='c', p0=np.array(a, float), p1=np.array(b, float), ra=ra, rb=rb, z=zone, bn=bones, g=grp, k=k))
def side(fn, s, *args, **kw):
    pass
# ───── cabeza y cuello ─────
H = ['Head']
ell([0,1.716,-.014],[.08,.097,.1],'cabeza',H,'T', k=.03)                 # cráneo
ell([0,1.657,.034],[.058,.07,.064],'cabeza',H,'T', k=.035)                   # cara
ell([0,1.613,.028],[.056,.034,.058],'cabeza',H,'T', k=.03)                  # mandíbula
ell([0,1.594,.064],[.024,.019,.02],'cabeza',H,'T', k=.02)                   # mentón
ell([0,1.664,.095],[.01,.021,.014],'cabeza',H,'T', R=rot(-14,0,0), k=.012) # nariz
ell([0,1.706,.083],[.054,.011,.015],'cabeza',H,'T', k=.016)                 # arco superciliar
ell([0,1.633,.088],[.022,.008,.01],'cabeza',H,'T', k=.01)                   # labios
for s in (1,-1):
    ell([s*.077,1.668,-.012],[.011,.028,.019],'cabeza',H,'T', k=.01)        # orejas
    ell([s*.03,1.688,.092],[.016,.009,.01],'',H,'T', k=.01, op='sub')       # cuencas de los ojos
    ell([s*.046,1.655,.068],[.024,.018,.02],'cabeza',H,'T', k=.02)          # pómulos
cap([0,1.43,-.022],[0,1.62,-.014],.064,.056,'',['Neck','Head','Spine2'],'T', k=.04)
for s in (1,-1):   # esternocleidomastoideo
    cap([s*.036,1.6,-.002],[s*.014,1.46,.042],.017,.015,'',['Neck','Head'],'T', k=.02)
# ───── tronco ─────
ell([0,1.315,-.006],[.158,.165,.11],'',['Spine1','Spine2'],'T', k=.04)        # caja torácica
ell([0,1.15,.0],[.128,.12,.092],'',['Spine','Spine1'],'T', k=.05)             # cintura
ell([0,.99,-.006],[.132,.1,.1],'',['Hips','Spine'],'T', k=.05)             # pelvis
ell([0,1.13,.064],[.074,.155,.032],'abdomen',['Spine','Spine1','Spine2'],'T', k=.03)   # recto abdominal
for s in (1,-1):
    for i, y in enumerate((1.232, 1.163, 1.095)):   # seis bloques
        ell([s*.033,y,.083],[.031,.03,.018],'abdomen',['Spine1','Spine2'] if i == 0 else ['Spine','Spine1'],'T', k=.014)
    ell([s*.103,1.115,.026],[.034,.085,.055],'oblicuos',['Spine','Spine1'],'T', R=rot(0,0,s*8), k=.03)
    SH = ('Left' if s > 0 else 'Right') + 'Shoulder'
    ell([s*.068,1.382,.072],[.098,.066,.04],'pecho',['Spine2',SH],'T', R=rot(0,s*-8,s*-7), k=.024)
    ell([s*.135,1.418,.05],[.05,.04,.034],'pecho',['Spine2',SH],'T', k=.024)
    ell([s*.128,1.28,-.045],[.075,.142,.05],'dorsal',['Spine1','Spine2'],'T', R=rot(0,s*12,s*-24), k=.022)
    cap([s*.03,1.54,-.035],[s*.165,1.462,-.045],.042,.032,'trapecio',['Spine2','Neck',SH],'T', k=.03)
    ell([s*.03,1.39,-.082],[.075,.13,.032],'trapecio',['Spine2'],'T', R=rot(0,0,s*10), k=.024)
    ell([s*.034,1.13,-.078],[.03,.13,.028],'lumbar',['Spine','Spine1'],'T', k=.02)
    ell([s*.115,1.3,.045],[.03,.05,.035],'',['Spine1','Spine2'],'T', k=.02)  # serrato
# ───── brazos ─────
for s, S in ((1,'Left'), (-1,'Right')):
    sh, el, wr = J[S+'Arm'], J[S+'ForeArm'], J[S+'Hand']
    ell([s*.178,1.443,-.046],[.086,.078,.08],'hombro',[S+'Shoulder',S+'Arm'],'A'+S, k=.02)
    cap(sh, el, .048, .038,'',[S+'Arm',S+'ForeArm'],'A'+S, k=.025)
    ell([s*.3,1.433,-.012],[.1,.045,.044],'biceps',[S+'Arm'],'A'+S, k=.02)
    ell([s*.285,1.436,-.09],[.12,.048,.044],'triceps',[S+'Arm'],'A'+S, R=rot(0,0,s*2), k=.02)
    cap(el, wr + [s*.004,0,0], .044, .027,'antebrazo',[S+'ForeArm'],'A'+S, k=.025)
    ell([s*.5,1.442,-.045],[.09,.046,.044],'antebrazo',[S+'ForeArm'],'A'+S, k=.02)
    ell([s*.43,1.438,-.066],[.03,.03,.03],'',[S+'Arm',S+'ForeArm'],'A'+S, k=.02)  # codo
# ───── piernas ─────
for s, S in ((1,'Left'), (-1,'Right')):
    hp, kn, an = J[S+'UpLeg'], J[S+'Leg'], J[S+'Foot']
    ell([s*.078,.952,-.06],[.085,.09,.066],'gluteo',['Hips',S+'UpLeg'],'L'+S, k=.03)
    cap(hp + [s*.005,-.02,0], kn, .085, .052,'',[S+'UpLeg'],'L'+S, k=.03)
    ell([s*.085,.79,.045],[.052,.2,.046],'cuadriceps',[S+'UpLeg'],'L'+S, R=rot(0,0,s*-4), k=.02)
    ell([s*.128,.775,.005],[.047,.19,.06],'cuadriceps',[S+'UpLeg'],'L'+S, R=rot(0,0,s*-3), k=.02)
    ell([s*.056,.62,.035],[.043,.075,.042],'cuadriceps',[S+'UpLeg',S+'Leg'],'L'+S, k=.02)
    ell([s*.09,.76,-.046],[.07,.18,.055],'isquios',[S+'UpLeg'],'L'+S, k=.02)
    ell([s*.05,.84,-.0],[.038,.11,.058],'aductores',['Hips',S+'UpLeg'],'L'+S, k=.02)
    ell([s*.082,.53,.025],[.048,.052,.05],'',[S+'UpLeg',S+'Leg'],'L'+S, k=.025)   # rodilla
    cap(kn, an + [0,.012,0], .05, .031,'',[S+'Leg'],'L'+S, k=.03)
    ell(an + [0,.022,.004],[.034,.036,.042],'',[S+'Leg'],'L'+S, k=.02)   # tobillo
    ell([s*.064,.405,-.036],[.04,.095,.045],'gemelo',[S+'Leg'],'L'+S, k=.02)
    ell([s*.1,.415,-.036],[.038,.085,.04],'gemelo',[S+'Leg'],'L'+S, k=.02)
    ell([s*.098,.37,.03],[.025,.11,.025],'',[S+'Leg'],'L'+S, k=.02)          # tibial anterior

# ───── campo de distancia ─────
def sd_e(p, q):
    v = (p - q['c']) @ q['R']
    r = q['r']; k0 = np.linalg.norm(v / r, axis=-1); k1 = np.linalg.norm(v / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def sd_c(p, q):
    a, b = q['p0'], q['p1']; ba = b - a; h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(p - a - h[..., None] * ba, axis=-1) - (q['ra'] + (q['rb'] - q['ra']) * h)
def sd(p, q): return sd_e(p, q) if q['t'] == 'e' else sd_c(p, q)
def bbox(q):
    m = .03
    if q['t'] == 'e': r = q['r'].max() + m; return q['c'] - r, q['c'] + r
    lo = np.minimum(q['p0'], q['p1']) - max(q['ra'], q['rb']) - m; hi = np.maximum(q['p0'], q['p1']) + max(q['ra'], q['rb']) + m; return lo, hi
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
lo = np.array([-.76, .07, -.2]); hi = np.array([.76, 1.83, .2])
n = np.ceil((hi - lo) / VOX).astype(int) + 1
xs, ys, zs = [lo[i] + VOX * np.arange(n[i]) for i in range(3)]
groups = {}
for q in P:
    g = groups.setdefault(q['g'], np.full(n, 1.0, np.float32))
    a, b = bbox(q); i0 = np.maximum(((a - lo) / VOX).astype(int), 0); i1 = np.minimum(((b - lo) / VOX).astype(int) + 2, n)
    sub = np.stack(np.meshgrid(xs[i0[0]:i1[0]], ys[i0[1]:i1[1]], zs[i0[2]:i1[2]], indexing='ij'), -1)
    d = sd(sub, q).astype(np.float32)
    sl = (slice(i0[0], i1[0]), slice(i0[1], i1[1]), slice(i0[2], i1[2]))
    g[sl] = smin(g[sl], d, q['k']) if q.get('op', 'add') == 'add' else -smin(-g[sl], d, q['k'])
# grupos: tronco se une suave a brazos y piernas; brazos/piernas entre sí sin fundirse
F = groups['T']
for k, g in groups.items():
    if k != 'T': F = smin(F, g, .025 if k[0] == 'A' else .03)
for _ in range(2):   # suaviza el campo antes de mallar (quita el escalonado de la rejilla)
    for ax in range(3): F = (np.roll(F, 1, ax) + 2 * F + np.roll(F, -1, ax)) / 4
print('grid', n, 'inside', int((F < 0).sum()))
# ───── surface nets ─────
s = F < 0
cs = s[:-1,:-1,:-1].astype(np.uint8)
corners = [(i, j, k) for i in (0,1) for j in (0,1) for k in (0,1)]
cnt = np.zeros(cs.shape, np.uint8)
for (i, j, k) in corners: cnt += s[i:i+cs.shape[0], j:j+cs.shape[1], k:k+cs.shape[2]]
act = (cnt > 0) & (cnt < 8)
idx = -np.ones(cs.shape, np.int64); ai = np.argwhere(act); idx[tuple(ai.T)] = np.arange(len(ai))
# posición: media de cruces de aristas
acc = np.zeros((len(ai), 3)); num = np.zeros(len(ai))
edges = [((0,0,0),(1,0,0)),((0,1,0),(1,1,0)),((0,0,1),(1,0,1)),((0,1,1),(1,1,1)),((0,0,0),(0,1,0)),((1,0,0),(1,1,0)),((0,0,1),(0,1,1)),((1,0,1),(1,1,1)),((0,0,0),(0,0,1)),((1,0,0),(1,0,1)),((0,1,0),(0,1,1)),((1,1,0),(1,1,1))]
for (a, b) in edges:
    fa = F[ai[:,0]+a[0], ai[:,1]+a[1], ai[:,2]+a[2]]; fb = F[ai[:,0]+b[0], ai[:,1]+b[1], ai[:,2]+b[2]]
    m = (fa < 0) != (fb < 0); t = fa / (fa - fb + 1e-12)
    pa = ai + np.array(a); pb = ai + np.array(b)
    pt = pa + (pb - pa) * t[:, None]
    acc[m] += pt[m]; num[m] += 1
V = lo + VOX * (acc / num[:, None])
# caras: cada arista de la rejilla con cambio de signo genera un quad con las 4 celdas que la comparten
Q = []
for ax in range(3):
    o1, o2 = [a for a in range(3) if a != ax]
    sh = list(s.shape)
    a = s; b = np.roll(s, -1, axis=ax)
    m = (a != b)
    # índices válidos: necesitan celdas en (i-1, i) en los otros dos ejes
    e = np.argwhere(m)
    e = e[(e[:, ax] < sh[ax] - 1) & (e[:, o1] >= 1) & (e[:, o2] >= 1) & (e[:, o1] < sh[o1] - 1) & (e[:, o2] < sh[o2] - 1)]
    inside_first = s[tuple(e.T)]
    cells = []
    for d1, d2 in ((0,0),(1,0),(1,1),(0,1)):
        c = e.copy(); c[:, o1] -= d1; c[:, o2] -= d2; cells.append(idx[tuple(c.T)])
    c = np.stack(cells, 1)
    ok = (c >= 0).all(1); c = c[ok]; f = inside_first[ok]
    flip = f if ax != 1 else ~f
    c[flip] = c[flip][:, ::-1]
    Q.append(c)
Q = np.concatenate(Q)
T = np.concatenate([Q[:, [0,2,1]], Q[:, [0,3,2]]])  # orden antihorario visto desde fuera
# ───── suavizado de Taubin ─────
nv = len(V)
nb = [[] for _ in range(nv)]
E = np.concatenate([T[:, [0,1]], T[:, [1,2]], T[:, [2,0]]]); E = np.unique(np.sort(E, 1), axis=0)
deg = np.bincount(E.ravel(), minlength=nv).astype(float)
def lap(V):
    S = np.zeros_like(V); np.add.at(S, E[:,0], V[E[:,1]]); np.add.at(S, E[:,1], V[E[:,0]]); return S / np.maximum(deg, 1)[:, None] - V
for _ in range(int(sys.argv[2]) if len(sys.argv) > 2 else 8):
    V = V + .5 * lap(V); V = V - .53 * lap(V)
print('verts', nv, 'tris', len(T))
# ───── zona y pesos de piel ─────
D = np.stack([sd(V, q) if q.get('op','add')=='add' else np.full(len(V), 9.) for q in P], 1)
dom = D.argmin(1)
# zona de color: el músculo con nombre más cercano; solo queda «sin zona» si una pieza de unión está claramente más cerca
named = np.array([q['z'] != '' and q.get('op','add')=='add' for q in P])
Dn = np.where(named[None, :], D, 9.); domn = Dn.argmin(1)
zone = np.array([ZON.index(P[i]['z']) for i in domn], np.uint8)
zone[(Dn.min(1) - D.min(1)) > .02] = 0
# borde: distancia entre el músculo más cercano y el siguiente -> surcos entre músculos
ZD = np.full((len(V), len(ZON)), 9.)
for i, q in enumerate(P):
    if not named[i]: continue
    zi = ZON.index(q['z']); ZD[:, zi] = np.minimum(ZD[:, zi], D[:, i])
srt = np.sort(ZD, 1); borde = np.clip((srt[:, 1] - srt[:, 0]) / .011, 0, 1)
borde = borde * borde * (3 - 2 * borde)
for _ in range(3): borde = borde + .6 * lap(borde[:, None])[:, 0]
borde = np.clip(borde, 0, 1)
borde = np.round(borde * 255).astype(np.uint8)
BN = sorted(SEG)
def segdist(p, bn):
    a, b = J[SEG[bn][0]], J[SEG[bn][1]]; ba = b - a; h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(p - a - h[:, None] * ba, axis=-1)
SD = np.stack([segdist(V, b) for b in BN], 1)
# huesos permitidos: unión de los de las primitivas cercanas (las que están a <1,5 cm de la mejor)
allowed = np.zeros((nv, len(BN)), bool)
near = D <= D.min(1, keepdims=True) + .015
for i, q in enumerate(P):
    for b in q['bn']: allowed[near[:, i], BN.index(b)] = True
W = np.where(allowed, 1 / np.maximum(SD, .004) ** 4, 0)
W = W / W.sum(1, keepdims=True)
# difusión de pesos sobre la superficie: transiciones suaves entre huesos (sin pliegues ni grietas)
for _ in range(int(os.environ.get('WS', 12))): W = W + .5 * lap(W)
W = np.clip(W, 0, None)
top = np.argsort(-W, 1)[:, :4]; tw = np.take_along_axis(W, top, 1); tw /= tw.sum(1, keepdims=True)
tw[tw < .02] = 0; tw /= tw.sum(1, keepdims=True)
print('zones', np.bincount(zone, minlength=len(ZON)))
# ───── exportar (espacio local de Beta_Surface = cm) ─────
out = sys.argv[3] if len(sys.argv) > 3 else 'atleta.bin'
pos = np.round(V * 1000).astype(np.int16)         # mm
with open(out, 'wb') as f:
    meta = json.dumps({'bones': BN, 'zones': ZON}).encode(); meta += b' ' * (-len(meta) % 4)
    f.write(struct.pack('<4sIII', b'FRJ1', len(meta), nv, len(T))); f.write(meta)
    f.write(pos.tobytes()); f.write(T.astype(np.uint16 if nv < 65536 else np.uint32).tobytes())
    if (nv < 65536) and (len(T) * 3) % 2: f.write(b'\0\0')
    f.write(top.astype(np.uint8).tobytes()); f.write(np.round(tw * 255).astype(np.uint8).tobytes()); f.write(zone.tobytes()); f.write(borde.tobytes())
print('bytes', open(out, 'rb').seek(0, 2))
