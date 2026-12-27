"""Yol kənarında oturan ağsaqqallar: miris.py-nin bədən/kostyum zavodu, amma ümumi (CC0) üz, saqqal, papaq, əsa və oturaq animasiyalar.
   AGSAQQAL=1 python miris.py ../game   (1, 2, 3) – heç bir real adamın üzü istifadə olunmur."""
import os, numpy as np
from lib import *
CFG = {
 '1': dict(macro=(1.0, -.2, .0), mods={'head/head-oval': .5, 'nose/nose-hump-incr': .7, 'nose/nose-volume-incr': .3, 'eyes/l-eye-bag-incr': .5, 'eyes/r-eye-bag-incr': .5}, skin=(.70, .50, .38), hair=(.90, .89, .86), beard=(.16, .55), hat='papaq', hatc=('17130f', '4a4038'), jacket=('1d1f26', '4c505c'), pants=('24242a', '55565e'), shirt=('d9d3c4', 'f2ede0'), hold='cane'),
 '2': dict(macro=(.85, .1, .45), mods={'head/head-round': .6, 'nose/nose-volume-incr': .7, 'head/head-fat-incr': .4}, skin=(.74, .52, .40), hair=(.72, .71, .69), beard=None, hat='kepka', hatc=('2c241b', '7d6a50'), jacket=('343a33', '7d8574'), pants=('3a3128', '75685a'), shirt=('7f9bb5', 'b4c8da'), hold='tea'),
 '3': dict(macro=(1.0, .0, .2), mods={'head/head-rectangular': .6, 'nose/nose-point-up': .2, 'chin/chin-width-incr': .3, 'eyes/l-eye-bag-incr': .3, 'eyes/r-eye-bag-incr': .3}, skin=(.66, .46, .34), hair=(.84, .83, .80), beard=(.09, .10), hat='papaq', hatc=('6d6558', 'b9b0a0'), jacket=('4a382a', '8f7558'), pants=('2b2d34', '63666f'), shirt=('c9c2b2', 'e9e3d5'), hold='cane2'),
 # Bakı piyadaları (YERI=1, 2 ilə)
 '4': dict(macro=(.75, .1, .35), mods={'head/head-oval': .5, 'nose/nose-hump-incr': .5, 'chin/chin-width-incr': .4}, skin=(.74, .54, .42), hair=(.24, .21, .19), beard=None, hat='kepka', hatc=('1d2430', '4d5a6c'), jacket=('3b2a1c', '8a6a48'), pants=('26282e', '5c5f68'), shirt=('b8c4cf', 'e6ecf0'), hold=None),
 '5': dict(macro=(.95, -.1, .2), mods={'head/head-rectangular': .4, 'nose/nose-volume-incr': .5, 'eyes/l-eye-bag-incr': .4, 'eyes/r-eye-bag-incr': .4}, skin=(.70, .50, .38), hair=(.78, .77, .74), beard=(.07, .08), hat='papaq', hatc=('121214', '3c3c42'), jacket=('23314a', '5a6c8c'), pants=('38332c', '7a7060'), shirt=('d6d0c2', 'f0eade'), hold=None)}
K = CFG.get(os.environ.get('AGSAQQAL', ''))
SEAT = .50
DURAN = os.environ.get('DURAN') # ayaq üstə duran ağsaqqal (models/dede.glb): 28 Mall-ın qabağında Mirişlə danışır
def beard(q, ey, low=0.):
    """saqqal+bığ maskası (0..1); dodaqlar açıq qalır"""
    y, x, z = q[..., 1] - ey, np.abs(q[..., 0]), q[..., 2]; top = np.interp(x, [0, .14, .30, .45, .60, .8], [-.50, -.50, -.56, -.62, -.42, -.10]); m = ss(top + .03, top - .05, y) * ss(-1.42 - low, -1.12 - low, y) * ss(.22, .42, z) * ss(.76, .68, x)
    lip = ss(1.25, .85, np.hypot(x / .22, (y + .69) / .055)); return m * (1 - lip)
def tache(q, ey):
    y, x = q[..., 1] - ey, np.abs(q[..., 0]); c = -.565 - .45 * np.maximum(x - .12, 0); return ss(.38, .26, x) * ss(.085, .035, np.abs(y - c)) * ss(.8, 1.0, q[..., 2])
def brow(q, ey):
    y, x = q[..., 1] - ey, np.abs(q[..., 0]); return ss(.062, .025, np.abs(y - .165 - .07 * np.sin((x - .1) * 5))) * ss(.08, .15, x) * ss(.56, .44, x) * ss(.5, .7, q[..., 2])
def fuzz(q): return ss(.35, .75, noise(np.stack([q[..., 0], q[..., 1] * .25, q[..., 2]], -1), 60) * .6 + .4 * noise(np.stack([q[..., 0], q[..., 1] * .3, q[..., 2]], -1), 24))
def grow(P, N, ey):
    """saqqal və qaş üçün üz meşi çölə (və çənədə aşağı) uzanır"""
    m = tache(P, ey) * .055 + brow(P, ey) * .022; D = N * m[:, None]
    if K['beard']:
        t, ln = K['beard']; b = beard(P, ey); ch = b * ss(.55, .10, np.abs(P[:, 0])) * ss(-.80, -1.02, P[:, 1] - ey); D += N * (b * t * (.55 + .45 * ss(-.55, -.9, P[:, 1] - ey)))[:, None] + np.array([0, -1, .25]) * (ch * ln)[:, None]
    return P + D
def haircol(q, c, ey, hairm):
    b = np.maximum(tache(q, ey), brow(q, ey)); b = np.maximum(b, np.maximum(beard(q, ey), beard(q, ey, K['beard'][1] + .1) * ss(.75, .95, q[..., 2])) if K['beard'] else .28 * beard(q, ey)); h = np.maximum(hairm, b); f = fuzz(q); s = np.array(K['hair']) * (.52 + .55 * f)[..., None]; return mix(c, s, np.clip(h * (1.15 if K['beard'] else 1), 0, 1) if K['beard'] else np.maximum(hairm, b))
# ---------- oturaq duruş ----------
def seat_anims(M, B, pos, par, RA=None):
    from scipy.optimize import least_squares
    def fk(q):
        G = {}
        for b, pa, _ in B:
            R = rotm(*q.get(b, (0, 0, 0)))
            if pa is None: G[b] = (R, pos[b] + np.array(q.get('@hips', (0, 0, 0))))
            else: Rp, tp = G[pa]; G[b] = (Rp @ R, tp + Rp @ (pos[b] - pos[pa]))
        return G
    hy = SEAT - (pos['legL'][1] - .115); base = {'@hips': (0, hy, 0), 'spine': (7, 0, 0), 'chest': (5, 0, 0), 'head': (-15, 0, 0), 'neck': (-2, 0, 0)}
    if DURAN: base = {'spine': (5, 0, 0), 'chest': (4, 0, 0), 'neck': (3, 0, 0), 'head': (-9, 0, 0), 'legL': (0, 0, 4), 'legR': (0, 0, -4), 'footL': (0, 9, -4), 'footR': (0, -9, 4)}
    for S, sg in (('L', 1), ('R', -1)) if not DURAN else ():
        def e(v): g = fk({**base, 'leg' + S: (v[0], 0, sg * 9), 'shin' + S: (v[1], 0, 0)}); a = g['foot' + S][1]; k = g['shin' + S][1]; return [a[1] - pos['foot' + S][1], (a[2] - k[2] - (.06 if S == 'L' else -.04)) * .7]
        v = least_squares(e, [-85, 80]).x; base['leg' + S] = (v[0], 0, sg * 9); base['shin' + S] = (v[1], 0, 0); base['foot' + S] = (-v[0] - v[1], 0, 0)
    g0 = fk(base)
    def reach(q, S, tgt, fw=None):
        """qolu hədəfə uzadır (bilək nöqtəsi)"""
        sg = 1 if S == 'L' else -1; x0 = np.array([-28., 0, sg * 12, -60., 0])
        def e(v): g = fk({**q, 'arm' + S: tuple(v[:3]), 'fore' + S: (v[3], v[4], 0)}); return np.r_[(g['hand' + S][1] - tgt) * 100, (v - x0) * [.012, .03, .03, .012, .03], max(0, v[3]) * .5]
        v = least_squares(e, x0).x; return {**q, 'arm' + S: tuple(v[:3]), 'fore' + S: (v[3], v[4], 0)}
    kn = {S: g0['shin' + S][1] for S in 'LR'}; knee = lambda S, dz=-.06: kn[S] + [0, .168, dz]; cane = np.array([-.10 if K['hold'] == 'cane' else 0., .80, kn['R'][2] + .10])
    if DURAN: return stand(M, base, fk, reach)
    q = dict(base); q = reach(q, 'L', knee('L')) if K['hold'] != 'cane2' else reach(q, 'L', cane + [.03, .09, -.06])
    q = reach(q, 'R', cane + [-.01, .055, -.07]) if K['hold'] != 'tea' else reach(q, 'R', np.array([-.17, .82, .32])); q['handL'] = (12, 0, 0); q['handR'] = (0, 0, 0)
    def drink(q):
        g = fk(q); R, t = g['handR']; loc = R.T @ (np.array([0, .078, .035]) + R @ np.array([0, -.075, .01])); up0 = R.T @ np.array([0, 1., 0]); h = g['head']; mouth = h[1] + h[0] @ (M.mouth - pos['head']) + [0, 0, .008]; x0 = np.array([-40., 0, -14, -110., 0, 0, 0, 0])
        w = lambda v: {**q, 'armR': tuple(v[:3]), 'foreR': (v[3], v[4], 0), 'handR': tuple(v[5:])}
        def e(v): R, t = fk(w(v))['handR']; return np.r_[(t + R @ loc - mouth) * 100, (R @ up0 - np.array([0, .88, -.47])) * 4, (v - x0) * [.008, .015, .02, .008, .015, .02, .02, .02]]
        return w(least_squares(e, x0).x)
    up = reach(q, 'L', np.array([.34, 1.42, .38])); up['handL'] = (-25, 0, 0); ges = reach(q, 'L', np.array([.26, .92, .36])); ges2 = reach(q, 'L', np.array([.36, 1.02, .30])); sip = drink(q)
    bl = lambda a, b, t: {k: tuple(np.array(a.get(k, (0, 0, 0)), float) * (1 - t) + np.array(b.get(k, (0, 0, 0)), float) * t) for k in set(a) | set(b)}; s_ = math.sin; tp = 2 * math.pi
    def life(p, t, hy_=0., hx=0.):  # nəfəs + baş hərəkəti
        p = dict(p); br = s_(tp * t * 2); p['chest'] = tuple(np.array(p['chest']) + [.9 * br, 0, 0]); p['head'] = tuple(np.array(p['head']) + [hx - .9 * br, hy_, 1.5 * s_(tp * t)]); return p
    M.anim('Sit', 6.0, lambda t: life(q, t, 16 * s_(tp * t), 2 * s_(tp * t * 2 + 1)), 8)
    def talk(t):
        w = .5 - .5 * math.cos(tp * t); g = bl(ges, ges2, .5 + .5 * s_(tp * t * 5)); p = bl(q, g, ss(.1, .4, w)) if K['hold'] != 'cane2' else dict(q)
        if K['hold'] == 'tea': p = bl(q, sip, float(ss(.55, .9, w)))
        return life(p, t, (34 if K['hold'] != 'cane2' else -34) * float(ss(.05, .4, w)), 5 * s_(tp * t * 4) * w)
    M.anim('Talk', 5.0, talk, 12)
    def greet(t):
        k = float(ss(0, .22, t) * ss(1, .78, t)); u = bl(q, up, k); wv = s_(tp * t * 4) * k; a = np.array(u['armL']); u['foreL'] = tuple(np.array(u['foreL']) + [0, 0, 16 * wv]); return life(u, 0, 0, 12 * k * max(0, s_(tp * t * 1.5)))
    M.anim('Greet', 2.4, greet, 16, False); return cane, fk(q)
def stand(M, base, fk, reach):
    s_ = math.sin; tp = 2 * math.pi; bl = lambda a, b, t: {k: tuple(np.array(a.get(k, (0, 0, 0)), float) * (1 - t) + np.array(b.get(k, (0, 0, 0)), float) * t) for k in set(a) | set(b)}
    cane = np.array([-.27, .84, .27]); q = reach({**base, 'handR': (0, 0, 0)}, 'R', cane + [-.01, .055, -.07]); q['armL'] = (-3, 0, 6); q['foreL'] = (-18, 0, 0); q['handL'] = (0, 0, 0)
    def life(p, t, ny=0., nx=0.): p = dict(p); br = s_(tp * t * 2); p['chest'] = tuple(np.array(p['chest']) + [.9 * br, 0, 0]); p['head'] = tuple(np.array(p['head']) + [nx - .9 * br, ny, 1.5 * s_(tp * t)]); return p
    lean = lambda p, k: {**p, 'spine': tuple(np.array(p['spine']) + [6 * k, 0, 0]), 'head': tuple(np.array(p['head']) + [-4 * k, 0, 5 * k])}
    brow_ = reach(q, 'L', np.array([.15, 1.53, .24])); brow_['handL'] = (-20, 0, 60); lo = reach(q, 'L', np.array([.30, .92, .36])); hi = reach(q, 'L', np.array([.30, 1.20, .46])); lo['handL'] = (-62, 0, 0); hi['handL'] = (-10, 0, 0)
    M.anim('Idle', 6.0, lambda t: life(q, t, 5 * s_(tp * t), 2 * s_(tp * t * 2 + 1)), 8)
    def ask(t): k = float(ss(0, .22, t) * ss(1, .80, t)); return life(lean(bl(q, brow_, k), k), t, 5 * s_(tp * t * 2) * k, 3 * s_(tp * t * 3) * k) # əlini gözünün üstünə tutub baxır
    M.anim('Ask', 1.9, ask, 16, False)
    def grown(t): # "nə böyük oğlan olmusan": əli ilə boyunu göstərir, aşağıdan yuxarı
        a = float(ss(0, .14, t) * ss(1, .86, t)); u = float(ss(.20, .62, t)); return life(lean(bl(q, bl(lo, hi, u), a), .5 * a), t, 4 * s_(tp * t * 2) * a, (6 * s_(tp * t * 4)) * a)
    M.anim('Grown', 3.3, grown, 16, False); return cane, fk(q)
def extras(M, part, wh, cc, H, pos_r):
    """papaq, əsa, çay stəkanı"""
    if K['hat'] == 'papaq':
        n, h = 57, 26; a = -np.pi / 2 - 2 * np.pi * np.linspace(0, 1, n); v = np.linspace(0, 1, h)[:, None]; y = np.interp(v, [0, .04, .70, .80, .88, 1], [-.006, -.004, .135, .143, .140, .128]); r = np.interp(v, [0, .04, .35, .70, .80, .88, 1], [.92, 1.0, 1.06, 1.10, 1.03, .85, .001])
        X, Z = .110 * r * np.cos(a), np.where(np.sin(a) > 0, .128, .118) * r * np.sin(a); P = np.stack([X * .95, y - .020 + 0 * a, Z * .95], -1); d = P / (np.linalg.norm(P * [1, 0, 1], axis=-1, keepdims=True) + .02); P = P + d * [1, .3, 1] * ((fbm(P, 60, 3) - .5) * .022 * ss(0, .1, 1 - v))[..., None]; P[:, -1] = P[:, 0]
        c1, c2 = hexc(K['hatc'][0]), hexc(K['hatc'][1]); w = lambda p: ss(.28, .74, .55 * noise(p, 150) + .45 * noise(p, 70)); part(cc(P), lambda p, n_, u, v_: mix(c1, c2, w(p)) * (.75 + .5 * fbm(p, 20, 2))[..., None], (688, 1368, 668, 330), height=lambda p, u, v_: 9 * w(p))
def props(M, cane, G):
    H_ = lambda b: bone(b); inv = lambda b, p: G[b][0].T @ (np.asarray(p) - G[b][1]) + 0
    wood = lambda p, n, u, v: mix(hexc('3a2112'), hexc('7d5230'), fbm(p * [1, .12, 1], 70, 3))
    if K['hold'] != 'tea':  # əsa: yerdə durur, çanağa bağlıdır (çanaq tərpənmir)
        path = [cane * [1, 0, 1] + [0, .012, .03], cane * [1, .5, 1] + [0, 0, .015], cane + [0, 0, 0]]; q = tube(np.array(path), .0125, .0125, 9); off = np.array(M.hipoff); M.add(q - off, wood, bone('hips'), (150, 60)); M.parts[-1].rect = (870, 1884, 150, 60)
        M.add(ell(tuple(cane + [0, .008, .0] - off), (.024, .020, .040), 12, 7), wood, bone('hips'), (60, 40)); M.parts[-1].rect = (1030, 1884, 60, 40)
    else:  # armudu stəkanda çay, sağ əldə
        R, t = G['handR']; fist = t + R @ np.array([0, -.075, .01]); c = fist + [.0, .035, .035]; y = np.linspace(0, 1, 9); r = np.interp(y, [0, .12, .35, .6, .85, 1], [.016, .021, .022, .0155, .020, .024]); W_ = tube(np.array([c + [0, (k - .5) * .085, 0] for k in y]), r, r, 12, ref=(0, 0, 1)); RA, sh = M.align['handR']
        p = (W_ - t) @ R + M.posr['handR']; p = (p - sh) @ RA; M.add(p, lambda p, n, u, v: mix(hexc('a8370c'), hexc('f0e2cc'), ss(.80, .84, v)), bone('handR'), (100, 60)); M.parts[-1].rect = (870, 1884, 100, 60)
def decimate(M, target=17000):
    """tikişləri (UV) və çəkiləri saxlayaraq üçbucaq sayını azaldır"""
    import bpy
    key, first, inv = np.unique(np.round(M.V, 5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F = inv[M.F]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F, L = F[ok], M.F[ok]
    me = bpy.data.meshes.new('a'); me.from_pydata(M.V[first].tolist(), [], F.tolist()); uv = me.uv_layers.new(name='uv'); co = {tuple(f): l for f, l in zip(F.tolist(), L.tolist())}
    d = np.zeros((len(me.loops), 2)); 
    for p in me.polygons:
        vs = [me.loops[i].vertex_index for i in p.loop_indices]; l = co[tuple(vs)]
        for i, k in zip(p.loop_indices, l): d[i] = M.UV[k]
    uv.data.foreach_set('uv', d.astype(np.float32).ravel()); ob = bpy.data.objects.new('a', me); bpy.context.scene.collection.objects.link(ob); nb = len(M.bones)
    for b in range(nb): ob.vertex_groups.new(name=str(b))
    for i, k in enumerate(first):
        for j, w in zip(M.J[k], M.WT[k]):
            if w > 1e-4: ob.vertex_groups[int(j)].add([i], float(w), 'ADD')
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = target / len(F); m.use_collapse_triangulate = True; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    P = np.array([v.co for v in e.vertices]); T = np.array([t.vertices for t in e.loop_triangles]); TL = np.array([t.loops for t in e.loop_triangles]); U = np.array([l.uv for l in e.uv_layers[0].data]); W = np.zeros((len(P), nb))
    for v in e.vertices:
        for g in v.groups: W[v.index, g.group] += g.weight
    n = np.zeros_like(P); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], fn)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; kk, iv = np.unique(np.c_[T.ravel(), np.round(U[TL.ravel()] * 8192).astype(int)], axis=0, return_inverse=True); vi = kk[:, 0]; t = np.argsort(-W[vi], 1)[:, :4]; tw = np.take_along_axis(W[vi], t, 1)
    M.V, M.N, M.UV, M.F, M.J, M.WT = P[vi], n[vi], kk[:, 1:] / 8192, iv.reshape(-1, 3), t.astype(np.uint8), (tw / tw.sum(1, keepdims=True)).astype(np.float32); print('azaldıldı', len(L), '->', len(T), 'nöqtə', len(vi))
