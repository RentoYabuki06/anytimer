// 解説の英訳が、日本語の解説（src/lib/exerciseGuides.ts）のすべての種目をそろえて訳しているかを確かめる。

import { describe, expect, it } from 'vitest'
import { EXERCISE_GUIDES } from '../../lib/exerciseGuides'
import { GUIDES } from './guides.en'

/** かな、漢字、和文の句読点・括弧（、。「」（）：〜 など） */
const JAPANESE = /[　-〿぀-ヿ㐀-䶿一-鿿＀-￯]/

const entries = [...EXERCISE_GUIDES.entries()]

describe('解説の英訳', () => {
  it('日本語の解説のすべての鍵に英訳がある', () => {
    const missing = entries.map(([key]) => key).filter((key) => !Object.hasOwn(GUIDES, key))
    expect(missing).toEqual([])
  })

  it('日本語の解説に無い鍵を持たない', () => {
    const extra = Object.keys(GUIDES).filter((key) => !EXERCISE_GUIDES.has(key))
    expect(extra).toEqual([])
  })

  it.each(entries.filter(([, guide]) => !guide.variantOf))('%s: 手順とコツの数が日本語と同じ', (key, guide) => {
    const en = GUIDES[key]
    expect(en.steps?.length).toBe(guide.steps.length)
    expect(en.tips?.length).toBe(guide.tips.length)
    expect(en.difference).toBeUndefined()
  })

  it.each(entries.filter(([, guide]) => guide.variantOf))('%s: バリエーションは違いだけを訳す', (key) => {
    const en = GUIDES[key]
    expect(en.difference).toBeTruthy()
    expect(en.steps).toBeUndefined()
    expect(en.tips).toBeUndefined()
  })

  it('空の文や日本語の文字が無い', () => {
    const bad: string[] = []
    for (const [key, en] of Object.entries(GUIDES)) {
      const texts = [...(en.steps ?? []), ...(en.tips ?? []), ...(en.difference === undefined ? [] : [en.difference])]
      for (const text of texts) {
        if (text.trim() === '' || JAPANESE.test(text)) bad.push(`${key}: ${text}`)
      }
    }
    expect(bad).toEqual([])
  })
})
