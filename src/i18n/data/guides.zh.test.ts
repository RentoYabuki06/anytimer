import { describe, expect, it } from 'vitest'
import { EXERCISE_GUIDES } from '../../lib/exerciseGuides'
import { GUIDES } from './guides.zh'

// 日本語のかな（ひらがな・カタカナ・長音）
const KANA = /[ぁ-ゖァ-ヺー]/
// 繁体字にしか無い字（簡体字の訳に紛れ込みやすいもの）。臂は簡体字でも同じ字（手臂・前臂）なので入れない
const TRADITIONAL = /[體軀頭雙腳槓動側後練習為與這個時開關點進過運確實單階啞鈴臥縮緊導線繩墊]/

function texts(key: string): string[] {
  const g = GUIDES[key]
  return [...(g?.steps ?? []), ...(g?.tips ?? []), ...(g?.difference !== undefined ? [g.difference] : [])]
}

describe('guides.zh', () => {
  it('日本語の解説の鍵すべてに訳がある', () => {
    const missing = [...EXERCISE_GUIDES.keys()].filter((key) => !Object.hasOwn(GUIDES, key))
    expect(missing).toEqual([])
  })

  it('解説に無い鍵を持たない', () => {
    const extra = Object.keys(GUIDES).filter((key) => !EXERCISE_GUIDES.has(key))
    expect(extra).toEqual([])
  })

  it('ふつうの種目は手順とコツの数が日本語と同じ、バリエーションは違いだけを持つ', () => {
    for (const [key, guide] of EXERCISE_GUIDES) {
      const zh = GUIDES[key]
      if (guide.variantOf) {
        expect(zh.difference, key).toBeTruthy()
        expect(zh.steps, key).toBeUndefined()
        expect(zh.tips, key).toBeUndefined()
      } else {
        expect(zh.steps?.length, key).toBe(guide.steps.length)
        expect(zh.tips?.length, key).toBe(guide.tips.length)
        expect(zh.difference, key).toBeUndefined()
      }
    }
  })

  it('空の文が無く、かなと繁体字を含まない', () => {
    for (const key of Object.keys(GUIDES)) {
      for (const text of texts(key)) {
        expect(text.trim(), key).not.toBe('')
        expect(text, key).not.toMatch(KANA)
        expect(text, key).not.toMatch(TRADITIONAL)
      }
    }
  })
})
