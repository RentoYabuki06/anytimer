// 日付は 'YYYY-MM-DD' の文字列で扱う（端末の現地日付）。
// 計算は UTC の Date に載せて行い、夏時間などの影響を受けないようにする。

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

/** 例: 2026年12月 */
export function formatMonth(ymd: Ymd): string {
  const [y, m] = ymd.split('-').map(Number)
  return `${y}年${m}月`
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

/** 例: 12/2（水） */
export function formatDay(ymd: Ymd): string {
  const [, m, d] = ymd.split('-').map(Number)
  return `${m}/${d}（${WEEKDAYS[weekday(ymd)]}）`
}

/** 例: 12/2 */
export function formatShort(ymd: Ymd): string {
  const [, m, d] = ymd.split('-').map(Number)
  return `${m}/${d}`
}

export function weekdayName(ymd: Ymd): string {
  return WEEKDAYS[weekday(ymd)]
}
