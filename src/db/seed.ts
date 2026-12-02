// 画面の確認用のモック記録。ローカルモードの設定画面から入れる。
// id を 'mock-' で始めておき、自分で入力した記録と区別して消せるようにする。

import { addDays, weekStart, type Ymd } from '../lib/date'
import type { AppDb, SetRow } from './index'
import { PRESET_EXERCISES } from './presets'

export const MOCK_ID_PREFIX = 'mock-'

const WEEKS = 20

interface Plan {
  name: string
  /** 期間の最初と最後の重量（kg）。0 は自重 */
  from: number
  to: number
  /** 重量の刻み（kg） */
  step: number
  /** 1 セット目の回数。セットごとに少しずつ減る */
  reps: number
  sets: number
}

const p = (name: string, from: number, to: number, step: number, reps: number, sets = 3): Plan => ({
  name,
  from,
  to,
  step,
  reps,
  sets,
})

/** 月曜からの日数 → その日のメニュー */
const SCHEDULE: { offset: number; skipRate: number; menu: Plan[] }[] = [
  {
    offset: 0,
    skipRate: 0.1,
    menu: [
      p('ベンチプレス', 60, 72.5, 2.5, 8),
      p('インクラインベンチプレス', 40, 50, 2.5, 10),
      p('ショルダープレス', 30, 37.5, 2.5, 10),
      p('サイドレイズ', 6, 9, 1, 12),
    ],
  },
  {
    offset: 2,
    skipRate: 0.1,
    menu: [
      p('デッドリフト', 90, 110, 2.5, 5),
      p('ラットプルダウン', 45, 55, 2.5, 10),
      p('懸垂', 0, 0, 1, 8),
      p('アームカール', 10, 14, 1, 10),
    ],
  },
  {
    offset: 4,
    skipRate: 0.15,
    menu: [
      p('スクワット', 75, 92.5, 2.5, 8),
      p('レッグプレス', 120, 150, 5, 10),
      p('レッグカール', 30, 37.5, 2.5, 10),
      p('アブローラー', 0, 0, 1, 10, 2),
    ],
  },
  {
    offset: 5,
    skipRate: 0.6,
    menu: [p('ダンベルプレス', 22, 28, 2, 10), p('シーテッドロウ', 40, 50, 2.5, 10), p('ディップス', 0, 0, 1, 10)],
  },
]

/** 毎回同じ並びになる乱数（mulberry32） */
function random(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** today までの 20 週間ぶんの記録を作る。today が予定日なら必ず含める */
export function mockSets(today: Ymd): SetRow[] {
  const rand = random(20261202)
  const exerciseId = new Map(PRESET_EXERCISES.map((e) => [e.name, e.id]))
  const firstMonday = addDays(weekStart(today), -7 * (WEEKS - 1))
  const rows: SetRow[] = []

  for (let week = 0; week < WEEKS; week++) {
    for (const { offset, skipRate, menu } of SCHEDULE) {
      const day = addDays(firstMonday, week * 7 + offset)
      const skipped = rand() < skipRate
      if (day > today || (skipped && day !== today)) continue

      const progress = week / (WEEKS - 1)
      const startedAt = new Date(`${day}T19:00:00`).getTime()
      for (const plan of menu) {
        // ときどき伸び悩む（1 刻みぶん軽い日がある）
        const dip = rand() < 0.2 ? plan.step : 0
        const raw = plan.from + (plan.to - plan.from) * progress - dip
        const weightKg = Math.max(plan.from, Math.round(raw / plan.step) * plan.step)
        for (let i = 0; i < plan.sets; i++) {
          const n = rows.length
          rows.push({
            id: `${MOCK_ID_PREFIX}${String(n).padStart(5, '0')}`,
            exerciseId: exerciseId.get(plan.name)!,
            performedOn: day,
            weightKg,
            reps: Math.max(1, plan.reps - i - (rand() < 0.3 ? 1 : 0)),
            createdAt: new Date(startedAt + n * 1000).toISOString(),
            updatedAt: null,
            deletedAt: null,
            dirty: 0,
            rev: 0,
          })
        }
      }
    }
  }
  return rows
}

export function clearMockData(db: AppDb) {
  return db.sets.where('id').startsWith(MOCK_ID_PREFIX).delete()
}

/** モック記録を入れ直す。自分で入力した記録には触らない */
export async function seedMockData(db: AppDb, today: Ymd): Promise<number> {
  const rows = mockSets(today)
  await db.transaction('rw', db.sets, async () => {
    await clearMockData(db)
    await db.sets.bulkAdd(rows)
  })
  return rows.length
}
