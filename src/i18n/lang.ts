// 表示する言語。選んだ言語は端末の localStorage に保存する（ログイン前の画面でも使うので Dexie には置かない。同期もしない）。
// 選んでいなければ、ブラウザの言語（navigator.languages）から決める。

export type Lang = 'ja' | 'en' | 'zh'

export interface LangOption {
  value: Lang
  /** 選ぶ画面に出す名前（その言語自身の表記） */
  label: string
  /** <html lang> と Intl に渡す言語タグ */
  tag: string
}

export const LANGS: LangOption[] = [
  { value: 'ja', label: '日本語', tag: 'ja' },
  { value: 'en', label: 'English', tag: 'en' },
  { value: 'zh', label: '简体中文', tag: 'zh-Hans' },
]

export const LANG_STORAGE_KEY = 'anytimer:lang'

export const isLang = (value: unknown): value is Lang => LANGS.some((l) => l.value === value)

/** <html lang> と Intl に渡す言語タグ */
export function langTag(lang: Lang): string {
  return LANGS.find((l) => l.value === lang)!.tag
}

/**
 * ブラウザの言語の並び（優先順）から、最初に当てはまる言語を選ぶ。
 * 中国語はどの地域・字体（zh-TW、zh-Hant など）でも簡体字にする。どれにも当たらなければ英語。
 */
export function detectLang(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const primary = tag.trim().toLowerCase().split(/[-_]/)[0]
    if (isLang(primary)) return primary
  }
  return 'en'
}

/** 保存してある言語。なければ（または読めなければ）null */
export function readStoredLang(): Lang | null {
  try {
    const value = localStorage.getItem(LANG_STORAGE_KEY)
    return isLang(value) ? value : null
  } catch {
    return null
  }
}

export function storeLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang)
  } catch {
    // 保存できない環境（プライベートブラウズなど）では、開いている間だけ切り替える
  }
}

/** 起動時の言語: 保存してあればそれ、なければブラウザの言語から */
export function initialLang(): Lang {
  const stored = readStoredLang()
  if (stored) return stored
  if (typeof navigator === 'undefined') return 'en'
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language ?? '']
  return detectLang(languages)
}
