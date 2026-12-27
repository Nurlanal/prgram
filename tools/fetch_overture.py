"""Overture Maps (OSM əsaslı) məlumatını Azərbaycan pəncərəsi üçün yükləyir.
Usage: fetch_overture.py <out_dir> <theme/type> [...]"""
import sys, os, pyarrow.dataset as ds, pyarrow.parquet as pq, pyarrow as pa, pyarrow.fs as fs, pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor
REL="2026-12-16.0"; W,S,E,N=44.6,38.2,51.0,42.0
COLS={'building':['id','geometry','height','num_floors','class','names','bbox'],
 'segment':['id','geometry','subtype','class','names','bbox'],
 'infrastructure':['id','geometry','subtype','class','names','source_tags','bbox'],
 'water':['id','geometry','subtype','class','names','is_intermittent','bbox'],
 'division':['id','geometry','subtype','class','names','country','population','bbox'],
 'division_area':['id','geometry','subtype','class','names','country','bbox']}
f=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'),tls_ca_file_path=os.environ.get('SSL_CERT_FILE','/root/.ccr/ca-bundle.crt')) if 'tls_ca_file_path' in fs.S3FileSystem.__init__.__doc__ or '' else fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
def go(tt):
    th,ty=tt.split('/')
    d=ds.dataset(f"overturemaps-us-west-2/release/{REL}/theme={th}/type={ty}/",filesystem=f,format='parquet')
    b=pc.field('bbox','xmin'),pc.field('bbox','xmax'),pc.field('bbox','ymin'),pc.field('bbox','ymax')
    flt=(b[0]<E)&(b[1]>W)&(b[2]<N)&(b[3]>S)
    cols=[c for c in COLS[ty] if c in d.schema.names]
    t=d.to_table(columns=cols,filter=flt)
    pq.write_table(t,f"{sys.argv[1]}/{ty}.parquet",compression='zstd'); print(ty,t.num_rows,flush=True)
for t in sys.argv[2:]: go(t)
