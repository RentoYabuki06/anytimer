import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { LangContext, type LangCtx } from './context'
import { initialLang, langTag, storeLang, type Lang } from './lang'

/** 表示する言語を配る。ログイン画面でも使うので AppProvider の外側に置く */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  const setLang = useCallback((next: Lang) => {
    storeLang(next)
    setLangState(next)
  }, [])

  // <html lang> を合わせる（読み上げ、フォントの選択、ブラウザの翻訳の提案に効く）
  useLayoutEffect(() => {
    document.documentElement.lang = langTag(lang)
  }, [lang])

  const value = useMemo<LangCtx>(() => ({ lang, setLang }), [lang, setLang])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}
