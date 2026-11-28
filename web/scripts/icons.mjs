import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'

const src = process.argv[2] ?? fileURLToPath(new URL('../../server/data/icon.png', import.meta.url))
const out = fileURLToPath(new URL('../public/', import.meta.url))
mkdirSync(`${out}icons`, { recursive: true })

const PNG = { compressionLevel: 9, palette: true }
const resize = (size, file) => sharp(src).resize(size, size).png(PNG).toFile(out + file)

await resize(192, 'icons/icon-192.png')
await resize(512, 'icons/icon-512.png')
await resize(180, 'icons/apple-touch-icon.png')
await resize(64, 'favicon.png')

// maskable: icon at 80% centered on white
const inner = Math.round(512 * 0.8)
const pad = Math.round((512 - inner) / 2)
const icon = await sharp(src).resize(inner, inner).png(PNG).toBuffer()
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#ffffff' } })
  .composite([{ input: icon, left: pad, top: pad }])
  .png(PNG)
  .toFile(`${out}icons/maskable-512.png`)
console.log('icons written to', out)
