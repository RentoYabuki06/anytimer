import { describe, expect, it } from 'vitest'
import { addDays, weekStart, weekday } from './date'
import {
  bestE1rmByDay,
  bestPoint,
  countDaysInRange,
  e1rm,
  exerciseSeries,
  formatDelta,
  formatGrowth,
  growthRate,
  recordDates,
  rmBasis,
  sumInRange,
  summarizeTrend,
  volumeByDay,
  weeklyStreak,
  weightForReps,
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

describe('RM 表', () => {
  it('e1rm の逆算になる', () => {
    expect(weightForReps(100, 1)).toBe(100)
    for (const reps of [1, 2, 5, 12]) expect(e1rm(weightForReps(100, reps), reps)).toBeCloseTo(100, 6)
  })

  it('直近 90 日でいちばん高い推定 1RM のセットをもとにする', () => {
    const sets = [
      set('a', '2026-01-10', 120, 5),
      set('a', '2026-12-01', 80, 10),
      set('a', '2026-12-10', 90, 5),
      set('b', '2026-12-10', 200, 5),
    ]
    expect(rmBasis(sets, 'a', '2026-12-17')?.set).toBe(sets[1])
    expect(rmBasis(sets, 'a', '2026-12-17')?.oneRm).toBeCloseTo(106.67, 2)
  })

  it('直近 90 日は今日を含めて数え、なければ全期間から選ぶ', () => {
    const sets = [set('a', '2026-09-18', 100, 5), set('a', '2026-09-19', 60, 5)]
    expect(rmBasis(sets, 'a', '2026-12-17')?.set).toBe(sets[1])
    expect(rmBasis(sets, 'a', '2026-12-18')?.set).toBe(sets[0])
  })

  it('自重か 13 回以上のセットだけなら出さない', () => {
    expect(rmBasis([set('a', '2026-12-10', 0, 10), set('a', '2026-12-10', 40, 15)], 'a', '2026-12-17')).toBeNull()
  })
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

describe('種目ごとの推移', () => {
  const set = (performedOn: string, weightKg: number, reps: number, exerciseId = 'a') => ({
    exerciseId,
    performedOn,
    weightKg,
    reps,
  })
  const sets = [
    set('2026-11-01', 60, 10),
    set('2026-11-01', 70, 5),
    set('2026-11-08', 72.5, 5),
    set('2026-11-08', 50, 20),
    set('2026-11-08', 100, 1, 'b'),
  ]

  it('指標ごとに、日ごとの値を出す', () => {
    expect(exerciseSeries(sets, 'a', 'maxWeight')).toEqual([
      { date: '2026-11-01', value: 70 },
      { date: '2026-11-08', value: 72.5 },
    ])
    expect(exerciseSeries(sets, 'a', 'bestSetVolume').map((p) => p.value)).toEqual([600, 1000])
    expect(exerciseSeries(sets, 'a', 'volume').map((p) => p.value)).toEqual([950, 1362.5])
    expect(exerciseSeries(sets, 'a', 'maxReps').map((p) => p.value)).toEqual([10, 20])
    expect(exerciseSeries(sets, 'a', 'e1rm')).toEqual(bestE1rmByDay(sets, 'a'))
  })

  it('自重だけの日は、重量の指標に含めない', () => {
    const bodyweight = [set('2026-11-01', 0, 12)]
    expect(exerciseSeries(bodyweight, 'a', 'maxWeight')).toEqual([])
    expect(exerciseSeries(bodyweight, 'a', 'volume')).toEqual([])
    expect(exerciseSeries(bodyweight, 'a', 'maxReps')).toEqual([{ date: '2026-11-01', value: 12 }])
  })

  it('自己ベストは、最大値を最初に出した日', () => {
    const points = [
      { date: '2026-11-01', value: 70 },
      { date: '2026-11-08', value: 75 },
      { date: '2026-11-15', value: 75 },
    ]
    expect(bestPoint(points)).toEqual({ date: '2026-11-08', value: 75 })
    expect(bestPoint([])).toBeNull()
    expect([...recordDates(points)]).toEqual(['2026-11-08'])
  })

  it('推移を要約する', () => {
    // 1 週間ごとに 2.5 kg ずつ伸びている
    const points = [0, 1, 2, 3].map((i) => ({ date: addDays('2026-11-01', 7 * i), value: 70 + 2.5 * i }))
    const summary = summarizeTrend(points, '2026-11-22')!
    expect(summary.latest).toEqual({ date: '2026-11-22', value: 77.5 })
    expect(summary.sincePrevious).toBe(2.5)
    expect(summary.best.value).toBe(77.5)
    expect(summary.perWeek).toBeCloseTo(2.5)
    expect(summarizeTrend([], '2026-11-22')).toBeNull()
    expect(summarizeTrend(points.slice(0, 1), '2026-11-22')?.perWeek).toBeNull()
  })

  it('差の書式', () => {
    expect(formatDelta(2.5)).toBe('+2.5')
    expect(formatDelta(-1)).toBe('−1')
    expect(formatDelta(0.04)).toBe('±0')
  })
})
