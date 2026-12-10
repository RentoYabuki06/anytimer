import { describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../db/presets'
import { DICTIONARY, searchDictionary, suggestMuscles } from './muscleDictionary'
import {
  normalizeDetailed,
  describeWeights,
  detailedMuscleSets,
  equivalentWeights,
  fullScale,
  MUSCLES,
  muscleSets,
  musclesOf,
  toCoarseSteps,
  type MuscleId,
  type Weights,
} from './muscles'

/** マニアモードを入れる前の muscleSets（17 部位、重みをそのまま足す）。回帰テストの基準 */
const LEGACY_IDS = [
  'chestUpper', 'chestLower', 'deltFront', 'deltSide', 'deltRear', 'traps', 'lats', 'erectors', 'biceps',
  'triceps', 'forearms', 'abs', 'obliques', 'glutes', 'quads', 'hams', 'calves',
] as const
function legacyMuscleSets(
  sets: { exerciseId: string; performedOn: string }[],
  exercises: { id: string; name: string; bodyPart: string }[],
  from: string,
  to: string,
  overrides?: Map<string, Weights>,
): Record<string, number> {
  const weights = new Map(exercises.map((e) => [e.id, overrides?.get(e.id) ?? suggestMuscles(e).weights]))
  const totals: Record<string, number> = Object.fromEntries(LEGACY_IDS.map((m) => [m, 0]))
  for (const s of sets) {
    if (s.performedOn < from || s.performedOn > to) continue
    const w = weights.get(s.exerciseId)
    if (!w) continue
    for (const [id, value] of Object.entries(w)) totals[id] += value
  }
  return totals
}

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
      { id: 'a', name: 'オリジナル胸トレ', bodyPart: '胸' },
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

  it('利用者が決めた紐付けがあれば、辞書より優先する', () => {
    const sets = [{ exerciseId: id('ベンチプレス'), performedOn: '2026-12-02' }]
    const overrides = new Map([[id('ベンチプレス'), { triceps: 1 } as const]])
    const totals = muscleSets(sets, PRESET_EXERCISES, '2026-12-01', '2026-12-02', overrides)
    expect(totals.triceps).toBe(1)
    expect(totals.chestLower).toBe(0)
  })
})

describe('種目名からの候補', () => {
  const suggest = (name: string, bodyPart = 'その他') => suggestMuscles({ name, bodyPart })

  it('辞書の別名や表記のゆれでも引ける', () => {
    expect(suggest('ラットプル').source).toMatchObject({ kind: 'dictionary', name: 'ラットプルダウン' })
    expect(suggest('ｼｮﾙﾀﾞｰ プレス').weights.deltFront).toBe(1)
    expect(suggest('Bench Press').weights.chestLower).toBe(1)
    expect(suggest('うでたて').weights.chestLower).toBe(1)
  })

  it('名前に含まれる、いちばん長い別名で選ぶ', () => {
    expect(suggest('レッグカール（片足）').weights).toEqual({ hams: 1 })
    expect(suggest('ケーブルクロスオーバー 高め').source).toMatchObject({ name: 'ケーブルクロスオーバー' })
    expect(suggest('ベンチディップス').weights.triceps).toBe(1)
  })

  it('インクラインが付くと、大胸筋の上部が主になる', () => {
    const w = suggest('インクライン ケーブルフライ').weights
    expect(w.chestUpper).toBe(1)
    expect(w.chestLower).toBe(0.5)
  })

  it('辞書に無い名前は、含まれる語から推定する', () => {
    expect(suggest('謎のレイズ')).toMatchObject({ weights: { deltSide: 1 }, source: { kind: 'keyword' } })
    expect(suggest('オリジナルプレス', '肩').weights.deltFront).toBe(1)
    expect(suggest('オリジナルプレス', '脚').weights.quads).toBe(1)
  })

  it('何にも当たらなければ部位から割り当て、「その他」は紐付けなし', () => {
    expect(suggest('オリジナル', '背中')).toMatchObject({ weights: { lats: 1 }, source: { kind: 'bodyPart' } })
    expect(suggest('オリジナル')).toEqual({ weights: {}, source: { kind: 'none' } })
  })

  it('辞書の別名が、別の種目と重複していない', () => {
    const seen = new Map<string, string>()
    const duplicates: string[] = []
    for (const entry of DICTIONARY) {
      for (const key of entry.keys) {
        if (seen.has(key)) duplicates.push(`${key}: ${seen.get(key)} / ${entry.name}`)
        seen.set(key, entry.name)
      }
    }
    expect(duplicates).toEqual([])
  })

  it('入力中の文字から辞書の種目名を探せる', () => {
    expect(searchDictionary('クロスオーバー').map((e) => e.name)).toContain('ケーブルクロスオーバー')
    expect(searchDictionary('ラット')[0].name).toBe('ラットプルダウン')
    expect(searchDictionary('あ')).toEqual([])
  })
})

describe('マニアモードを入れても、部位だけの紐付けの数え方は変わらない', () => {
  it('プリセット・自作の種目と、部位だけの上書き（補助だけを含む）で、従来と同じセット数', () => {
    const custom = [
      { id: 'c1', name: 'オリジナル胸トレ', bodyPart: '胸' },
      { id: 'c2', name: '謎のレイズ', bodyPart: 'その他' },
      { id: 'c3', name: 'ストレッチ', bodyPart: 'その他' },
    ]
    const exercises = [...PRESET_EXERCISES, ...custom]
    // 決まった順で、いろいろな種目のセットを 4 週間ぶん作る
    const sets = exercises.flatMap((e, i) =>
      Array.from({ length: (i % 4) + 1 }, (_, k) => ({
        exerciseId: e.id,
        performedOn: `2026-11-${String(((i * 7 + k * 3) % 28) + 1).padStart(2, '0')}`,
      })),
    )
    const overrides = new Map<string, Weights>([
      [id('ベンチプレス'), { triceps: 1, chestLower: 0.5 }],
      [id('スクワット'), { quads: 0.5 }],
      ['c1', { chestUpper: 1, deltFront: 1, triceps: 0.5 }],
      ['c3', {}],
    ])
    for (const [from, to] of [
      ['2026-11-01', '2026-11-30'],
      ['2026-11-09', '2026-11-15'],
    ]) {
      const now = muscleSets(sets, exercises, from, to, overrides)
      const before = legacyMuscleSets(sets, exercises, from, to, overrides)
      for (const m of LEGACY_IDS) expect(now[m], `${m} ${from}`).toBe(before[m])
      // マニアモードで足した部位は 0 のまま
      for (const m of MUSCLES.filter((x) => x.detailOnly)) expect(now[m.id]).toBe(0)
    }
  })
})

describe('細かい筋肉の紐付けを数える', () => {
  const hammerId = id('ハンマーカール')
  const hammer: Weights = { brachialis: 1, brachioradialis: 0.93, bicepsLong: 0.74, bicepsShort: 0.67 }
  const sets = [
    { exerciseId: hammerId, performedOn: '2026-12-01' },
    { exerciseId: hammerId, performedOn: '2026-12-02' },
  ]

  it('部位としては、種目ごとに部位へまとめていちばん大きい部位を 1 セットにして数える', () => {
    const totals = muscleSets(sets, PRESET_EXERCISES, '2026-12-01', '2026-12-07', new Map([[hammerId, hammer]]))
    expect(totals.biceps).toBe(2)
    expect(totals.forearms).toBeCloseTo((2 * 0.93) / 2.41, 3)
  })

  it('細かい筋肉としては、値のぶんだけ数える。部位の紐付けは既定の割合で配る', () => {
    const detailed = detailedMuscleSets(sets, PRESET_EXERCISES, '2026-12-01', '2026-12-07', new Map([[hammerId, hammer]]))
    expect(detailed.brachialis).toBe(2)
    expect(detailed.brachioradialis).toBeCloseTo(1.86)
    expect(detailed.tricepsLong).toBe(0)

    const curl = [{ exerciseId: id('ダンベルカール'), performedOn: '2026-12-01' }]
    const fromDictionary = detailedMuscleSets(curl, PRESET_EXERCISES, '2026-12-01', '2026-12-07')
    expect(fromDictionary.bicepsLong).toBe(1)
    expect(fromDictionary.brachialis).toBeGreaterThan(0.9)
    expect(fromDictionary.brachioradialis).toBeGreaterThan(0)
  })

  it('1 行の説明: 通常は部位の主と補助、マニアモードは細かい筋肉の割合', () => {
    expect(describeWeights({ lats: 1, biceps: 0.5 })).toBe('広背筋 / 補助: 上腕二頭筋')
    expect(describeWeights(hammer)).toBe('上腕二頭筋 / 補助: 前腕')
    expect(describeWeights(hammer, true)).toMatch(/^上腕筋 30%、腕橈骨筋 28%/)
    expect(describeWeights({}, true)).toBe('紐付けなし')
  })

  it('編集用のチップには、主か補助に丸めた部位で見せる', () => {
    expect(toCoarseSteps({ chestLower: 1, triceps: 0.5 })).toEqual({ chestLower: 1, triceps: 0.5 })
    expect(toCoarseSteps(hammer)).toEqual({ biceps: 1, forearms: 0.5 })
  })

  it('鍵の形が違っても数え方が同じなら、同じ紐付けとみなす', () => {
    const spread: Weights = { bicepsLong: 1, bicepsShort: 1, brachialis: 0.32 / 0.34 }
    expect(equivalentWeights({ biceps: 1 }, spread)).toBe(true)
    expect(equivalentWeights({ biceps: 1 }, hammer)).toBe(false)
    expect(equivalentWeights({ biceps: 1 } as Record<MuscleId, number>, { biceps: 1 })).toBe(true)
  })
})

describe('normalizeDetailed', () => {
  it('細かい筋肉の紐付けは、いちばん大きい値を 1 にそろえる', () => {
    expect(normalizeDetailed({ brachialis: 0.75, brachioradialis: 0.5 })).toEqual({ brachialis: 1, brachioradialis: 0.667 })
  })
  it('すでに 1 があればそのまま', () => {
    const w = { brachialis: 1, bicepsLong: 0.5 }
    expect(normalizeDetailed(w)).toBe(w)
  })
  it('部位だけの紐付け（補助だけなど）は変えない', () => {
    const w = { triceps: 0.5 }
    expect(normalizeDetailed(w)).toBe(w)
  })
})
