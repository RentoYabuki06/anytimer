import { describe, expect, it } from 'vitest'
import { formatDay, formatFull, formatMonth, formatShort, weekdayLabels, weekdayName } from './date'

describe('日付の書式', () => {
  // 2026-12-02 は水曜日
  it('日本語はいままでの見た目のまま', () => {
    expect(formatMonth('2026-12-01', 'ja')).toBe('2026年12月')
    expect(formatDay('2026-12-02', 'ja')).toBe('12/2（水）')
    expect(formatShort('2026-12-02', 'ja')).toBe('12/2')
    expect(formatFull('2026-12-07', 'ja')).toBe('2026/12/07')
    expect(weekdayName('2026-12-02', 'ja')).toBe('水')
    expect(weekdayLabels('ja')).toEqual(['月', '火', '水', '木', '金', '土', '日'])
  })

  it('英語', () => {
    expect(formatMonth('2026-12-01', 'en')).toBe('December 2026')
    expect(formatDay('2026-12-02', 'en')).toBe('Wed, Dec 2')
    expect(formatShort('2026-12-02', 'en')).toBe('Dec 2')
    expect(formatFull('2026-12-07', 'en')).toBe('Dec 7, 2026')
    expect(weekdayLabels('en')).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
  })

  it('簡体字中国語', () => {
    expect(formatMonth('2026-12-01', 'zh')).toBe('2026年12月')
    expect(formatDay('2026-12-02', 'zh')).toBe('12月2日周三')
    expect(formatShort('2026-12-02', 'zh')).toBe('12/2')
    expect(formatFull('2026-12-07', 'zh')).toBe('2026/12/07')
    expect(weekdayLabels('zh')[0]).toBe('周一')
  })

  it('端末の時刻帯によらず、その日の日付になる', () => {
    // UTC で作るので、日付の境目でずれない
    expect(formatShort('2026-01-01', 'ja')).toBe('1/1')
    expect(formatShort('2026-12-31', 'en')).toBe('Dec 31')
  })
})
