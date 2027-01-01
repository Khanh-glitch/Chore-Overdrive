import { mkdir, readFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const src = new URL('../play/index.html', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const expected = '9c107b46d77ffe05d90d6916187f53d916c11798b2e6ab709bce737a0c80c7fd';
const data = await readFile(src);
const actual = createHash('sha256').update(data).digest('hex');
if (actual !== expected) throw new Error('Full V8 release hash mismatch: ' + actual);
await mkdir(dist, { recursive: true });
await copyFile(src, new URL('index.html', dist));
console.log('Full V8 verified and copied: ' + actual);
