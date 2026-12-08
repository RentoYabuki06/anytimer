// 文言の取り出し。t('settings.language') のように鍵で引き、{name} の形の差し込みと、英語などの複数形を扱う。

import { createElement, Fragment, type ReactNode } from 'react'
import { langTag, type Lang } from './lang'
import { en } from './messages/en'
import { ja, type Catalog, type Message, type MessageKey } from './messages/ja'
import { zh } from './messages/zh'

export type { MessageKey } from './messages/ja'

const CATALOGS: Record<Lang, Catalog> = { ja, en, zh }

export type Params = Record<string, string | number>

export interface T {
  /** 鍵の文言に params を差し込む。複数形のある文言は、params.n の数で形を選ぶ */
  (key: MessageKey, params?: Params): string
  /** いまの言語（名前の引き当てや日付の書式に渡す） */
  lang: Lang
  /** 差し込むものに React の要素（<span> など）を使える版 */
  rich: (key: MessageKey, params: Record<string, ReactNode>) => ReactNode
}

const pluralRules = new Map<Lang, Intl.PluralRules>()

/** 複数形のある文言から、n に合う形を選ぶ */
function pick(lang: Lang, message: Message, n: unknown): string {
  if (typeof message === 'string') return message
  let rules = pluralRules.get(lang)
  if (!rules) pluralRules.set(lang, (rules = new Intl.PluralRules(langTag(lang))))
  return rules.select(Number(n ?? 0)) === 'one' ? message.one : message.other
}

const PLACEHOLDER = /\{(\w+)\}/g

/** 文言の中の {name} の名前（テストで、言語ごとに同じものを使っているかを確かめる） */
export function placeholders(message: Message): string[] {
  const texts = typeof message === 'string' ? [message] : [message.one, message.other]
  return [...new Set(texts.flatMap((s) => [...s.matchAll(PLACEHOLDER)].map((m) => m[1])))].sort()
}

export function translate(lang: Lang, key: MessageKey, params?: Params): string {
  const text = pick(lang, CATALOGS[lang][key] ?? ja[key], params?.n)
  if (!params) return text
  return text.replace(PLACEHOLDER, (all, name: string) => (name in params ? String(params[name]) : all))
}

function translateRich(lang: Lang, key: MessageKey, params: Record<string, ReactNode>): ReactNode {
  const text = pick(lang, CATALOGS[lang][key] ?? ja[key], params.n)
  // split に捕獲グループを渡すと、奇数番目に {name} の名前が入る
  const parts = text.split(/\{(\w+)\}/).map((part, i) => (i % 2 === 1 ? (part in params ? params[part] : `{${part}}`) : part))
  return createElement(Fragment, null, ...parts)
}

const translators = new Map<Lang, T>()

/** 言語ごとの t。同じ言語なら同じ関数を返す（useMemo などの依存に使える） */
export function translator(lang: Lang): T {
  let t = translators.get(lang)
  if (!t) {
    t = Object.assign((key: MessageKey, params?: Params) => translate(lang, key, params), {
      lang,
      rich: (key: MessageKey, params: Record<string, ReactNode>) => translateRich(lang, key, params),
    })
    translators.set(lang, t)
  }
  return t
}
