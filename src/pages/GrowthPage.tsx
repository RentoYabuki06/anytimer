import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAllSets, useExercises, useProfile, useToday } from '../app/context'
import { ExerciseIcon } from '../components/ExercisePhoto'
import { MuscleMap } from '../components/MuscleMap'
import { Card, PageTitle, Segmented } from '../components/ui'
import { addDays, formatDay, formatShort, monthStart, weekStart, type Ymd } from '../lib/date'
import {
  bestE1rmByDay,
  countDaysInRange,
  formatGrowth,
  formatKg,
  growthRate,
  sumInRange,
  volumeByDay,
  weeklyStreak,
} from '../lib/metrics'

type Range = '3m' | '1y' | 'all'
const RANGE_DAYS: Record<Range, number | null> = { '3m': 90, '1y': 365, all: null }
const WEEKS_SHOWN = 12

const AXIS_TICK = { fill: 'var(--muted)', fontSize: 11 }
const toMs = (ymd: Ymd) => Date.parse(`${ymd}T00:00:00Z`)
const msToYmd = (ms: number) => new Date(ms).toISOString().slice(0, 10)

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="flex-1 rounded-2xl bg-surface p-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="tabular pt-1">
        <span className="text-2xl font-bold">{value}</span>
        <span className="pl-1 text-sm text-muted">{unit}</span>
      </div>
    </div>
  )
}

function ChartTooltip({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-sm shadow-lg">
      <div className="text-xs text-muted">{title}</div>
      <div className="tabular font-bold">{value}</div>
    </div>
  )
}

export function GrowthPage() {
  const todayYmd = useToday()
  const allSets = useAllSets()
  const exercises = useExercises()
  const profile = useProfile()
  const [selected, setSelected] = useState<string | null>(null)
  const [range, setRange] = useState<Range>('3m')

  const sets = useMemo(() => allSets ?? [], [allSets])
  const dates = useMemo(() => sets.map((s) => s.performedOn), [sets])
  const dailyVolume = useMemo(() => volumeByDay(sets), [sets])

  /** 推定 1RM を出せる記録がある種目（最近記録した順） */
  const options = useMemo(() => {
    const last = new Map<string, Ymd>()
    for (const s of sets) {
      if (s.reps > 12 || s.weightKg <= 0) continue
      if (s.performedOn > (last.get(s.exerciseId) ?? '')) last.set(s.exerciseId, s.performedOn)
    }
    return exercises
      .filter((e) => last.has(e.id))
      .sort((a, b) => last.get(b.id)!.localeCompare(last.get(a.id)!))
  }, [sets, exercises])

  const exerciseId = selected && options.some((o) => o.id === selected) ? selected : options[0]?.id

  const points = useMemo(() => (exerciseId ? bestE1rmByDay(sets, exerciseId) : []), [sets, exerciseId])
  const rangeDays = RANGE_DAYS[range]
  const shown = rangeDays === null ? points : points.filter((p) => p.date > addDays(todayYmd, -rangeDays))
  const lineData = shown.map((p) => ({ t: toMs(p.date), value: Math.round(p.value * 10) / 10 }))
  const allTimeBest = Math.max(0, ...points.map((p) => p.value))
  const growth = growthRate(points, todayYmd)

  const thisWeek = weekStart(todayYmd)
  const weekly = Array.from({ length: WEEKS_SHOWN }, (_, i) => {
    const from = addDays(thisWeek, -7 * (WEEKS_SHOWN - 1 - i))
    return { from, label: formatShort(from), value: Math.round(sumInRange(dailyVolume, from, addDays(from, 6))) }
  })

  const trained = useMemo(() => new Set(dates), [dates])
  const calendarStart = addDays(thisWeek, -7 * (WEEKS_SHOWN - 1))
  const calendar = Array.from({ length: WEEKS_SHOWN * 7 }, (_, i) => addDays(calendarStart, i))

  if (allSets === undefined) return null

  return (
    <div className="flex flex-col gap-3">
      <PageTitle>成長</PageTitle>

      <div className="flex gap-2">
        <Stat label="継続" value={String(weeklyStreak(dates, profile.weeklyGoal, todayYmd))} unit="週" />
        <Stat
          label="今週"
          value={String(countDaysInRange(dates, thisWeek, todayYmd))}
          unit={`/ ${profile.weeklyGoal} 回`}
        />
        <Stat
          label="今月の総挙上量"
          value={formatKg(sumInRange(dailyVolume, monthStart(todayYmd), todayYmd))}
          unit="kg"
        />
      </div>

      <MuscleMap sets={sets} exercises={exercises} today={todayYmd} />

      <Card>
        <h2 className="font-bold">推定 1RM の推移</h2>
        {options.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            12 回以下のセットを記録すると、推定 1RM のグラフが出ます。
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-2 py-3">
              <div className="flex items-center gap-2">
                <ExerciseIcon exercise={options.find((o) => o.id === exerciseId)} className="h-11 w-11" />
                <select
                  aria-label="種目"
                  className="min-h-11 min-w-0 flex-1 rounded-xl bg-surface-2 px-3"
                  value={exerciseId}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <Segmented
                label="表示する期間"
                value={range}
                onChange={setRange}
                options={[
                  { value: '3m', label: '3 か月' },
                  { value: '1y', label: '1 年' },
                  { value: 'all', label: '全期間' },
                ]}
              />
            </div>

            <div className="tabular flex gap-6 pb-2">
              <div>
                <div className="text-xs text-muted">自己ベスト</div>
                <div className="text-xl font-bold">{formatKg(allTimeBest, 1)} kg</div>
              </div>
              <div>
                <div className="text-xs text-muted">直近 30 日の伸び率</div>
                <div className="text-xl font-bold">{formatGrowth(growth)}</div>
              </div>
            </div>

            {lineData.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">この期間の記録はありません。</p>
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineData} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="t"
                      type="number"
                      scale="time"
                      domain={['dataMin', 'dataMax']}
                      tickFormatter={(t: number) => formatShort(msToYmd(t))}
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--border)' }}
                      minTickGap={32}
                    />
                    <YAxis
                      domain={['auto', 'auto']}
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      width={40}
                    />
                    <Tooltip
                      cursor={{ stroke: 'var(--muted)', strokeWidth: 1 }}
                      content={({ active, payload }) =>
                        active && payload?.length ? (
                          <ChartTooltip
                            title={formatDay(msToYmd(payload[0].payload.t))}
                            value={`${payload[0].payload.value} kg`}
                          />
                        ) : null
                      }
                    />
                    <Line
                      dataKey="value"
                      type="linear"
                      stroke="var(--accent)"
                      strokeWidth={2}
                      dot={lineData.length <= 30 ? { r: 3, fill: 'var(--accent)', strokeWidth: 0 } : false}
                      activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <Link to={`/exercise/${exerciseId}`} className="block pt-3 text-sm text-accent">
              この種目の最重量・ボリュームの推移とやり方を見る ›
            </Link>

            <details className="pt-2 text-sm">
              <summary className="text-muted">表で見る</summary>
              <table className="tabular mt-2 w-full">
                <tbody>
                  {[...shown].reverse().map((p) => (
                    <tr key={p.date} className="border-b border-border">
                      <td className="py-1.5">{formatDay(p.date)}</td>
                      <td className="py-1.5 text-right">{formatKg(p.value, 1)} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </Card>

      <Card>
        <h2 className="font-bold">週ごとの総挙上量</h2>
        <p className="pb-2 text-xs text-muted">重量 × 回数の合計（kg）。直近 {WEEKS_SHOWN} 週</p>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap={3}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={{ stroke: 'var(--border)' }}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
                width={48}
                tickFormatter={(v: number) => formatKg(v)}
              />
              <Tooltip
                cursor={{ fill: 'var(--surface-2)' }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <ChartTooltip
                      title={`${formatShort(payload[0].payload.from)} の週`}
                      value={`${formatKg(payload[0].payload.value)} kg`}
                    />
                  ) : null
                }
              />
              <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <details className="pt-2 text-sm">
          <summary className="text-muted">表で見る</summary>
          <table className="tabular mt-2 w-full">
            <tbody>
              {[...weekly].reverse().map((w) => (
                <tr key={w.from} className="border-b border-border">
                  <td className="py-1.5">{formatShort(w.from)} の週</td>
                  <td className="py-1.5 text-right">{formatKg(w.value)} kg</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </Card>

      <Card>
        <h2 className="font-bold">トレーニングした日</h2>
        <p className="pb-3 text-xs text-muted">直近 {WEEKS_SHOWN} 週。上の行が月曜、右端の列が今週</p>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {calendar.map((d) => (
            <div
              key={d}
              title={`${formatDay(d)}${trained.has(d) ? ' トレーニングあり' : ''}`}
              className={`aspect-square rounded-sm ${
                d > todayYmd ? 'opacity-0' : trained.has(d) ? 'bg-accent' : 'bg-surface-2'
              } ${d === todayYmd ? 'ring-2 ring-muted' : ''}`}
            />
          ))}
        </div>
      </Card>
    </div>
  )
}
