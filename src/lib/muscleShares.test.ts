import { describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../db/presets'
import { DICTIONARY, suggestMuscles } from './muscleDictionary'
import { MUSCLE_REFERENCES, pubmedUrl, referenceOf, referenceUrl } from './muscleReferences'
import { EXERCISE_RESEARCH, parseRefs, parseShares, researchWeights } from './muscleShares'
import { isDetailedId } from './muscleTaxonomy'
import { muscleSets } from './muscles'

describe('研究にもとづく筋肉の割合', () => {
  it('どの種目も割合の合計が 100 で、5% 未満の筋肉を含まない', () => {
    for (const [name, r] of EXERCISE_RESEARCH) {
      const values = Object.values(r.shares) as number[]
      expect(values.reduce((a, b) => a + b, 0), name).toBe(100)
      expect(values.every((v) => v >= 5), name).toBe(true)
    }
  })

  it('筋肉の id はすべてマニアモードの細かい筋肉で、研究メモの id は読み替える', () => {
    for (const [name, r] of EXERCISE_RESEARCH) {
      expect(Object.keys(r.shares).every(isDetailedId), name).toBe(true)
    }
    expect(parseShares('lats 35, gluteusMedius 9, levatorScapulae 5, trapsUpper 5')).toEqual({
      latissimus: 35,
      gluteusMedMin: 9,
      trapsUpper: 10,
    })
    expect(() => parseShares('wings 50')).toThrow()
  })

  it('使っている文献はすべて文献の一覧にある', () => {
    for (const [name, r] of EXERCISE_RESEARCH) {
      for (const ref of r.refs) expect(referenceOf(ref), `${name} ${ref}`).toBeDefined()
    }
    expect(parseRefs('R4–R6, R11')).toEqual(['R4', 'R5', 'R6', 'R11'])
    expect(parseRefs('')).toEqual([])
  })

  it('「X と同じ」の種目は、X の割合を使う', () => {
    for (const [name, r] of EXERCISE_RESEARCH) {
      if (!r.sameAs) continue
      expect(r.shares, name).toEqual(EXERCISE_RESEARCH.get(r.sameAs)!.shares)
    }
    expect(EXERCISE_RESEARCH.get('ボックススクワット')!.sameAs).toBe('ローバースクワット')
  })

  it('研究の割合はすべて辞書の種目のもので、辞書のその種目の重みになる', () => {
    const byName = new Map(DICTIONARY.map((d) => [d.name, d]))
    for (const [name, r] of EXERCISE_RESEARCH) {
      const entry = byName.get(name)
      expect(entry, name).toBeDefined()
      expect(entry!.research).toBe(r)
      expect(entry!.weights).toEqual(researchWeights(r))
      expect(Math.max(...(Object.values(entry!.weights) as number[])), name).toBe(1)
    }
  })

  it('バリエーションとして分けた種目は、どれも研究の割合を持つ', () => {
    for (const entry of DICTIONARY.filter((d) => d.base)) expect(entry.research, entry.name).toBeDefined()
  })

  it('ハンマーカール: 上腕筋 27 / 腕橈骨筋 25 / 長頭 20 / 短頭 18 / 屈筋群 5 / 伸筋群 5（%）、上腕筋を 1 セットと数える', () => {
    const s = suggestMuscles({ name: 'ハンマーカール', bodyPart: '腕' })
    expect(s.research?.shares).toEqual({
      brachialis: 27,
      brachioradialis: 25,
      bicepsLong: 20,
      bicepsShort: 18,
      forearmFlexors: 5,
      forearmExtensors: 5,
    })
    expect(s.weights).toEqual({
      brachialis: 1,
      brachioradialis: 0.9259,
      bicepsLong: 0.7407,
      bicepsShort: 0.6667,
      forearmFlexors: 0.1852,
      forearmExtensors: 0.1852,
    })
    expect(s.research?.confidenceText).toBe('B/C')
    expect(s.research?.refs).toEqual(['R42', 'R44', 'R45', 'R46', 'R47', 'R48', 'R41'])
  })

  it('プリセット 101 種目のうち 99 種目が研究の割合を持つ（無いのはスミスのインクラインとマシンのインクライン）', () => {
    const missing = PRESET_EXERCISES.filter((p) => !suggestMuscles(p).research).map((p) => p.name)
    expect(PRESET_EXERCISES).toHaveLength(101)
    expect(missing).toEqual(['スミスマシンインクラインプレス', 'インクラインチェストプレス'])
  })

  it('プリセットはどれも、何かの筋肉に 1 セット以上を数える', () => {
    for (const p of PRESET_EXERCISES) {
      const totals = muscleSets([{ exerciseId: p.id, performedOn: '2026-12-01' }], PRESET_EXERCISES, '2026-12-01', '2026-12-01')
      expect(Math.max(...Object.values(totals)), p.name).toBe(1)
    }
  })
})

describe('文献の一覧', () => {
  it('R1〜R85 が順に並び、PMID は数字', () => {
    expect(MUSCLE_REFERENCES.map((r) => r.id)).toEqual(Array.from({ length: 85 }, (_, i) => `R${i + 1}`))
    for (const r of MUSCLE_REFERENCES) {
      expect(r.pmid, r.id).toMatch(/^\d+$/)
      expect(r.title.length, r.id).toBeGreaterThan(10)
      expect(r.year, r.id).toBeGreaterThan(1900)
    }
  })

  it('DOI があれば DOI、なければ PubMed にリンクする', () => {
    expect(referenceUrl(referenceOf('R41')!)).toBe('https://doi.org/10.1080/02640414.2026.2741751')
    expect(referenceUrl(referenceOf('R2')!)).toBe('https://pubmed.ncbi.nlm.nih.gov/32132843/')
    expect(pubmedUrl('42829982')).toBe('https://pubmed.ncbi.nlm.nih.gov/42829982/')
  })
})
