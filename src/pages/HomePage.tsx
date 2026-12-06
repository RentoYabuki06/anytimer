import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAllSets, useExercises, useToday } from '../app/context'
import { ExerciseIcon } from '../components/ExercisePhoto'
import { Button, Card } from '../components/ui'
import type { SetRow } from '../db'
import {
  addDays,
  addMonths,
  formatDay,
  formatMonth,
  monthStart,
  weekStart,
  type Ymd,
} from '../lib/date'
import { e1rm, formatKg, sumInRange, volumeByDay } from '../lib/metrics'

const WEEKDAY_LABELS = ['月', '火', '水', '木', '金', '土', '日']

/** 1000 kg 以上はトンで表す。例: 4800 → "4.8 t" */
function formatLoad(kg: number): { value: string; unit: string } {
  return kg >= 1000 ? { value: (kg / 1000).toFixed(1), unit: 't' } : { value: formatKg(kg), unit: 'kg' }
}

function Stat({ label, kg }: { label: string; kg: number }) {
  const { value, unit } = formatLoad(kg)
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

export function HomePage() {
  const navigate = useNavigate()
  const todayYmd = useToday()
  const allSets = useAllSets()
  const exercises = useExercises()
  const [month, setMonth] = useState<Ymd>(() => monthStart(todayYmd))
  const [selected, setSelected] = useState<Ymd>(todayYmd)

  const sets = useMemo(() => allSets ?? [], [allSets])
  const trained = useMemo(() => new Set(sets.map((s) => s.performedOn)), [sets])
  const dailyVolume = useMemo(() => volumeByDay(sets), [sets])
  const exerciseById = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises])

  // 月曜始まりで、その月を含む週をすべて並べる
  const nextMonth = addMonths(month, 1)
  const gridStart = weekStart(month)
  const gridEnd = addDays(weekStart(addDays(nextMonth, -1)), 6)
  const cells: Ymd[] = []
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) cells.push(d)

  const daysThisMonth = [...trained].filter((d) => d >= month && d < nextMonth).length

  /** 選んだ日の記録を、種目ごとに（最初に記録した順で）まとめる */
  const menu = useMemo(() => {
    const day = sets
      .filter((s) => s.performedOn === selected)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    const map = new Map<string, SetRow[]>()
    for (const s of day) {
      const list = map.get(s.exerciseId)
      if (list) list.push(s)
      else map.set(s.exerciseId, [s])
    }
    return [...map].map(([exerciseId, rows]) => ({
      exerciseId,
      rows,
      best: Math.max(0, ...rows.map((s) => e1rm(s.weightKg, s.reps) ?? 0)),
    }))
  }, [sets, selected])

  const isToday = selected === todayYmd
  const isCurrentMonth = month === monthStart(todayYmd)

  if (allSets === undefined) return null

  return (
    <div className="flex flex-col gap-3 pt-2">
      <Card>
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="前の月"
            className="h-11 w-11 rounded-xl text-2xl text-muted active:bg-surface-2"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            ‹
          </button>
          <h1 className="text-xl font-bold">{formatMonth(month)}</h1>
          <button
            type="button"
            aria-label="次の月"
            className="h-11 w-11 rounded-xl text-2xl text-muted active:bg-surface-2 disabled:opacity-30"
            disabled={isCurrentMonth}
            onClick={() => setMonth(nextMonth)}
          >
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 pt-2 text-center text-xs text-muted">
          {WEEKDAY_LABELS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((d) => {
            const inMonth = d >= month && d < nextMonth
            const didTrain = trained.has(d)
            const future = d > todayYmd
            return (
              <button
                key={d}
                type="button"
                disabled={future}
                aria-label={`${formatDay(d)}${didTrain ? ' トレーニングあり' : ''}`}
                aria-pressed={d === selected}
                className="grid place-items-center py-0.5"
                onClick={() => setSelected(d)}
              >
                <span
                  className={`tabular grid h-10 w-10 place-items-center rounded-full text-sm ${
                    didTrain ? 'bg-accent font-bold text-button-text' : ''
                  } ${!inMonth || future ? 'opacity-35' : ''} ${
                    d === selected ? 'ring-2 ring-text ring-offset-2 ring-offset-surface' : ''
                  } ${d === todayYmd && !didTrain ? 'border border-muted' : ''}`}
                >
                  {Number(d.slice(8))}
                </span>
              </button>
            )
          })}
        </div>

        <div className="tabular mt-3 flex items-end justify-between border-t border-border pt-3">
          <div>
            <div className="text-xs text-muted">この月のトレーニング</div>
            <span className="text-3xl font-bold">{daysThisMonth}</span>
            <span className="pl-1 text-sm text-muted">日</span>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted">通算</div>
            <span className="text-xl font-bold">{trained.size}</span>
            <span className="pl-1 text-sm text-muted">日</span>
          </div>
        </div>
      </Card>

      <section aria-label="総挙上量（重量 × 回数の合計）">
        <div className="flex gap-2">
          <Stat label="直近 7 日" kg={sumInRange(dailyVolume, addDays(todayYmd, -6), todayYmd)} />
          <Stat label="直近 28 日" kg={sumInRange(dailyVolume, addDays(todayYmd, -27), todayYmd)} />
          <Stat label="通算" kg={sumInRange(dailyVolume, '0000-01-01', todayYmd)} />
        </div>
        <p className="px-1 pt-1 text-xs text-muted">総挙上量（重量 × 回数の合計）</p>
      </section>

      <Card>
        <h2 className="font-bold">{isToday ? '今日のメニュー' : `${formatDay(selected)} のメニュー`}</h2>
        {menu.length === 0 ? (
          <p className="py-4 text-center text-muted">
            {isToday ? '今日はまだ記録がありません。' : 'この日の記録はありません。'}
          </p>
        ) : (
          <ul>
            {menu.map(({ exerciseId, rows, best }) => (
              <li key={exerciseId} className="border-b border-border py-3 last:border-b-0">
                <Link to={`/exercise/${exerciseId}`} className="flex items-center gap-3 active:opacity-70">
                  <ExerciseIcon exercise={exerciseById.get(exerciseId)} className="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium">{exerciseById.get(exerciseId)?.name ?? '（不明な種目）'}</h3>
                    {best > 0 && (
                      <span className="tabular text-xs text-muted">推定 1RM {formatKg(best, 1)} kg</span>
                    )}
                  </div>
                  <span aria-hidden="true" className="shrink-0 text-xl text-muted">
                    ›
                  </span>
                </Link>
                <ol className="tabular grid grid-cols-[1.5rem_auto_1fr] gap-x-2 pl-14 pt-1 text-sm">
                  {rows.map((s, i) => (
                    <li key={s.id} className="col-span-3 grid grid-cols-subgrid">
                      <span className="text-muted">{i + 1}</span>
                      <span className="text-right">{s.weightKg > 0 ? `${s.weightKg} kg` : '自重'}</span>
                      <span>× {s.reps} 回</span>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        )}
        <Button
          variant={isToday ? 'primary' : 'secondary'}
          className="mt-2 w-full"
          onClick={() => navigate(isToday ? '/log' : `/log?date=${selected}`)}
        >
          {isToday
            ? menu.length === 0
              ? '＋ 今日のトレーニングを記録'
              : '＋ 続きを記録'
            : 'この日の記録を開く'}
        </Button>
      </Card>
    </div>
  )
}
