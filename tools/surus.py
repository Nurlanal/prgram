"""Miniklərin ölçüləri və sürücünün duruşu (iki sümüklü IK). Modellər (bulvar.py) və animasiyalar (miris.py) eyni ölçüləri işlədir. z irəli."""
import math, numpy as np
from lib import rotm
v = lambda *a: np.array(a, float)
# velosiped
WR = .33; RH = v(0, WR, -.50); FH = v(0, WR, .56); BB = v(0, .30, -.06); SEAT = v(0, .90, -.24); HB = v(0, 1.00, .30); GR = .25; CR = .15; PX = .12
# elektrik skuteri
SR = .11; SD = .175; SB = v(0, 1.06, .36); SG = .23; SF = v(0, SR, .50); SRR = v(0, SR, -.48)
def axrot(a, d): a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); d = np.radians(d); return np.eye(3) + np.sin(d) * K + (1 - np.cos(d)) * K @ K
def to(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); return axrot(c, np.degrees(np.arctan2(np.linalg.norm(c), a @ b))) if np.linalg.norm(c) > 1e-6 else np.eye(3)
def euler(M): return tuple(np.degrees([np.arctan2(M[2, 1], M[2, 2]), -np.arcsin(np.clip(M[2, 0], -1, 1)), np.arctan2(M[1, 0], M[0, 0])]))
def poser(J, PAR, BN):
    """J: sümüklərin sakit yeri. pose(hp, tors, ayaq hədəfləri, əl hədəfləri) -> bucaqlar"""
    def pose(hp, hips, spine, chest, neck, head, feet, hands, footrot=(0, 0), knee=.10):
        R = {'hips': rotm(*hips)}; T = {'hips': hp}; q = {'@hips': tuple(hp - J['hips'])}
        for b, e in (('spine', spine), ('chest', chest), ('neck', neck), ('head', head)): p = PAR[b]; R[b] = rotm(*e); T[b] = T[p] + R[p] @ (J[b] - J[p]) # bucaqlar dünyaya görədir
        def ik(a, b, c, root, tgt, hint):
            p = T[root] + R[root] @ (J[a] - J[root]); l1 = np.linalg.norm(J[b] - J[a]); l2 = np.linalg.norm(J[c] - J[b]); d = tgt - p; L = min(np.linalg.norm(d), (l1 + l2) * .998); u = d / np.linalg.norm(d); h = hint - (hint @ u) * u; h /= np.linalg.norm(h); ca = np.clip((l1 ** 2 + L ** 2 - l2 ** 2) / (2 * l1 * L), -1, 1); e = p + u * l1 * ca + h * l1 * math.sqrt(1 - ca ** 2); w = p + u * L
            R[a] = to(R[root] @ (J[b] - J[a]), e - p) @ R[root]; R[b] = to(R[a] @ (J[c] - J[b]), w - e) @ R[a]; T[a] = p; T[b] = e; T[c] = w; return np.linalg.norm(d) / (l1 + l2)
        far = []
        for i, (S, sg) in enumerate((('L', 1), ('R', -1))):
            far.append(ik('leg' + S, 'shin' + S, 'foot' + S, 'hips', feet[i] + [0, J['foot' + S][1], -.09], v(sg * knee, .3, 1))); R['foot' + S] = rotm(footrot[i], 0, 0)
            far.append(ik('arm' + S, 'fore' + S, 'hand' + S, 'chest', hands[i] + [0, .05, -.085], v(sg * .8, -.7, -.3))); f = J['hand' + S] - J['fore' + S]; R['hand' + S] = to(R['fore' + S] @ f, v(-sg * .05, -.45, 1)) @ R['fore' + S]
        pose.far = max(getattr(pose, 'far', 0), max(far))
        for b in BN: q[b] = euler((R[PAR[b]].T if PAR[b] in R else np.eye(3)) @ R[b])
        return q
    return pose
def anims(M, J, PAR, BN, only=None):
    J = {k: np.asarray(p, float) for k, p in J.items()}; P = poser(J, PAR, BN); s, c, pi = math.sin, math.cos, math.pi; h2 = lambda B, g: [B + [sg * g, 0, 0] for sg in (1, -1)]; A = M
    def bike(low):
        def f(t):
            th = 2 * pi * t if not low else pi / 2; w = 2 * pi * t; k = [BB + [sg * PX, sg * CR * c(th), sg * CR * s(th)] for sg in (1, -1)]; hp = SEAT + [.012 * s(w) * (not low), .085, -.02]; fr = [10 + 12 * s(th), 10 - 12 * s(th)]
            return P(hp, (26, 0, 1.5 * s(w)), (38, 0, 0), (46, 0, 0), (26, 0, 0), (6, 3 * s(w), 0), k, h2(HB, GR), fr) if not low else P(hp + [0, .02, -.10], (62, 0, 0), (80, 0, 0), (88, 0, 0), (62, 0, 0), (24, 0, 1.5 * s(w)), k, h2(HB, GR), fr, .3)
        return f
    def scoot(low):
        ft = [v(.055, SD, .12), v(-.055, SD, -.20)]
        def f(t):
            w = 2 * pi * t; b = .006 * s(w)
            return P(v(0, .975 + b, -.10), (4, -6, 1.2 * s(w)), (8, -4, 0), (8, 0, 0), (2, 2, 0), (0, 4 * s(w), 0), ft, h2(SB, SG)) if not low else P(v(0, .50 + b, -.22), (40, 0, 0), (50, 0, 0), (50, 0, 0), (24, 0, 0), (6, 0, 1.5 * s(w)), ft, h2(SB, SG), (0, 0), .45)
        return f
    def whip(t): w = 2 * pi * t; return P(v(0, 1.05, -.16), (14, 0, 0), (22, 0, 0), (20, 0, 0), (8, 0, 0), (4, 0, 0), [v(sg * .10, .60 + .02 * s(w), -.02) for sg in (1, -1)], h2(SB, SG), (18, 18), .35) # ayaqlar yığılıb, göyərtə altında fırlanır
    for n, dur, f, fps in (('Bike', .8, bike(False), 24), ('BikeLow', .8, bike(True), 10), ('Scoot', 1.6, scoot(False), 12), ('ScootLow', .8, scoot(True), 10), ('Whip', .8, whip, 8)):
        if only is None or n in only: P.__dict__.pop('far', None); A(n, dur, f, fps); print(n, 'uzanma %.2f' % P.far)
