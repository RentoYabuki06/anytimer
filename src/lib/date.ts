// 日付は 'YYYY-MM-DD' の文字列で扱う（端末の現地日付）。
// 計算は UTC の Date に載せて行い、夏時間などの影響を受けないようにする。

import { langTag, type Lang } from '../i18n/lang'

export type Ymd = string

const DAY_MS = 86_400_000

function toUtc(ymd: Ymd): number {
  const [y, m, d] = ymd.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function fromUtc(ms: number): Ymd {
  return new Date(ms).toISOString().slice(0, 10)
}

/** 端末の現地日付 */
export function today(now: Date = new Date()): Ymd {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(ymd: Ymd, days: number): Ymd {
  return fromUtc(toUtc(ymd) + days * DAY_MS)
}

export function diffDays(a: Ymd, b: Ymd): number {
  return Math.round((toUtc(a) - toUtc(b)) / DAY_MS)
}

/** 0 = 日曜 … 6 = 土曜 */
export function weekday(ymd: Ymd): number {
  return new Date(toUtc(ymd)).getUTCDay()
}

/** その日を含む週の月曜日 */
export function weekStart(ymd: Ymd): Ymd {
  return addDays(ymd, -((weekday(ymd) + 6) % 7))
}

export function monthStart(ymd: Ymd): Ymd {
  return `${ymd.slice(0, 7)}-01`
}

/** 月の初日（'YYYY-MM-01'）を n か月ずらす */
export function addMonths(firstOfMonth: Ymd, n: number): Ymd {
  const [y, m] = firstOfMonth.split('-').map(Number)
  return fromUtc(Date.UTC(y, m - 1 + n, 1))
}

// ---------------------------------------------------------------------------
// 画面に出す書式。言語ごとに Intl で作る（日本語は従来の見た目のまま）
// ---------------------------------------------------------------------------

const formatters = new Map<string, Intl.DateTimeFormat>()

/** Ymd は UTC の 0 時として Date に載せるので、書式も UTC で作る */
function formatter(lang: Lang, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${lang} ${JSON.stringify(options)}`
  let f = formatters.get(key)
  if (!f) formatters.set(key, (f = new Intl.DateTimeFormat(langTag(lang), { ...options, timeZone: 'UTC' })))
  return f
}

const asDate = (ymd: Ymd) => new Date(toUtc(ymd))

/** 例: 2026年12月 / December 2026 / 2026年12月 */
export function formatMonth(ymd: Ymd, lang: Lang): string {
  return formatter(lang, { year: 'numeric', month: 'long' }).format(asDate(ymd))
}

/** 曜日の短い名前。例: 水 / Wed / 周三 */
export function weekdayName(ymd: Ymd, lang: Lang): string {
  return formatter(lang, { weekday: 'short' }).format(asDate(ymd))
}

/** 例: 12/2（水） / Wed, Dec 2 / 12月2日周三 */
export function formatDay(ymd: Ymd, lang: Lang): string {
  if (lang === 'ja') return `${formatShort(ymd, lang)}（${weekdayName(ymd, lang)}）`
  if (lang === 'en') return formatter(lang, { weekday: 'short', month: 'short', day: 'numeric' }).format(asDate(ymd))
  return formatter(lang, { month: 'long', day: 'numeric', weekday: 'short' }).format(asDate(ymd))
}

/** 例: 12/2 / Dec 2 / 12/2 */
export function formatShort(ymd: Ymd, lang: Lang): string {
  return formatter(lang, lang === 'en' ? { month: 'short', day: 'numeric' } : { month: 'numeric', day: 'numeric' }).format(
    asDate(ymd),
  )
}

/** 年を含む日付。例: 2026/12/02 / Dec 2, 2026 / 2026/12/02 */
export function formatFull(ymd: Ymd, lang: Lang): string {
  return formatter(lang, lang === 'en' ? { dateStyle: 'medium' } : { year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    asDate(ymd),
  )
}

/** 月曜始まりの曜日の見出し。例: 月 火 … 日 / Mon Tue … Sun / 周一 … 周日 */
export function weekdayLabels(lang: Lang): string[] {
  // 2024-01-01 は月曜日
  return Array.from({ length: 7 }, (_, i) => weekdayName(addDays('2024-01-01', i), lang))
}

/** 時刻（端末の時刻帯）。例: 9:45:27 / 9:45:27 AM / 09:45:27 */
export function formatTime(ms: number, lang: Lang): string {
  return new Date(ms).toLocaleTimeString(langTag(lang))
}
