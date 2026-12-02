import { addDays, weekStart, type Ymd } from './date'

/** 推定 1RM の計算に使う回数の上限。これより多い回数は誤差が大きいので対象外にする */
export const E1RM_MAX_REPS = 12
/** 伸び率を比べる期間の長さ（日） */
export const GROWTH_WINDOW_DAYS = 30

export interface SetLike {
  exerciseId: string
  performedOn: Ymd
  weightKg: number
  reps: number
}

export interface DayValue {
  date: Ymd
  value: number
}

/**
 * 推定 1RM（Epley 式）。1 回なら重量そのもの。
 * 13 回以上、または重量 0（自重）のセットは null。
 * supabase/migrations/0001_init.sql の group_daily_stats と同じ定義にしておくこと。
 */
export function e1rm(weightKg: number, reps: number): number | null {
  if (reps < 1 || reps > E1RM_MAX_REPS || weightKg <= 0) return null
  if (reps === 1) return weightKg
  return weightKg * (1 + reps / 30)
}

export function volumeOf(sets: Iterable<Pick<SetLike, 'weightKg' | 'reps'>>): number {
  let total = 0
  for (const s of sets) total += s.weightKg * s.reps
  return total
}

/** 種目の、日ごとの最高推定 1RM（日付の昇順） */
export function bestE1rmByDay(sets: Iterable<SetLike>, exerciseId: string): DayValue[] {
  const best = new Map<Ymd, number>()
  for (const s of sets) {
    if (s.exerciseId !== exerciseId) continue
    const e = e1rm(s.weightKg, s.reps)
    if (e === null) continue
    if (e > (best.get(s.performedOn) ?? 0)) best.set(s.performedOn, e)
  }
  return sortByDate(best)
}

/** 日ごとの総挙上量（日付の昇順） */
export function volumeByDay(sets: Iterable<SetLike>): DayValue[] {
  const sum = new Map<Ymd, number>()
  for (const s of sets) sum.set(s.performedOn, (sum.get(s.performedOn) ?? 0) + s.weightKg * s.reps)
  return sortByDate(sum)
}

function sortByDate(map: Map<Ymd, number>): DayValue[] {
  return [...map].map(([date, value]) => ({ date, value })).sort((a, b) => (a.date < b.date ? -1 : 1))
}

/**
 * 伸び率 = 直近 30 日の最高値 ÷ その前の 30 日の最高値 − 1。
 * どちらかの期間に記録がなければ null。
 */
export function growthRate(points: Iterable<DayValue>, todayYmd: Ymd): number | null {
  const recentFrom = addDays(todayYmd, -(GROWTH_WINDOW_DAYS - 1))
  const prevFrom = addDays(recentFrom, -GROWTH_WINDOW_DAYS)
  let recent = 0
  let prev = 0
  for (const p of points) {
    if (p.date > todayYmd || p.date < prevFrom) continue
    if (p.date >= recentFrom) recent = Math.max(recent, p.value)
    else prev = Math.max(prev, p.value)
  }
  if (recent <= 0 || prev <= 0) return null
  return recent / prev - 1
}

/** from〜to（両端を含む）の合計 */
export function sumInRange(points: Iterable<DayValue>, from: Ymd, to: Ymd): number {
  let total = 0
  for (const p of points) if (p.date >= from && p.date <= to) total += p.value
  return total
}

/** from〜to（両端を含む）でトレーニングした日数 */
export function countDaysInRange(dates: Iterable<Ymd>, from: Ymd, to: Ymd): number {
  const seen = new Set<Ymd>()
  for (const d of dates) if (d >= from && d <= to) seen.add(d)
  return seen.size
}

/**
 * 週の目標回数を連続で達成した週数（週は月曜始まり）。
 * 今週は、達成済みなら数に入れ、未達成でも途切れた扱いにはしない。
 */
export function weeklyStreak(dates: Iterable<Ymd>, weeklyGoal: number, todayYmd: Ymd): number {
  const daysPerWeek = new Map<Ymd, Set<Ymd>>()
  for (const d of dates) {
    if (d > todayYmd) continue
    const wk = weekStart(d)
    let set = daysPerWeek.get(wk)
    if (!set) daysPerWeek.set(wk, (set = new Set()))
    set.add(d)
  }
  const achieved = (wk: Ymd) => (daysPerWeek.get(wk)?.size ?? 0) >= weeklyGoal

  const thisWeek = weekStart(todayYmd)
  let streak = achieved(thisWeek) ? 1 : 0
  for (let wk = addDays(thisWeek, -7); achieved(wk); wk = addDays(wk, -7)) streak++
  return streak
}

/** 例: 0.052 → "+5.2%" */
export function formatGrowth(rate: number | null): string {
  if (rate === null) return '—'
  const pct = rate * 100
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '±'
  return `${sign}${Math.abs(pct).toFixed(1)}%`
}

/** 例: 12345.6 → "12,346" */
export function formatKg(value: number, digits = 0): string {
  return value.toLocaleString('ja-JP', { maximumFractionDigits: digits, minimumFractionDigits: 0 })
}
