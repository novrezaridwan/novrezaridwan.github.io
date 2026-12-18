#!/usr/bin/env node
/*
 * Builds the portfolio into ./_site from ./content (no dependencies, Node 18+).
 *   node build.mjs
 * Env: BASE_PATH="/repo-name/" when served from a sub-folder (GitHub Pages project site).
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, openSync, readSync, closeSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRenderer, REDIRECTS, publicProjects } from './src/render.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, '_site');
let BASE = process.env.BASE_PATH || '/';
if (!BASE.endsWith('/')) BASE += '/';

const readJSON = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const site = readJSON('content/site.json');
const icons = readJSON('templates/icons.json');
const projects = readdirSync(join(ROOT, 'content/projects'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ ...readJSON(join('content/projects', f)), slug: f.slice(0, -5) }));

/** Width/height from the file header (webp, png, jpeg, gif). */
const sizeCache = new Map();
function size(path) {
  if (sizeCache.has(path)) return sizeCache.get(path);
  let r = null;
  try {
    const fd = openSync(join(ROOT, path), 'r');
    const b = Buffer.alloc(65536);
    const n = readSync(fd, b, 0, b.length, 0);
    closeSync(fd);
    const h = b.subarray(0, n);
    if (h.toString('ascii', 0, 4) === 'RIFF' && h.toString('ascii', 8, 12) === 'WEBP') {
      const c = h.toString('ascii', 12, 16);
      if (c === 'VP8X') r = [1 + h.readUIntLE(24, 3), 1 + h.readUIntLE(27, 3)];
      else if (c === 'VP8 ') r = [h.readUInt16LE(26) & 0x3fff, h.readUInt16LE(28) & 0x3fff];
      else if (c === 'VP8L') { const v = h.readUInt32LE(21); r = [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
    } else if (h[0] === 0x89 && h.toString('ascii', 1, 4) === 'PNG') r = [h.readUInt32BE(16), h.readUInt32BE(20)];
    else if (h.toString('ascii', 0, 3) === 'GIF') r = [h.readUInt16LE(6), h.readUInt16LE(8)];
    else if (h[0] === 0xff && h[1] === 0xd8) {
      let i = 2;
      while (i < h.length - 9) {
        if (h[i] !== 0xff) { i++; continue; }
        const m = h[i + 1];
        if (m >= 0xc0 && m <= 0xc3) { r = [h.readUInt16BE(i + 7), h.readUInt16BE(i + 5)]; break; }
        i += 2 + h.readUInt16BE(i + 2);
      }
    }
  } catch { r = null; }
  sizeCache.set(path, r);
  return r;
}

const R = createRenderer({ site, projects, icons, size, base: BASE });
const write = (p, html) => { const f = join(OUT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
cpSync(join(ROOT, 'src'), join(OUT, 'src'), { recursive: true });            // renderer, used by /admin preview
cpSync(join(ROOT, 'templates'), join(OUT, 'templates'), { recursive: true });
if (existsSync(join(ROOT, 'admin'))) cpSync(join(ROOT, 'admin'), join(OUT, 'admin'), { recursive: true });
writeFileSync(join(OUT, '.nojekyll'), '');

write('index.html', R.home());
write('projects/index.html', R.work());
const pub = publicProjects(projects);
for (const p of pub) write(`projects/${p.slug}/index.html`, R.project(p.slug));
write('404.html', R.notFound());
const slugs = new Set(pub.map((p) => p.slug));
for (const [old, to] of Object.entries(REDIRECTS)) if (slugs.has(to) && !slugs.has(old)) write(`projects/${old}/index.html`, R.redirect(to));

console.log(`Built ${pub.length} projects into _site/`);
