import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useApp, useManiacMode, usePendingCount, useProfile, useSyncState, useToday } from '../app/context'
import { ExerciseMuscleManager } from '../components/MuscleEditor'
import { Button, Card, PageTitle } from '../components/ui'
import { saveManiacMode, saveProfile } from '../db'
import { clearMockData, MOCK_ID_PREFIX, seedMockData } from '../db/seed'
import { supabase } from '../lib/supabase'

const GOALS = [1, 2, 3, 4, 5, 6, 7]

export function SettingsPage() {
  const { db, userId, mode, sync } = useApp()
  const profile = useProfile()
  const syncState = useSyncState()
  const pending = usePendingCount()
  const maniac = useManiacMode()
  const todayYmd = useToday()
  const mockCount = useLiveQuery(() => db.sets.where('id').startsWith(MOCK_ID_PREFIX).count(), [db]) ?? 0
  /** 表示名の編集中の文字列。null なら保存済みの名前を出す */
  const [draftName, setDraftName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [managingMuscles, setManagingMuscles] = useState(false)

  /** プロフィールはサーバーを先に書き換え、成功したら端末の控えも更新する */
  const update = async (patch: { displayName?: string; weeklyGoal?: number }) => {
    setError(null)
    const next = { ...profile, ...patch }
    if (supabase) {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: next.displayName, weekly_goal: next.weeklyGoal })
        .eq('id', userId)
      if (error) {
        setError(`保存できませんでした（オンラインのときに試してください）: ${error.message}`)
        return
      }
    }
    await saveProfile(db, next)
    if (patch.displayName !== undefined) setDraftName(null)
  }

  const name = draftName ?? profile.displayName
  const trimmed = name.trim()

  return (
    <div className="flex flex-col gap-3">
      <PageTitle>設定</PageTitle>

      {mode === 'cloud' && (
        <Card>
          <h2 className="font-bold">表示名</h2>
          <p className="pb-2 text-xs text-muted">ランキングで友人に見える名前です。</p>
          <div className="flex gap-2">
            <input
              aria-label="表示名"
              maxLength={30}
              className="min-h-12 min-w-0 flex-1 rounded-xl bg-surface-2 px-4 outline-none"
              value={name}
              onChange={(e) => setDraftName(e.target.value)}
            />
            <Button
              variant="primary"
              disabled={trimmed === '' || trimmed === profile.displayName}
              onClick={() => update({ displayName: trimmed })}
            >
              保存
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="font-bold">週の目標回数</h2>
        <p className="pb-2 text-xs text-muted">
          この回数を達成した週が続くと「継続」が伸びます。無理なく続けられる回数にしてください。
        </p>
        <div role="group" aria-label="週の目標回数" className="flex gap-1.5">
          {GOALS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={g === profile.weeklyGoal}
              className={`tabular min-h-12 flex-1 rounded-xl ${
                g === profile.weeklyGoal ? 'bg-button font-bold text-button-text' : 'bg-surface-2'
              }`}
              onClick={() => update({ weeklyGoal: g })}
            >
              {g}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="font-bold">種目と筋肉の紐付け</h2>
        <p className="py-2 text-xs text-muted">
          成長タブの「鍛えた部位」で、どの種目をどの筋肉として数えるかを変えられます。
        </p>
        <Button className="w-full" onClick={() => setManagingMuscles(true)}>
          紐付けを見る・変える
        </Button>
      </Card>
      <Card>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold" id="maniac-mode-label">
            マニアモード
          </h2>
          <button
            type="button"
            role="switch"
            aria-checked={maniac}
            aria-labelledby="maniac-mode-label"
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${maniac ? 'bg-muscle' : 'bg-surface-2'}`}
            onClick={() => saveManiacMode(db, !maniac)}
          >
            <span
              className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                maniac ? 'translate-x-6' : ''
              }`}
            />
          </button>
        </div>
        <p className="pt-2 text-xs text-muted">
          筋肉を、上腕筋・腕橈骨筋・上腕二頭筋（長頭）のように約 45 の細かい筋肉に分けて数えます。成長タブの一覧、種目の詳細（使う割合を % で表示）、紐付けの編集が細かくなります。切ると、いままでどおり部位ごとにまとめて表示します（細かく直した紐付けは残ります）。この設定はこの端末だけに保存されます。
        </p>
      </Card>

      {managingMuscles && <ExerciseMuscleManager onClose={() => setManagingMuscles(false)} />}

      {error && <p className="px-1 text-danger">{error}</p>}

      {mode === 'cloud' ? (
        <Card>
          <h2 className="font-bold">同期</h2>
          <p className="py-2 text-sm text-muted">
            {syncState.status === 'syncing' && '同期中…'}
            {syncState.status === 'idle' &&
              (syncState.lastSyncedAt
                ? `最後の同期: ${new Date(syncState.lastSyncedAt).toLocaleTimeString('ja-JP')}`
                : 'まだ同期していません')}
            {syncState.status === 'offline' && 'ログインを確認できていません。オンラインで開き直してください。'}
            {syncState.status === 'error' && (
              <span className="text-danger">同期に失敗しました: {syncState.error}</span>
            )}
            <br />
            未送信の記録: <span className="tabular text-text">{pending}</span> 件
          </p>
          <Button className="w-full" disabled={syncState.status === 'syncing'} onClick={() => sync.request()}>
            今すぐ同期
          </Button>
        </Card>
      ) : (
        <Card>
          <h2 className="font-bold">ローカルモード</h2>
          <p className="pt-2 text-sm text-muted">
            Supabase が未設定のため、記録はこの端末の中だけに保存されています。README
            の手順で接続先を設定すると、ログインと同期、ランキングが使えるようになります。
          </p>
          <h3 className="pt-4 font-bold">モックデータ</h3>
          <p className="py-2 text-sm text-muted">
            画面の確認用に、今日までの 20 週間ぶんの記録を入れます。自分で入力した記録はそのまま残ります。
            {mockCount > 0 && (
              <>
                <br />
                いま入っているモックの記録: <span className="tabular text-text">{mockCount}</span> セット
              </>
            )}
          </p>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => seedMockData(db, todayYmd)}>
              {mockCount > 0 ? '入れ直す' : 'モックデータを入れる'}
            </Button>
            {mockCount > 0 && (
              <Button variant="danger" onClick={() => clearMockData(db)}>
                モックを消す
              </Button>
            )}
          </div>
        </Card>
      )}

      {mode === 'cloud' && (
        <Card>
          {confirmSignOut && pending > 0 && (
            <p className="pb-2 text-sm text-danger">
              未送信の記録が {pending} 件あります。この端末には残りますが、再ログインして同期するまでサーバーには反映されません。
            </p>
          )}
          <Button
            variant="danger"
            className="w-full"
            onClick={() => (confirmSignOut ? supabase?.auth.signOut() : setConfirmSignOut(true))}
          >
            {confirmSignOut ? 'もう一度押すとログアウトします' : 'ログアウト'}
          </Button>
        </Card>
      )}
    </div>
  )
}
