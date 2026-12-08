import { lazy, Suspense, useMemo, useState } from 'react'
import { diffDays, monthStart, weekStart, type Ymd } from '../lib/date'
import {
  detailedMuscleSets,
  DETAILED_MUSCLES,
  FULL_SETS_PER_WEEK,
  fullScale,
  MUSCLES,
  muscleSets,
  type AnyMuscleId,
} from '../lib/muscles'
import { childrenOf, isCoarseId, parentOf } from '../lib/muscleTaxonomy'
import { modelCoverage } from '../lib/bodyMeshes'
import { useManiacMode, useMuscleOverrides } from '../app/context'
import { useT } from '../i18n'
import { muscleName } from '../i18n/names'
import { ExerciseMuscleManager } from './MuscleEditor'
import { Card, Segmented } from './ui'

const BodyModel = lazy(() => import('./BodyModel'))

type Period = 'week' | 'month'

const formatSets = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

/** 一覧の 1 行（名前、棒、セット数）。nested は、マニアモードで部位の下に並べる細かい筋肉 */
function BarRow({
  name,
  value,
  scale,
  selected,
  nested = false,
  onClick,
}: {
  name: string
  value: number
  scale: number
  selected: boolean
  nested?: boolean
  onClick: () => void
}) {
  const t = useT()
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`grid w-full items-center gap-2 rounded-lg px-2 text-left ${
        nested ? 'grid-cols-[8.5rem_1fr_auto] py-1 pl-6 text-xs' : 'grid-cols-[9.5rem_1fr_auto] py-1.5 text-sm'
      } ${selected ? 'bg-surface-2' : ''}`}
      onClick={onClick}
    >
      {/* 折り返す（英語の「Triceps brachii (lateral head)」などは、切ると頭の名前が見えなくなる） */}
      <span className={`min-w-0 leading-tight wrap-break-word ${nested ? 'text-muted' : ''}`}>{name}</span>
      <span className={`rounded-full bg-surface-2 ${nested ? 'h-1.5' : 'h-2'}`}>
        <span
          className={`block rounded-full bg-muscle ${nested ? 'h-1.5 opacity-70' : 'h-2'}`}
          style={{ width: `${Math.min(100, (value / scale) * 100)}%` }}
        />
      </span>
      <span className="tabular w-16 text-right">
        {formatSets(value)}
        {value >= scale && <span className="pl-1 text-xs text-muted">{t('map.many')}</span>}
      </span>
    </button>
  )
}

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
  const t = useT()
  const name = (id: AnyMuscleId) => muscleName(id, t.lang)
  const [period, setPeriod] = useState<Period>('week')
  const [picked, setSelected] = useState<AnyMuscleId | null>(null)
  const [managing, setManaging] = useState(false)
  const overrides = useMuscleOverrides()
  const maniac = useManiacMode()
  // マニアモードを切ったときに細かい筋肉を選んでいたら、属する部位を選んでいる扱いにする
  const selected = picked && !maniac && !isCoarseId(picked) ? parentOf(picked) : picked

  const from = period === 'week' ? weekStart(today) : monthStart(today)
  const scale = fullScale(diffDays(today, from) + 1)
  const totals = useMemo(
    () => muscleSets(sets, exercises, from, today, overrides),
    [sets, exercises, from, today, overrides],
  )
  /** マニアモードの、細かい筋肉ごとのセット数 */
  const detailed = useMemo(
    () => (maniac ? detailedMuscleSets(sets, exercises, from, today, overrides) : null),
    [maniac, sets, exercises, from, today, overrides],
  )
  // 模型の色: メッシュは細かい筋肉ごと。マニアモードでは細かい筋肉の数で塗り、切っているときは属する部位の数で塗る
  const levels = useMemo(() => {
    const out: Partial<Record<AnyMuscleId, number>> = {}
    for (const m of MUSCLES) out[m.id] = totals[m.id] / scale
    if (detailed) for (const m of DETAILED_MUSCLES) out[m.id] = detailed[m.id] / scale
    return out
  }, [totals, detailed, scale])

  const worked = MUSCLES.filter((m) => totals[m.id] > 0).sort((a, b) => totals[b.id] - totals[a.id])
  // マニアモードを切っているときは、マニアモードで足した部位を「まだ鍛えていない部位」に出さない（従来の画面のまま）
  const untouched = detailed
    ? DETAILED_MUSCLES.filter((m) => detailed[m.id] === 0)
    : MUSCLES.filter((m) => totals[m.id] === 0 && !m.detailOnly)
  const valueOf = (id: AnyMuscleId) => (isCoarseId(id) ? totals[id] : (detailed?.[id] ?? 0))
  const toggle = (id: AnyMuscleId) => setSelected(selected === id ? null : id)
  /** 選んだ部位の中の、細かい筋肉のセット数（マニアモードで部位を選んだとき） */
  const selectedChildren =
    detailed && selected && isCoarseId(selected)
      ? childrenOf(selected)
          .filter((c) => detailed[c.id] > 0)
          .sort((a, b) => detailed[b.id] - detailed[a.id])
      : []

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-bold">{t('map.title')}</h2>
        <button type="button" className="min-h-8 shrink-0 text-sm text-accent" onClick={() => setManaging(true)}>
          {t('map.manage')}
        </button>
      </div>
      <p className="pb-2 text-xs text-muted">{maniac ? t('map.noteManiac') : t('map.note')}</p>
      <Segmented
        label={t('common.period')}
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'week', label: t('period.week') },
          { value: 'month', label: t('period.month') },
        ]}
      />

      <div className="h-[26rem]">
        <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted">{t('common.loading')}</div>}>
          <BodyModel levels={levels} selected={selected} onSelect={setSelected} />
        </Suspense>
      </div>
      <p className="tabular min-h-5 text-center text-sm" aria-live="polite">
        {selected ? (
          <>
            <span className="font-bold">{name(selected)}</span>
            <span className="pl-2 text-muted">{t('map.sets', { n: formatSets(valueOf(selected)) })}</span>
            {!isCoarseId(selected) && (
              <span className="pl-2 text-xs text-muted">{t('map.parent', { name: name(parentOf(selected)) })}</span>
            )}
            {modelCoverage(selected) === 'parent' && (
              <span className="block text-xs text-muted">
                {t('map.coverageParent', { name: name(parentOf(selected)) })}
              </span>
            )}
            {modelCoverage(selected) === 'none' && (
              <span className="block text-xs text-muted">{t('map.coverageNone')}</span>
            )}
            {selectedChildren.length > 0 && (
              <span className="block text-xs text-muted">
                {selectedChildren.map((c) => `${name(c.id)} ${formatSets(detailed![c.id])}`).join(t('common.listSep'))}
              </span>
            )}
          </>
        ) : (
          <span className="text-xs text-muted">{t('map.hint')}</span>
        )}
      </p>

      {worked.length === 0 ? (
        <p className="py-4 text-center text-muted">{t('map.empty')}</p>
      ) : (
        <ul className="pt-3">
          {worked.map((m) => {
            // マニアモードでは、細かい筋肉ごとの数だけを出す（部位の数と並べると、数え方の違いで食い違って見えるため）。
            // 筋肉が 1 つだけの部位は、その筋肉の行だけにする。
            if (detailed) {
              const children = childrenOf(m.id)
                .filter((c) => detailed[c.id] > 0)
                .sort((a, b) => detailed[b.id] - detailed[a.id])
              const only = childrenOf(m.id).length === 1
              return (
                <li key={m.id}>
                  {!only && (
                    <button
                      type="button"
                      onClick={() => toggle(m.id)}
                      aria-pressed={selected === m.id}
                      className={`pt-2 text-xs font-bold ${selected === m.id ? 'text-accent' : 'text-muted'}`}
                    >
                      {name(m.id)}
                    </button>
                  )}
                  <ul aria-label={t('map.breakdown', { name: name(m.id) })}>
                    {children.map((c) => (
                      <li key={c.id}>
                        <BarRow
                          nested={!only}
                          name={name(c.id)}
                          value={detailed[c.id]}
                          scale={scale}
                          selected={selected === c.id}
                          onClick={() => toggle(c.id)}
                        />
                      </li>
                    ))}
                  </ul>
                </li>
              )
            }
            return (
              <li key={m.id}>
                <BarRow
                  name={name(m.id)}
                  value={totals[m.id]}
                  scale={scale}
                  selected={selected === m.id}
                  onClick={() => toggle(m.id)}
                />
              </li>
            )
          })}
        </ul>
      )}

      {untouched.length > 0 && worked.length > 0 && (
        <div className="mt-2 border-t border-border pt-3">
          <h3 className="text-xs text-muted">{t('map.untouched')}</h3>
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
                {name(m.id)}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="pt-3 text-xs text-muted">{t('map.barNote', { n: FULL_SETS_PER_WEEK })}</p>
      <p className="pt-2 text-[0.6875rem] leading-snug text-muted">{t('map.credit')}</p>
      {managing && <ExerciseMuscleManager onClose={() => setManaging(false)} />}
    </Card>
  )
}
