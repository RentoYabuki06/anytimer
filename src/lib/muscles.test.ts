import { describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../db/presets'
import { fullScale, MUSCLES, muscleSets, musclesOf } from './muscles'

const id = (name: string) => PRESET_EXERCISES.find((e) => e.name === name)!.id

describe('筋肉ごとのセット数', () => {
  it('プリセット種目はすべて、実在する筋肉に割り当てられている', () => {
    const known = new Set<string>(MUSCLES.map((m) => m.id))
    for (const e of PRESET_EXERCISES) {
      const keys = Object.keys(musclesOf(e))
      expect(keys.length, e.name).toBeGreaterThan(0)
      expect(keys.every((k) => known.has(k)), e.name).toBe(true)
    }
  })

  it('主に使う筋肉は 1、補助の筋肉は 0.5 と数え、期間外は数えない', () => {
    const sets = [
      { exerciseId: id('ベンチプレス'), performedOn: '2026-12-01' },
      { exerciseId: id('ベンチプレス'), performedOn: '2026-12-02' },
      { exerciseId: id('インクラインベンチプレス'), performedOn: '2026-12-02' },
      { exerciseId: id('ベンチプレス'), performedOn: '2026-11-29' },
    ]
    const totals = muscleSets(sets, PRESET_EXERCISES, '2026-11-30', '2026-12-06')
    expect(totals.chestLower).toBe(2.5)
    expect(totals.chestUpper).toBe(2)
    expect(totals.triceps).toBe(1.5)
    expect(totals.quads).toBe(0)
  })

  it('自分で追加した種目は部位から割り当て、「その他」は数えない', () => {
    const exercises = [
      { id: 'a', name: 'ケーブルクロスオーバー', bodyPart: '胸' },
      { id: 'b', name: 'ストレッチ', bodyPart: 'その他' },
    ]
    const sets = [
      { exerciseId: 'a', performedOn: '2026-12-02' },
      { exerciseId: 'b', performedOn: '2026-12-02' },
    ]
    const totals = muscleSets(sets, exercises, '2026-12-01', '2026-12-02')
    expect(totals.chestLower).toBe(1)
    expect(Object.values(totals).reduce((a, b) => a + b, 0)).toBe(1.5)
  })

  it('色の上限は 1 週間 20 セットで、期間が長いほど増える', () => {
    expect(fullScale(3)).toBe(20)
    expect(fullScale(7)).toBe(20)
    expect(fullScale(28)).toBe(80)
  })
})
