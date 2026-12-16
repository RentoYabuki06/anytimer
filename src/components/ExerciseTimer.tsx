import { useExercises } from '../app/context'
import { adjustTimer, startTimer, stopTimer, useTimer } from '../app/timer'
import { useT } from '../i18n'
import { exerciseName } from '../i18n/names'
import { DEFAULT_TIMER_MS, TIMER_STEP_MS, formatTimer } from '../lib/timer'
import { Button } from './ui'

const STEP_SEC = TIMER_STEP_MS / 1000

/** 残り時間と、増減・停止のボタン */
function TimerControls({ remaining }: { remaining: number }) {
  const t = useT()
  const done = remaining === 0
  const small = 'min-h-11 shrink-0 rounded-xl bg-surface-2 px-3 text-sm active:opacity-70 disabled:opacity-40'
  return (
    <div className="flex items-center gap-2">
      <span role="timer" className={`tabular text-2xl font-bold ${done ? 'text-good' : ''}`}>
        {formatTimer(remaining)}
      </span>
      <button
        type="button"
        aria-label={t('timer.decrease', { n: STEP_SEC })}
        className={`tabular ${small}`}
        disabled={remaining <= TIMER_STEP_MS}
        onClick={() => adjustTimer(-TIMER_STEP_MS)}
      >
        −{STEP_SEC}
      </button>
      <button
        type="button"
        aria-label={t('timer.increase', { n: STEP_SEC })}
        className={`tabular ${small}`}
        onClick={() => adjustTimer(TIMER_STEP_MS)}
      >
        ＋{STEP_SEC}
      </button>
      <button type="button" className={small} onClick={stopTimer}>
        {done ? t('common.close') : t('timer.stop')}
      </button>
    </div>
  )
}

/** 種目のタイマーを 2 分で始めるボタン。動いている間に押すと 2 分に戻す */
export function TimerButton({ exerciseId, name }: { exerciseId: string; name: string }) {
  const t = useT()
  const time = formatTimer(DEFAULT_TIMER_MS)
  return (
    <Button
      className="tabular ml-auto shrink-0"
      aria-label={t('timer.startFor', { name, time })}
      onClick={() => startTimer(exerciseId)}
    >
      ⏱ {time}
    </Button>
  )
}

/** 記録を入れるシートの中のタイマー。シートがタブバーの上の表示を隠すので、ここでも操作できるようにする */
export function SheetTimer({ exerciseId }: { exerciseId: string }) {
  const t = useT()
  const active = useTimer()
  if (active?.timer.exerciseId === exerciseId) {
    return (
      <div className="flex min-h-12 items-center justify-center">
        <TimerControls remaining={active.remaining} />
      </div>
    )
  }
  return (
    <Button className="tabular w-full" onClick={() => startTimer(exerciseId)}>
      ⏱ {t('timer.start', { time: formatTimer(DEFAULT_TIMER_MS) })}
    </Button>
  )
}

/** タブバーの上に出す、動いているタイマー。どの画面にいても見え、終わりを知らせる */
export function TimerBar() {
  const t = useT()
  const exercises = useExercises()
  const active = useTimer()

  if (!active) return null
  const name = exercises.find((e) => e.id === active.timer.exerciseId)?.name
  return (
    <div className="z-10 shrink-0 border-t border-border bg-surface">
      <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-3 py-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm">
            {name === undefined ? t('common.exercise') : exerciseName(name, t.lang)}
          </div>
          <div role="status" className="text-xs font-bold text-good">
            {active.remaining === 0 && t('timer.done')}
          </div>
        </div>
        <TimerControls remaining={active.remaining} />
      </div>
    </div>
  )
}
