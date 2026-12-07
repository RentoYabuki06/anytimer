import { describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../db/presets'
import { DICTIONARY } from './muscleDictionary'
import {
  childrenOf,
  DETAILED_MUSCLES,
  isCoarseId,
  MUSCLES,
  parentOf,
  shares,
  toCoarse,
  toDetailed,
  type Weights,
} from './muscleTaxonomy'
import { musclesOf } from './muscles'

const close = (a: Record<string, number | undefined>, b: Record<string, number | undefined>, eps = 1e-3) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const k of keys) expect(Math.abs((a[k] ?? 0) - (b[k] ?? 0)), k).toBeLessThan(eps)
}

describe('筋肉の分類', () => {
  it('id は部位と細かい筋肉を通して重複しない', () => {
    const ids = [...MUSCLES.map((m) => m.id), ...DETAILED_MUSCLES.map((m) => m.id)]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('名前も重複しない（部位の中で）', () => {
    for (const m of MUSCLES) {
      const names = childrenOf(m.id).map((c) => c.name)
      expect(new Set(names).size, m.id).toBe(names.length)
    }
  })

  it('細かい筋肉は、どれも実在する部位にちょうど 1 つ属する', () => {
    for (const d of DETAILED_MUSCLES) expect(isCoarseId(d.parent), d.id).toBe(true)
    expect(DETAILED_MUSCLES.length).toBeGreaterThanOrEqual(40)
  })

  it('どの部位にも細かい筋肉があり、配る割合は合計 1', () => {
    for (const m of MUSCLES) {
      const children = childrenOf(m.id)
      expect(children.length, m.id).toBeGreaterThan(0)
      expect(children.every((c) => c.split >= 0 && c.split <= 1), m.id).toBe(true)
      expect(children.filter((c) => c.split > 0).length, m.id).toBeGreaterThan(0)
      expect(children.reduce((a, c) => a + c.split, 0), m.id).toBeCloseTo(1, 6)
    }
  })

  it('決めた統合と分け方を守っている', () => {
    const ids = new Set<string>(DETAILED_MUSCLES.map((m) => m.id))
    expect(ids.has('gluteusMedMin')).toBe(true)
    expect(ids.has('gluteusMedius') || ids.has('gluteusMinimus')).toBe(false)
    expect(ids.has('levatorScapulae')).toBe(false) // 僧帽筋（上部）に含める
    expect(childrenOf('triceps').map((c) => c.id)).toEqual(['tricepsLong', 'tricepsLateral', 'tricepsMedial'])
    expect(childrenOf('quads')).toHaveLength(4)
    expect(parentOf('brachialis')).toBe('biceps')
    expect(parentOf('brachioradialis')).toBe('forearms')
  })

  it('辞書の候補は、もとからある部位だけを使う（マニアモードで足した部位は使わない）', () => {
    const extra = new Set<string>(MUSCLES.filter((m) => m.detailOnly).map((m) => m.id))
    for (const entry of DICTIONARY) {
      expect(Object.keys(entry.weights).some((k) => extra.has(k)), entry.name).toBe(false)
    }
    for (const e of PRESET_EXERCISES) {
      expect(Object.keys(musclesOf(e)).some((k) => extra.has(k) || !isCoarseId(k)), e.name).toBe(false)
    }
  })
})

describe('toDetailed / toCoarse', () => {
  it('部位の鍵は既定の割合で配り、いちばん大きい筋肉を 1 にする', () => {
    const w = toDetailed({ biceps: 1 })
    expect(w.bicepsLong).toBe(1)
    expect(w.bicepsShort).toBe(1)
    expect(w.brachialis).toBeCloseTo(0.32 / 0.34, 3)
    expect(Object.keys(w)).toHaveLength(3)
  })

  it('細かい筋肉の鍵はそのまま残し、部位の鍵と混ざっていてもよい', () => {
    const w = toDetailed({ brachialis: 1, brachioradialis: 0.9, triceps: 0.5 })
    expect(w.brachialis).toBe(1)
    expect(w.brachioradialis).toBe(0.9)
    expect(w.tricepsLong).toBeCloseTo(0.5 * 0.38, 3)
  })

  it('部位だけの重みの toCoarse は、そのまま（補助だけの紐付けも 0.5 のまま）', () => {
    expect(toCoarse({ chestLower: 1, triceps: 0.5 })).toEqual({ chestLower: 1, triceps: 0.5 })
    expect(toCoarse({ triceps: 0.5 })).toEqual({ triceps: 0.5 })
    expect(toCoarse({})).toEqual({})
  })

  it('toCoarse は細かい筋肉を部位に足し、いちばん大きい部位を元の最大値にそろえる', () => {
    // ハンマーカール（研究メモ 3 章）: 上腕筋 27、腕橈骨筋 25、長頭 20、短頭 18、屈筋群 5、伸筋群 5
    const hammer: Weights = {
      brachialis: 1,
      brachioradialis: 25 / 27,
      bicepsLong: 20 / 27,
      bicepsShort: 18 / 27,
      forearmFlexors: 5 / 27,
      forearmExtensors: 5 / 27,
    }
    const c = toCoarse(hammer)
    expect(c.biceps).toBe(1)
    expect(c.forearms).toBeCloseTo(35 / 65, 3)
    expect(Object.keys(c)).toHaveLength(2)
    expect(toCoarse({ brachialis: 0.5 })).toEqual({ biceps: 0.5 })
  })

  it('部位 → 細かい筋肉 → 部位で元に戻る（プリセット種目すべて）', () => {
    for (const e of PRESET_EXERCISES) {
      const w = musclesOf(e)
      close(toCoarse(toDetailed(w)), w)
    }
  })

  it('細かい筋肉 → 部位 → 細かい筋肉は、部位の中の比が既定の割合になる', () => {
    const back = toDetailed(toCoarse({ pecSternal: 1, pecAbdominal: 0.25 }))
    close(back, { pecSternal: 1, pecAbdominal: 0.25 })
    // 上腕筋だけ → 上腕二頭筋 → 長頭・短頭・上腕筋に配り直される（細かさは失われる）
    const lost = toDetailed(toCoarse({ brachialis: 1 }))
    expect(lost.bicepsLong).toBe(1)
  })

  it('知らない鍵と 0 以下の値は無視する', () => {
    const w = { biceps: 1, wings: 3, abs: 0 } as unknown as Weights
    expect(toCoarse(w)).toEqual({ biceps: 1 })
    expect(Object.keys(toDetailed(w))).toEqual(['bicepsLong', 'bicepsShort', 'brachialis'])
  })

  it('割合は値 ÷ 合計で、大きい順', () => {
    const s = shares({ brachialis: 1, brachioradialis: 0.5, bicepsLong: 0.5 })
    expect(s.map((x) => x.id)).toEqual(['brachialis', 'brachioradialis', 'bicepsLong'])
    expect(s[0].share).toBeCloseTo(0.5)
    expect(s.reduce((a, x) => a + x.share, 0)).toBeCloseTo(1)
  })
})
