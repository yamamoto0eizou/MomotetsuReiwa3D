// Build only the distributable game files. No server files, saves or credentials.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = rel => fs.readFileSync(path.join(root, rel));
const out = (rel, bytes) => {
  const target = path.join(root, 'dist', rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const context = { window: {} };
vm.runInNewContext(read('js/version-manifest.js').toString(), context);
const manifest = context.window.__MOMO_LATEST_MANIFEST__;
if (!/^\d{4}\.\d{1,2}\.\d{1,2}\.\d+$/.test(manifest.version) ||
    !read('js/updater.js').includes("var CURRENT_VERSION = '" + manifest.version + "'") ||
    !read('play.html').includes('id="title-version-text">v' + manifest.version + '<')) {
  throw new Error('Version mismatch in play.html, js/updater.js or js/version-manifest.js');
}
const codec = { module: { exports: {} }, exports: {}, Uint8Array, Uint16Array, Uint32Array, TextEncoder, TextDecoder };
vm.runInNewContext(read('vendor/fflate.min.js').toString(), codec);
const { zipSync, unzipSync } = codec.module.exports;
const entries = {};
manifest.sha256 = {};
for (const rel of [...manifest.files].sort()) {
  if (!/^(play\.html$|index\.html$|(?:js|css|assets|vendor)\/)/.test(rel) ||
      rel.includes('..') || rel.includes('\\') || manifest.sha256[rel]) throw new Error('Invalid path ' + rel);
  const content = read(rel);
  manifest.sha256[rel] = sha(content);
  entries['MomotetsuReiwa3D/' + rel] = new Uint8Array(content);
  out(rel, content);
}
const zip = zipSync(entries, { mtime: '2020-01-01T00:00:00', level: 6 });
const extracted = unzipSync(zip);
for (const rel of manifest.files) {
  if (sha(extracted['MomotetsuReiwa3D/' + rel]) !== manifest.sha256[rel]) throw new Error('Failed ZIP self-check ' + rel);
}
manifest.archive = { size: zip.length, sha256: sha(zip) };
out('releases/game.zip', zip);
out('version-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('Verified', manifest.version, manifest.files.length, 'files', manifest.archive);


if (process.argv.includes('--publish')) {
  fs.mkdirSync(path.join(root,'releases'),{ recursive:true });
  for (const file of ['releases/game.zip','version-manifest.json']) {
    fs.copyFileSync(path.join(root,'dist',file),path.join(root,file));
  }
}
