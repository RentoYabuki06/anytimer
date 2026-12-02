import { useCallback, useEffect, useMemo, useState } from 'react'
import { PENDING_JOIN_KEY } from '../app/AppProvider'
import { useAllSets, useApp, useExercises, useProfile, useToday } from '../app/context'
import { Button, Card, PageTitle, Segmented } from '../components/ui'
import { PRESET_EXERCISES } from '../db/presets'
import { mockFriends } from '../db/seed'
import { monthStart, weekStart } from '../lib/date'
import { statsFromSets, type GroupStats } from '../lib/groupStats'
import {
  countDaysInRange,
  formatGrowth,
  formatKg,
  growthRate,
  sumInRange,
  weeklyStreak,
} from '../lib/metrics'
import { supabase } from '../lib/supabase'

interface Group {
  id: string
  name: string
  invite_code: string
}

/** ローカルモードで見せる、架空のグループ */
const MOCK_GROUP: Group = { id: 'mock', name: 'モックのグループ', invite_code: '' }

type Metric = 'growth' | 'streak' | 'count' | 'volume'
type Period = 'week' | 'month'

const METRICS: { value: Metric; label: string }[] = [
  { value: 'growth', label: '伸び率' },
  { value: 'streak', label: '継続' },
  { value: 'count', label: '回数' },
  { value: 'volume', label: '総挙上量' },
]

const METRIC_NOTE: Record<Metric, string> = {
  growth: '推定 1RM の、直近 30 日の最高値 ÷ その前の 30 日の最高値',
  streak: '週の目標回数を連続で達成している週数',
  count: 'トレーニングした日数',
  volume: '重量 × 回数の合計',
}

const SELECTED_GROUP_KEY = 'anytimer:group'

export function RankingPage() {
  const { userId, mode, sync } = useApp()
  const todayYmd = useToday()
  const exercises = useExercises()
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [groupId, setGroupId] = useState(() => localStorage.getItem(SELECTED_GROUP_KEY))
  const [remoteStats, setStats] = useState<GroupStats | null>(null)
  const [metric, setMetric] = useState<Metric>('growth')
  const [period, setPeriod] = useState<Period>('week')
  const [exerciseId, setExerciseId] = useState(PRESET_EXERCISES[0].id)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [managing, setManaging] = useState(false)

  const group = mode === 'local' ? MOCK_GROUP : (groups?.find((g) => g.id === groupId) ?? groups?.[0] ?? null)

  // ローカルモード: 自分の端末内の記録と、架空の友人の記録からランキングを作る
  const ownSets = useAllSets()
  const profile = useProfile()
  const mockStats = useMemo(() => {
    if (mode !== 'local') return null
    const me = {
      member: {
        user_id: userId,
        display_name: profile.displayName || 'あなた',
        avatar_url: null,
        weekly_goal: profile.weeklyGoal,
      },
      sets: ownSets ?? [],
    }
    return statsFromSets([me, ...mockFriends(todayYmd)], exerciseId)
  }, [mode, userId, profile, ownSets, todayYmd, exerciseId])
  const stats = mode === 'local' ? mockStats : remoteStats

  const loadGroups = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.from('groups').select('id, name, invite_code').order('created_at')
    if (error) setError(`グループの取得に失敗しました: ${error.message}`)
    else setGroups(data)
  }, [])

  useEffect(() => {
    void loadGroups()
  }, [loadGroups])

  const loadStats = useCallback(async () => {
    if (!supabase || !group) return
    setLoading(true)
    setError(null)
    // 自分の未送信の記録を先に送っておく（ランキングはサーバーの記録から作るため）
    await sync.request()
    const { data, error } = await supabase.rpc('group_daily_stats', {
      p_group: group.id,
      p_exercise: exerciseId,
    })
    if (error) setError(`ランキングの取得に失敗しました: ${error.message}`)
    else setStats(data as GroupStats)
    setLoading(false)
  }, [group, exerciseId, sync])

  useEffect(() => {
    void loadStats()
  }, [loadStats])

  const from = period === 'week' ? weekStart(todayYmd) : monthStart(todayYmd)

  const rows = useMemo(() => {
    if (!stats) return []
    const scored = stats.members.map((m) => {
      const days = stats.days.filter((x) => x.u === m.user_id)
      const dates = days.map((x) => x.d)
      const volume = days.map((x) => ({ date: x.d, value: Number(x.v) }))
      const best = stats.e1rm.filter((x) => x.u === m.user_id).map((x) => ({ date: x.d, value: Number(x.e) }))
      let score: number | null
      let text: string
      if (metric === 'growth') {
        score = growthRate(best, todayYmd)
        text = formatGrowth(score)
      } else if (metric === 'streak') {
        score = weeklyStreak(dates, m.weekly_goal, todayYmd)
        text = `${score} 週`
      } else if (metric === 'count') {
        score = countDaysInRange(dates, from, todayYmd)
        text = `${score} 回`
      } else {
        score = sumInRange(volume, from, todayYmd)
        text = `${formatKg(score)} kg`
      }
      return { ...m, score, text }
    })
    scored.sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity))
    // 同じ値は同じ順位にする（その値の先頭の位置が順位）。値がない人には順位を付けない
    return scored.map((r) => ({
      ...r,
      rank: r.score === null ? null : scored.findIndex((x) => x.score === r.score) + 1,
    }))
  }, [stats, metric, from, todayYmd])

  return (
    <div className="flex flex-col gap-3">
      <PageTitle
        right={
          groups && groups.length > 0 ? (
            <button type="button" className="min-h-10 px-2 text-accent" onClick={() => setManaging(!managing)}>
              {managing ? '閉じる' : 'グループ'}
            </button>
          ) : null
        }
      >
        ランキング
      </PageTitle>

      {mode === 'local' && (
        <Card>
          <p className="text-sm text-muted">
            モックの表示です。自分の行は、この端末の記録（設定タブで入れたモックデータを含む）から計算しています。ほかの 4
            人は架空の友人です。実際の友人と競うには、README の手順で Supabase を設定してください。
          </p>
        </Card>
      )}

      {error && (
        <Card>
          <p className="text-danger">{error}</p>
          <Button className="mt-3 w-full" onClick={() => (groups ? loadStats() : loadGroups())}>
            もう一度試す
          </Button>
        </Card>
      )}

      {groups !== null && (groups.length === 0 || managing) && (
        <GroupManager
          group={managing ? group : null}
          onChanged={async (selectId) => {
            if (selectId) {
              localStorage.setItem(SELECTED_GROUP_KEY, selectId)
              setGroupId(selectId)
            }
            setManaging(false)
            setStats(null)
            await loadGroups()
          }}
        />
      )}

      {group && (
        <>
          {groups && groups.length > 1 && (
            <select
              aria-label="グループ"
              className="min-h-11 rounded-xl bg-surface px-3"
              value={group.id}
              onChange={(e) => {
                localStorage.setItem(SELECTED_GROUP_KEY, e.target.value)
                setGroupId(e.target.value)
                setStats(null)
              }}
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          )}

          <Segmented label="指標" options={METRICS} value={metric} onChange={setMetric} />

          {metric === 'growth' && (
            <select
              aria-label="種目"
              className="min-h-11 rounded-xl bg-surface px-3"
              value={exerciseId}
              onChange={(e) => setExerciseId(e.target.value)}
            >
              {exercises
                .filter((e) => e.ownerId === null)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
            </select>
          )}
          {(metric === 'count' || metric === 'volume') && (
            <Segmented
              label="期間"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'week', label: '今週' },
                { value: 'month', label: '今月' },
              ]}
            />
          )}

          <Card>
            <div className="flex items-baseline justify-between gap-2 pb-1">
              <h2 className="font-bold">{group.name}</h2>
              {mode === 'cloud' && (
                <button
                  type="button"
                  className="min-h-8 text-sm text-accent disabled:opacity-40"
                  disabled={loading}
                  onClick={loadStats}
                >
                  {loading ? '更新中…' : '更新'}
                </button>
              )}
            </div>
            <p className="pb-2 text-xs text-muted">{METRIC_NOTE[metric]}</p>
            {stats === null && !error && <p className="py-6 text-center text-muted">読み込み中…</p>}
            <ol>
              {rows.map((r) => (
                <li
                  key={r.user_id}
                  className={`flex items-center gap-3 border-t border-border py-3 ${
                    r.user_id === userId ? 'font-bold' : ''
                  }`}
                >
                  <span className="tabular w-6 text-center text-muted">{r.rank ?? '–'}</span>
                  {r.avatar_url ? (
                    <img
                      src={r.avatar_url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 rounded-full bg-surface-2"
                    />
                  ) : (
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-surface-2 text-sm">
                      {r.display_name.slice(0, 1)}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    {r.display_name}
                    {r.user_id === userId && <span className="pl-1 text-xs text-muted">（自分）</span>}
                  </span>
                  <span className="tabular">{r.text}</span>
                </li>
              ))}
            </ol>
          </Card>
        </>
      )}
    </div>
  )
}

/** グループの作成・参加と、選択中のグループの招待・退出 */
function GroupManager({
  group,
  onChanged,
}: {
  group: Group | null
  onChanged: (selectGroupId?: string) => Promise<void>
}) {
  const { userId } = useApp()
  const [name, setName] = useState('')
  const [code, setCode] = useState(() => localStorage.getItem(PENDING_JOIN_KEY) ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)

  const run = async (action: () => Promise<string | undefined>) => {
    setBusy(true)
    setError(null)
    try {
      await onChanged(await action())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const create = () =>
    run(async () => {
      const { data, error } = await supabase!.rpc('create_group', { p_name: name })
      if (error) throw new Error(`グループを作れませんでした: ${error.message}`)
      return (data as Group).id
    })

  const join = () =>
    run(async () => {
      const { data, error } = await supabase!.rpc('join_group', { p_invite_code: code })
      if (error) {
        throw new Error(
          error.message.includes('invalid invite code')
            ? '招待コードが見つかりません。'
            : `参加できませんでした: ${error.message}`,
        )
      }
      localStorage.removeItem(PENDING_JOIN_KEY)
      return (data as Group).id
    })

  const leave = () =>
    run(async () => {
      const { error } = await supabase!
        .from('group_members')
        .delete()
        .eq('group_id', group!.id)
        .eq('user_id', userId)
      if (error) throw new Error(`退出できませんでした: ${error.message}`)
      return undefined
    })

  const inviteUrl = group ? `${window.location.origin}/ranking?join=${group.invite_code}` : ''

  const share = async () => {
    const text = `筋トレ記録アプリ anytimer の「${group!.name}」に参加しよう`
    if (navigator.share) {
      await navigator.share({ text, url: inviteUrl }).catch(() => undefined)
    } else {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
    }
  }

  return (
    <>
      {group && (
        <Card>
          <h2 className="font-bold">「{group.name}」に招待する</h2>
          <p className="py-2 text-sm text-muted">
            招待コード: <span className="tabular select-all text-text">{group.invite_code}</span>
          </p>
          <Button variant="primary" className="w-full" onClick={share}>
            {copied ? 'リンクをコピーしました' : '招待リンクを送る'}
          </Button>
          <Button
            variant="danger"
            className="mt-2 w-full"
            disabled={busy}
            onClick={() => (confirmLeave ? leave() : setConfirmLeave(true))}
          >
            {confirmLeave ? 'もう一度押すと退出します' : 'このグループから退出'}
          </Button>
        </Card>
      )}

      <Card>
        <h2 className="font-bold">招待コードで参加</h2>
        <div className="flex gap-2 pt-2">
          <input
            aria-label="招待コード"
            placeholder="招待コード"
            autoCapitalize="none"
            autoCorrect="off"
            className="tabular min-h-12 min-w-0 flex-1 rounded-xl bg-surface-2 px-4 outline-none"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <Button variant="primary" disabled={busy || code.trim() === ''} onClick={join}>
            参加
          </Button>
        </div>
      </Card>

      <Card>
        <h2 className="font-bold">新しいグループを作る</h2>
        <div className="flex gap-2 pt-2">
          <input
            aria-label="グループ名"
            placeholder="グループ名"
            maxLength={40}
            className="min-h-12 min-w-0 flex-1 rounded-xl bg-surface-2 px-4 outline-none"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button variant="primary" disabled={busy || name.trim() === ''} onClick={create}>
            作成
          </Button>
        </div>
      </Card>

      {error && <p className="px-1 text-danger">{error}</p>}
    </>
  )
}
