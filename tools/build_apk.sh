#!/bin/bash
# Android APK qurur. Tələblər: Godot 4.5.1 + ixrac şablonları, JDK 17+, Android build-tools; açar deposu Godot redaktor parametrlərində göstərilir.
set -euo pipefail; cd "$(dirname "$0")/../game"; mkdir -p ../build; O=../build/sema-debug.apk
godot --headless --import >/dev/null 2>&1 || true
godot --headless --export-debug Android "$O"; rm -f "$O.idsig"
n=$(unzip -v "$O" | grep -c "Stored.*world/.*\.jet"); [ "$n" = "$(ls data/world/*.jet | wc -l)" ] || { echo "XƏTA: dünya paketləri sıxılıb və ya yoxdur ($n)"; exit 1; }
apksigner verify "$O" && ls -la "$O" && sha256sum "$O"
