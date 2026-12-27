"""Mirişin alına bilən baş geyimləri: buxara papaq və həsir papaq (baş sümüyünün yerli koordinatında).  python geyim.py <game>"""
import miris as M_
from env import *
cc = lambda P: M_.cc(P) - M_.JA['head']
def papaq():
    s = S(); n, h = 57, 26; a = -np.pi / 2 - 2 * np.pi * np.linspace(0, 1, n); v = np.linspace(0, 1, h)[:, None]; y = np.interp(v, [0, .04, .70, .80, .88, 1], [-.006, -.004, .135, .143, .140, .128]); r = np.interp(v, [0, .04, .35, .70, .80, .88, 1], [.92, 1.0, 1.06, 1.10, 1.03, .85, .001])
    X, Z = .112 * r * np.cos(a), np.where(np.sin(a) > 0, .132, .122) * r * np.sin(a); P = np.stack([X, y - .020 + 0 * a, Z], -1); d = P / (np.linalg.norm(P * [1, 0, 1], axis=-1, keepdims=True) + .02); P = P + d * [1, .3, 1] * ((fbm(P, 60, 3) - .5) * .022 * ss(0, .1, 1 - v))[..., None]; P[:, -1] = P[:, 0]
    s.grid('papaq', cc(P)); g = s.g['papaq']; g[2][0] = (g[2][0] * [664, 326] + [690, 1370]) / 2048 # ağsaqqal atlasındakı quzu dərisi
    return s
def hesir():
    s = S(); n = 49; a = -np.pi / 2 - 2 * np.pi * np.linspace(0, 1, n)
    def ring(keys, k=0.):
        K_ = np.array(keys, float); r, y = K_[:, :1], K_[:, 1:]; P = np.stack([r * np.cos(a), y + k * np.maximum(0, r - .13) * (np.cos(2 * a) * .9 + .25 * np.sin(5 * a)), r * np.sin(a) * 1.10 + 0 * y], -1) - [0, .014, 0]; P[:, -1] = P[:, 0]; return cc(P)
    weave = lambda p: np.array([1.25, 1.30, 1.55]) * (.80 + .34 * fbm(p, 260, 2))[:, None]
    s.grid('hay', ring([(.110, .012), (.150, .006), (.176, .000), (.194, .003), (.196, .000), (.176, -.006), (.150, .000), (.108, .004)], .30), (14, 1.2), weave)
    s.grid('hay', ring([(.112, .000), (.114, .030), (.110, .070), (.103, .094), (.088, .106), (.060, .108), (.030, .102), (.001, .100)]), (10, 2), weave)
    s.grid('paint', ring([(.1125, .010), (.1165, .012), (.1165, .038), (.1125, .040)]), col=W('4a2015')); return s
def slyapa(): # şəhər şlyapası: tünd göy fetr, ipək lent, təpəsində çuxur
    s = S(); n = 49; a = -np.pi / 2 - 2 * np.pi * np.linspace(0, 1, n); c = W('2c313c') * 1.25
    def ring(keys, k=0., dent=0.):
        K_ = np.array(keys, float); r, y = K_[:, :1], K_[:, 1:]; P = np.stack([r * np.cos(a), y + k * np.maximum(0, r - .12) * np.cos(2 * a) - dent * ss(.085, .0, r) * ss(.6, .0, np.abs(np.cos(a))) , r * np.sin(a) * 1.12 + 0 * y], -1) - [0, .014, 0]; P[:, -1] = P[:, 0]; return cc(P)
    s.grid('paint', ring([(.110, .010), (.135, .004), (.158, .004), (.166, .010), (.164, .013), (.150, .008), (.112, .014)], .35), col=c); s.grid('paint', ring([(.111, .004), (.112, .040), (.108, .085), (.100, .112), (.084, .124), (.050, .118), (.022, .108), (.001, .104)], 0., .012), col=c); s.grid('paint', ring([(.1130, .010), (.1160, .012), (.1158, .040), (.1125, .042)]), col=W('14161b')); return s
if __name__ == '__main__': papaq().write('h_papaq', 0); hesir().write('h_hesir', .10); slyapa().write('h_slyapa', .10)
