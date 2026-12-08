import { createContext, useContext } from 'react'
import type { Lang } from './lang'
import { translator, type T } from './translate'

export interface LangCtx {
  lang: Lang
  setLang: (lang: Lang) => void
}

export const LangContext = createContext<LangCtx | null>(null)

/** いまの言語と、切り替える関数 */
export function useLang(): LangCtx {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider')
  return ctx
}

/** いまの言語の t（t.lang で言語も取れる） */
export function useT(): T {
  return translator(useLang().lang)
}
