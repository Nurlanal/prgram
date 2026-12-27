import sys, os
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
src, out = sys.argv[1:3]
for fam, w, name in (('baloo-2', 800, 'Baloo2-ExtraBold'), ('nunito', 800, 'Nunito-ExtraBold')):
    fs = []
    for sub in ('latin', 'latin-ext'):
        f = TTFont(f'{src}/{fam}/package/files/{fam}-{sub}-{w}-normal.woff2'); f.flavor = None
        for t in ('GSUB', 'GPOS', 'GDEF', 'MVAR', 'STAT', 'HVAR'):
            if t in f: del f[t]
        p = f'/tmp/_{fam}_{sub}.ttf'; f.save(p); fs.append(p)
    m = Merger().merge(fs); m.save(f'{out}/{name}.ttf'); print(name, all(ord(c) in m.getBestCmap() for c in 'əƏşŞğĞıİöüçÇ0Aa'))
