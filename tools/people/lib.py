import json,base64,numpy as np
from collections import defaultdict
S='/tmp/claude-0/s/715191535772/scratchpad/hx/'
def load(n):
    j=json.load(open(S+n+'.json'));b=base64.b64decode(j['bin']);v=j['nv'];o=0
    def t(d,l):
        nonlocal o
        a=np.frombuffer(b,d,l,o);o+=a.nbytes;return a.copy()
    q=t('<u2',v*3).reshape(-1,3);uv=t('<u2',v*2).reshape(-1,2)/65535;n8=t('i1',v*3).reshape(-1,3);si=t('u1',v*4).reshape(-1,4);sw=t('u1',v*4).reshape(-1,4);o+=o%2
    i0=t('<u2',j['n0']*3).reshape(-1,3);i1=t('<u2',j['n1']*3).reshape(-1,3);lo=np.array(j['lo']);hi=np.array(j['hi'])
    return j,dict(p=lo+q/65535*(hi-lo),uv=uv,n=n8,si=si,sw=sw,i0=i0,i1=i1)
def comps(m,by='pos'):
    _,w=np.unique(np.round(m['p'],4),axis=0,return_inverse=True);w=w.ravel();P=list(range(w.max()+1))
    def f(a):
        while P[a]!=a:P[a]=P[P[a]];a=P[a]
        return a
    for T in(m['i0'],m['i1']):
        for a,b,c in w[T]:P[f(b)]=f(a);P[f(c)]=f(a)
    return np.array([f(x) for x in w])
