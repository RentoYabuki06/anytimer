// PWA 用のアイコン（ダンベルの図柄）を public/ に書き出す。
// 画像ライブラリを入れずに済むよう、PNG を直接組み立てている。
// 使い方: node scripts/gen-icons.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BG = [14, 14, 15]
const FG = [51, 140, 237]

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

/** scale: 図柄が占める割合。maskable は周囲が切り取られるので小さくする */
function png(size, scale) {
  // 図柄は 0〜1 の座標で定義した長方形の集まり [x0, y0, x1, y1]
  const rects = [
    [0.1, 0.4, 0.18, 0.6], // 左の小プレート
    [0.2, 0.28, 0.32, 0.72], // 左の大プレート
    [0.32, 0.46, 0.68, 0.54], // シャフト
    [0.68, 0.28, 0.8, 0.72], // 右の大プレート
    [0.82, 0.4, 0.9, 0.6], // 右の小プレート
  ]
  const raw = Buffer.alloc(size * (1 + size * 3))
  for (let y = 0; y < size; y++) {
    const row = y * (1 + size * 3)
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size - 0.5) / scale + 0.5
      const v = ((y + 0.5) / size - 0.5) / scale + 0.5
      const on = rects.some(([x0, y0, x1, y1]) => u >= x0 && u < x1 && v >= y0 && v < y1)
      raw.set(on ? FG : BG, row + 1 + x * 3)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr.set([8, 2, 0, 0, 0], 8) // 8bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const out = new URL('../public/', import.meta.url)
writeFileSync(new URL('pwa-192.png', out), png(192, 0.9))
writeFileSync(new URL('pwa-512.png', out), png(512, 0.9))
writeFileSync(new URL('pwa-maskable-512.png', out), png(512, 0.62))
writeFileSync(new URL('apple-touch-icon.png', out), png(180, 0.8))
console.log('public/ にアイコンを書き出しました')
