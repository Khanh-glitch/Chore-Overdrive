import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const src = new URL('../play/index.html', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const sha = data => createHash('sha256').update(data).digest('hex');
const base = await readFile(src);
const expected = '9c107b46d77ffe05d90d6916187f53d916c11798b2e6ab709bce737a0c80c7fd';
const expectedCandidate = '43164d0ca65a4d31f62f6961d0dfb6556ab6bca3868a395b6f5a90ca266bf925';
if (sha(base) !== expected) throw new Error('Full V8 baseline hash mismatch: ' + sha(base));
let html = base.toString('utf8');
const transforms = JSON.parse(await readFile(new URL('./perf-v8-transforms.json', import.meta.url), 'utf8'));
for (const [old, replacement, count] of transforms) {
  if (html.split(old).length - 1 !== count) throw new Error('Performance transform anchor mismatch: ' + old.slice(0, 100));
  html = html.replaceAll(old, () => replacement);
}
if (sha(html) !== expectedCandidate) throw new Error('Full V8 candidate hash mismatch: ' + sha(html));
await mkdir(dist, { recursive: true });
await writeFile(new URL('index.html', dist), html, 'utf8');
console.log('Full V8 performance candidate verified: ' + sha(html));
