import { describe, expect, it } from 'vitest'
import { addDays, weekStart, weekday } from './date'
import {
  bestE1rmByDay,
  countDaysInRange,
  e1rm,
  formatGrowth,
  growthRate,
  sumInRange,
  volumeByDay,
  weeklyStreak,
} from './metrics'

describe('date', () => {
  it('週の始まりは月曜', () => {
    expect(weekday('2026-12-02')).toBe(3) // 水曜
    expect(weekStart('2026-12-02')).toBe('2026-11-30')
    expect(weekStart('2026-11-30')).toBe('2026-11-30')
    expect(weekStart('2026-12-06')).toBe('2026-11-30') // 日曜は前の月曜の週
  })
  it('月と年をまたいで足し引きできる', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('e1rm', () => {
  it('Epley 式', () => {
    expect(e1rm(100, 10)).toBeCloseTo(133.33, 2)
    expect(e1rm(100, 1)).toBe(100)
  })
  it('13 回以上と自重は対象外', () => {
    expect(e1rm(60, 13)).toBeNull()
    expect(e1rm(0, 10)).toBeNull()
  })
})

const set = (exerciseId: string, performedOn: string, weightKg: number, reps: number) => ({
  exerciseId,
  performedOn,
  weightKg,
  reps,
})

describe('日別集計', () => {
  const sets = [
    set('bench', '2026-12-01', 60, 10),
    set('bench', '2026-12-01', 70, 5),
    set('squat', '2026-12-01', 100, 5),
    set('bench', '2026-11-20', 60, 8),
  ]
  it('日ごとの最高推定 1RM を日付順で返す', () => {
    const r = bestE1rmByDay(sets, 'bench')
    expect(r.map((p) => p.date)).toEqual(['2026-11-20', '2026-12-01'])
    expect(r[1].value).toBeCloseTo(70 * (1 + 5 / 30), 5) // 81.67 > 80
  })
  it('日ごとの総挙上量', () => {
    expect(volumeByDay(sets)).toEqual([
      { date: '2026-11-20', value: 480 },
      { date: '2026-12-01', value: 600 + 350 + 500 },
    ])
  })
})

describe('growthRate', () => {
  const today = '2026-12-02'
  it('直近 30 日と、その前の 30 日の最高値を比べる', () => {
    const points = [
      { date: '2026-10-20', value: 100 }, // 前の期間
      { date: '2026-11-02', value: 90 }, // 前の期間の最終日（今日の 30 日前）
      { date: '2026-11-03', value: 105 }, // 直近の初日（今日の 29 日前）
      { date: '2026-12-01', value: 110 },
    ]
    expect(growthRate(points, today)).toBeCloseTo(0.1, 5)
  })
  it('片方の期間に記録がなければ null', () => {
    expect(growthRate([{ date: '2026-12-01', value: 110 }], today)).toBeNull()
    expect(growthRate([{ date: '2026-10-20', value: 110 }], today)).toBeNull()
  })
  it('60 日より前の記録は無視する', () => {
    const points = [
      { date: '2026-10-03', value: 500 }, // 61 日前
      { date: '2026-12-01', value: 110 },
    ]
    expect(growthRate(points, today)).toBeNull()
  })
})

describe('期間の集計', () => {
  it('両端を含む', () => {
    const pts = [
      { date: '2026-11-29', value: 1 },
      { date: '2026-11-30', value: 2 },
      { date: '2026-12-02', value: 4 },
    ]
    expect(sumInRange(pts, '2026-11-30', '2026-12-02')).toBe(6)
    expect(countDaysInRange(['2026-11-30', '2026-11-30', '2026-12-02'], '2026-11-30', '2026-12-02')).toBe(2)
  })
})

describe('weeklyStreak', () => {
  const today = '2026-12-02' // 水曜。今週は 11/30〜
  const week = (monday: string, n: number) => Array.from({ length: n }, (_, i) => addDays(monday, i))

  it('今週が未達成でも、先週までの連続は途切れない', () => {
    const dates = [...week('2026-11-23', 3), ...week('2026-11-16', 3), '2026-11-30']
    expect(weeklyStreak(dates, 3, today)).toBe(2)
  })
  it('今週が達成済みなら数に入れる', () => {
    const dates = [...week('2026-11-30', 3), ...week('2026-11-23', 3)]
    expect(weeklyStreak(dates, 3, today)).toBe(2)
  })
  it('未達成の週で途切れる', () => {
    const dates = [...week('2026-11-23', 3), ...week('2026-11-16', 2), ...week('2026-11-09', 3)]
    expect(weeklyStreak(dates, 3, today)).toBe(1)
  })
  it('先週が未達成なら 0', () => {
    expect(weeklyStreak(week('2026-11-16', 3), 3, today)).toBe(0)
  })
  it('同じ日の重複は 1 日と数える', () => {
    expect(weeklyStreak(['2026-11-23', '2026-11-23', '2026-11-23'], 3, today)).toBe(0)
  })
})

describe('formatGrowth', () => {
  it('符号つきの百分率', () => {
    expect(formatGrowth(0.0523)).toBe('+5.2%')
    expect(formatGrowth(-0.1)).toBe('−10.0%')
    expect(formatGrowth(null)).toBe('—')
  })
})
