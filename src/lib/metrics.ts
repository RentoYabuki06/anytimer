import type { MessageKey } from '../i18n/translate'
import { addDays, diffDays, weekStart, type Ymd } from './date'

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

/** RM 表に出す回数 */
export const RM_TABLE_REPS = [1, 2, 3, 4, 5, 6, 8, 10, 12]
/** RM 表のもとにする記録の期間（日）。古い自己ベストから、いまは挙がらない重量を出さないため */
export const RM_WINDOW_DAYS = 90

/** 推定 1RM から、その回数をぎりぎり挙げられる重量（reps RM）を出す。e1rm の逆算 */
export function weightForReps(oneRm: number, reps: number): number {
  return reps === 1 ? oneRm : oneRm / (1 + reps / 30)
}

/**
 * RM 表のもとにするセット: 直近 90 日で推定 1RM がいちばん高いもの。
 * その期間になければ全期間から選ぶ。推定できるセットがなければ null。
 */
export function rmBasis<S extends SetLike>(sets: Iterable<S>, exerciseId: string, todayYmd: Ymd): { set: S; oneRm: number } | null {
  const from = addDays(todayYmd, -(RM_WINDOW_DAYS - 1))
  let recent: { set: S; oneRm: number } | null = null
  let ever: { set: S; oneRm: number } | null = null
  for (const set of sets) {
    if (set.exerciseId !== exerciseId) continue
    const oneRm = e1rm(set.weightKg, set.reps)
    if (oneRm === null) continue
    if (!ever || oneRm > ever.oneRm) ever = { set, oneRm }
    if (set.performedOn >= from && (!recent || oneRm > recent.oneRm)) recent = { set, oneRm }
  }
  return recent ?? ever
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

/** 例: 12345.6 → "12,346"。日本語・英語・簡体字中国語は桁区切りも小数点も同じなので、言語によらず同じ書式にする */
export function formatKg(value: number, digits = 0): string {
  return value.toLocaleString('ja-JP', { maximumFractionDigits: digits, minimumFractionDigits: 0 })
}

// ---------------------------------------------------------------------------
// 種目ごとの推移（種目の詳細画面）
// ---------------------------------------------------------------------------

export type ExerciseMetric = 'maxWeight' | 'e1rm' | 'bestSetVolume' | 'volume' | 'maxReps'

/** label は画面の文言の鍵。unit が reps の指標は回数として出す */
export const EXERCISE_METRICS: { id: ExerciseMetric; label: MessageKey; unit: 'kg' | 'reps'; digits: number }[] = [
  { id: 'maxWeight', label: 'metric.maxWeight', unit: 'kg', digits: 2 },
  { id: 'e1rm', label: 'metric.e1rm', unit: 'kg', digits: 1 },
  { id: 'bestSetVolume', label: 'metric.bestSetVolume', unit: 'kg', digits: 0 },
  { id: 'volume', label: 'metric.volume', unit: 'kg', digits: 0 },
  { id: 'maxReps', label: 'metric.maxReps', unit: 'reps', digits: 0 },
]

/**
 * 種目の、日ごとの値（日付の昇順）。
 * 最重量・推定 1RM・ベストセット（1 セットの重量 × 回数）・最高回数はその日の最大、総ボリュームは合計。
 * 値が出ない日（推定 1RM で 13 回以上だけの日、重量の指標で自重だけの日）は含めない。
 */
export function exerciseSeries(sets: Iterable<SetLike>, exerciseId: string, metric: ExerciseMetric): DayValue[] {
  const byDay = new Map<Ymd, number>()
  for (const s of sets) {
    if (s.exerciseId !== exerciseId) continue
    const value =
      metric === 'maxWeight'
        ? s.weightKg
        : metric === 'e1rm'
          ? (e1rm(s.weightKg, s.reps) ?? 0)
          : metric === 'maxReps'
            ? s.reps
            : s.weightKg * s.reps
    if (value <= 0) continue
    const current = byDay.get(s.performedOn) ?? 0
    byDay.set(s.performedOn, metric === 'volume' ? current + value : Math.max(current, value))
  }
  return sortByDate(byDay)
}

/** 最大値を最初に出した日。記録がなければ null */
export function bestPoint(points: Iterable<DayValue>): DayValue | null {
  let best: DayValue | null = null
  for (const p of points) if (!best || p.value > best.value) best = p
  return best
}

/** それまでの最大値を上回った日（最初の日は含めない） */
export function recordDates(points: Iterable<DayValue>): Set<Ymd> {
  const dates = new Set<Ymd>()
  let best: number | null = null
  for (const p of points) {
    if (best !== null && p.value > best) dates.add(p.date)
    if (best === null || p.value > best) best = p.value
  }
  return dates
}

export interface TrendSummary {
  latest: DayValue
  /** 前回のトレーニングとの差。前回がなければ null */
  sincePrevious: number | null
  best: DayValue
  /** 直近 30 日の最高値 ÷ その前の 30 日の最高値 − 1 */
  growth: number | null
  /** 最小二乗法で求めた、直近 TREND_WINDOW_DAYS 日の 1 週間あたりの変化量。2 日ぶん以上の記録がなければ null */
  perWeek: number | null
}

/** 傾きを求める期間の長さ（日） */
export const TREND_WINDOW_DAYS = 90

/** 推移の要約。記録がなければ null */
export function summarizeTrend(points: DayValue[], todayYmd: Ymd): TrendSummary | null {
  if (points.length === 0) return null
  const latest = points[points.length - 1]
  const previous = points[points.length - 2]

  const from = addDays(todayYmd, -(TREND_WINDOW_DAYS - 1))
  const recent = points.filter((p) => p.date >= from && p.date <= todayYmd)
  let perWeek: number | null = null
  if (recent.length >= 2) {
    const xs = recent.map((p) => diffDays(p.date, from))
    const meanX = xs.reduce((a, b) => a + b, 0) / xs.length
    const meanY = recent.reduce((a, p) => a + p.value, 0) / recent.length
    let sxy = 0
    let sxx = 0
    recent.forEach((p, i) => {
      sxy += (xs[i] - meanX) * (p.value - meanY)
      sxx += (xs[i] - meanX) ** 2
    })
    if (sxx > 0) perWeek = (sxy / sxx) * 7
  }

  return {
    latest,
    sincePrevious: previous ? latest.value - previous.value : null,
    best: bestPoint(points)!,
    growth: growthRate(points, todayYmd),
    perWeek,
  }
}

/** 例: 2.5 → "+2.5"、-1 → "−1"、0 → "±0" */
export function formatDelta(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits))
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '±'
  return `${sign}${formatKg(Math.abs(rounded), digits)}`
}
