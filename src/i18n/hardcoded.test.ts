// 画面の部品に日本語の文言が直に書かれていないか（すべて src/i18n/messages/ に移してあるか）を確かめる。
// コメントは除き、文字列・テンプレート・JSX の文字に日本語（かな・漢字・和文の記号）があれば失敗にする。

import { describe, expect, it } from 'vitest'

/** 調べるファイルの中身（パス → ソース）。テストのファイルは除く */
const SOURCES = import.meta.glob<string>(
  ['../pages/**/*.{ts,tsx}', '../components/**/*.{ts,tsx}', '../app/**/*.{ts,tsx}', '../App.tsx', '!../**/*.test.{ts,tsx}'],
  { query: '?raw', import: 'default', eager: true },
)

/** かな、漢字、和文の句読点・括弧（、。「」（）：〜 など）。＋ や − のような記号は対象外 */
const JAPANESE = /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff08\uff09\uff1a\uff5e]/

/**
 * コメントを空白に置き換える（行番号は保つ）。文字列の中の // や /* はコメントとみなさない。
 * ' と " の文字列は行末で打ち切る（JSX の文字の中のアポストロフィで、後ろ全体を文字列と取り違えないように）。
 */
function stripComments(code: string): string {
  let out = ''
  let i = 0
  while (i < code.length) {
    const c = code[i]
    const next = code[i + 1]
    if (c === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') i++
    } else if (c === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2)
      const stop = end === -1 ? code.length : end + 2
      out += code.slice(i, stop).replace(/[^\n]/g, ' ')
      i = stop
    } else if (c === "'" || c === '"' || c === '`') {
      let j = i + 1
      while (j < code.length && code[j] !== c && !(c !== '`' && code[j] === '\n')) j += code[j] === '\\' ? 2 : 1
      out += code.slice(i, j + 1)
      i = j + 1
    } else {
      out += c
      i++
    }
  }
  return out
}

describe('画面の文言', () => {
  it('コメントの除き方: 文字列の中の // は残し、コメントの日本語は消す', () => {
    const code = "const a = 'https://x' // 日本語\n/* 説明 */ <p>{t('k')}</p>\n{/* メモ */}"
    expect(JAPANESE.test(stripComments(code))).toBe(false)
    expect(stripComments(code)).toContain("'https://x'")
    expect(JAPANESE.test(stripComments("<p>日本語</p>"))).toBe(true)
    expect(JAPANESE.test(stripComments("const s = 'はい' // ok"))).toBe(true)
  })

  it('pages・components・app・App.tsx に日本語の文言が直に書かれていない', () => {
    const files = Object.keys(SOURCES)
    expect(files).toContain('../App.tsx')
    expect(files.filter((f) => f.startsWith('../pages/')).length).toBeGreaterThan(3)
    expect(files.some((f) => f.endsWith('.test.ts'))).toBe(false)
    const found: string[] = []
    for (const [file, code] of Object.entries(SOURCES)) {
      stripComments(code)
        .split('\n')
        .forEach((line, i) => {
          if (JAPANESE.test(line)) found.push(`${file}:${i + 1}: ${line.trim()}`)
        })
    }
    expect(found).toEqual([])
  })
})
