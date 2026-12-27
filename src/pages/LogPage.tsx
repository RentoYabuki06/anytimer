import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAllSets, useApp, useExercises, useToday } from '../app/context'
import { startTimer } from '../app/timer'
import { ExerciseIcon } from '../components/ExercisePhoto'
import { ExercisePicker } from '../components/ExercisePicker'
import { SheetTimer, TimerButton } from '../components/ExerciseTimer'
import { Button, Card, Sheet, Stepper } from '../components/ui'
import { addSet, copyDay, deleteSet, updateSet, type SetRow } from '../db'
import { useT } from '../i18n'
import { exerciseName } from '../i18n/names'
import { addDays, formatDay, formatShort, weekday, type Ymd } from '../lib/date'
import { e1rm, formatKg } from '../lib/metrics'

type Editor =
  | { kind: 'add'; exerciseId: string; weightKg: number; reps: number }
  | { kind: 'edit'; set: SetRow; weightKg: number; reps: number }

const FIRST_TIME = { weightKg: 20, reps: 10 }

const label = (s: Pick<SetRow, 'weightKg' | 'reps'>) => `${s.weightKg}kg × ${s.reps}`

function bestE1rm(sets: SetRow[]): number {
  return Math.max(0, ...sets.map((s) => e1rm(s.weightKg, s.reps) ?? 0))
}

export function LogPage() {
  const { db } = useApp()
  const t = useT()
  const lang = t.lang
  const todayYmd = useToday()
  // 開いている日は URL（/log?date=YYYY-MM-DD）に持つ。ホームのカレンダーから来たときにその日を開き、
  // 種目の詳細から戻ったときにも同じ日に戻る
  const [params, setParams] = useSearchParams()
  const requested = params.get('date')
  const date: Ymd =
    requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= todayYmd ? requested : todayYmd
  const setDate = (next: Ymd) => setParams(next === todayYmd ? {} : { date: next }, { replace: true })
  const isToday = date === todayYmd
  const allSets = useAllSets()
  const exercises = useExercises()
  const [picking, setPicking] = useState(false)
  const [editor, setEditor] = useState<Editor | null>(null)
  /** 複製の確認中の、複製元の日。押し間違えるとセットを 1 つずつ消すことになるので、確認してから複製する */
  const [copyFrom, setCopyFrom] = useState<Ymd | null>(null)

  const exerciseById = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises])
  /** 画面に出す種目名。見つからなければ fallback */
  const nameOf = (id: string, fallback: string) => {
    const name = exerciseById.get(id)?.name
    return name === undefined ? fallback : exerciseName(name, lang)
  }

  /** 種目ごとの全履歴（日付、記録時刻の昇順） */
  const history = useMemo(() => {
    const map = new Map<string, SetRow[]>()
    const sorted = [...(allSets ?? [])].sort((a, b) =>
      a.performedOn === b.performedOn
        ? a.createdAt.localeCompare(b.createdAt)
        : a.performedOn.localeCompare(b.performedOn),
    )
    for (const s of sorted) {
      const list = map.get(s.exerciseId)
      if (list) list.push(s)
      else map.set(s.exerciseId, [s])
    }
    return map
  }, [allSets])

  /** この日の記録を、種目ごとに（最初に記録した順で）まとめる */
  const groups = useMemo(() => {
    const day = (allSets ?? [])
      .filter((s) => s.performedOn === date)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    const map = new Map<string, SetRow[]>()
    for (const s of day) {
      const list = map.get(s.exerciseId)
      if (list) list.push(s)
      else map.set(s.exerciseId, [s])
    }
    return [...map].map(([exerciseId, sets]) => ({ exerciseId, sets }))
  }, [allSets, date])

  /** その種目の、この日より前の直近のトレーニング */
  const previousSession = (exerciseId: string): SetRow[] => {
    const before = (history.get(exerciseId) ?? []).filter((s) => s.performedOn < date)
    if (before.length === 0) return []
    const lastDay = before[before.length - 1].performedOn
    return before.filter((s) => s.performedOn === lastDay)
  }

  /** 種目を選んだときの初期値。この日すでに記録があればその最後、なければ前回の 1 セット目 */
  const suggest = (exerciseId: string) => {
    const todays = groups.find((g) => g.exerciseId === exerciseId)?.sets
    if (todays?.length) return todays[todays.length - 1]
    return previousSession(exerciseId)[0] ?? FIRST_TIME
  }

  /** 複製元の候補: 直近のトレーニング日と、直近の同じ曜日 */
  const copySources = useMemo(() => {
    const days = [...new Set((allSets ?? []).map((s) => s.performedOn))].filter((d) => d < date).sort()
    const latest = days[days.length - 1]
    const sameWeekday = days.filter((d) => weekday(d) === weekday(date)).pop()
    return [...new Set([sameWeekday, latest])].filter((d): d is Ymd => d !== undefined)
  }, [allSets, date])

  /** セットを記録する。今日の記録なら、次のセットまでのタイマーも始める */
  const record = async (exerciseId: string, weightKg: number, reps: number) => {
    // 音の準備はタップの処理の中でしかできないので、保存を待たずに始める
    if (isToday) startTimer(exerciseId)
    await addSet(db, { exerciseId, performedOn: date, weightKg, reps })
  }

  const save = async () => {
    if (!editor) return
    if (editor.kind === 'add') {
      await record(editor.exerciseId, editor.weightKg, editor.reps)
    } else {
      await updateSet(db, editor.set.id, { weightKg: editor.weightKg, reps: editor.reps })
    }
    setEditor(null)
  }

  return (
    <div>
      <header className="flex items-center justify-between pb-3 pt-2">
        <button
          type="button"
          aria-label={t('log.prevDay')}
          className="h-11 w-11 rounded-xl text-2xl text-muted active:bg-surface-2"
          onClick={() => setDate(addDays(date, -1))}
        >
          ‹
        </button>
        <div className="text-center">
          <h1 className="text-xl font-bold">{isToday ? t('common.today') : formatDay(date, lang)}</h1>
          {isToday ? (
            <div className="text-sm text-muted">{formatDay(date, lang)}</div>
          ) : (
            <button type="button" className="text-sm text-accent" onClick={() => setDate(todayYmd)}>
              {t('log.backToToday')}
            </button>
          )}
        </div>
        <button
          type="button"
          aria-label={t('log.nextDay')}
          className="h-11 w-11 rounded-xl text-2xl text-muted active:bg-surface-2 disabled:opacity-30"
          disabled={date >= todayYmd}
          onClick={() => setDate(addDays(date, 1))}
        >
          ›
        </button>
      </header>

      <div className="flex flex-col gap-3">
        {groups.map(({ exerciseId, sets }) => {
          const last = sets[sets.length - 1]
          const prev = previousSession(exerciseId)
          const priorBest = bestE1rm((history.get(exerciseId) ?? []).filter((s) => s.performedOn < date))
          const dayBest = bestE1rm(sets)
          const isRecord = priorBest > 0 && dayBest > priorBest
          return (
            <Card key={exerciseId}>
              <Link
                to={`/exercise/${exerciseId}`}
                aria-label={t('log.details', { name: nameOf(exerciseId, t('common.exercise')) })}
                className="flex items-center gap-3 active:opacity-70"
              >
                <ExerciseIcon exercise={exerciseById.get(exerciseId)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate font-bold">{nameOf(exerciseId, t('exercise.unknown'))}</h2>
                    {isRecord && (
                      <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-good">
                        {t('common.newPr')}
                      </span>
                    )}
                  </div>
                  {prev.length > 0 && (
                    <p className="tabular truncate pt-0.5 text-xs text-muted">
                      {t('log.previous', {
                        date: formatShort(prev[0].performedOn, lang),
                        sets: prev.map((s) => `${s.weightKg}×${s.reps}`).join(' · '),
                      })}
                    </p>
                  )}
                  {dayBest > 0 && (
                    <p className="tabular pt-0.5 text-xs">
                      <span className="font-bold">{t('common.e1rmValue', { value: formatKg(dayBest, 1) })}</span>
                      {priorBest > 0 && (
                        <span className="text-muted">
                          {t('common.infoSep')}
                          {t('log.bestValue', { value: formatKg(Math.max(priorBest, dayBest), 1) })}
                        </span>
                      )}
                    </p>
                  )}
                </div>
                <span aria-hidden="true" className="shrink-0 text-xl text-muted">
                  ›
                </span>
              </Link>
              <div className="flex flex-wrap items-center gap-2 py-3">
                {sets.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={t('log.editSet', { n: i + 1, set: label(s) })}
                    className="tabular rounded-lg border border-border px-3 py-2 text-sm active:bg-surface-2"
                    onClick={() => setEditor({ kind: 'edit', set: s, weightKg: s.weightKg, reps: s.reps })}
                  >
                    <span className="pr-1.5 text-muted">{i + 1}</span>
                    {label(s)}
                  </button>
                ))}
                {isToday && <TimerButton exerciseId={exerciseId} name={nameOf(exerciseId, t('common.exercise'))} />}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  className="tabular flex-1"
                  onClick={() => record(exerciseId, last.weightKg, last.reps)}
                >
                  ＋ {label(last)}
                </Button>
                <Button
                  onClick={() =>
                    setEditor({ kind: 'add', exerciseId, weightKg: last.weightKg, reps: last.reps })
                  }
                >
                  {t('log.addChanged')}
                </Button>
              </div>
            </Card>
          )
        })}

        {allSets !== undefined && groups.length === 0 && (
          <Card className="text-center">
            <p className="py-2 text-muted">{t('log.noRecords')}</p>
            {copySources.map((source) => (
              <Button key={source} className="mt-2 w-full" onClick={() => setCopyFrom(source)}>
                {t('log.copyMenu', { day: formatDay(source, lang) })}
              </Button>
            ))}
          </Card>
        )}
      </div>

      <div className="sticky bottom-2 pt-4">
        <Button
          variant={groups.length === 0 ? 'primary' : 'secondary'}
          className="w-full shadow-lg"
          onClick={() => setPicking(true)}
        >
          {t('log.addExercise')}
        </Button>
      </div>

      {picking && (
        <ExercisePicker
          allSets={allSets ?? []}
          onClose={() => setPicking(false)}
          onPick={(exerciseId) => {
            const s = suggest(exerciseId)
            setPicking(false)
            setEditor({ kind: 'add', exerciseId, weightKg: s.weightKg, reps: s.reps })
          }}
        />
      )}

      {copyFrom && (
        <Sheet title={t('log.copyConfirmTitle')} onClose={() => setCopyFrom(null)}>
          <div className="flex flex-col gap-3 pb-2 pt-2">
            <p className="pb-2">{t('log.copyConfirmBody', { day: formatDay(copyFrom, lang) })}</p>
            <Button
              variant="primary"
              className="w-full"
              onClick={async () => {
                // 続けて押しても二重に複製しないように、先に閉じる
                setCopyFrom(null)
                await copyDay(db, copyFrom, date)
              }}
            >
              {t('log.copyConfirm')}
            </Button>
            <Button className="w-full" onClick={() => setCopyFrom(null)}>
              {t('common.cancel')}
            </Button>
          </div>
        </Sheet>
      )}

      {editor && (
        <Sheet
          title={nameOf(editor.kind === 'add' ? editor.exerciseId : editor.set.exerciseId, '')}
          onClose={() => setEditor(null)}
        >
          <div className="flex flex-col gap-5 pb-2 pt-2">
            {editor.kind === 'add' && isToday && <SheetTimer exerciseId={editor.exerciseId} />}
            <Stepper
              label={t('log.weight')}
              unit="kg"
              value={editor.weightKg}
              step={2.5}
              min={0}
              max={1000}
              onChange={(weightKg) => setEditor({ ...editor, weightKg })}
            />
            <Stepper
              label={t('log.reps')}
              unit={t('unit.reps')}
              value={editor.reps}
              step={1}
              min={1}
              max={1000}
              onChange={(reps) => setEditor({ ...editor, reps: Math.round(reps) })}
            />
            <Button variant="primary" className="w-full text-lg" onClick={save}>
              {editor.kind === 'add' ? t('log.record') : t('common.save')}
            </Button>
            {editor.kind === 'edit' && (
              <Button
                variant="danger"
                className="w-full"
                onClick={async () => {
                  await deleteSet(db, editor.set.id)
                  setEditor(null)
                }}
              >
                {t('log.deleteSet')}
              </Button>
            )}
          </div>
        </Sheet>
      )}
    </div>
  )
}
