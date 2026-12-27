#!/bin/bash
# bütün reys testləri paralel (nüvə sayına görə)
cd "$(dirname "$0")/.."; J=${J:-3}
printf '%s\n' "a320 UBBB 16 UBBG 30" "b787 UBBB 34 UBBN 14R" "e190 UBBB 16 UBBL 33" "a321 UBBB 17 UBBQ 34" "b767 UBBB 16 UBBF 29" "e190 UBBB 16 UBBY 33" "a320 UBBB 16 UBBZ 21" "a320 UBBG 12 UBLC 32" | xargs -P $J -I{} sh -c 'o=$(timeout 110 godot --headless -s tests/test_flight.gd -- {} 2>&1); echo "== {}"; echo "$o" | grep -v "^  t\|^Godot\|^$"'
