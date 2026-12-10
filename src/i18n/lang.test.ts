import { describe, expect, it } from 'vitest'
import { detectLang, langTag } from './lang'

describe('言語の決め方', () => {
  it('ブラウザの言語の並びから、最初に当てはまる言語を選ぶ', () => {
    expect(detectLang(['ja-JP', 'en-US'])).toBe('ja')
    expect(detectLang(['en-GB', 'ja'])).toBe('en')
    expect(detectLang(['fr-FR', 'ja', 'en'])).toBe('ja')
    expect(detectLang(['de', 'EN-us'])).toBe('en')
  })

  it('中国語はどの地域・字体でも簡体字にする', () => {
    for (const tag of ['zh', 'zh-CN', 'zh-Hans', 'zh-TW', 'zh-Hant-HK', 'zh_SG']) expect(detectLang([tag])).toBe('zh')
  })

  it('どれにも当たらなければ英語', () => {
    expect(detectLang(['fr-FR', 'ko'])).toBe('en')
    expect(detectLang([])).toBe('en')
    expect(detectLang([''])).toBe('en')
  })

  it('<html lang> の値', () => {
    expect(langTag('ja')).toBe('ja')
    expect(langTag('en')).toBe('en')
    expect(langTag('zh')).toBe('zh-Hans')
  })
})
