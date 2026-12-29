import sys,struct,zlib,json
b=open(sys.argv[1],'rb').read();ver=struct.unpack('<I',b[23:27])[0]
def prop(o):
    t=chr(b[o]);o+=1
    if t in 'YCIFDL':f={'Y':'<h','C':'<b','I':'<i','F':'<f','D':'<d','L':'<q'}[t];n=struct.calcsize(f);return struct.unpack(f,b[o:o+n])[0],o+n
    if t in 'SR':n=struct.unpack('<I',b[o:o+4])[0];x=b[o+4:o+4+n];return (x.decode('latin1') if t=='S' else x),o+4+n
    n,e,c=struct.unpack('<III',b[o:o+12]);x=b[o+12:o+12+(c if e else n*{'f':4,'d':8,'l':8,'i':4,'b':1}[t])];o2=o+12+len(x);x=zlib.decompress(x) if e else x;return list(struct.unpack('<%d%s'%(n,{'f':'f','d':'d','l':'q','i':'i','b':'b'}[t]),x)),o2
def node(o):
    f='<QQQ' if ver>=7500 else '<III';h=struct.calcsize(f);e,n,l=struct.unpack(f,b[o:o+h]);k=b[o+h];nm=b[o+h+1:o+h+1+k].decode();o+=h+1+k
    if e==0:return None,o
    P=[]
    for _ in range(n):p,o=prop(o);P.append(p)
    C=[]
    while o<e:
        c,o=node(o)
        if c is None:break
        C.append(c)
    return (nm,P,C),e
def parse():
    o=27;R=[]
    while True:
        n,o=node(o)
        if n is None:return R
        R.append(n)
if __name__=='__main__':
    R=parse();g=lambda n,k:[c for c in n[2] if c[0]==k]
    O=[n for n in R if n[0]=='Objects'][0]
    for n in O[2]:
        if n[0]=='Geometry':v=g(n,'Vertices')[0][1][0];i=g(n,'PolygonVertexIndex')[0][1][0];print('G',n[1][0],n[1][1][:30].replace('\0','|'),len(v)//3,sum(x<0 for x in i),[ (min(v[k::3]),max(v[k::3])) for k in range(3)])
        if n[0]=='Model':print('M',n[1][0],n[1][1][:30].replace('\0','|'),[(p[1][0],p[1][4:]) for q in g(n,'Properties70') for p in q[2] if p[1][0].startswith('Lcl')])
    print([p[1] for n in R if n[0]=='GlobalSettings' for q in g(n,'Properties70') for p in q[2] if p[1][0] in('UpAxis','UnitScaleFactor')]);print([c[1] for n in R if n[0]=='Connections' for c in n[2]][:40])
