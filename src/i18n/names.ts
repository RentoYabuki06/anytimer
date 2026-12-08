// 種目名・ファミリー名・部位名・筋肉名・解説を、いまの言語で引く。
// DB・プリセット・辞書の名前は日本語のまま持ち（同期する共有データなので）、画面に出すときにここで訳す。
// 訳が無いもの（自分で追加した種目や、まだ訳していない名前）は日本語のまま返す。
// 訳のデータは data/names.<lang>.ts と data/guides.<lang>.ts（形は data/types.ts）。

import { EXERCISE_GUIDES } from '../lib/exerciseGuides'
import { confidenceLabel, type ExerciseResearch } from '../lib/muscleShares'
import { muscleName as jaMuscleName, type AnyMuscleId } from '../lib/muscleTaxonomy'
import { GUIDES as GUIDES_EN } from './data/guides.en'
import { GUIDES as GUIDES_ZH } from './data/guides.zh'
import { NAMES as NAMES_EN } from './data/names.en'
import { NAMES as NAMES_ZH } from './data/names.zh'
import type { GuideText, NameTable } from './data/types'
import type { Lang } from './lang'

type Translated = Exclude<Lang, 'ja'>

const NAMES: Record<Translated, NameTable> = { en: NAMES_EN, zh: NAMES_ZH }
const GUIDES: Record<Translated, Record<string, GuideText>> = { en: GUIDES_EN, zh: GUIDES_ZH }

/** 表の key の値。'constructor' などの鍵で Object の中身を拾わないように、自分の鍵だけを見る */
function own<V>(table: Record<string, V>, key: string): V | undefined {
  return Object.hasOwn(table, key) ? table[key] : undefined
}

function lookup(kind: keyof NameTable, key: string, lang: Lang): string | undefined {
  if (lang === 'ja') return undefined
  return own(NAMES[lang][kind], key) || undefined
}

/** 種目名。name は DB に入っている名前（プリセットなら日本語の正式な名前） */
export function exerciseName(name: string, lang: Lang): string {
  return lookup('exercise', name, lang) ?? name
}

/** ファミリー名（src/lib/exerciseFamilies.ts の name） */
export function familyName(name: string, lang: Lang): string {
  return lookup('family', name, lang) ?? name
}

/** 部位名（'胸'、'背中'、'その他' など） */
export function bodyPartName(name: string, lang: Lang): string {
  return lookup('bodyPart', name, lang) ?? name
}

/** 筋肉名。id は部位の id でも細かい筋肉の id でもよい */
export function muscleName(id: AnyMuscleId, lang: Lang): string {
  return lookup('muscle', id, lang) ?? jaMuscleName(id)
}

/**
 * 検索の語が名前に当たるか。日本語の名前と、いまの言語の名前の両方で探す。
 * 日本語は従来どおりそのまま含むかで、訳は大文字小文字を区別せずに比べる。
 */
export function nameMatches(name: string, translated: string, query: string): boolean {
  if (name.includes(query)) return true
  return translated !== name && translated.toLocaleLowerCase().includes(query.toLocaleLowerCase())
}

export interface LocalizedGuide {
  steps: string[]
  tips: string[]
  /** バリエーションのとき: もとの種目との違い */
  difference?: string
}

/**
 * 種目の解説の文（key は EXERCISE_GUIDES の鍵 = 辞書の種目名）。解説が無ければ null。
 * バリエーションは手順とコツをもとの種目から借りるので、訳ももとの種目のものを使う。
 */
export function guideText(key: string, lang: Lang): LocalizedGuide | null {
  const guide = EXERCISE_GUIDES.get(key)
  if (!guide) return null
  const own_ = lang === 'ja' ? undefined : own(GUIDES[lang], key)
  const base = lang === 'ja' || !guide.variantOf ? undefined : own(GUIDES[lang], guide.variantOf.name)
  return {
    steps: own_?.steps ?? base?.steps ?? guide.steps,
    tips: own_?.tips ?? base?.tips ?? guide.tips,
    ...(guide.variantOf ? { difference: own_?.difference ?? guide.variantOf.difference } : {}),
  }
}

/** 研究メモの信頼度の書き方のうち、日本語の注記があるもの */
const CONFIDENCE_TEXTS: Record<string, Record<Translated, string>> = {
  'A（全体の傾向）/ B（数値）': { en: 'A (overall trend) / B (numbers)', zh: 'A（总体趋势）/ B（数值）' },
  'A（全体の傾向）/ C（頭ごとの分け方）': {
    en: 'A (overall trend) / C (split between heads)',
    zh: 'A（总体趋势）/ C（各头之间的分配）',
  },
  'B（オーバーヘッドで長頭が大きいことは A）': {
    en: 'B (A for the long head working harder overhead)',
    zh: 'B（过头位时长头参与更多这一点为 A）',
  },
  'B（大臀筋が主であることは A）': { en: 'B (A for gluteus maximus being the prime mover)', zh: 'B（臀大肌为主这一点为 A）' },
  'B（棘上筋は C）': { en: 'B (C for supraspinatus)', zh: 'B（冈上肌为 C）' },
}

/** 根拠の強さを画面に出す文（例: 'B/C'） */
export function confidenceText(research: ExerciseResearch, lang: Lang): string {
  const text = confidenceLabel(research)
  if (lang === 'ja') return text
  return own(CONFIDENCE_TEXTS, text)?.[lang] ?? text
}
