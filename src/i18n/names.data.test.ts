// 訳のデータ（data/names.en.ts と data/names.zh.ts）が、日本語の名前をすべて覆っているかを確かめる。
// names.test.ts は表を差し替えて引き当ての仕組みを確かめ、こちらは本物の表の中身を確かめる。

import { describe, expect, it } from 'vitest'
import { BODY_PARTS, PRESET_EXERCISES } from '../db/presets'
import { EXERCISE_FAMILIES } from '../lib/exerciseFamilies'
import { DICTIONARY } from '../lib/muscleDictionary'
import { DETAILED_MUSCLES, MUSCLES } from '../lib/muscleTaxonomy'
import { NAMES as EN } from './data/names.en'
import { NAMES as ZH } from './data/names.zh'
import type { NameTable } from './data/types'

const TABLES: [string, NameTable][] = [
  ['en', EN],
  ['zh', ZH],
]

/** 日本語の鍵の集まり（表ごと） */
const SOURCE: Record<keyof NameTable, string[]> = {
  exercise: [...new Set([...PRESET_EXERCISES.map((p) => p.name), ...DICTIONARY.map((e) => e.name)])],
  family: EXERCISE_FAMILIES.map((f) => f.name),
  bodyPart: [...new Set([...BODY_PARTS, ...MUSCLES.map((m) => m.group)])],
  muscle: [...MUSCLES.map((m) => m.id), ...DETAILED_MUSCLES.map((m) => m.id)],
}

/** かな（半角カナを含む）。訳に残っていれば日本語のままになっている */
const KANA = /[぀-ヿｦ-ﾟ]/

describe.each(TABLES)('名前の訳（%s）', (_lang, table) => {
  it.each(Object.keys(SOURCE) as (keyof NameTable)[])('%s: 日本語の鍵すべてに訳がある', (kind) => {
    const missing = SOURCE[kind].filter((key) => !Object.hasOwn(table[kind], key))
    expect(missing).toEqual([])
  })

  it.each(Object.keys(SOURCE) as (keyof NameTable)[])('%s: 知らない鍵がない（日本語の名前を変えたら訳も直す）', (kind) => {
    const known = new Set(SOURCE[kind])
    expect(Object.keys(table[kind]).filter((key) => !known.has(key))).toEqual([])
  })

  it('空の訳や、かなの残った訳がない', () => {
    const bad = Object.values(table)
      .flatMap((t: Record<string, string>) => Object.entries(t))
      .filter(([, value]) => value.trim() === '' || value !== value.trim() || KANA.test(value))
    expect(bad).toEqual([])
  })

  it('種目名とファミリー名の訳は、日本語の名前が違えば違う（同じ名前の種目が 2 つに見えないように）', () => {
    for (const kind of ['exercise', 'family'] as const) {
      const seen = new Map<string, string>()
      const duplicates: string[] = []
      for (const [ja, value] of Object.entries(table[kind])) {
        const key = value.toLocaleLowerCase()
        if (seen.has(key)) duplicates.push(`${value}: ${seen.get(key)} / ${ja}`)
        seen.set(key, ja)
      }
      expect(duplicates).toEqual([])
    }
  })

  it('筋肉名の訳は、部位どうし・細かい筋肉どうしで重ならない', () => {
    for (const ids of [MUSCLES.map((m) => m.id), DETAILED_MUSCLES.map((m) => m.id)]) {
      const values = ids.map((id) => table.muscle[id])
      expect(new Set(values).size).toBe(values.length)
    }
  })

  it('部位名の訳は重ならない', () => {
    const values = Object.values(table.bodyPart)
    expect(new Set(values).size).toBe(values.length)
  })
})
