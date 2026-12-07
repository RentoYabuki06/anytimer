// 種目の詳細: 概要（写真、使う筋肉、記録の推移と分析）、履歴、やり方。

import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAllSets, useExercises, useManiacMode, useMuscleOverrides, useToday } from '../app/context'
import { ExerciseMotion } from '../components/ExercisePhoto'
import { MuscleEditor } from '../components/MuscleEditor'
import { Button, Card, Segmented } from '../components/ui'
import type { ExerciseRow, SetRow } from '../db'
import { addDays, diffDays, formatDay, formatShort, type Ymd } from '../lib/date'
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
  summarizeTrend,
  TREND_WINDOW_DAYS,
  type ExerciseMetric,
} from '../lib/metrics'
import { suggestMuscles } from '../lib/muscleDictionary'
import { pubmedUrl, referenceOf } from '../lib/muscleReferences'
import { mainAndSub, toCoarse, toDetailed, type Weights } from '../lib/muscles'
import { confidenceLabel, EXERCISE_RESEARCH, type ExerciseResearch } from '../lib/muscleShares'
import { isDetailedId, muscleName, parentOf, shares, type AnyMuscleId, type MuscleId } from '../lib/muscleTaxonomy'

type Tab = 'overview' | 'history' | 'guide'
type Range = '3m' | '1y' | 'all'
/** 使う筋肉の表示に渡すもの */
type MuscleProps = { weights: Weights; research?: ExerciseResearch; overridden: boolean }
const RANGE_DAYS: Record<Range, number | null> = { '3m': 90, '1y': 365, all: null }

const AXIS_TICK = { fill: 'var(--muted)', fontSize: 11 }
const toMs = (ymd: Ymd) => Date.parse(`${ymd}T00:00:00Z`)
const msToYmd = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** 例: 2026/10/15 */
const formatFull = (ymd: Ymd) => ymd.replaceAll('-', '/')
const setLabel = (s: Pick<SetRow, 'weightKg' | 'reps'>) =>
  s.weightKg > 0 ? `${s.weightKg} kg × ${s.reps}` : `自重 × ${s.reps}`

/** 1 セットを何セットと数えるか */
const formatSets = (v: number) => (Math.round(v * 100) / 100).toFixed(2)

/**
 * 筋肉ごとの割合（%）と、1 セットを何セットと数えるか。
 * detailed なら細かい筋肉ごと（% は値 ÷ 合計、セットは toDetailed の値）。
 * そうでなければ部位ごと（% は細かい筋肉の割合を部位ごとに足したもの、セットは toCoarse の値 =
 * 部位の中でいちばん大きい筋肉の値。集計と同じ数）。
 */
function ShareList({ weights, detailed }: { weights: Weights; detailed: boolean }) {
  const fine = toDetailed(weights)
  const counted: Partial<Record<AnyMuscleId, number>> = detailed ? fine : toCoarse(weights)
  const list = detailed ? shares(fine) : shares(groupSums(fine))
  if (list.length === 0) return <p className="text-sm text-muted">使う筋肉: 紐付けなし</p>
  const top = list[0].share
  return (
    <ul aria-label="使う筋肉の割合" className="flex flex-col gap-1">
      {list.map((s) => (
        <li key={s.id} className="grid grid-cols-[9rem_1fr_auto_auto] items-center gap-2 text-sm">
          <span className="truncate">
            {muscleName(s.id)}
            {detailed && <span className="pl-1 text-[0.6875rem] text-muted">{muscleName(parentOf(s.id))}</span>}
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
  const base = research.sameAs ? EXERCISE_RESEARCH.get(research.sameAs) : undefined
  const refs = [...new Set([...research.refs, ...(base?.refs ?? [])])]
    .map(referenceOf)
    .filter((r) => r !== undefined)
  return (
    <div className="pt-2 text-xs text-muted">
      <p>
        根拠の強さ: <span className="font-bold text-text">{confidenceLabel(research)}</span>
        （A 複数の研究 / B 1 つの研究・間接的 / C 推定）
      </p>
      {research.sameAs && <p>この種目の割合は、研究メモで「{research.sameAs}」と同じとしています。</p>}
      {refs.length === 0 ? (
        <p>この種目を直接調べた研究は見つかっていません（体の仕組みやほかの種目からの推定）。</p>
      ) : (
        <details className="pt-1">
          <summary>文献（{refs.length} 件）</summary>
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
                {r.doi && ' ・ '}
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
  const ownNote = overridden && <p className="pt-1 text-xs text-muted">自分で決めた紐付けを出しています。</p>

  if (maniac || research) {
    // 部位ごとの紐付けを、細かい筋肉に配って見せているか
    const spread = maniac && !Object.keys(weights).some(isDetailedId)
    return (
      <div>
        <ShareList weights={weights} detailed={maniac} />
        <p className="pt-1 text-xs text-muted">
          {research
            ? maniac
              ? '研究にもとづく、1 セットの刺激の配分（%）です。'
              : '% は、研究にもとづく細かい筋肉の割合を部位ごとに足したものです。'
            : spread
              ? '部位ごとの紐付けを、決まった割合で細かい筋肉に分けて出しています。'
              : ''}
          {maniac
            ? '右の数字は 1 セットを何セットと数えるか（いちばん大きい筋肉を 1 とした比）。'
            : '右の数字は 1 セットを何セットと数えるか（部位の中でいちばん多く使う筋肉の値。いちばん大きい筋肉を 1 とした比）。'}
        </p>
        {ownNote}
        {research && <Evidence research={research} />}
      </div>
    )
  }

  const { main: mainIds, sub: subIds } = mainAndSub(weights)
  const main = mainIds.map(muscleName)
  const sub = subIds.map(muscleName)
  if (main.length + sub.length === 0) return <p className="text-sm text-muted">使う筋肉: 紐付けなし</p>
  return (
    <div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-sm">
        {main.length > 0 && (
          <>
            <dt className="text-muted">メイン</dt>
            <dd>{main.join('、')}</dd>
          </>
        )}
        {sub.length > 0 && (
          <>
            <dt className="text-muted">補助</dt>
            <dd>{sub.join('、')}</dd>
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
  const variations = family.variations.filter((v) => known.has(v.id))
  if (variations.length < 2) return null
  return (
    <div className="pt-3">
      <p className="text-xs text-muted">{family.name}のバリエーション</p>
      <div className="flex flex-wrap gap-1.5 pt-1.5">
        {variations.map((v) =>
          v.id === exercise.id ? (
            <span
              key={v.id}
              aria-current="page"
              className="flex min-h-9 items-center rounded-full bg-button px-3 text-sm font-bold text-button-text"
            >
              {v.name}
            </span>
          ) : (
            // 戻るボタンで、詳細を開く前の画面に戻れるように履歴を置き換える
            <Link
              key={v.id}
              to={`/exercise/${v.id}`}
              replace
              className="flex min-h-9 items-center rounded-full border border-border px-3 text-sm active:bg-surface-2"
            >
              {v.name}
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

function Trend({ sets, exerciseId, today }: { sets: SetRow[]; exerciseId: string; today: Ymd }) {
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
  const fmt = (v: number) => `${formatKg(v, metric.digits)} ${metric.unit}`

  const sinceBest = diffDays(today, summary.best.date)
  const comment =
    points.length === 1
      ? 'まだ 1 日ぶんの記録です。続けて記録すると、伸びの傾向が出ます。'
      : summary.latest.date === summary.best.date
        ? `直近のトレーニング（${formatShort(summary.latest.date)}）で自己ベストを出しています。`
        : summary.perWeek !== null && summary.perWeek > 0
          ? `自己ベスト（${formatShort(summary.best.date)}）には届いていませんが、直近 ${TREND_WINDOW_DAYS} 日は上向きです。`
          : `自己ベストを ${sinceBest} 日更新していません。重量・回数・セット数のどれかを少しだけ増やしてみましょう。`

  return (
    <Card>
      <h2 className="font-bold">記録の推移</h2>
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
            {m.label}
          </button>
        ))}
      </div>

      <div className="tabular flex items-baseline justify-between gap-2 pb-2">
        <div>
          <span className="text-2xl font-bold">{fmt(summary.latest.value)}</span>
          <span className="pl-2 text-sm text-muted">{formatDay(summary.latest.date)}</span>
        </div>
        {summary.sincePrevious !== null && (
          <span
            className={`shrink-0 text-sm font-bold ${
              summary.sincePrevious > 0 ? 'text-good' : summary.sincePrevious < 0 ? 'text-danger' : 'text-muted'
            }`}
          >
            前回比 {formatDelta(summary.sincePrevious, metric.digits)} {metric.unit}
          </span>
        )}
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

      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">この期間の記録はありません。</p>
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
                      <div className="text-xs text-muted">{formatDay(msToYmd(payload[0].payload.t))}</div>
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
        <span className="text-good">┄</span> 自己ベスト
      </p>

      <div className="grid grid-cols-3 gap-2 pt-3">
        <Tile label="自己ベスト" value={fmt(summary.best.value)} note={formatFull(summary.best.date)} />
        <Tile label="30 日の伸び率" value={formatGrowth(summary.growth)} note="前の 30 日比" />
        <Tile
          label="最近の傾向"
          value={summary.perWeek === null ? '—' : formatDelta(summary.perWeek, 1)}
          note={`${metric.unit} / 週（${TREND_WINDOW_DAYS} 日）`}
        />
      </div>
      <p className="pt-3 text-sm">{comment}</p>

      <details className="pt-2 text-sm">
        <summary className="text-muted">表で見る</summary>
        <table className="tabular mt-2 w-full">
          <tbody>
            {[...shown].reverse().map((p) => (
              <tr key={p.date} className="border-b border-border">
                <td className="py-1.5">{formatDay(p.date)}</td>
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
        {guide?.guide.photo && <ExerciseMotion photo={guide.guide.photo} name={exercise.name} />}
        <h2 className={`text-lg font-bold ${guide?.guide.photo ? 'pt-3' : ''}`}>{exercise.name}</h2>
        <div className="pt-1">
          <MuscleLines {...muscles} />
        </div>
        {family && <Variations exercise={exercise} family={family} known={knownIds} />}
      </Card>

      {sets.length === 0 ? (
        <Card className="text-center">
          <p className="py-2 text-muted">この種目の記録はまだありません。</p>
          <Link to="/log" className="text-accent">
            記録タブで種目を追加する
          </Link>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Card>
              <div className="text-xs text-muted">最重量</div>
              <div className="tabular pt-0.5 text-xl font-bold">
                {heaviest ? `${heaviest.weightKg} kg` : '自重'}
              </div>
              <div className="tabular text-xs text-muted">
                {heaviest ? `× ${heaviest.reps} 回・${formatFull(heaviest.performedOn)}` : '重量の記録なし'}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-muted">ベストセット</div>
              <div className="tabular pt-0.5 text-xl font-bold">{bestSet ? setLabel(bestSet) : '—'}</div>
              <div className="tabular text-xs text-muted">
                {bestSet ? `${formatKg(bestSet.weightKg * bestSet.reps)} kg・${formatFull(bestSet.performedOn)}` : ''}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-muted">トレーニングした日</div>
              <div className="tabular pt-0.5 text-xl font-bold">{days.size} 日</div>
              <div className="tabular text-xs text-muted">全 {sets.length} セット</div>
            </Card>
            <Card>
              <div className="text-xs text-muted">最後に行った日</div>
              <div className="tabular pt-0.5 text-xl font-bold">{lastDay ? formatDay(lastDay) : '—'}</div>
              <div className="tabular text-xs text-muted">
                {lastDay ? (lastDay === today ? '今日' : `${diffDays(today, lastDay)} 日前`) : ''}
              </div>
            </Card>
          </div>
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
        <p className="py-2 text-muted">この種目の記録はまだありません。</p>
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
                  {formatFull(date)}
                  <span className="pl-1 font-normal text-muted">{formatDay(date).replace(/^[^（]*/, '')}</span>
                </Link>
                {records.has(date) && (
                  <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-good">
                    ▲ 自己ベスト更新
                  </span>
                )}
              </div>
              <ol className="tabular grid grid-cols-[1.5rem_auto_1fr] gap-x-2 pt-1 text-sm">
                {rows.map((s, i) => (
                  <li key={s.id} className="col-span-3 grid grid-cols-subgrid">
                    <span className="text-muted">{i + 1}</span>
                    <span className="text-right">{s.weightKg > 0 ? `${s.weightKg} kg` : '自重'}</span>
                    <span>× {s.reps} 回</span>
                  </li>
                ))}
              </ol>
              <p className="tabular pt-1 text-xs text-muted">
                {[
                  volume > 0 ? `総ボリューム ${formatKg(volume)} kg` : '',
                  best > 0 ? `推定 1RM ${formatKg(best, 1)} kg` : '',
                ]
                  .filter(Boolean)
                  .join(' ・ ')}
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
  const [editing, setEditing] = useState(false)
  return (
    <>
      {guide ? (
        <>
          {guide.name !== exercise.name && (
            <p className="px-1 text-xs text-muted">近い種目「{guide.name}」の写真と解説を出しています。</p>
          )}
          {guide.guide.variantOf && (
            <p className="px-1 text-xs text-muted">
              写真と手順は「{guide.guide.variantOf.name}」のものです。{guide.name}との違い:{' '}
              {guide.guide.variantOf.difference}
            </p>
          )}
          {guide.guide.photo && (
            <div className="grid grid-cols-2 gap-2">
              {(['0', '1'] as const).map((kind) => (
                <figure key={kind}>
                  <img
                    src={photoUrl(guide.guide.photo!, kind)}
                    alt={`${guide.name}の${kind === '0' ? '開始' : '終了'}の姿勢`}
                    className="aspect-[3/2] w-full rounded-xl bg-surface-2 object-cover"
                  />
                  <figcaption className="pt-1 text-center text-xs text-muted">
                    {kind === '0' ? '① 開始' : '② 終了'}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          <Card>
            <h2 className="pb-2 font-bold">手順</h2>
            <ol className="flex flex-col gap-3">
              {guide.guide.steps.map((step, i) => (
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
            <h2 className="pb-2 font-bold">コツと注意点</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              {guide.guide.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </Card>
        </>
      ) : (
        <Card className="text-center">
          <p className="py-2 text-muted">この種目の解説はまだありません。</p>
          <p className="text-xs text-muted">
            一般的な種目名（例: ベンチプレス、ラットプルダウン）を含む名前にすると、写真と解説が出ます。
          </p>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between gap-2 pb-1">
          <h2 className="font-bold">使う筋肉</h2>
          <button type="button" className="min-h-8 text-sm text-accent" onClick={() => setEditing(true)}>
            変える
          </button>
        </div>
        <MuscleLines {...muscles} />
      </Card>

      <p className="px-1 text-xs text-muted">
        痛みや違和感があるときは中止してください。重い重量を扱うときは、セーフティバーや補助を使いましょう。
      </p>
      {editing && <MuscleEditor exercise={exercise} onClose={() => setEditing(false)} />}
    </>
  )
}

// ---------------------------------------------------------------------------

export function ExercisePage() {
  const { id } = useParams()
  const navigate = useNavigate()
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
        aria-label="戻る"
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
        {header('種目')}
        <Card className="text-center">
          <p className="py-2 text-muted">種目が見つかりません。</p>
          <Button className="mt-2 w-full" onClick={() => navigate('/')}>
            ホームに戻る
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
      {header(exercise.name)}
      <div className="flex flex-col gap-3">
        <Segmented
          label="表示する内容"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'overview', label: '概要' },
            { value: 'history', label: '履歴' },
            { value: 'guide', label: 'やり方' },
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
