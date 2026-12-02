import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const STATIC_FILES = [
  'index.html',
  'play.html',
  '.nojekyll',
  '_headers'
];

const STATIC_DIRS = [
  'css',
  'js',
  'assets',
  'vendor'
];

const EXCLUDE_NAMES = new Set([
  '.git',
  '.netlify',
  'node_modules',
  'dist',
  'netlify',
  'scripts',
  'package.json',
  'package-lock.json',
  'Thumbs.db',
  '.DS_Store',
  'pack_models.py'
]);

function copyDirClean(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(destDir, { recursive: true });
  let count = 0;
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDE_NAMES.has(entry.name) || entry.name.endsWith('.bak')) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirClean(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      count++;
    }
  }
  return count;
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

let totalFiles = 0;
for (const fileName of STATIC_FILES) {
  const srcPath = path.join(rootDir, fileName);
  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, path.join(distDir, fileName));
    totalFiles++;
  }
}

for (const dirName of STATIC_DIRS) {
  totalFiles += copyDirClean(path.join(rootDir, dirName), path.join(distDir, dirName));
}

console.log(`[build-netlify] Copied ${totalFiles} static files to ${distDir}`);
