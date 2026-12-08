// 英語・中国語で打った種目名を、辞書の種目に引き当てる（筋肉の候補、研究の割合、解説の写真、入力補助）。
// 日本語の名前の引き当ては muscles.test.ts と exerciseGuides.test.ts で確かめている。

import { describe, expect, it } from 'vitest'
import { NAMES as EN } from '../i18n/data/names.en'
import { NAMES as ZH } from '../i18n/data/names.zh'
import { guideOf } from './exerciseGuides'
import { normalizeName, searchDictionary, suggestMuscles } from './muscleDictionary'

const suggest = (name: string, bodyPart = 'その他') => suggestMuscles({ name, bodyPart })
const sourceName = (name: string) => {
  const { source } = suggest(name)
  return source.kind === 'dictionary' ? source.name : null
}

describe('訳した種目名での引き当て', () => {
  it.each([
    ['en', EN],
    ['zh', ZH],
  ] as const)('%s: すべての種目名の訳が、日本語の名前と同じ辞書の種目・同じ重みに当たる', (_lang, table) => {
    const wrong: string[] = []
    for (const [ja, translated] of Object.entries(table.exercise)) {
      const expected = suggest(ja)
      const actual = suggest(translated)
      if (expected.source.kind !== 'dictionary') wrong.push(`${ja}: 日本語の名前が辞書に無い`)
      else if (JSON.stringify(actual) !== JSON.stringify(expected)) wrong.push(`${translated} → ${JSON.stringify(actual.source)}`)
    }
    expect(wrong).toEqual([])
  })

  it('大文字小文字・空白・記号のゆれがあっても引ける', () => {
    for (const name of ['Hammer Curl', 'hammer curl', 'HAMMER CURL', ' hammer  curl ', 'Hammer-Curl', '锤式弯举']) {
      expect(sourceName(name)).toBe('ハンマーカール')
    }
    expect(sourceName('farmers walk')).toBe('ファーマーズウォーク')
    expect(sourceName("Farmer's Walk")).toBe('ファーマーズウォーク')
    expect(sourceName('Chin-up')).toBe('逆手懸垂')
    expect(sourceName('反手引体向上')).toBe('逆手懸垂')
    expect(sourceName('引体向上')).toBe('懸垂')
  })

  it('プリセットの名前が辞書の別名のとき（ハイバースクワットなど）も、訳から同じ種目に当たる', () => {
    expect(sourceName('High-bar Squat')).toBe('スクワット')
    expect(sourceName('高杠深蹲')).toBe('スクワット')
    expect(sourceName('Barbell Curl')).toBe('アームカール')
    expect(sourceName('Overhead Triceps Extension')).toBe('トライセプスエクステンション')
  })

  it('研究の割合と、解説の写真も訳から引ける', () => {
    expect(suggest('Hammer Curl').research).toBe(suggest('ハンマーカール').research)
    expect(suggest('Hammer Curl').research).toBeDefined()
    expect(guideOf({ name: 'Hammer Curl', bodyPart: '腕' })?.name).toBe('ハンマーカール')
    expect(guideOf({ name: '罗马尼亚硬拉', bodyPart: '脚' })?.name).toBe('ルーマニアンデッドリフト')
    expect(guideOf({ name: 'Low-bar Squat', bodyPart: '脚' })?.name).toBe('ローバースクワット')
  })

  it('名前に含まれる、いちばん長い訳で選ぶ', () => {
    expect(sourceName('My Incline Dumbbell Curl')).toBe('インクラインダンベルカール')
    expect(sourceName('弹力带侧平举')).toBe('サイドレイズ')
    expect(sourceName('杠铃深蹲跳')).toBe('ジャンプスクワット')
  })

  it('英語・中国語のインクラインでも、大胸筋の上部が主になる', () => {
    for (const name of ['Incline Cable Crossover', '上斜绳索夹胸']) {
      const s = suggest(name)
      expect(s.source).toMatchObject({ kind: 'dictionary', name: 'ケーブルクロスオーバー' })
      expect(s.weights).toMatchObject({ chestUpper: 1, chestLower: 0.5 })
      expect(s.research).toBeUndefined()
    }
  })

  it('辞書に無い英語・中国語の名前は、含まれる語から推定する', () => {
    expect(suggest('Lean-away raise')).toMatchObject({ source: { kind: 'keyword' }, weights: { deltSide: 1 } })
    expect(suggest('弹力带转体')).toMatchObject({ source: { kind: 'keyword' }, weights: { obliques: 1 } })
    // 「Curl」はファミリー名の訳で、日本語の「カール」と同じくアームカールの別名になる
    expect(sourceName('Zottman curl')).toBe('アームカール')
  })

  it('日本語の名前には、英語・中国語の語での推定を当てない', () => {
    // 「屈伸」「背」は日本語でも使うので、推定の語にしていない
    expect(suggest('屈伸', '背中')).toMatchObject({ source: { kind: 'bodyPart' } })
    expect(suggest('背中のエクステンション', '腕')).toMatchObject({ source: { kind: 'keyword' }, weights: { triceps: 1 } })
  })
})

describe('入力補助の検索（英語・中国語）', () => {
  it('打ちかけの英語・中国語から辞書の種目を探せる', () => {
    expect(searchDictionary('hammer')[0].name).toBe('ハンマーカール')
    expect(searchDictionary('Romanian').map((e) => e.name)).toContain('ルーマニアンデッドリフト')
    expect(searchDictionary('锤式').map((e) => e.name)).toContain('ハンマーカール')
    expect(searchDictionary('高位下拉')[0].name).toBe('ラットプルダウン')
  })

  it('正規化は英語のアポストロフィも除く', () => {
    expect(normalizeName('Farmer’s Walk')).toBe('farmerswalk')
  })
})
