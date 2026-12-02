import { describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../db/presets'
import { DICTIONARY, searchDictionary, suggestMuscles } from './muscleDictionary'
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
