# Orb Temple — Jungle Shrine (offline Android game)

Original orb-matching shooter game set in a jungle temple. A jade frog idol sits in the centre and
shoots coloured orbs into chains that roll along winding stone tracks. Match 3+ orbs of the same
colour before the chain reaches the golden pit. Everything (art, music, sound) is generated
procedurally in code, so the game has no external assets and needs no internet.

**Install:** `dist/OrbTemple.apk` (Android 5.0+, signed v1/v2/v3, target SDK 34).

## Features
- Chain physics: pushing, gaps, magnetic pull-back of matching segments, chain reactions (combos)
- Shot collision with sub-stepping, smart insertion before/after the hit orb, animated insertion
- 50 levels with procedurally generated and validated tracks (spirals, rounded squares, flower
  spirals, row/column serpentines, twin tracks), increasing speed, chain length and 4→7 colours
- Power orbs: bomb, slow-down, reverse, sharp aim (laser sight + faster shots)
- Modes: Classic (50 levels, 3 lives), Arcade (stages, more power-ups), Time Challenge (120 s,
  combos add time), Endless (ever-faster infinite chain)
- Score, combo and streak bonuses, time bonus, 3-star rating per level, extra life every 10 000
- Saved on device: unlocked levels, stars, best scores per level and mode, statistics, settings
- Settings: music, sound effects, vibration, language (Azərbaycan / Türkçe / English), reset
- Pause / resume / restart, Android back button, auto-pause when the app goes to background
- Touch controls: drag to aim, release to shoot; tap the frog or the ⟲ button to swap colours

## Project layout
```
web/                 the game (HTML5 Canvas + JS), packaged as APK assets
  js/util.js         constants, PRNG, colours
  js/paths.js        track generators, arc-length sampling, track validation
  js/levels.js       50 level definitions (difficulty curve)
  js/game.js         gameplay: chains, shots, matching, combos, power-ups, modes
  js/draw.js         renderer; js/render.js procedural art (orbs, frog idol, temple backgrounds)
  js/audio.js        Web Audio synthesized sound effects and music
  js/ui.js           menus, HUD, game flow, results; js/storage.js save data; js/i18n.js texts
android/             native shell: MainActivity (full-screen WebView + save/vibrate/exit bridge)
tools/make-icons.js  renders launcher icons
tests/               Playwright tests: ui.js (every button/flow), sim.js (bot plays levels and
                     checks chain invariants), screens.js (device sizes + frame timing)
build.sh             builds and signs build/OrbTemple.apk
```

## Build
Needs only Ubuntu packages (no Gradle, no Android Studio):
```
sudo apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 openjdk-17-jdk
./build.sh            # -> build/OrbTemple.apk
```
A signing key is created at `android/orbtemple.keystore` on first build (git-ignored; keep it
to publish updates signed with the same key).

## Test
```
node tests/ui.js /tmp        # menus, buttons, settings, languages, save, pause, results
node tests/sim.js '[{"mode":"classic","levelIndex":0,"maxT":300,"rate":0.6,"los":1}]'
node tests/screens.js /tmp   # screenshots on phone/tablet sizes, frame time
```
