import gzip,json,struct,numpy as np
A='/tmp/claude-0/s/715191535772/scratchpad/npmx/ara3d-data/package/assets/'
T={'Uint32Array':np.uint32,'Uint16Array':np.uint16,'Uint8Array':np.uint8,'Int8Array':np.int8,'Int16Array':np.int16,'Float32Array':np.float32}
def load(f):
    b=gzip.open(A+f,'rb').read(); n=struct.unpack('<I',b[4:8])[0]
    h=json.loads(b[8:8+n]); o=8+n
    best=None
    end=max(a['offset']+a['length']*np.dtype(T[a['type']]).itemsize for a in h['arrays'])
    o=len(b)-end
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']},(8+n,o)
