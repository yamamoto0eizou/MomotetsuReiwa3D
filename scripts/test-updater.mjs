// Exercise the real updater without networking or touching the game folder.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto, createHash } from 'node:crypto';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const checksum = bytes => createHash('sha256').update(bytes).digest('hex');
const source = read('js/updater.js').toString()
  .replace(/var DRIVE_MANIFEST_ID = '[^']*'/, "var DRIVE_MANIFEST_ID = 'test-meta'")
  .replace(/var DRIVE_ARCHIVE_ID = '[^']*'/, "var DRIVE_ARCHIVE_ID = 'test-zip'");
const version = '2099.12.31.1';
const files = ['play.html', 'js/updater.js', 'js/version-manifest.js'];
const data = Buffer.from(version);
const codec = { module: { exports: {} }, exports: {}, Uint8Array, Uint32Array, Uint16Array, TextEncoder, TextDecoder };
vm.runInNewContext(read('vendor/fflate.min.js').toString(), codec);
const fflate = codec.module.exports;
const bytes = fflate.zipSync(Object.fromEntries(files.map(f => ['MomotetsuReiwa3D/' + f, new Uint8Array(data)])));
const manifest = { version, files, archive: { size: bytes.length, sha256: checksum(bytes) },
  sha256: Object.fromEntries(files.map(f => [f, checksum(data)])) };

async function scenario(issues) {
  const calls = [], writes = [];
  class Request {
    open(method, address) {
      const url = new URL(address);
      this.server = url.hostname.startsWith('drive.') ? 'drive' : url.hostname.startsWith('raw.') ? 'github' : 'pages';
      this.kind = url.pathname.endsWith('.zip') || url.searchParams.get('id') === 'test-zip' ? 'zip' : 'info';
    }
    send() {
      const key = this.server + '-' + this.kind;
      calls.push(key);
      this.status = 200;
      if (issues[key] === 'offline') return this.onerror();
      if (issues[key] === 'timeout') return this.ontimeout();
      if (this.kind === 'info') {
        this.response = structuredClone(manifest);
        if (issues[key] === 'invalid') this.response.files.push('../file');
        if (issues[key] === 'old') this.response.version = '2000.1.1.1';
      } else {
        const body = bytes.slice();
        if (issues[key] === 'bad') body[0] ^= 1;
        this.response = body.buffer;
      }
      this.onload();
    }
  }
  const dir = {
    kind: 'directory', name: 'MomotetsuReiwa3D',
    async getDirectoryHandle() { return dir; },
    async getFileHandle(name) {
      return {
        async getFile() { return new Blob([version]); },
        async createWritable() { return { async write(blob) { writes.push(name); }, async close() {} }; }
      };
    }
  };
  const ctx = {
    console, URL, URLSearchParams, Uint8Array, crypto: webcrypto, fflate,
    document: { readyState: 'loading', addEventListener() {}, getElementById() {} },
    location: new URL('file:///MomotetsuReiwa3D/play.html'),
    Momo: { UI: {} }, XMLHttpRequest: Request, showDirectoryPicker: async () => dir, setTimeout() {}
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  const api = ctx.Momo.Updater;
  const result = await api.checkForUpdate({ manual: true });
  if (!result.ok) return { calls, writes, ok: false };
  assert.ok(result.hasUpdate);
  const applied = await api.syncLocalFolder(result.manifest);
  return { calls, writes, ok: applied.ok };
}
const writes = ['updater.js', 'version-manifest.js', 'play.html'];
assert.deepEqual(await scenario({}), { calls: ['github-info','github-zip'], writes, ok: true });
for (const error of ['offline', 'timeout', 'invalid', 'old']) {
  assert.deepEqual(await scenario({ 'github-info': error }), {
    calls: ['github-info', 'drive-info', 'drive-zip'], writes, ok: true
  });
}
assert.deepEqual(await scenario({ 'github-zip':'bad' }), {
  calls: ['github-info', 'github-zip', 'drive-zip'], writes, ok: true
});
assert.deepEqual(await scenario({ 'github-zip':'offline', 'drive-zip':'bad', 'pages-zip':'bad' }), {
  calls: ['github-info', 'github-zip', 'drive-zip', 'pages-zip'], writes: [], ok: false
});
assert.deepEqual(await scenario({ 'github-info':'offline', 'drive-info':'offline' }), {
  calls: ['github-info', 'drive-info', 'pages-info', 'pages-zip'], writes, ok: true
});
console.log('PASS GitHub, Drive and Pages fallback, checksum rejection, write order');
