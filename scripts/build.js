const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function collectJsFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectJsFiles(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

const jsFiles = [
  ...collectJsFiles(path.join(ROOT, 'js')),
  ...collectJsFiles(path.join(ROOT, 'server')),
  ...collectJsFiles(path.join(ROOT, 'api'))
];

for (const file of jsFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scriptMatches = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((src) => !src.startsWith('http'));

for (const src of scriptMatches) {
  const target = path.join(ROOT, src);
  if (!fs.existsSync(target)) {
    throw new Error(`Missing referenced script in index.html: ${src}`);
  }
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
for (const folder of ['css', 'js', 'api']) {
  fs.cpSync(path.join(ROOT, folder), path.join(DIST, folder), { recursive: true });
}
fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(DIST, 'index.html'));

console.log(`Build verified: ${jsFiles.length} JS files syntax-checked, ${scriptMatches.length} scripts linked, dist/ generated.`);
