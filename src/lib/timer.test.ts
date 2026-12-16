import { describe, expect, it } from 'vitest'
import { adjustedTimer, formatTimer, parseTimer, remainingMs, startedTimer } from './timer'

const NOW = 1_000_000

describe('種目のタイマー', () => {
  it('2 分から始まり、時刻が進んだぶん減って 0 で止まる', () => {
    const timer = startedTimer('squat', NOW)
    expect(formatTimer(remainingMs(timer, NOW))).toBe('2:00')
    expect(formatTimer(remainingMs(timer, NOW + 60_500))).toBe('1:00')
    expect(formatTimer(remainingMs(timer, NOW + 119_999))).toBe('0:01')
    expect(remainingMs(timer, NOW + 500_000)).toBe(0)
  })

  it('残り時間を増減できる。0 より短くはならない', () => {
    const timer = startedTimer('squat', NOW)
    expect(remainingMs(adjustedTimer(timer, 30_000, NOW), NOW)).toBe(150_000)
    expect(remainingMs(adjustedTimer(timer, -30_000, NOW + 100_000), NOW + 100_000)).toBe(0)
  })

  it('終わったあとに増やすと、いまから数え直す', () => {
    const later = NOW + 500_000
    expect(remainingMs(adjustedTimer(startedTimer('squat', NOW), 30_000, later), later)).toBe(30_000)
  })

  it('保存した内容を読み戻す。終わったもの・壊れたものは捨てる', () => {
    const timer = startedTimer('squat', NOW)
    expect(parseTimer(JSON.stringify(timer), NOW + 1)).toEqual(timer)
    expect(parseTimer(JSON.stringify(timer), timer.endsAt)).toBeNull()
    expect(parseTimer('{', NOW)).toBeNull()
    expect(parseTimer('null', NOW)).toBeNull()
    expect(parseTimer('{"exerciseId":1}', NOW)).toBeNull()
    expect(parseTimer(null, NOW)).toBeNull()
  })
})
