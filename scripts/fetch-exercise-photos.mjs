// 種目の写真を free-exercise-db（https://github.com/yuhonas/free-exercise-db、パブリックドメイン）から取り、
// public/exercises/<id>/ に 0.webp・1.webp（開始と終了の姿勢）と thumb.webp（一覧用の正方形）を書き出す。
// どの写真を使うかは src/lib/exerciseGuides.ts の g(名前, 'id', …) から読み取る。
// 使い方: node scripts/fetch-exercise-photos.mjs [--force]   （cwebp が必要: brew install webp）
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SOURCE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises'
const OUT = 'public/exercises'
/** 詳細画面の写真の幅と、一覧用の写真の一辺（px） */
const FULL_WIDTH = 480
const THUMB_SIZE = 144
/** 一覧用の写真で、短い辺のうち残す割合 */
const THUMB_CROP = 0.8
/** --force を付けると、すでにある写真も作り直す */
const force = process.argv.includes('--force')

const guides = readFileSync('src/lib/exerciseGuides.ts', 'utf8')
const ids = [...new Set([...guides.matchAll(/^\s*'([A-Za-z0-9_-]+)',\n\s*\[/gm)].map((m) => m[1]))]
if (ids.length === 0) throw new Error('exerciseGuides.ts から写真の id を読み取れなかった')

/** JPEG の大きさを SOF マーカーから読む */
function jpegSize(buf) {
  for (let i = 2; i < buf.length; ) {
    const marker = buf[i + 1]
    const length = buf.readUInt16BE(i + 2)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) }
    }
    i += 2 + length
  }
  throw new Error('JPEG の大きさを読み取れなかった')
}

const cwebp = (args) => execFileSync('cwebp', ['-quiet', ...args])

const work = mkdtempSync(join(tmpdir(), 'exercise-photos-'))
let made = 0
for (const id of ids) {
  const dir = join(OUT, id)
  if (!force && existsSync(join(dir, 'thumb.webp'))) continue
  mkdirSync(dir, { recursive: true })
  for (const frame of ['0', '1']) {
    const res = await fetch(`${SOURCE}/${id}/${frame}.jpg`)
    if (!res.ok) throw new Error(`${id}/${frame}.jpg: HTTP ${res.status}`)
    const jpg = Buffer.from(await res.arrayBuffer())
    const src = join(work, `${frame}.jpg`)
    writeFileSync(src, jpg)
    cwebp(['-q', '68', '-resize', String(FULL_WIDTH), '0', src, '-o', join(dir, `${frame}.webp`)])
    if (frame === '0') {
      // 小さく出しても人物が見えるよう、中央の正方形を少し寄せて切り抜く
      const { width, height } = jpegSize(jpg)
      const side = Math.floor(Math.min(width, height) * THUMB_CROP)
      const x = Math.floor((width - side) / 2)
      const y = Math.floor((height - side) / 2)
      cwebp([
        '-q', '70',
        '-crop', String(x), String(y), String(side), String(side),
        '-resize', String(THUMB_SIZE), String(THUMB_SIZE),
        src, '-o', join(dir, 'thumb.webp'),
      ])
    }
  }
  made++
  console.log(id)
}
rmSync(work, { recursive: true })
console.log(`${ids.length} 種目のうち ${made} 種目の写真を作った`)
