import { lazy, Suspense, useMemo, useState } from 'react'
import { diffDays, monthStart, weekStart, type Ymd } from '../lib/date'
import { FULL_SETS_PER_WEEK, fullScale, MUSCLES, muscleSets, type MuscleId } from '../lib/muscles'
import { useMuscleOverrides } from '../app/context'
import { ExerciseMuscleManager } from './MuscleEditor'
import { Card, Segmented } from './ui'

const BodyModel = lazy(() => import('./BodyModel'))

type Period = 'week' | 'month'

const formatSets = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

/** 期間内に鍛えた筋肉を、人体模型の色と一覧で見せる */
export function MuscleMap({
  sets,
  exercises,
  today,
}: {
  sets: { exerciseId: string; performedOn: Ymd }[]
  exercises: { id: string; name: string; bodyPart: string }[]
  today: Ymd
}) {
  const [period, setPeriod] = useState<Period>('week')
  const [selected, setSelected] = useState<MuscleId | null>(null)
  const [managing, setManaging] = useState(false)
  const overrides = useMuscleOverrides()

  const from = period === 'week' ? weekStart(today) : monthStart(today)
  const scale = fullScale(diffDays(today, from) + 1)
  const totals = useMemo(
    () => muscleSets(sets, exercises, from, today, overrides),
    [sets, exercises, from, today, overrides],
  )
  const levels = useMemo(
    () => Object.fromEntries(MUSCLES.map((m) => [m.id, totals[m.id] / scale])) as Record<MuscleId, number>,
    [totals, scale],
  )

  const worked = MUSCLES.filter((m) => totals[m.id] > 0).sort((a, b) => totals[b.id] - totals[a.id])
  const untouched = MUSCLES.filter((m) => totals[m.id] === 0)
  const selectedMuscle = MUSCLES.find((m) => m.id === selected)
  const toggle = (id: MuscleId) => setSelected(selected === id ? null : id)

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-bold">鍛えた部位</h2>
        <button type="button" className="min-h-8 shrink-0 text-sm text-accent" onClick={() => setManaging(true)}>
          種目との紐付け
        </button>
      </div>
      <p className="pb-2 text-xs text-muted">
        赤が濃いほどセット数が多い。主に使う筋肉は 1 セット、補助で使う筋肉は 0.5 セットと数える。
      </p>
      <Segmented
        label="期間"
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'week', label: '今週' },
          { value: 'month', label: '今月' },
        ]}
      />

      <div className="h-[26rem]">
        <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted">読み込み中…</div>}>
          <BodyModel levels={levels} selected={selected} onSelect={setSelected} />
        </Suspense>
      </div>
      <p className="tabular min-h-5 text-center text-sm" aria-live="polite">
        {selectedMuscle ? (
          <>
            <span className="font-bold">{selectedMuscle.name}</span>
            <span className="pl-2 text-muted">{formatSets(totals[selectedMuscle.id])} セット</span>
          </>
        ) : (
          <span className="text-xs text-muted">ドラッグで回転、2 本指か ＋ − で拡大、タップで名前</span>
        )}
      </p>

      {worked.length === 0 ? (
        <p className="py-4 text-center text-muted">この期間の記録はまだありません。</p>
      ) : (
        <ul className="pt-3">
          {worked.map((m) => {
            const value = totals[m.id]
            return (
              <li key={m.id}>
                <button
                  type="button"
                  aria-pressed={selected === m.id}
                  className={`grid w-full grid-cols-[9.5rem_1fr_auto] items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${
                    selected === m.id ? 'bg-surface-2' : ''
                  }`}
                  onClick={() => toggle(m.id)}
                >
                  <span className="truncate">{m.name}</span>
                  <span className="h-2 rounded-full bg-surface-2">
                    <span
                      className="block h-2 rounded-full bg-muscle"
                      style={{ width: `${Math.min(100, (value / scale) * 100)}%` }}
                    />
                  </span>
                  <span className="tabular w-16 text-right">
                    {formatSets(value)}
                    {value >= scale && <span className="pl-1 text-xs text-muted">多め</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {untouched.length > 0 && worked.length > 0 && (
        <div className="mt-2 border-t border-border pt-3">
          <h3 className="text-xs text-muted">まだ鍛えていない部位</h3>
          <div className="flex flex-wrap gap-1.5 pt-1.5">
            {untouched.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={selected === m.id}
                className={`rounded-full border border-border px-2.5 py-1 text-xs ${
                  selected === m.id ? 'bg-surface-2 font-bold' : ''
                }`}
                onClick={() => toggle(m.id)}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="pt-3 text-xs text-muted">
        棒は、週あたり {FULL_SETS_PER_WEEK} セットで端まで伸びる（今月は経過した週の数に合わせる）。
      </p>
      <p className="pt-2 text-[0.6875rem] leading-snug text-muted">
        模型: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0
        International（形状を簡略化し、収録のない広背筋と腹直筋は周囲の形状から補って使用）
      </p>
      {managing && <ExerciseMuscleManager onClose={() => setManaging(false)} />}
    </Card>
  )
}
