#!/bin/bash
# Açıq lisenziyalı mənbə fayllarını (build/src) endirir. Oyunun özü bunlara ehtiyac duymur – yalnız modelləri yenidən yaratmaq üçündür.
set -e; D="$(cd "$(dirname "$0")/.."; pwd)/build/src"; mkdir -p "$D"; cd "$D"
for p in ara3d-data aframe-enviropacks @dgreenheck/ez-tree; do
	n=$(basename $p); [ -d "$n/package" ] && continue
	mkdir -p "$n"; f=$(npm pack "$p" --silent --ignore-scripts | tail -1); tar -xzf "$f" -C "$n"; rm "$f"
done
# real fotolar (Google Open Images, CC BY 2.0; müəlliflər docs/FOTOLAR.md)
here="$(cd "$(dirname "$0")" && pwd)"; d="$here/../build/src/openimages/img"; mkdir -p "$d"
while read -r p; do f="$d/${p##*/}.jpg"; [ -s "$f" ] || curl -fsS -o "$f" "https://s3.amazonaws.com/open-images-dataset/$p.jpg"; done < "$here/fotolar.txt"
