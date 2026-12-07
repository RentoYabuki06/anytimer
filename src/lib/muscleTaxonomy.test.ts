import { describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../db/presets'
import { DICTIONARY } from './muscleDictionary'
import {
  childrenOf,
  DETAILED_MUSCLES,
  isCoarseId,
  isDetailedId,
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

  it('辞書の候補: 研究の割合がある種目は細かい筋肉だけ、無い種目はもとからある部位だけを使う', () => {
    const extra = new Set<string>(MUSCLES.filter((m) => m.detailOnly).map((m) => m.id))
    for (const entry of DICTIONARY) {
      // おおまかな重みは、マニアモードで足した部位を使わない
      expect(Object.keys(entry.coarse).some((k) => extra.has(k) || !isCoarseId(k)), entry.name).toBe(false)
      const keys = Object.keys(entry.weights)
      if (entry.research) expect(keys.every(isDetailedId), entry.name).toBe(true)
      else expect(entry.weights, entry.name).toEqual(entry.coarse)
    }
    for (const e of PRESET_EXERCISES) {
      const keys = Object.keys(musclesOf(e))
      expect(keys.every(isDetailedId) || keys.every((k) => isCoarseId(k) && !extra.has(k)), e.name).toBe(true)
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
    // 部位の値は、部位でいちばん割合の大きい長頭（0.38）にそのまま、外側頭（0.31）には 0.31 / 0.38 を掛けて配る
    expect(w.tricepsLong).toBe(0.5)
    expect(w.tricepsLateral).toBeCloseTo((0.5 * 0.31) / 0.38, 3)
  })

  it('部位だけの重みの toCoarse は、そのまま（補助だけの紐付けも 0.5 のまま）', () => {
    expect(toCoarse({ chestLower: 1, triceps: 0.5 })).toEqual({ chestLower: 1, triceps: 0.5 })
    expect(toCoarse({ triceps: 0.5 })).toEqual({ triceps: 0.5 })
    expect(toCoarse({})).toEqual({})
  })

  it('toCoarse は、部位の値を属する細かい筋肉のうちいちばん大きい値にする', () => {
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
    expect(c.forearms).toBeCloseTo(25 / 27, 3)
    expect(Object.keys(c)).toHaveLength(2)
    // 筋肉の数が多い部位ほど大きくなる、ということがない（スクワット: 広筋 3 つの大腿四頭筋と、大臀筋の臀筋が同じ 1）
    expect(toCoarse({ vastusLateralis: 1, vastusMedialis: 0.94, vastusIntermedius: 0.94, gluteusMaximus: 1 })).toEqual({ quads: 1, glutes: 1 })
    expect(toCoarse({ brachialis: 0.5 })).toEqual({ biceps: 0.5 })
  })

  it('部位 → 細かい筋肉 → 部位で元に戻る（辞書のおおまかな重みすべて）', () => {
    for (const entry of DICTIONARY) close(toCoarse(toDetailed(entry.coarse)), entry.coarse)
  })

  it('研究の割合（細かい筋肉）の toDetailed はそのまま、toCoarse はマニアモードの数と食い違わない', () => {
    const hammer = DICTIONARY.find((d) => d.name === 'ハンマーカール')!
    close(toDetailed(hammer.weights), hammer.weights)
    // 部位の値 = 部位の中でいちばん大きい細かい筋肉の値（上腕筋 27 / 27、腕橈骨筋 25 / 27）
    close(toCoarse(hammer.weights), { biceps: 1, forearms: 25 / 27 })
    for (const entry of DICTIONARY.filter((d) => d.research)) {
      const detailed = toDetailed(entry.weights)
      const coarse = toCoarse(entry.weights)
      for (const m of MUSCLES) {
        const max = Math.max(0, ...childrenOf(m.id).map((c) => detailed[c.id] ?? 0))
        expect(coarse[m.id] ?? 0, `${entry.name} ${m.id}`).toBeCloseTo(max, 3)
      }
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
