import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { gzipSync } from 'node:zlib'

const distDir = join(process.cwd(), 'dist')
const maxKb = Number(process.env.BUNDLE_MAX_KB ?? 260)

if (!statSync(distDir, { throwIfNoEntry: false })?.isDirectory()) {
  console.error('dist/ not found. Run npm run build before checking bundle size.')
  process.exit(1)
}

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = join(directory, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}

const bundles = walk(distDir).filter(
  (file) => file.endsWith('.js') || file.endsWith('.css'),
)

if (bundles.length === 0) {
  console.error('No JavaScript or CSS bundles found in dist/.')
  process.exit(1)
}

let rawBytes = 0
let gzipBytes = 0
for (const file of bundles) {
  const contents = readFileSync(file)
  rawBytes += contents.length
  gzipBytes += gzipSync(contents, { level: 9 }).length
}

const gzipKb = gzipBytes / 1024
console.log(`Bundle check: ${bundles.length} files`)
for (const file of bundles.sort()) {
  console.log(`  ${relative(process.cwd(), file)}`)
}
console.log(`Raw: ${(rawBytes / 1024).toFixed(1)} KiB`)
console.log(`Gzip: ${gzipKb.toFixed(1)} KiB (limit ${maxKb} KiB)`)

if (gzipKb > maxKb) {
  console.error(`Bundle size budget exceeded by ${(gzipKb - maxKb).toFixed(1)} KiB.`)
  process.exit(1)
}
