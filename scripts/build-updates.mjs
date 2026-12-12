import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { driveDownloadUrl, parseDriveShareLink } from '../server/drive-download.mjs';

const publishing = process.argv.includes('--publish');
const drive = publishing ? parseDriveShareLink(process.env.MOMO_DRIVE_RELEASE_LINK) : null;
await import('./build-netlify.mjs');

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const updater = fs.readFileSync(path.join(dist, 'js/updater.js'), 'utf8');
const play = fs.readFileSync(path.join(dist, 'play.html'), 'utf8');
const defaultUrl = updater.match(/var DEFAULT_UPDATE_BASE_URL = '([^']+)';/)?.[1];
const worker = JSON.parse(fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8'));
if (!defaultUrl || !/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/$/.test(defaultUrl) ||
    !new URL(defaultUrl).hostname.startsWith(worker.name + '.')) {
  throw new Error('The updater URL must point to the configured Cloudflare Worker.');
}

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(dist, 'js/version-manifest.js'), 'utf8'), context);
const manifest = context.window.__MOMO_LATEST_MANIFEST__;
const updaterVersion = updater.match(/var CURRENT_VERSION = '([^']+)';/)?.[1];
const playVersion = play.match(/id="title-version-text">v([^<]+)/)?.[1];
if (manifest.version !== updaterVersion || manifest.version !== playVersion) {
  throw new Error('The release version must match in version-manifest.js, updater.js, and play.html.');
}
const release = path.join(dist, 'releases', manifest.version);
fs.mkdirSync(release, { recursive: true });
const sha256 = {};

for (const rel of manifest.files) {
  const content = fs.readFileSync(path.join(dist, rel));
  const target = path.join(release, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  sha256[rel] = createHash('sha256').update(content).digest('hex');
}

const packScript = [
  'from pathlib import Path',
  'from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED',
  'files = [p for p in Path(".").rglob("*") if p.is_file()]',
  'with ZipFile("game.zip", "w", ZIP_DEFLATED, compresslevel=6) as archive:',
  '    for file in sorted(files):',
  '        entry = ZipInfo("MomotetsuReiwa3D/" + file.as_posix(), (2020, 1, 1, 0, 0, 0))',
  '        archive.writestr(entry, file.read_bytes(), ZIP_DEFLATED, compresslevel=6)'
].join('\n');
const zip = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', packScript],
  { cwd: release, stdio: 'inherit' });
if (zip.error) throw zip.error;
if (zip.status !== 0) throw new Error('Failed to create game.zip');

const localArchive = path.join(release, 'game.zip');
const zipBytes = fs.readFileSync(localArchive);
const archive = {
  size: zipBytes.length,
  sha256: createHash('sha256').update(zipBytes).digest('hex')
};
const archivePath = '/releases/' + manifest.version + '/game.zip';
if (drive) {
  const remote = await fetch(driveDownloadUrl(drive), { signal: AbortSignal.timeout(60000) });
  const remoteLength = remote.headers.get('content-length');
  if (!remote.ok || remote.headers.get('content-type')?.startsWith('text/html') ||
      (remoteLength && Number(remoteLength) !== archive.size)) {
    throw new Error('The Google Drive ZIP is not downloadable or does not match this release.');
  }
  const remoteSha = createHash('sha256');
  let received = 0;
  for await (const chunk of remote.body) {
    received += chunk.byteLength;
    if (received > archive.size) throw new Error('The Google Drive ZIP exceeds the release size.');
    remoteSha.update(chunk);
  }
  if (received !== archive.size || remoteSha.digest('hex') !== archive.sha256) {
    throw new Error('Upload the exact built game.zip to Google Drive before publishing.');
  }
  fs.unlinkSync(localArchive);
  console.log('Verified Google Drive ZIP (' + received + ' bytes).');
}
fs.writeFileSync(path.join(dist, 'drive-release.json'), JSON.stringify(drive ? { path: archivePath, drive, size: archive.size } : null));
fs.writeFileSync(path.join(dist, 'version-manifest.json'), JSON.stringify({ ...manifest, sha256, archive }, null, 2));
fs.appendFileSync(path.join(dist, '_headers'), [
  '',
  '/version-manifest.json',
  '  Cache-Control: no-cache, no-store, must-revalidate',
  '/releases/*',
  '  Cache-Control: public, max-age=300',
  '/releases/:version/game.zip',
  '  Content-Disposition: attachment; filename="MomotetsuReiwa3D.zip"',
  ''
].join('\n'));
const splitAssets = {};
if (process.env.MOMO_CLOUDFLARE_PREVIEW === '1') {
  const maxPartSize = 4 * 1024 * 1024;
  const largeCandidates = [...new Set([...manifest.files,
    ...manifest.files.map((file) => 'releases/' + manifest.version + '/' + file),
    ...(drive ? [] : ['releases/' + manifest.version + '/game.zip'])
  ])];
  for (const rel of largeCandidates) {
    const file = path.join(dist, rel);
    if (fs.statSync(file).size <= maxPartSize) continue;
    const data = fs.readFileSync(file);
    const hash = createHash('sha256').update(data).digest('hex');
    const partDir = path.join(dist, '__momo_asset_parts', hash);
    fs.mkdirSync(partDir, { recursive: true });
    const parts = [];
    for (let offset = 0; offset < data.length; offset += maxPartSize) {
      const name = parts.length + '.bin';
      fs.writeFileSync(path.join(partDir, name), data.subarray(offset, offset + maxPartSize));
      parts.push('/__momo_asset_parts/' + hash + '/' + name);
    }
    splitAssets['/' + rel] = { parts, size: data.length };
    fs.unlinkSync(file);
  }
}
fs.writeFileSync(path.join(dist, 'split-assets.json'), JSON.stringify(splitAssets));
console.log('Prepared release ' + manifest.version + ' with ' + manifest.files.length + ' files.');
