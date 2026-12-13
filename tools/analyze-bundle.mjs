// Input: Built portal static chunks.
// Flow: Walk chunk files and measure bundle output.
// Output: Bundle size report or build-artifact error.

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
const root = 'workspace/apps/portal/.next/static/chunks';
if (!existsSync(root)) throw Error('Run pnpm build first');
const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
    );
const chunks = walk(root)
    .filter((p) => p.endsWith('.js'))
    .map((p) => {
        const data = readFileSync(p);
        return { chunk: relative(root, p), bytes: data.length, gzipBytes: gzipSync(data).length };
    })
    .sort((a, b) => b.bytes - a.bytes);
console.table(chunks.slice(0, 20));
console.log(
    'All emitted JS chunks (not per-route initial transfer):',
    chunks.length,
    'raw bytes',
    chunks.reduce((n, c) => n + c.bytes, 0),
    'gzip bytes',
    chunks.reduce((n, c) => n + c.gzipBytes, 0),
);
