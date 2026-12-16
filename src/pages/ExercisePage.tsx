// 種目の詳細: 概要（写真、使う筋肉、記録の推移と分析）、履歴、やり方。

import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAllSets, useExercises, useManiacMode, useMuscleOverrides, useToday } from '../app/context'
import { ExerciseMotion } from '../components/ExercisePhoto'
import { MuscleEditor } from '../components/MuscleEditor'
import { Button, Card, Segmented } from '../components/ui'
import type { ExerciseRow, SetRow } from '../db'
import { useT, type T } from '../i18n'
import { confidenceText, exerciseName, familyName, guideText, muscleName } from '../i18n/names'
import { addDays, diffDays, formatDay, formatFull, formatShort, weekdayName, type Ymd } from '../lib/date'
import { familyOf, type ExerciseFamily } from '../lib/exerciseFamilies'
import { guideOf, photoUrl, type GuideMatch } from '../lib/exerciseGuides'
import {
  EXERCISE_METRICS,
  e1rm,
  exerciseSeries,
  formatDelta,
  formatGrowth,
  formatKg,
  recordDates,
  RM_TABLE_REPS,
  RM_WINDOW_DAYS,
  rmBasis,
  summarizeTrend,
  TREND_WINDOW_DAYS,
  weightForReps,
  type ExerciseMetric,
} from '../lib/metrics'
import { suggestMuscles } from '../lib/muscleDictionary'
import { pubmedUrl, referenceOf } from '../lib/muscleReferences'
import { mainAndSub, toCoarse, toDetailed, type Weights } from '../lib/muscles'
import { EXERCISE_RESEARCH, type ExerciseResearch } from '../lib/muscleShares'
import { isDetailedId, parentOf, shares, type AnyMuscleId, type MuscleId } from '../lib/muscleTaxonomy'

type Tab = 'overview' | 'history' | 'guide'
type Range = '3m' | '1y' | 'all'
/** 使う筋肉の表示に渡すもの */
type MuscleProps = { weights: Weights; research?: ExerciseResearch; overridden: boolean }
const RANGE_DAYS: Record<Range, number | null> = { '3m': 90, '1y': 365, all: null }

const AXIS_TICK = { fill: 'var(--muted)', fontSize: 11 }
const toMs = (ymd: Ymd) => Date.parse(`${ymd}T00:00:00Z`)
const msToYmd = (ms: number) => new Date(ms).toISOString().slice(0, 10)

const setLabel = (s: Pick<SetRow, 'weightKg' | 'reps'>, t: T) =>
  s.weightKg > 0 ? `${s.weightKg} kg × ${s.reps}` : t('exercise.bodyweightSet', { reps: s.reps })

/** 1 セットを何セットと数えるか */
const formatSets = (v: number) => (Math.round(v * 100) / 100).toFixed(2)

/**
 * 筋肉ごとの割合（%）と、1 セットを何セットと数えるか。
 * detailed なら細かい筋肉ごと（% は値 ÷ 合計、セットは toDetailed の値）。
 * そうでなければ部位ごと（% は細かい筋肉の割合を部位ごとに足したもの、セットは toCoarse の値 =
 * 部位の中でいちばん大きい筋肉の値。集計と同じ数）。
 */
function ShareList({ weights, detailed }: { weights: Weights; detailed: boolean }) {
  const t = useT()
  const fine = toDetailed(weights)
  const counted: Partial<Record<AnyMuscleId, number>> = detailed ? fine : toCoarse(weights)
  const list = detailed ? shares(fine) : shares(groupSums(fine))
  if (list.length === 0) return <p className="text-sm text-muted">{t('exercise.musclesNone')}</p>
  const top = list[0].share
  return (
    <ul aria-label={t('exercise.sharesLabel')} className="flex flex-col gap-1">
      {list.map((s) => (
        <li key={s.id} className="grid grid-cols-[9rem_1fr_auto_auto] items-center gap-2 text-sm">
          {/* 折り返す（英語の「Pectoralis major (clavicular head)」などは、切ると頭の名前が見えなくなる） */}
          <span className="min-w-0 leading-tight wrap-break-word">
            {muscleName(s.id, t.lang)}
            {detailed && <span className="pl-1 text-[0.6875rem] text-muted">{muscleName(parentOf(s.id), t.lang)}</span>}
          </span>
          <span className="h-1.5 rounded-full bg-surface-2">
            <span className="block h-1.5 rounded-full bg-muscle" style={{ width: `${(s.share / top) * 100}%` }} />
          </span>
          <span className="tabular w-10 text-right">{Math.round(s.share * 100)}%</span>
          <span className="tabular w-9 text-right text-xs text-muted">{formatSets(counted[s.id] ?? 0)}</span>
        </li>
      ))}
    </ul>
  )
}

/** 細かい筋肉の値を、部位ごとに足す（部位ごとの % を出すため。数えるときは toCoarse を使う） */
function groupSums(fine: Partial<Record<AnyMuscleId, number>>): Partial<Record<MuscleId, number>> {
  const out: Partial<Record<MuscleId, number>> = {}
  for (const [id, v] of Object.entries(fine) as [AnyMuscleId, number][]) {
    const parent = parentOf(id)
    out[parent] = (out[parent] ?? 0) + v
  }
  return out
}

/** 研究にもとづく割合の、根拠の強さと文献 */
function Evidence({ research }: { research: ExerciseResearch }) {
  const t = useT()
  const base = research.sameAs ? EXERCISE_RESEARCH.get(research.sameAs) : undefined
  const refs = [...new Set([...research.refs, ...(base?.refs ?? [])])]
    .map(referenceOf)
    .filter((r) => r !== undefined)
  return (
    <div className="pt-2 text-xs text-muted">
      <p>
        {t('evidence.label')} <span className="font-bold text-text">{confidenceText(research, t.lang)}</span>
        {t('evidence.legend')}
      </p>
      {research.sameAs && <p>{t('evidence.sameAs', { name: exerciseName(research.sameAs, t.lang) })}</p>}
      {refs.length === 0 ? (
        <p>{t('evidence.noStudies')}</p>
      ) : (
        <details className="pt-1">
          <summary>{t('evidence.refs', { n: refs.length })}</summary>
          <ol className="flex flex-col gap-1.5 pt-1.5">
            {refs.map((r) => (
              <li key={r.id}>
                {r.authors} ({r.year}). {r.title} <i>{r.journal}</i>
                {r.volume ? ` ${r.volume}` : ''}.{' '}
                {r.doi && (
                  <a href={`https://doi.org/${r.doi}`} target="_blank" rel="noreferrer" className="text-accent">
                    DOI
                  </a>
                )}
                {r.doi && t('common.infoSep')}
                <a href={pubmedUrl(r.pmid)} target="_blank" rel="noreferrer" className="text-accent">
                  PubMed
                </a>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}

/**
 * 使う筋肉。研究の割合がある種目と、マニアモードでは割合（%）で、ほかは部位の主と補助で出す。
 * research は、利用者が紐付けを変えていない種目で、候補が研究の割合から来ているときだけ渡す。
 */
function MuscleLines({
  weights,
  research,
  overridden,
}: {
  weights: Weights
  research?: ExerciseResearch
  overridden: boolean
}) {
  const maniac = useManiacMode()
  const t = useT()
  const ownNote = overridden && <p className="pt-1 text-xs text-muted">{t('exercise.ownMapping')}</p>

  if (maniac || research) {
    // 部位ごとの紐付けを、細かい筋肉に配って見せているか
    const spread = maniac && !Object.keys(weights).some(isDetailedId)
    return (
      <div>
        <ShareList weights={weights} detailed={maniac} />
        <p className="pt-1 text-xs text-muted">
          {research
            ? maniac
              ? t('exercise.researchManiac')
              : t('exercise.researchCoarse')
            : spread
              ? t('exercise.spread')
              : ''}
          {/* 日本語は文をそのままつなげる。ほかの言語は間に空白を入れる */}
          {(research || spread) && t.lang !== 'ja' ? ' ' : ''}
          {maniac ? t('exercise.setsNoteManiac') : t('exercise.setsNote')}
        </p>
        {ownNote}
        {research && <Evidence research={research} />}
      </div>
    )
  }

  const { main: mainIds, sub: subIds } = mainAndSub(weights)
  const main = mainIds.map((id) => muscleName(id, t.lang))
  const sub = subIds.map((id) => muscleName(id, t.lang))
  if (main.length + sub.length === 0) return <p className="text-sm text-muted">{t('exercise.musclesNone')}</p>
  return (
    <div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-sm">
        {main.length > 0 && (
          <>
            <dt className="text-muted">{t('muscles.main')}</dt>
            <dd>{main.join(t('common.listSep'))}</dd>
          </>
        )}
        {sub.length > 0 && (
          <>
            <dt className="text-muted">{t('muscles.assist')}</dt>
            <dd>{sub.join(t('common.listSep'))}</dd>
          </>
        )}
      </dl>
      {ownNote}
    </div>
  )
}

/** 同じファミリーのバリエーションへのリンク。端末内 DB にある種目だけを出す */
function Variations({
  exercise,
  family,
  known,
}: {
  exercise: ExerciseRow
  family: ExerciseFamily
  known: ReadonlySet<string>
}) {
  const t = useT()
  const variations = family.variations.filter((v) => known.has(v.id))
  if (variations.length < 2) return null
  return (
    <div className="pt-3">
      <p className="text-xs text-muted">{t('exercise.variations', { name: familyName(family.name, t.lang) })}</p>
      <div className="flex flex-wrap gap-1.5 pt-1.5">
        {variations.map((v) =>
          v.id === exercise.id ? (
            <span
              key={v.id}
              aria-current="page"
              className="flex min-h-9 items-center rounded-full bg-button px-3 text-sm font-bold text-button-text"
            >
              {exerciseName(v.name, t.lang)}
            </span>
          ) : (
            // 戻るボタンで、詳細を開く前の画面に戻れるように履歴を置き換える
            <Link
              key={v.id}
              to={`/exercise/${v.id}`}
              replace
              className="flex min-h-9 items-center rounded-full border border-border px-3 text-sm active:bg-surface-2"
            >
              {exerciseName(v.name, t.lang)}
            </Link>
          ),
        )}
      </div>
    </div>
  )
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl bg-surface-2 p-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="tabular pt-0.5 text-lg font-bold">{value}</div>
      {note && <div className="tabular text-xs text-muted">{note}</div>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// 概要
// ---------------------------------------------------------------------------

/** 記録から計算した、回数ごとの RM（その回数をぎりぎり挙げられる重量）の表 */
function RmTable({ sets, exerciseId, today }: { sets: SetRow[]; exerciseId: string; today: Ymd }) {
  const t = useT()
  const basis = useMemo(() => rmBasis(sets, exerciseId, today), [sets, exerciseId, today])
  return (
    <Card>
      <h2 className="font-bold">{t('rm.title')}</h2>
      {basis ? (
        <>
          <dl className="grid grid-cols-3 gap-2 pt-3">
            {RM_TABLE_REPS.map((reps) => (
              <div key={reps} className="rounded-xl bg-surface-2 px-3 py-2">
                <dt className="text-xs text-muted">{reps}RM</dt>
                <dd className={`tabular font-bold ${reps === 1 ? 'text-accent' : ''}`}>
                  {formatKg(weightForReps(basis.oneRm, reps), 1)} kg
                </dd>
              </div>
            ))}
          </dl>
          <p className="pt-2 text-xs text-muted">
            {t('rm.note', {
              date: formatFull(basis.set.performedOn, t.lang),
              set: setLabel(basis.set, t),
              days: RM_WINDOW_DAYS,
            })}
          </p>
        </>
      ) : (
        <p className="pt-2 text-sm text-muted">{t('rm.empty')}</p>
      )}
    </Card>
  )
}

function Trend({ sets, exerciseId, today }: { sets: SetRow[]; exerciseId: string; today: Ymd }) {
  const t = useT()
  const lang = t.lang
  const [chosen, setChosen] = useState<ExerciseMetric | null>(null)
  const [range, setRange] = useState<Range>('3m')

  const series = useMemo(
    () => new Map(EXERCISE_METRICS.map((m) => [m.id, exerciseSeries(sets, exerciseId, m.id)])),
    [sets, exerciseId],
  )
  // 値が出る指標だけを選べるようにする（自重の種目なら最高回数だけ、など）
  const available = EXERCISE_METRICS.filter((m) => series.get(m.id)!.length > 0)
  const metric = available.find((m) => m.id === chosen) ?? available[0]
  if (!metric) return null

  const points = series.get(metric.id)!
  const summary = summarizeTrend(points, today)!
  const rangeDays = RANGE_DAYS[range]
  const shown = rangeDays === null ? points : points.filter((p) => p.date > addDays(today, -rangeDays))
  const data = shown.map((p) => ({ t: toMs(p.date), value: Number(p.value.toFixed(metric.digits)) }))
  const unit = metric.unit === 'kg' ? 'kg' : t('unit.reps')
  const fmt = (v: number) =>
    metric.unit === 'kg' ? `${formatKg(v, metric.digits)} kg` : t('common.reps', { n: formatKg(v, metric.digits) })

  const sinceBest = diffDays(today, summary.best.date)
  const comment =
    points.length === 1
      ? t('trend.oneDay')
      : summary.latest.date === summary.best.date
        ? t('trend.prLatest', { date: formatShort(summary.latest.date, lang) })
        : summary.perWeek !== null && summary.perWeek > 0
          ? t('trend.upward', { date: formatShort(summary.best.date, lang), days: TREND_WINDOW_DAYS })
          : t('trend.stalled', { n: sinceBest })

  return (
    <Card>
      <h2 className="font-bold">{t('trend.title')}</h2>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-3">
        {available.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={m.id === metric.id}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-sm ${
              m.id === metric.id ? 'bg-button font-bold text-button-text' : 'bg-surface-2 text-muted'
            }`}
            onClick={() => setChosen(m.id)}
          >
            {t(m.label)}
          </button>
        ))}
      </div>

      <div className="tabular flex items-baseline justify-between gap-2 pb-2">
        <div>
          <span className="text-2xl font-bold">{fmt(summary.latest.value)}</span>
          <span className="pl-2 text-sm text-muted">{formatDay(summary.latest.date, lang)}</span>
        </div>
        {summary.sincePrevious !== null && (
          <span
            className={`shrink-0 text-sm font-bold ${
              summary.sincePrevious > 0 ? 'text-good' : summary.sincePrevious < 0 ? 'text-danger' : 'text-muted'
            }`}
          >
            {t('trend.vsPrevious', { delta: formatDelta(summary.sincePrevious, metric.digits), unit })}
          </span>
        )}
      </div>

      <Segmented
        label={t('common.range')}
        value={range}
        onChange={setRange}
        options={[
          { value: '3m', label: t('range.3m') },
          { value: '1y', label: t('range.1y') },
          { value: 'all', label: t('range.all') },
        ]}
      />

      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">{t('common.noRecordsInRange')}</p>
      ) : (
        <div className="h-52 pt-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={(ms: number) => formatShort(msToYmd(ms), lang)}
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
                width={44}
                tickFormatter={(v: number) => formatKg(v)}
              />
              <ReferenceLine
                y={Number(summary.best.value.toFixed(metric.digits))}
                stroke="var(--good)"
                strokeDasharray="4 4"
                ifOverflow="extendDomain"
              />
              <Tooltip
                cursor={{ stroke: 'var(--muted)', strokeWidth: 1 }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-sm shadow-lg">
                      <div className="text-xs text-muted">{formatDay(msToYmd(payload[0].payload.t), lang)}</div>
                      <div className="tabular font-bold">{fmt(payload[0].payload.value)}</div>
                    </div>
                  ) : null
                }
              />
              <Line
                dataKey="value"
                type="linear"
                stroke="var(--accent)"
                strokeWidth={2}
                dot={data.length <= 30 ? { r: 3, fill: 'var(--accent)', strokeWidth: 0 } : false}
                activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="pt-1 text-xs text-muted">
        <span className="text-good">┄</span> {t('common.pr')}
      </p>

      <div className="grid grid-cols-3 gap-2 pt-3">
        <Tile label={t('common.pr')} value={fmt(summary.best.value)} note={formatFull(summary.best.date, lang)} />
        <Tile label={t('trend.growth30')} value={formatGrowth(summary.growth)} note={t('trend.vsPrev30')} />
        <Tile
          label={t('trend.recent')}
          value={summary.perWeek === null ? '—' : formatDelta(summary.perWeek, 1)}
          note={t('trend.perWeek', { unit, days: TREND_WINDOW_DAYS })}
        />
      </div>
      <p className="pt-3 text-sm">{comment}</p>

      <details className="pt-2 text-sm">
        <summary className="text-muted">{t('common.showTable')}</summary>
        <table className="tabular mt-2 w-full">
          <tbody>
            {[...shown].reverse().map((p) => (
              <tr key={p.date} className="border-b border-border">
                <td className="py-1.5">{formatDay(p.date, lang)}</td>
                <td className="py-1.5 text-right">{fmt(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  )
}

function Overview({
  exercise,
  sets,
  guide,
  muscles,
  today,
  knownIds,
}: {
  exercise: ExerciseRow
  sets: SetRow[]
  guide: GuideMatch | null
  muscles: MuscleProps
  today: Ymd
  /** 端末内 DB にある種目の id */
  knownIds: ReadonlySet<string>
}) {
  const t = useT()
  const lang = t.lang
  const name = exerciseName(exercise.name, lang)
  const family = familyOf(exercise.id)
  const days = new Set(sets.map((s) => s.performedOn))
  const lastDay = [...days].sort().pop()
  const heaviest = sets.reduce<SetRow | null>(
    (best, s) =>
      s.weightKg > 0 && (!best || s.weightKg > best.weightKg || (s.weightKg === best.weightKg && s.reps > best.reps))
        ? s
        : best,
    null,
  )
  const bestSet = sets.reduce<SetRow | null>(
    (best, s) => (s.weightKg * s.reps > (best ? best.weightKg * best.reps : 0) ? s : best),
    null,
  )

  return (
    <>
      <Card>
        {guide?.guide.photo && <ExerciseMotion photo={guide.guide.photo} name={name} />}
        <h2 className={`text-lg font-bold ${guide?.guide.photo ? 'pt-3' : ''}`}>{name}</h2>
        <div className="pt-1">
          <MuscleLines {...muscles} />
        </div>
        {family && <Variations exercise={exercise} family={family} known={knownIds} />}
      </Card>

      {sets.length === 0 ? (
        <Card className="text-center">
          <p className="py-2 text-muted">{t('exercise.noRecords')}</p>
          <Link to="/log" className="text-accent">
            {t('exercise.addInLog')}
          </Link>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Card>
              <div className="text-xs text-muted">{t('metric.maxWeight')}</div>
              <div className="tabular pt-0.5 text-xl font-bold">
                {heaviest ? `${heaviest.weightKg} kg` : t('common.bodyweight')}
              </div>
              <div className="tabular text-xs text-muted">
                {heaviest
                  ? t('exercise.heaviestNote', { n: heaviest.reps, date: formatFull(heaviest.performedOn, lang) })
                  : t('exercise.noWeight')}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-muted">{t('metric.bestSetVolume')}</div>
              <div className="tabular pt-0.5 text-xl font-bold">{bestSet ? setLabel(bestSet, t) : '—'}</div>
              <div className="tabular text-xs text-muted">
                {bestSet
                  ? t('exercise.bestSetNote', {
                      volume: formatKg(bestSet.weightKg * bestSet.reps),
                      date: formatFull(bestSet.performedOn, lang),
                    })
                  : ''}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-muted">{t('growth.trainedDays')}</div>
              <div className="tabular pt-0.5 text-xl font-bold">{t('exercise.days', { n: days.size })}</div>
              <div className="tabular text-xs text-muted">{t('exercise.totalSets', { n: sets.length })}</div>
            </Card>
            <Card>
              <div className="text-xs text-muted">{t('exercise.lastDone')}</div>
              <div className="tabular pt-0.5 text-xl font-bold">{lastDay ? formatDay(lastDay, lang) : '—'}</div>
              <div className="tabular text-xs text-muted">
                {lastDay
                  ? lastDay === today
                    ? t('common.today')
                    : t('exercise.daysAgo', { n: diffDays(today, lastDay) })
                  : ''}
              </div>
            </Card>
          </div>
          <RmTable sets={sets} exerciseId={exercise.id} today={today} />
          <Trend sets={sets} exerciseId={exercise.id} today={today} />
        </>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// 履歴
// ---------------------------------------------------------------------------

function History({ sets, exerciseId }: { sets: SetRow[]; exerciseId: string }) {
  const t = useT()
  const lang = t.lang
  const records = useMemo(() => recordDates(exerciseSeries(sets, exerciseId, 'e1rm')), [sets, exerciseId])
  const sessions = useMemo(() => {
    const map = new Map<Ymd, SetRow[]>()
    for (const s of [...sets].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
      const list = map.get(s.performedOn)
      if (list) list.push(s)
      else map.set(s.performedOn, [s])
    }
    return [...map].sort((a, b) => b[0].localeCompare(a[0]))
  }, [sets])

  if (sessions.length === 0) {
    return (
      <Card className="text-center">
        <p className="py-2 text-muted">{t('exercise.noRecords')}</p>
      </Card>
    )
  }

  return (
    <Card>
      <ul>
        {sessions.map(([date, rows]) => {
          const best = Math.max(0, ...rows.map((s) => e1rm(s.weightKg, s.reps) ?? 0))
          const volume = rows.reduce((sum, s) => sum + s.weightKg * s.reps, 0)
          return (
            <li key={date} className="border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <Link to={`/log?date=${date}`} className="font-bold">
                  {formatFull(date, lang)}
                  <span className="pl-1 font-normal text-muted">
                    {t('date.weekdayParen', { weekday: weekdayName(date, lang) })}
                  </span>
                </Link>
                {records.has(date) && (
                  <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-good">
                    {t('common.newPr')}
                  </span>
                )}
              </div>
              <ol className="tabular grid grid-cols-[1.5rem_auto_1fr] gap-x-2 pt-1 text-sm">
                {rows.map((s, i) => (
                  <li key={s.id} className="col-span-3 grid grid-cols-subgrid">
                    <span className="text-muted">{i + 1}</span>
                    <span className="text-right">{s.weightKg > 0 ? `${s.weightKg} kg` : t('common.bodyweight')}</span>
                    <span>{t('common.timesReps', { n: s.reps })}</span>
                  </li>
                ))}
              </ol>
              <p className="tabular pt-1 text-xs text-muted">
                {[
                  volume > 0 ? t('history.volume', { value: formatKg(volume) }) : '',
                  best > 0 ? t('common.e1rmValue', { value: formatKg(best, 1) }) : '',
                ]
                  .filter(Boolean)
                  .join(t('common.infoSep'))}
              </p>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// やり方
// ---------------------------------------------------------------------------

function Guide({
  exercise,
  guide,
  muscles,
}: {
  exercise: ExerciseRow
  guide: GuideMatch | null
  muscles: MuscleProps
}) {
  const t = useT()
  const lang = t.lang
  const [editing, setEditing] = useState(false)
  const text = guide ? guideText(guide.name, lang) : null
  const guideName = guide ? exerciseName(guide.name, lang) : ''
  return (
    <>
      {guide && text ? (
        <>
          {guide.name !== exercise.name && (
            <p className="px-1 text-xs text-muted">{t('guide.nearby', { name: guideName })}</p>
          )}
          {guide.guide.variantOf && (
            <p className="px-1 text-xs text-muted">
              {t('guide.variantOf', { base: exerciseName(guide.guide.variantOf.name, lang), name: guideName })}{' '}
              {text.difference}
            </p>
          )}
          {guide.guide.photo && (
            <div className="grid grid-cols-2 gap-2">
              {(['0', '1'] as const).map((kind) => (
                <figure key={kind}>
                  <img
                    src={photoUrl(guide.guide.photo!, kind)}
                    alt={t('guide.photoAlt', {
                      name: guideName,
                      phase: kind === '0' ? t('guide.phaseStart') : t('guide.phaseEnd'),
                    })}
                    className="aspect-[3/2] w-full rounded-xl bg-surface-2 object-cover"
                  />
                  <figcaption className="pt-1 text-center text-xs text-muted">
                    {kind === '0' ? t('guide.captionStart') : t('guide.captionEnd')}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          <Card>
            <h2 className="pb-2 font-bold">{t('guide.steps')}</h2>
            <ol className="flex flex-col gap-3">
              {text.steps.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <h2 className="pb-2 font-bold">{t('guide.tips')}</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              {text.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </Card>
        </>
      ) : (
        <Card className="text-center">
          <p className="py-2 text-muted">{t('guide.none')}</p>
          <p className="text-xs text-muted">{t('guide.noneHint')}</p>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between gap-2 pb-1">
          <h2 className="font-bold">{t('guide.muscles')}</h2>
          <button type="button" className="min-h-8 text-sm text-accent" onClick={() => setEditing(true)}>
            {t('common.change')}
          </button>
        </div>
        <MuscleLines {...muscles} />
      </Card>

      <p className="px-1 text-xs text-muted">{t('guide.safety')}</p>
      {editing && <MuscleEditor exercise={exercise} onClose={() => setEditing(false)} />}
    </>
  )
}

// ---------------------------------------------------------------------------

export function ExercisePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const t = useT()
  const today = useToday()
  const allSets = useAllSets()
  const exercises = useExercises()
  const overrides = useMuscleOverrides()
  const [tab, setTab] = useState<Tab>('overview')

  const exercise = exercises.find((e) => e.id === id)
  const sets = useMemo(() => (allSets ?? []).filter((s) => s.exerciseId === id), [allSets, id])
  const knownIds = useMemo(() => new Set(exercises.map((e) => e.id)), [exercises])

  // アプリの中から来たなら前の画面へ、直接開いたならホームへ
  const back = () => {
    if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1)
    else navigate('/')
  }

  const header = (title: string) => (
    <header className="flex items-center gap-1 pb-3 pt-2">
      <button
        type="button"
        aria-label={t('common.back')}
        className="h-11 w-11 shrink-0 rounded-xl text-2xl text-muted active:bg-surface-2"
        onClick={back}
      >
        ‹
      </button>
      <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{title}</h1>
    </header>
  )

  if (allSets === undefined || exercises.length === 0) return null
  if (!exercise) {
    return (
      <div>
        {header(t('common.exercise'))}
        <Card className="text-center">
          <p className="py-2 text-muted">{t('exercise.notFound')}</p>
          <Button className="mt-2 w-full" onClick={() => navigate('/')}>
            {t('common.backHome')}
          </Button>
        </Card>
      </div>
    )
  }

  const guide = guideOf(exercise)
  const override = overrides.get(exercise.id)
  const suggestion = suggestMuscles(exercise)
  const muscles: MuscleProps = override
    ? { weights: override, overridden: true }
    : { weights: suggestion.weights, research: suggestion.research, overridden: false }

  return (
    <div>
      {header(exerciseName(exercise.name, t.lang))}
      <div className="flex flex-col gap-3">
        <Segmented
          label={t('exercise.tabs')}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'overview', label: t('exercise.overview') },
            { value: 'history', label: t('exercise.history') },
            { value: 'guide', label: t('exercise.guide') },
          ]}
        />
        {tab === 'overview' && (
          <Overview
            exercise={exercise}
            sets={sets}
            guide={guide}
            muscles={muscles}
            today={today}
            knownIds={knownIds}
          />
        )}
        {tab === 'history' && <History sets={sets} exerciseId={exercise.id} />}
        {tab === 'guide' && <Guide exercise={exercise} guide={guide} muscles={muscles} />}
      </div>
    </div>
  )
}
