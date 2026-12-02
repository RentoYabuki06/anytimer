import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { addSet, openDb } from './index'
import { PRESET_EXERCISES } from './presets'
import { clearMockData, mockSets, seedMockData } from './seed'

const TODAY = '2026-12-02' // 水曜

describe('モック記録', () => {
  it('今日より先の日付を含まず、今日の記録がある', () => {
    const rows = mockSets(TODAY)
    expect(rows.every((r) => r.performedOn <= TODAY)).toBe(true)
    expect(rows.some((r) => r.performedOn === TODAY)).toBe(true)
  })

  it('種目はすべてプリセットにあり、id が重複しない', () => {
    const rows = mockSets(TODAY)
    const known = new Set(PRESET_EXERCISES.map((e) => e.id))
    expect(rows.every((r) => known.has(r.exerciseId))).toBe(true)
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length)
  })

  it('入れ直しても増えず、消しても自分の記録は残る', async () => {
    const db = openDb('seed-test')
    const mine = await addSet(db, {
      exerciseId: PRESET_EXERCISES[0].id,
      performedOn: TODAY,
      weightKg: 100,
      reps: 1,
    })
    const count = await seedMockData(db, TODAY)
    await seedMockData(db, TODAY)
    expect(await db.sets.count()).toBe(count + 1)

    await clearMockData(db)
    expect((await db.sets.toArray()).map((r) => r.id)).toEqual([mine])
  })
})
