import { describe, expect, it } from 'vitest'
import { EXERCISE_GUIDES, guideOf } from './exerciseGuides'
import { DICTIONARY } from './muscleDictionary'

describe('種目の解説', () => {
  it('辞書のすべての種目に解説があり、辞書にない名前の解説はない', () => {
    const names = DICTIONARY.map((d) => d.name)
    expect(names.filter((n) => !EXERCISE_GUIDES.has(n))).toEqual([])
    expect([...EXERCISE_GUIDES.keys()].filter((n) => !names.includes(n))).toEqual([])
  })

  it('手順とコツが空でない', () => {
    for (const [name, guide] of EXERCISE_GUIDES) {
      expect(guide.steps.length, name).toBeGreaterThanOrEqual(3)
      expect(guide.tips.length, name).toBeGreaterThanOrEqual(1)
    }
  })

  it('別名や、辞書の名前を含む種目名からも解説を引ける', () => {
    expect(guideOf({ name: 'ベンチプレス', bodyPart: '胸' })?.name).toBe('ベンチプレス')
    expect(guideOf({ name: 'チンニング', bodyPart: '背中' })?.name).toBe('懸垂')
    expect(guideOf({ name: 'スミスマシンローバースクワット', bodyPart: '脚' })?.guide.photo).toBeTruthy()
  })

  it('バリエーションとして分けた種目は、もとの種目の写真と手順を借り、違いを書いてある', () => {
    const variants = DICTIONARY.filter((d) => d.base)
    expect(variants.length).toBeGreaterThan(0)
    for (const entry of variants) {
      const guide = EXERCISE_GUIDES.get(entry.name)!
      const base = EXERCISE_GUIDES.get(entry.base!)!
      expect(guide.variantOf?.name, entry.name).toBe(entry.base)
      expect(guide.variantOf?.difference.length, entry.name).toBeGreaterThan(10)
      expect(guide.photo).toBe(base.photo)
      expect(guide.steps).toBe(base.steps)
    }
    expect(guideOf({ name: 'ローバースクワット', bodyPart: '脚' })?.name).toBe('ローバースクワット')
  })

  it('辞書に当たらない種目は null', () => {
    expect(guideOf({ name: 'なぞの体操', bodyPart: 'その他' })).toBeNull()
  })
})
