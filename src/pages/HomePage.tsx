import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAllSets, useExercises, useToday } from '../app/context'
import { ExerciseIcon } from '../components/ExercisePhoto'
import { Button, Card } from '../components/ui'
import type { SetRow } from '../db'
import { useT } from '../i18n'
import { exerciseName } from '../i18n/names'
import {
  addDays,
  addMonths,
  formatDay,
  formatMonth,
  monthStart,
  weekdayLabels,
  weekStart,
  type Ymd,
} from '../lib/date'
import { e1rm, formatKg, sumInRange, volumeByDay } from '../lib/metrics'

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
  const t = useT()
  const lang = t.lang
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
  const exerciseLabel = (id: string) => {
    const name = exerciseById.get(id)?.name
    return name === undefined ? t('exercise.unknown') : exerciseName(name, lang)
  }
  const isCurrentMonth = month === monthStart(todayYmd)

  if (allSets === undefined) return null

  return (
    <div className="flex flex-col gap-3 pt-2">
      <Card>
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label={t('home.prevMonth')}
            className="h-11 w-11 rounded-xl text-2xl text-muted active:bg-surface-2"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            ‹
          </button>
          <h1 className="text-xl font-bold">{formatMonth(month, lang)}</h1>
          <button
            type="button"
            aria-label={t('home.nextMonth')}
            className="h-11 w-11 rounded-xl text-2xl text-muted active:bg-surface-2 disabled:opacity-30"
            disabled={isCurrentMonth}
            onClick={() => setMonth(nextMonth)}
          >
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 pt-2 text-center text-xs text-muted">
          {weekdayLabels(lang).map((w, i) => (
            <div key={i} className="py-1">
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
                aria-label={didTrain ? t('calendar.dayTrained', { day: formatDay(d, lang) }) : formatDay(d, lang)}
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
            <div className="text-xs text-muted">{t('home.monthDays')}</div>
            <span className="text-3xl font-bold">{daysThisMonth}</span>
            <span className="pl-1 text-sm text-muted">{t('home.daysUnit', { n: daysThisMonth })}</span>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted">{t('home.total')}</div>
            <span className="text-xl font-bold">{trained.size}</span>
            <span className="pl-1 text-sm text-muted">{t('home.daysUnit', { n: trained.size })}</span>
          </div>
        </div>
      </Card>

      <section aria-label={t('home.volume')}>
        <div className="flex gap-2">
          <Stat label={t('home.last7')} kg={sumInRange(dailyVolume, addDays(todayYmd, -6), todayYmd)} />
          <Stat label={t('home.last28')} kg={sumInRange(dailyVolume, addDays(todayYmd, -27), todayYmd)} />
          <Stat label={t('home.total')} kg={sumInRange(dailyVolume, '0000-01-01', todayYmd)} />
        </div>
        <p className="px-1 pt-1 text-xs text-muted">{t('home.volume')}</p>
      </section>

      <Card>
        <h2 className="font-bold">{isToday ? t('home.todayMenu') : t('home.dayMenu', { day: formatDay(selected, lang) })}</h2>
        {menu.length === 0 ? (
          <p className="py-4 text-center text-muted">
            {isToday ? t('home.noRecordsToday') : t('home.noRecordsDay')}
          </p>
        ) : (
          <ul>
            {menu.map(({ exerciseId, rows, best }) => (
              <li key={exerciseId} className="border-b border-border py-3 last:border-b-0">
                <Link to={`/exercise/${exerciseId}`} className="flex items-center gap-3 active:opacity-70">
                  <ExerciseIcon exercise={exerciseById.get(exerciseId)} className="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium">{exerciseLabel(exerciseId)}</h3>
                    {best > 0 && (
                      <span className="tabular text-xs text-muted">{t('common.e1rmValue', { value: formatKg(best, 1) })}</span>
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
                      <span className="text-right">{s.weightKg > 0 ? `${s.weightKg} kg` : t('common.bodyweight')}</span>
                      <span>{t('common.timesReps', { n: s.reps })}</span>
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
          {isToday ? (menu.length === 0 ? t('home.logToday') : t('home.logMore')) : t('home.openDay')}
        </Button>
      </Card>
    </div>
  )
}
