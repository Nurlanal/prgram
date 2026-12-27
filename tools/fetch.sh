#!/bin/bash
# Açıq lisenziyalı mənbə fayllarını (build/src) endirir. Oyunun özü bunlara ehtiyac duymur – yalnız modelləri yenidən yaratmaq üçündür.
set -e; D="$(cd "$(dirname "$0")/.."; pwd)/build/src"; mkdir -p "$D"; cd "$D"
for p in ara3d-data aframe-enviropacks @dgreenheck/ez-tree; do
	n=$(basename $p); [ -d "$n/package" ] && continue
	mkdir -p "$n"; f=$(npm pack "$p" --silent --ignore-scripts | tail -1); tar -xzf "$f" -C "$n"; rm "$f"
done
