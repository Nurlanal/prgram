"""İstifadəçinin fayllarındakı hərəkətlər → assets/anim/extra.json (mocap.json ilə eyni klip formatı).
python extra.py <npz qovluğu> <gang.glb> [<şəxsi çıxış>]   npz: newch_an.py ilə (30 k/s sümük matrisləri)
Mənbələr (CC BY 4.0, Sketchfab): osc — "ZOMBIE 3D MODEL FREE BY Oscar Creativo" (OSCAR CREATIVO); npc — "NPC walking" (syu_hada); gang — "WATCH THIS SHADOW GANGSTER" (OldTÜRK34)
fn — "Fortnite Soccer Zombie (animated)" (ennana): məzmun Epic Games-ə məxsusdur, ona görə yalnız assets/private"""
import sys, re, json, struct, base64, numpy as np
from pathlib import Path
R = Path(__file__).resolve().parents[2]; D = Path(sys.argv[1]); RD = {int(k): np.array(v) for k, v in json.loads((R / 'assets/anim/mocap.json').read_text())['rd'].items()}
src = (Path(__file__).parent / 'pack.py').read_text(); exec('def quat' + src.split('def quat')[1].split("blob=b''")[0])
JN = ['Hips', 'LowerBack', 'Spine1', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftFinger', 'RightFinger']
CH = {5: 6, 6: 7, 7: 19, 8: 9, 9: 10, 10: 20, 11: 12, 12: 13, 13: 17, 14: 15, 15: 16, 16: 18}
M = dict(mix='hips spine spine2 neck head leftarm leftforearm lefthand rightarm rightforearm righthand leftupleg leftleg leftfoot rightupleg rightleg rightfoot lefttoebase righttoebase lefthandmiddle1 righthandmiddle1'.split(),
         cc=['cc_base_' + x for x in 'hip waist spine02 necktwist01 head l_upperarm l_forearm l_hand r_upperarm r_forearm r_hand l_thigh l_calf l_foot r_thigh r_calf r_foot l_toebase r_toebase l_mid1 r_mid1'.split()],
         fn='pelvis spine_02 spine_05 neck_01 head upperarm_l lowerarm_l hand_l upperarm_r lowerarm_r hand_r thigh_l calf_l foot_l thigh_r calf_r foot_r ball_l ball_r middle_01_l middle_01_r'.split())
def K(n):
    n = n.lower(); return re.sub(r'_0?\d+$', '', n).split(':')[-1] if n.startswith(('mixamo', 'cc_base')) else n
def orth(A): u, _, v = np.linalg.svd(A); return u @ v
Z = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)
def npz(f, kind):
    z = np.load(D / f); nm = [K(str(n)) for n in z['names']]; ix = [nm.index(j) for j in M[kind]]; r = z['rest'][ix].astype(float); P = z['pose'][:, ix].astype(float)
    return Z @ (orth(P[..., :3, :3]) @ orth(r[:, :3, :3]).transpose(0, 2, 1)) @ Z.T, P[..., :3, 3] @ Z.T, r[:, :3, 3] @ Z.T
def glb(f, kind):   # sakit poza bağlama matrislərindən götürülür
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; ND = j['nodes']
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; s = v.get('byteStride') or c * 4; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.stack([np.frombuffer(B, '<f4', c, o + s * k) for k in range(a['count'])]).astype(float)
    an = j['animations'][0]; tr = {}
    for c in an['channels']: s = an['samplers'][c['sampler']]; tr[(c['target']['node'], c['target']['path'])] = (acc(s['input'])[:, 0], acc(s['output']))
    T = np.arange(0, max(t[-1] for t, _ in tr.values()), 1 / 30); par = {c: i for i, x in enumerate(ND) for c in x.get('children', [])}
    def get(i, p, d):
        if (i, p) in tr:
            t, v = tr[(i, p)]
            if p == 'rotation': v = cont(v.copy())
            return np.stack([np.interp(T, t, v[:, k]) for k in range(v.shape[1])], 1)
        return np.tile(np.array(ND[i].get(p, d), float), (len(T), 1))
    memo = {}
    def W(i):
        if i in memo: return memo[i]
        if 'matrix' in ND[i]: L = np.tile(np.array(ND[i]['matrix']).reshape(4, 4).T, (len(T), 1, 1))
        else:
            t, q, s = get(i, 'translation', [0, 0, 0]), get(i, 'rotation', [0, 0, 0, 1]), get(i, 'scale', [1, 1, 1]); q /= np.linalg.norm(q, axis=1, keepdims=True); x, y, z, w = q.T
            L = np.zeros((len(T), 4, 4)); L[:, 3, 3] = 1; L[:, :3, 3] = t; L[:, :3, :3] = np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], 1).reshape(-1, 3, 3) * s[:, None, :]
        memo[i] = W(par[i]) @ L if i in par else L; return memo[i]
    sk = j['skins'][0]; ib = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); nm = [K(ND[i]['name']) for i in sk['joints']]; ix = [nm.index(k) for k in M[kind]]
    ok = lambda i: np.abs(np.linalg.inv(ib[i])[:3, 3]).sum() > 1e-4   # çəkisiz sümüyün matrisi boşdur → onunla dönən 'twist' sümüyü
    ix = [i if ok(i) else next((c for c in (nm.index(k + t) for t in ('twist01', 'twist02', 'sharebone') if k + t in nm) if ok(c)), i) for i, k in zip(ix, M[kind])]; print({k: nm[i] for i, k in zip(ix, M[kind]) if nm[i] != k}, [k for i, k in zip(ix, M[kind]) if not ok(i)])
    bind = np.linalg.inv(ib[ix]); p = bind[:, :3, 3]; P = np.stack([W(sk['joints'][i]) for i in ix], 1)
    up = p[4] - p[0]; up /= np.linalg.norm(up); xx = p[11] - p[14]; xx -= up * (xx @ up); xx /= np.linalg.norm(xx); C = np.stack([xx, up, np.cross(xx, up)])
    up = np.round(C, 2); print('bağlama oxları', up.tolist()); C = orth(np.where(np.abs(C) > .9, np.sign(C), 0)) if (np.abs(C) > .9).sum() == 3 else C
    return orth(P[..., :3, :3] @ ib[ix][:, :3, :3]) @ C.T, P[..., :3, 3], p @ C.T
def swing(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); X = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + X + X @ X / (1 + a @ b)
def clip(nm, S, a, b, loop, mv=0, turn=1, blend=8, face=None):
    """mv: 1 — yeriş (yol: ya kökün yolu, ya da yerdəki ayağın sürüşməsi)"""
    q, P, rest = S; leg = np.linalg.norm(rest[12] - rest[11]) + np.linalg.norm(rest[13] - rest[12]); lp = np.linalg.norm(P[:, 12] - P[:, 11], axis=1).mean() + np.linalg.norm(P[:, 13] - P[:, 12], axis=1).mean(); P = P / lp; N = b - a
    q = q[:, :17].copy()
    for k in range(5, 17): q[:, k] = q[:, k] @ swing(RD[k], rest[CH[k]] - rest[k])
    if face is None:
        f = P[a:b, 11] - P[a:b, 14]; f = np.cross(f, [0, 1, 0]).mean(0); y = np.arctan2(f[0], f[2])
    else: y = face
    c, s = np.cos(-y), np.sin(-y); Y = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); q = Y @ q; P = P @ Y.T; root = P[b, 0, 2] - P[a, 0, 2] if mv else 0; d = root
    if mv and abs(root) < .3:   # yerində yeriş: yola dəyən ayağın geriyə sürüşməsi irəliləməyə bərabərdir
        F = P[a:b + 1][:, [13, 16]]; lo = F[:-1, :, 1].argmin(1); d = -(F[1:, :, 2] - F[:-1, :, 2])[np.arange(N), lo].sum(); d = max(d, 0)
    X = P[a:b, 0].copy(); X[:, 2] -= np.arange(N) / N * root; am = P[a:b][:, [13, 16], 1].min(1); Q = cont(quat(q[a:b]))
    if loop:
        k = min(blend, a)
        if k: pq, pT, pa = quat(q[a - k:a]), P[a - k:a, 0].copy(), P[a - k:a][:, [13, 16], 1].min(1); pT[:, 2] -= np.arange(-k, 0) / N * root
        else:   # klipin əvvəlində ehtiyat kadr yoxdur: son kadrlar 0-cı kadra əriyir
            k = blend; pq = np.repeat(quat(q[a:a + 1]), k, 0); pT = np.repeat(P[a:a + 1, 0], k, 0); pa = np.repeat(am[:1], k)
        for i in range(k):
            w = (i + 1) / (k + 1); w = w * w * (3 - 2 * w); t = N - k + i; g = np.sign((Q[t] * pq[i]).sum(-1, keepdims=True)); g[g == 0] = 1; z = Q[t] * (1 - w) + pq[i] * g * w; Q[t] = z / np.linalg.norm(z, axis=-1, keepdims=True); X[t] = X[t] * (1 - w) + pT[i] * w; am[t] = am[t] * (1 - w) + pa[i] * w
    X[:, [0, 2]] -= X[:, [0, 2]].mean(0); am = am - min(am.min(), np.percentile(am, 5)); print(nm, 'kadr', N, 'yol', round(d, 2), 'sürət %.2f ayaq/san' % (d * 30 / N), 'tikiş', round(float(np.abs(Q[0] - Q[-1]).max()), 3))
    return dict(n=nm, f=N, d=round(float(d), 3), loop=int(loop)), (np.clip(Q, -1, 1) * 32767).round().astype('<i2').tobytes() + (np.clip(np.c_[X, am], -7.9, 7.9) * 4096).round().astype('<i2').tobytes()
def write(f, L):
    f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(dict(clips=[c for c, _ in L], bin=base64.b64encode(b''.join(b for _, b in L)).decode()))); print(f, f.stat().st_size // 1024, 'KB')
def loopfind(S, a, b, lo, hi):   # ən oxşar iki kadr
    P = S[1]; X = P - P[:, :1] * [1, 0, 1]; X = X.reshape(len(P), -1); V = np.gradient(X, axis=0) * 3; F = np.c_[X, V] / np.ptp(P[..., 1]); e = min((np.linalg.norm(F[i] - F[i + n]), i, n) for i in range(a, b - lo) for n in range(lo, min(hi, b - i - 1))); print('dövr', e); return e[1], e[1] + e[2]
if __name__ == '__main__':
    osc, npc, gang = npz('osc.npz', 'cc'), npz('npc.npz', 'mix'), glb(sys.argv[2], 'cc'); np.savez(D / 'gang_p.npz', P=gang[1])
    a, b = loopfind(osc, 10, len(osc[1]), 60, 200); L = [clip('w4', osc, a, b, 1, 1)]; a, b = loopfind(npc, 0, len(npc[1]), 28, 38); L.append(clip('h0', npc, a, b, 1, 1))
    if (Path(__file__).parent / 'cuts.json').exists():
        CU = json.loads((Path(__file__).parent / 'cuts.json').read_text()); P = gang[1]; dr = {}
        for nm, a, b, lp in CU:   # zərbənin istiqaməti: ən çox uzanan əl/ayaq çanaqdan hara gedir
            E = P[a:b][:, [7, 10, 13, 16]] - P[a:b, :1]; h = np.hypot(E[..., 0], E[..., 2]); i, j_ = np.unravel_index(h.argmax(), h.shape); dr[nm] = np.arctan2(E[i, j_, 0], E[i, j_, 2]); print(nm, 'ən uzaq', ['sol əl', 'sağ əl', 'sol ayaq', 'sağ ayaq'][j_], 'kadr', a + i, 'bucaq %.2f' % dr[nm])
        for nm, a, b, lp in CU: L.append(clip(nm, gang, a, b, lp, face=dr[nm] if nm == 'k2' else dr['k0']))
    write(R / 'assets/anim/extra.json', L)
    if len(sys.argv) > 3: fn = npz('fn2.npz', 'fn'); a, b = loopfind(fn, 0, len(fn[1]), 60, 77); write(Path(sys.argv[3]), [clip('w5', fn, a, b, 1, 1)])
