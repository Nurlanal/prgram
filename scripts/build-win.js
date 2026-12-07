#!/usr/bin/env node
/*
 * İşPOS – Windows quraşdırıcısının yığılması (x64 və ia32).
 *
 *   node scripts/build-win.js            # hər iki arxitektura
 *   node scripts/build-win.js x64        # yalnız 64-bit
 *   node scripts/build-win.js ia32       # yalnız 32-bit
 *
 * Addımlar:
 *  1. electron-builder --dir: Electron 22 + tətbiq (app.asar) -> dist/win-*-unpacked
 *  2. resedit: IsPOS.exe-yə ikon və versiya məlumatı yazılır (wine lazım deyil)
 *  3. makensis: build/installer/installer.nsi -> dist/IsPOS-Setup-<ver>-<arch>.exe
 * Linux, macOS və Windows-da işləyir (NSIS electron-builder-in keşindən götürülür).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const pkg = require(path.join(ROOT, 'package.json'));
const VERSION = pkg.version;
const ARCHS = process.argv.slice(2).filter(a => ['x64', 'ia32'].includes(a));
if (!ARCHS.length) ARCHS.push('x64', 'ia32');

function log(...a) { console.log('[build-win]', ...a); }

function run(cmd, args, opts = {}) {
  log(cmd, args.join(' '));
  execFileSync(cmd, args, { stdio: 'inherit', cwd: ROOT, ...opts });
}

function unpackedDir(arch) {
  return path.join(DIST, arch === 'x64' ? 'win-unpacked' : 'win-ia32-unpacked');
}

// 1. Tətbiq qovluqları
function buildUnpacked() {
  const eb = path.join(ROOT, 'node_modules', 'electron-builder', 'cli.js');
  run(process.execPath, [eb, '--dir', '--win', ...ARCHS.map(a => '--' + a),
    '-c.win.signAndEditExecutable=false']);
}

// 2. EXE resursları (ikon + versiya)
function patchExe(arch) {
  const ResEdit = require('resedit');
  const exePath = path.join(unpackedDir(arch), 'IsPOS.exe');
  const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(exe);

  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(ROOT, 'build', 'icon.ico')));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const iconId = groups.length ? groups[0].id : 1;
  const lang = groups.length ? groups[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    res.entries, iconId, lang, ico.icons.map(i => i.data));

  const vers = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  const vi = vers[0] || ResEdit.Resource.VersionInfo.createEmpty();
  const [a, b, c] = VERSION.split('.').map(Number);
  vi.setFileVersion(a, b, c, 0, 1033);
  vi.setProductVersion(a, b, c, 0, 1033);
  const langs = vi.getAllLanguagesForStringValues();
  const targets = langs.length ? langs : [{ lang: 1033, codepage: 1200 }];
  for (const t of targets) {
    vi.setStringValues(t, {
      ProductName: 'İşPOS',
      FileDescription: 'İşPOS',
      CompanyName: 'İşPOS',
      LegalCopyright: '© İşPOS',
      OriginalFilename: 'IsPOS.exe',
      InternalName: 'IsPOS',
      FileVersion: VERSION,
      ProductVersion: VERSION,
    });
  }
  vi.outputToResourceEntries(res.entries);
  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  log('ikon və versiya yazıldı:', path.relative(ROOT, exePath));
}

// 3. NSIS
function findMakensis() {
  const cands = [];
  if (process.env.ELECTRON_BUILDER_NSIS_DIR) cands.push(process.env.ELECTRON_BUILDER_NSIS_DIR);
  const cacheRoots = [
    process.env.ELECTRON_BUILDER_CACHE,
    process.platform === 'win32' && process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'electron-builder', 'Cache'),
    process.platform === 'darwin' && path.join(require('os').homedir(), 'Library', 'Caches', 'electron-builder'),
    path.join(require('os').homedir(), '.cache', 'electron-builder'),
  ].filter(Boolean);
  for (const r of cacheRoots) {
    const d = path.join(r, 'nsis');
    if (!fs.existsSync(d)) continue;
    for (const n of fs.readdirSync(d).filter(n => /^nsis-\d/.test(n)).sort().reverse()) cands.push(path.join(d, n));
  }
  for (const dir of cands) {
    const bin = process.platform === 'win32' ? path.join(dir, 'Bin', 'makensis.exe')
      : process.platform === 'darwin' ? path.join(dir, 'mac', 'makensis')
        : path.join(dir, 'linux', 'makensis');
    const alt = process.platform === 'win32' ? path.join(dir, 'makensis.exe') : null;
    for (const b of [bin, alt]) if (b && fs.existsSync(b)) return { bin: b, dir };
  }
  return null;
}

async function ensureNsis() {
  let found = findMakensis();
  if (found) return found;
  // electron-builder NSIS paketini öz keşinə yükləyir
  log('NSIS keşdə tapılmadı, yüklənir...');
  const { NSIS_PATH } = require('app-builder-lib/out/targets/nsis/nsisUtil');
  await NSIS_PATH();
  found = findMakensis();
  if (!found) throw new Error('makensis tapılmadı');
  return found;
}

function buildInstaller(nsis, arch) {
  const out = path.join(DIST, `IsPOS-Setup-${VERSION}-${arch}.exe`);
  if (fs.existsSync(out)) fs.unlinkSync(out);
  const env = { ...process.env, NSISDIR: nsis.dir };
  if (process.platform !== 'win32') fs.chmodSync(nsis.bin, 0o755);
  run(nsis.bin, [
    '-V2', '-INPUTCHARSET', 'UTF8',
    `-DARCH=${arch}`, `-DVERSION=${VERSION}`, `-DROOT=${ROOT}`,
    `-DAPPDIR=${unpackedDir(arch)}`, `-DOUTFILE=${out}`,
    path.join(ROOT, 'build', 'installer', 'installer.nsi'),
  ], { env });
  const mb = (fs.statSync(out).size / 1048576).toFixed(1);
  log(`hazırdır: ${path.relative(ROOT, out)} (${mb} MB)`);
}

(async () => {
  if (!process.argv.includes('--skip-app')) buildUnpacked();
  for (const arch of ARCHS) patchExe(arch);
  const nsis = await ensureNsis();
  for (const arch of ARCHS) buildInstaller(nsis, arch);
})().catch(e => { console.error(e); process.exit(1); });
