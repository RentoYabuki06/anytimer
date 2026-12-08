import { describe, expect, it } from 'vitest'
import { en } from './messages/en'
import { ja } from './messages/ja'
import { zh } from './messages/zh'
import { placeholders, translate, translator } from './translate'

describe('文言の一覧', () => {
  const keys = Object.keys(ja).sort()

  it.each([
    ['en', en],
    ['zh', zh],
  ] as const)('%s は日本語と同じ鍵をすべて持ち、ほかの鍵を持たない', (_, catalog) => {
    expect(Object.keys(catalog).sort()).toEqual(keys)
  })

  it.each([
    ['en', en],
    ['zh', zh],
  ] as const)('%s は鍵ごとに日本語と同じ {差し込み} を使う', (_, catalog) => {
    const differ = keys.filter(
      (k) => placeholders(catalog[k as keyof typeof ja]).join() !== placeholders(ja[k as keyof typeof ja]).join(),
    )
    expect(differ).toEqual([])
  })

  it('空の文言がない', () => {
    for (const catalog of [ja, en, zh]) {
      for (const [key, message] of Object.entries(catalog)) {
        const texts = typeof message === 'string' ? [message] : [message.one, message.other]
        for (const text of texts) expect(text.trim().length, key).toBeGreaterThan(0)
      }
    }
  })
})

describe('t', () => {
  it('{name} に値を差し込む', () => {
    expect(translate('ja', 'login.error', { message: 'x' })).toBe('ログインを始められませんでした: x')
    expect(translate('en', 'picker.addNew', { name: 'Foo' })).toBe('Add “Foo” as a new exercise')
  })

  it('英語は n で単数・複数を選ぶ。日本語と中国語は形が 1 つ', () => {
    expect(translate('en', 'map.sets', { n: 1 })).toBe('1 set')
    expect(translate('en', 'map.sets', { n: 2 })).toBe('2 sets')
    expect(translate('en', 'map.sets', { n: '1.5' })).toBe('1.5 sets')
    expect(translate('en', 'map.sets', { n: 0 })).toBe('0 sets')
    expect(translate('ja', 'map.sets', { n: 1 })).toBe('1 セット')
    expect(translate('zh', 'map.sets', { n: 2 })).toBe('2 组')
  })

  it('同じ言語なら同じ関数を返し、言語を持つ', () => {
    expect(translator('en')).toBe(translator('en'))
    expect(translator('zh').lang).toBe('zh')
    expect(translator('ja')('tab.home')).toBe('ホーム')
  })
})
