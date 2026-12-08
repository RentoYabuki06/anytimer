import { describe, expect, it, vi } from 'vitest'
import { EXERCISE_GUIDES } from '../lib/exerciseGuides'
import { EXERCISE_RESEARCH } from '../lib/muscleShares'
import {
  bodyPartName,
  confidenceText,
  exerciseName,
  familyName,
  guideText,
  muscleName,
  nameMatches,
} from './names'

// 本物の訳のデータは names.data.test.ts で確かめる。ここでは英語に少しだけ入れた表と、空の中国語の表に差し替えて、
// 訳があるとき・無いときの引き当ての仕組みを確かめる
vi.mock('./data/names.en', () => ({
  NAMES: {
    exercise: { ハンマーカール: 'Hammer Curl' },
    family: { スクワット: 'Squat' },
    bodyPart: { 胸: 'Chest' },
    muscle: { brachialis: 'Brachialis', biceps: 'Biceps' },
  },
}))
vi.mock('./data/names.zh', () => ({ NAMES: { exercise: {}, family: {}, bodyPart: {}, muscle: {} } }))
vi.mock('./data/guides.zh', () => ({ GUIDES: {} }))
vi.mock('./data/guides.en', () => ({
  GUIDES: {
    スクワット: { steps: ['Step 1', 'Step 2', 'Step 3'] },
    ローバースクワット: { difference: 'Bar sits lower on the back.' },
  },
}))

describe('名前の引き当て', () => {
  it('訳があれば訳を、なければ日本語を返す', () => {
    expect(exerciseName('ハンマーカール', 'en')).toBe('Hammer Curl')
    expect(exerciseName('ベンチプレス', 'en')).toBe('ベンチプレス')
    expect(exerciseName('ハンマーカール', 'zh')).toBe('ハンマーカール')
    expect(familyName('スクワット', 'en')).toBe('Squat')
    expect(familyName('カール', 'en')).toBe('カール')
    expect(bodyPartName('胸', 'en')).toBe('Chest')
    expect(bodyPartName('その他', 'en')).toBe('その他')
    expect(muscleName('brachialis', 'en')).toBe('Brachialis')
    expect(muscleName('brachioradialis', 'en')).toBe('腕橈骨筋')
    expect(muscleName('lats', 'zh')).toBe('広背筋')
  })

  it('日本語では表を見ずにいままでの名前を返す', () => {
    expect(exerciseName('ハンマーカール', 'ja')).toBe('ハンマーカール')
    expect(muscleName('biceps', 'ja')).toBe('上腕二頭筋')
    expect(muscleName('bicepsLong', 'ja')).toBe('上腕二頭筋（長頭）')
  })

  it('自分で入力した名前は、そのまま返す', () => {
    expect(exerciseName('my curl', 'en')).toBe('my curl')
    expect(exerciseName('constructor', 'en')).toBe('constructor')
  })

  it('検索は日本語の名前と訳の両方に当たる', () => {
    expect(nameMatches('ハンマーカール', 'Hammer Curl', 'hammer')).toBe(true)
    expect(nameMatches('ハンマーカール', 'Hammer Curl', 'カール')).toBe(true)
    expect(nameMatches('ハンマーカール', 'Hammer Curl', 'squat')).toBe(false)
    expect(nameMatches('ハンマーカール', 'ハンマーカール', '')).toBe(true)
  })
})

describe('解説の引き当て', () => {
  it('訳のある項目だけ訳し、ほかは日本語のまま', () => {
    const ja = EXERCISE_GUIDES.get('スクワット')!
    const en = guideText('スクワット', 'en')!
    expect(en.steps).toEqual(['Step 1', 'Step 2', 'Step 3'])
    expect(en.tips).toBe(ja.tips)
    expect(en.difference).toBeUndefined()
  })

  it('バリエーションは、もとの種目の訳を借り、違いだけ自分の訳を使う', () => {
    const en = guideText('ローバースクワット', 'en')!
    expect(en.steps).toEqual(['Step 1', 'Step 2', 'Step 3'])
    expect(en.difference).toBe('Bar sits lower on the back.')
    const zh = guideText('ローバースクワット', 'zh')!
    expect(zh.difference).toBe(EXERCISE_GUIDES.get('ローバースクワット')!.variantOf!.difference)
  })

  it('日本語はいままでの解説そのまま。解説の無い名前は null', () => {
    const ja = EXERCISE_GUIDES.get('ベンチプレス')!
    expect(guideText('ベンチプレス', 'ja')).toEqual({ steps: ja.steps, tips: ja.tips })
    expect(guideText('なぞの体操', 'en')).toBeNull()
  })
})

describe('根拠の強さ', () => {
  it('日本語の注記がある書き方はすべて訳があり、ほかはそのまま', () => {
    for (const research of EXERCISE_RESEARCH.values()) {
      expect(confidenceText(research, 'ja')).toBe(research.confidenceText ?? research.confidence)
      for (const lang of ['en', 'zh'] as const) {
        expect(confidenceText(research, lang), research.source).not.toMatch(/[ぁ-んァ-ン]/)
      }
    }
    const plain = [...EXERCISE_RESEARCH.values()].find((r) => !r.confidenceText)!
    expect(confidenceText(plain, 'en')).toBe(plain.confidence)
  })
})
