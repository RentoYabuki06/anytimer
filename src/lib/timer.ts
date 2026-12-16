// 種目ごとのタイマーの計算。残り時間は「終わる時刻」から求める。
// 数え下げていく方式だと、画面を消している間に処理が止まったぶんだけ遅れるため。

/** タイマーの長さの初期値（2 分） */
export const DEFAULT_TIMER_MS = 2 * 60_000
/** − と ＋ で変える幅 */
export const TIMER_STEP_MS = 30_000

export interface ExerciseTimer {
  exerciseId: string
  /** 終わる時刻（エポックミリ秒） */
  endsAt: number
}

export function startedTimer(exerciseId: string, now: number): ExerciseTimer {
  return { exerciseId, endsAt: now + DEFAULT_TIMER_MS }
}

/** 残り時間（ミリ秒）。終わっていれば 0 */
export function remainingMs(timer: ExerciseTimer, now: number): number {
  return Math.max(0, timer.endsAt - now)
}

/** 残り時間を増減する。終わったあとに増やすと、いまから数え直す */
export function adjustedTimer(timer: ExerciseTimer, deltaMs: number, now: number): ExerciseTimer {
  return { ...timer, endsAt: now + Math.max(0, remainingMs(timer, now) + deltaMs) }
}

/** 「2:00」の形。端数は切り上げ、0:00 と出るのを終わったときだけにする */
export function formatTimer(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** 保存してあった文字列を読む。壊れているか、もう終わっていれば null */
export function parseTimer(raw: string | null, now: number): ExerciseTimer | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<ExerciseTimer> | null
    if (typeof value?.exerciseId !== 'string' || typeof value.endsAt !== 'number') return null
    return value.endsAt > now ? { exerciseId: value.exerciseId, endsAt: value.endsAt } : null
  } catch {
    return null
  }
}
