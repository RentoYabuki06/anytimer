// 人体模型（public/model/body.json と body.bin）を BodyParts3D から作り直す。
//
//   1. https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip を展開する
//   2. node scripts/build-body-model.mjs <展開した isa_BP3D_4.0_obj_99 のパス>
//
// 元データ: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International
//
// 元データに広背筋と腹直筋が無いので、この 2 つは周囲の形状から切り出して補っている。
//   腹直筋: 外腹斜筋のメッシュのうち、腹の正面を覆う面（腱膜）を区画に分けて使う
//   広背筋: 皮膚のメッシュの背中〜脇腹の面を、内側に少し沈めて使う

import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { MeshoptSimplifier } from 'meshoptimizer'

const dir = process.argv[2]
if (!dir) throw new Error('展開した isa_BP3D_4.0_obj_99 のパスを渡してください')
await MeshoptSimplifier.ready

/** アプリの筋肉 ID（src/lib/muscles.ts）→ BodyParts3D の英語名（left / right を除いたもの） */
const GROUPS = {
  chestUpper: ['clavicular part of pectoralis major'],
  chestLower: ['sternocostal part of pectoralis major', 'abdominal part of pectoralis major'],
  deltFront: ['clavicular part of deltoid'],
  deltSide: ['acromial part of deltoid'],
  deltRear: ['spinal part of deltoid'],
  traps: ['ascending part of trapezius', 'transverse part of trapezius', 'descending part of trapezius'],
  lats: ['teres major'],
  erectors: ['iliocostalis lumborum', 'iliocostalis thoracis', 'longissimus thoracis', 'spinalis thoracis'],
  biceps: ['long head of biceps brachii', 'short head of biceps brachii', 'brachialis'],
  triceps: ['lateral head of triceps brachii', 'long head of triceps brachii', 'medial head of triceps brachii'],
  forearms: [
    'brachioradialis',
    'extensor carpi radialis longus',
    'extensor carpi radialis brevis',
    'extensor carpi ulnaris',
    'extensor digitorum',
    'extensor digiti minimi',
    'flexor carpi radialis',
    'humeral head of flexor carpi ulnaris',
    'ulnar head of flexor carpi ulnaris',
    'palmaris longus',
    'humeral head of pronator teres',
    'ulnar head of pronator teres',
    'flexor digitorum superficialis',
    'flexor digitorum profundus',
    'anconeus',
  ],
  abs: [],
  obliques: [],
  glutes: ['gluteus maximus', 'gluteus medius'],
  quads: ['rectus femoris', 'vastus lateralis', 'vastus medialis', 'vastus intermedius'],
  hams: ['long head of biceps femoris', 'short head of biceps femoris', 'semitendinosus', 'semimembranosus'],
  calves: ['lateral head of gastrocnemius', 'medial head of gastrocnemius', 'soleus'],
  // 集計の対象にしない筋肉など。すき間を埋めて、体の形に見せるために置く
  other: [
    'sternocleidomastoid',
    'serratus anterior',
    'adductor longus',
    'adductor magnus',
    'adductor brevis',
    'gracilis',
    'sartorius',
    'pectineus',
    'tensor fasciae latae',
    'iliotibial tract',
    'tibialis anterior',
    'fibularis longus',
    'fibularis brevis',
    'extensor digitorum longus',
    'calcaneal tendon',
    'infraspinatus muscle',
    'teres minor',
    'rhomboid major',
    'rhomboid minor',
    'levator scapulae',
    'splenius capitis',
    'semispinalis capitis',
    'serratus posterior inferior',
    'coracobrachialis',
    'external intercostal muscle',
  ],
  skin: ['skin'],
}
/** 英語名が空のファイル（右の外肋間筋） */
const EXTRA_FILES = { FJ1451: 'other' }

const groupOfName = new Map()
for (const [group, names] of Object.entries(GROUPS)) for (const n of names) groupOfName.set(n, group)

function readObj(path) {
  const text = readFileSync(path, 'utf8')
  let name = ''
  const positions = []
  const indices = []
  for (const line of text.split('\n')) {
    if (line.startsWith('v ')) {
      const p = line.split(/\s+/)
      positions.push(+p[1], +p[2], +p[3])
    } else if (line.startsWith('f ')) {
      const p = line.trim().split(/\s+/)
      for (let i = 1; i <= 3; i++) indices.push(parseInt(p[i], 10) - 1)
    } else if (line.startsWith('# English name')) {
      name = line.split(':')[1].trim()
    }
  }
  return { name, positions: new Float32Array(positions), indices: new Uint32Array(indices) }
}

/** 三角形ごとに pick(重心, 法線) が返した名前の山へ振り分ける。null は捨てる */
function split(mesh, pick) {
  const out = {}
  const { positions: p, indices: ix } = mesh
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3]
    const center = [(p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3]
    const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]]
    const v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const len = Math.hypot(...n) || 1
    const key = pick(center, [n[0] / len, n[1] / len, n[2] / len])
    if (key) (out[key] ??= []).push(ix[t], ix[t + 1], ix[t + 2])
  }
  return Object.fromEntries(
    Object.entries(out).map(([key, list]) => [key, compact({ positions: p, indices: new Uint32Array(list) })]),
  )
}

/** 使われている頂点だけに詰め直す */
function compact({ positions, indices }) {
  const remap = new Map()
  const out = []
  const ix = new Uint32Array(indices.length)
  for (let i = 0; i < indices.length; i++) {
    let j = remap.get(indices[i])
    if (j === undefined) {
      j = remap.size
      remap.set(indices[i], j)
      out.push(positions[indices[i] * 3], positions[indices[i] * 3 + 1], positions[indices[i] * 3 + 2])
    }
    ix[i] = j
  }
  return { positions: new Float32Array(out), indices: ix }
}

/** 頂点を法線の向きに mm だけ動かす（負なら内側へ） */
function offset(mesh, mm) {
  const { positions: p, indices: ix } = mesh
  const normals = new Float32Array(p.length)
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3]
    const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]]
    const v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) normals[i + k] += n[k]
  }
  for (let i = 0; i < p.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1
    for (let k = 0; k < 3; k++) p[i + k] += (normals[i + k] / len) * mm
  }
  return mesh
}

function simplify(mesh, targetTriangles) {
  const triangles = mesh.indices.length / 3
  if (triangles <= targetTriangles) return mesh
  const [indices] = MeshoptSimplifier.simplify(mesh.indices, mesh.positions, 3, Math.floor(targetTriangles) * 3, 1)
  return compact({ positions: mesh.positions, indices })
}

const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t))

// --- 元データの座標: mm、x は体の右が負、y は正面が負、z は上 ---

/** 外腹斜筋のメッシュを、腹直筋の区画 / 腱（白線と腱画）/ 外腹斜筋 に分ける */
function splitOblique(mesh) {
  const TOP = 1222
  const BOTTOM = 800
  const BANDS = [1158, 1098, 1040] // 腱画の高さ
  return split(mesh, ([x, , z], n) => {
    const ax = Math.abs(x)
    const half = z > 1000 ? 56 : lerp(22, 56, (z - BOTTOM) / (1000 - BOTTOM))
    if (n[1] > -0.35 || ax > half || z > TOP || z < BOTTOM) return 'obliques'
    if (ax < 4.5 || BANDS.some((b) => Math.abs(z - b) < 4.5)) return 'other'
    return 'abs'
  })
}

/** 皮膚のメッシュから、広背筋にあたる背中〜脇腹の面を取り出す */
function latsFromSkin(skin) {
  const TOP = 1262
  const BOTTOM = 955
  const part = split(skin, ([x, y, z], n) => {
    const ax = Math.abs(x)
    if (z > TOP || z < BOTTOM || n[1] < -0.25 || y < -100 || ax > 168) return null
    // 内側の縁は、下へ行くほど背骨から離れる（下は腱膜なので筋肉として塗らない）
    const inner = lerp(82, 26, (z - BOTTOM) / (1160 - BOTTOM))
    // 上の縁は、脇の下から背骨へ向かって斜めに下がる
    const top = lerp(1195, TOP, (ax - 30) / 110)
    return ax > inner && z < top ? 'lats' : null
  }).lats
  return offset(part, -7)
}

const groups = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, []]))
let skin = null
for (const file of readdirSync(dir).filter((f) => f.endsWith('.obj'))) {
  const id = file.slice(0, -4)
  const mesh = readObj(join(dir, file))
  const key = mesh.name.toLowerCase().replace(/\b(left|right) /g, '')
  const triangles = mesh.indices.length / 3
  if (key === 'external oblique') {
    const parts = splitOblique(mesh)
    groups.obliques.push(simplify(parts.obliques, 3200))
    groups.abs.push(simplify(offset(parts.abs, 1.5), 900))
    groups.other.push(simplify(parts.other, 500))
    continue
  }
  const group = groupOfName.get(key) ?? EXTRA_FILES[id]
  if (!group) continue
  if (group === 'skin') {
    skin = mesh
    continue
  }
  if (key === 'external intercostal muscle' || id in EXTRA_FILES) {
    // 細い帯の集まりで、通常の簡略化では減らないので、粗い方法で減らす
    const [indices] = MeshoptSimplifier.simplifySloppy(mesh.indices, mesh.positions, 3, null, 2500 * 3, 1)
    groups[group].push(compact({ positions: mesh.positions, indices }))
    continue
  }
  const cap = { forearms: 500, erectors: 900, other: 700 }[group] ?? 1500
  const target = Math.min(cap, Math.max(300, triangles * 0.35))
  groups[group].push(simplify(mesh, target))
}
groups.lats.push(simplify(latsFromSkin(skin), 1600))
groups.skin.push(simplify(skin, 9000))

// --- 書き出し: 位置は 16 bit に丸め、アプリの座標（m、足元が y = 0、正面が +z）へ直す ---

const FLOOR = -78.1112
const toApp = (x, y, z) => [x / 1000, (z - FLOOR) / 1000, -y / 1000]
const MIN = [-0.35, 0, -0.06]
const SIZE = [0.7, 1.73, 0.32]

const chunks = []
let bytes = 0
const push = (typed) => {
  const start = bytes
  const buffer = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength)
  chunks.push(buffer)
  bytes += buffer.length
  if (bytes % 4) {
    chunks.push(Buffer.alloc(4 - (bytes % 4)))
    bytes += 4 - (bytes % 4)
  }
  return start
}

const manifest = { min: MIN, size: SIZE, groups: [] }
let total = 0
for (const [id, meshes] of Object.entries(groups)) {
  const vertexCount = meshes.reduce((n, m) => n + m.positions.length / 3, 0)
  const indexCount = meshes.reduce((n, m) => n + m.indices.length, 0)
  const positions = new Uint16Array(vertexCount * 3)
  if (vertexCount > 65535) throw new Error(`${id}: 頂点が多すぎる (${vertexCount})`)
  const indices = new Uint16Array(indexCount)
  let v = 0
  let i = 0
  for (const m of meshes) {
    for (let k = 0; k < m.indices.length; k++) indices[i++] = m.indices[k] + v
    for (let k = 0; k < m.positions.length; k += 3) {
      const p = toApp(m.positions[k], m.positions[k + 1], m.positions[k + 2])
      for (let a = 0; a < 3; a++) {
        const q = Math.round(((p[a] - MIN[a]) / SIZE[a]) * 65535)
        if (q < 0 || q > 65535) throw new Error(`${id}: 座標が範囲の外 (${p})`)
        positions[v * 3 + a] = q
      }
      v++
    }
  }
  manifest.groups.push({
    id,
    vertexCount,
    indexCount,
    positions: push(positions),
    indices: push(indices),
  })
  total += indexCount / 3
  console.log(id.padEnd(11), String(indexCount / 3).padStart(7), '三角形')
}

writeFileSync('public/model/body.bin', Buffer.concat(chunks))
writeFileSync('public/model/body.json', JSON.stringify(manifest))
console.log('合計', total, '三角形 /', (bytes / 1e6).toFixed(2), 'MB')
