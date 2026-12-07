import { describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../db/presets'
import { EXERCISE_FAMILIES, familyOf, groupByFamily } from './exerciseFamilies'
import { suggestMuscles } from './muscleDictionary'

const presetById = new Map(PRESET_EXERCISES.map((p) => [p.id, p]))
const idOf = (name: string) => PRESET_EXERCISES.find((p) => p.name === name)!.id

describe('種目のファミリー', () => {
  it('どのファミリーにもバリエーションが 1 つ以上ある', () => {
    for (const family of EXERCISE_FAMILIES) expect(family.variations.length, family.name).toBeGreaterThan(0)
  })

  it('バリエーションはすべてプリセットにあり、名前と部位もプリセットと同じ', () => {
    for (const family of EXERCISE_FAMILIES) {
      for (const v of family.variations) {
        const preset = presetById.get(v.id)
        expect(preset, `${family.name} / ${v.name}`).toBeDefined()
        expect(preset?.name).toBe(v.name)
        expect(preset?.bodyPart, `${family.name} / ${v.name}`).toBe(family.bodyPart)
      }
    }
  })

  it('ファミリー名とバリエーションの id・名前が重複しない（1 つの種目は多くても 1 つのファミリーにだけ入る）', () => {
    const familyNames = EXERCISE_FAMILIES.map((f) => f.name)
    expect(new Set(familyNames).size).toBe(familyNames.length)
    const variations = EXERCISE_FAMILIES.flatMap((f) => f.variations)
    expect(new Set(variations.map((v) => v.id)).size).toBe(variations.length)
    expect(new Set(variations.map((v) => v.name)).size).toBe(variations.length)
  })

  it('プリセットの id と名前が重複しない', () => {
    expect(new Set(PRESET_EXERCISES.map((p) => p.id)).size).toBe(PRESET_EXERCISES.length)
    expect(new Set(PRESET_EXERCISES.map((p) => p.name)).size).toBe(PRESET_EXERCISES.length)
  })

  it('もとからあるプリセットの id と名前は変わらず、スクワットはスクワットのファミリーの標準', () => {
    expect(PRESET_EXERCISES.slice(0, 20).map((p) => p.name)).toContain('スクワット')
    expect(idOf('スクワット')).toBe('00000000-0000-4000-8000-000000000002')
    expect(familyOf(idOf('スクワット'))?.variations[0].name).toBe('スクワット')
    expect(familyOf(idOf('ハイバースクワット'))?.name).toBe('スクワット')
  })

  it('追加したプリセット（21 以降）は、すべてどれかのファミリーに入っている', () => {
    const added = PRESET_EXERCISES.slice(20)
    expect(added.filter((p) => !familyOf(p.id)).map((p) => p.name)).toEqual([])
  })

  it('バリエーションの名前はすべて、筋肉の辞書に当たる', () => {
    for (const family of EXERCISE_FAMILIES) {
      for (const v of family.variations) {
        const { source } = suggestMuscles({ name: v.name, bodyPart: family.bodyPart })
        expect(source.kind, v.name).toBe('dictionary')
      }
    }
  })

  it('辞書の別名で引いていたものは、意図した辞書の種目に当たる', () => {
    const entry = (name: string) => {
      const { source } = suggestMuscles({ name, bodyPart: 'その他' })
      return source.kind === 'dictionary' ? source.name : null
    }
    expect(entry('ローバースクワット')).toBe('スクワット')
    expect(entry('ボックススクワット')).toBe('スクワット')
    expect(entry('トラップバーデッドリフト')).toBe('デッドリフト')
    expect(entry('片足レッグプレス')).toBe('レッグプレス')
    expect(entry('シーテッドレッグカール')).toBe('レッグカール')
    expect(entry('スプリットスクワット')).toBe('ブルガリアンスクワット')
  })
})

describe('ファミリーごとにまとめる', () => {
  const ex = (name: string) => ({ id: idOf(name), name })

  it('ファミリーはカタログの順、中はバリエーションの順に並び、ファミリーに入らない種目は後ろに 1 行ずつ続く', () => {
    const own = { id: 'own-1', name: 'オリジナル' }
    const groups = groupByFamily([
      own,
      ex('フロントスクワット'),
      ex('レッグエクステンション'),
      ex('スクワット'),
      ex('レッグカール'),
      ex('シーテッドレッグカール'),
    ])
    expect(
      groups.map((g) => (g.kind === 'family' ? `${g.family.name}: ${g.items.map((i) => i.name).join(',')}` : g.item.name)),
    ).toEqual(['スクワット: スクワット,フロントスクワット', 'レッグカール: レッグカール,シーテッドレッグカール', 'オリジナル', 'レッグエクステンション'])
  })

  it('当てはまる種目が 1 つだけのファミリーは、1 行にする', () => {
    expect(groupByFamily([ex('ハックスクワット')])).toEqual([{ kind: 'single', item: ex('ハックスクワット') }])
  })
})
