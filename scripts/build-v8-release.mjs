import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

const root = new URL('../', import.meta.url);
const src = new URL('play/index.html', root);
const dist = new URL('dist/', root);
const expected = '9c107b46d77ffe05d90d6916187f53d916c11798b2e6ab709bce737a0c80c7fd';
const hash = data => createHash('sha256').update(data).digest('hex');
const base = await readFile(src);
if (hash(base) !== expected) throw new Error('Full V8 release hash mismatch: ' + hash(base));
const manifest = JSON.parse(await readFile(new URL('./uiux-v8-manifest.json', import.meta.url), 'utf8'));
if (manifest.format !== 1 || manifest.base_sha256 !== expected || base.length !== manifest.base_size) throw new Error('UIUX baseline manifest mismatch');
const shards = [];
for (const f of manifest.shards) {
  if (!/^uiux-v8-delta-\d\d\.b64$/.test(f.name)) throw new Error('Invalid delta shard');
  const data = await readFile(new URL(f.name, import.meta.url));
  if (hash(data) !== f.sha256) throw new Error('Delta shard hash mismatch: ' + f.name);
  shards.push(data);
}
const packed = Buffer.from(Buffer.concat(shards).toString('ascii'), 'base64');
if (hash(packed) !== manifest.payload_sha256) throw new Error('Delta payload hash mismatch');
const patch = JSON.parse(gunzipSync(packed));
if (patch.format !== 1 || patch.base_sha256 !== expected || patch.final_sha256 !== manifest.final_sha256 || patch.final_size !== manifest.final_size || patch.base_size !== base.length || patch.ops.length !== manifest.ops) throw new Error('Delta metadata mismatch');
const output = [];
let cursor = 0;
for (const op of patch.ops) {
  const start = op.offset, end = start + op.remove;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(op.remove) || start < cursor || op.remove < 0 || end > base.length) throw new Error('Invalid delta operation');
  if (hash(base.subarray(start, end)) !== op.removed_sha256) throw new Error('Delta anchor mismatch at byte ' + start);
  output.push(base.subarray(cursor, start), Buffer.from(op.insert_b64, 'base64'));
  cursor = end;
}
output.push(base.subarray(cursor));
const result = Buffer.concat(output);
if (result.length !== manifest.final_size || hash(result) !== manifest.final_sha256) throw new Error('Final V8 UIUX output hash mismatch');
await mkdir(dist, { recursive: true });
await writeFile(new URL('index.html', dist), result);
console.log('Full V8 baseline verified and UIUX release emitted: ' + manifest.final_sha256);
