// Removes build chunks that no recent build references.
// vite runs with emptyOutDir:false so tabs still open on an older version can
// lazy-load their chunks; without pruning, every build adds ~2 MB to the site
// and GitHub Pages stops publishing past 1 GB. We keep the current build plus
// the previous KEEP-1 builds (recorded in assets/builds.json).
import fs from 'fs'
import path from 'path'

const KEEP = 5
const root = new URL('../../smart-classroom/', import.meta.url).pathname
const dir = path.join(root, 'assets')
const listFile = path.join(dir, 'builds.json')

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
const entry = (html.match(/assets\/(index-[\w-]+\.js)/) || [])[1]
if (!entry) throw new Error('prune-assets: no entry script in index.html')

let builds = []
try { builds = JSON.parse(fs.readFileSync(listFile, 'utf8')) } catch {}
// Seed from the command line on first use: node prune-assets.mjs index-A.js index-B.js
for (const e of process.argv.slice(2)) if (!builds.includes(e)) builds.push(e)
builds = [entry, ...builds.filter((b) => b !== entry)].filter((b) => fs.existsSync(path.join(dir, b))).slice(0, KEEP)

const files = new Set(fs.readdirSync(dir))
const keep = new Set(['builds.json'])
const queue = [...builds]
while (queue.length) {
  const f = queue.pop()
  if (keep.has(f) || !files.has(f)) continue
  keep.add(f)
  if (!/\.(js|css)$/.test(f)) continue
  const src = fs.readFileSync(path.join(dir, f), 'utf8')
  for (const g of files) if (!keep.has(g) && src.includes(g)) queue.push(g)
}
// Files the inlined index.html names directly (fonts, images, css) and their deps.
for (const g of files) if (!keep.has(g) && html.includes(g)) queue.push(g)
while (queue.length) {
  const f = queue.pop()
  if (keep.has(f)) continue
  keep.add(f)
  if (/\.(js|css)$/.test(f)) { const src = fs.readFileSync(path.join(dir, f), 'utf8'); for (const g of files) if (!keep.has(g) && src.includes(g)) queue.push(g) }
}

let n = 0, bytes = 0
for (const f of files) {
  if (keep.has(f)) continue
  bytes += fs.statSync(path.join(dir, f)).size
  fs.unlinkSync(path.join(dir, f))
  n++
}
fs.writeFileSync(listFile, JSON.stringify(builds, null, 1) + '\n')
console.log(`prune-assets: kept ${keep.size - 1} files for ${builds.length} builds, removed ${n} (${(bytes / 1048576).toFixed(1)} MB)`)
