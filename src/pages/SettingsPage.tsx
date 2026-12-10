import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useApp, useManiacMode, usePendingCount, useProfile, useSyncState, useToday } from '../app/context'
import { LanguagePicker } from '../components/LanguagePicker'
import { ExerciseMuscleManager } from '../components/MuscleEditor'
import { Button, Card, PageTitle } from '../components/ui'
import { saveManiacMode, saveProfile } from '../db'
import { clearMockData, MOCK_ID_PREFIX, seedMockData } from '../db/seed'
import { useT } from '../i18n'
import { formatTime } from '../lib/date'
import { supabase } from '../lib/supabase'

const GOALS = [1, 2, 3, 4, 5, 6, 7]

export function SettingsPage() {
  const { db, userId, mode, sync } = useApp()
  const t = useT()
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
        setError(t('settings.saveFailed', { message: error.message }))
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
      <PageTitle>{t('tab.settings')}</PageTitle>

      <Card>
        <h2 className="pb-2 font-bold">{t('settings.language')}</h2>
        <LanguagePicker />
        <p className="pt-2 text-xs text-muted">{t('settings.languageNote')}</p>
      </Card>

      {mode === 'cloud' && (
        <Card>
          <h2 className="font-bold">{t('settings.displayName')}</h2>
          <p className="pb-2 text-xs text-muted">{t('settings.displayNameNote')}</p>
          <div className="flex gap-2">
            <input
              aria-label={t('settings.displayName')}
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
              {t('common.saveShort')}
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="font-bold">{t('settings.weeklyGoal')}</h2>
        <p className="pb-2 text-xs text-muted">{t('settings.weeklyGoalNote')}</p>
        <div role="group" aria-label={t('settings.weeklyGoal')} className="flex gap-1.5">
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
        <h2 className="font-bold">{t('mapping.title')}</h2>
        <p className="py-2 text-xs text-muted">{t('settings.mappingNote')}</p>
        <Button className="w-full" onClick={() => setManagingMuscles(true)}>
          {t('settings.mappingButton')}
        </Button>
      </Card>
      <Card>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold" id="maniac-mode-label">
            {t('settings.maniac')}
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
        <p className="pt-2 text-xs text-muted">{t('settings.maniacNote')}</p>
      </Card>

      {managingMuscles && <ExerciseMuscleManager onClose={() => setManagingMuscles(false)} />}

      {error && <p className="px-1 text-danger">{error}</p>}

      {mode === 'cloud' ? (
        <Card>
          <h2 className="font-bold">{t('settings.sync')}</h2>
          <p className="py-2 text-sm text-muted">
            {syncState.status === 'syncing' && t('settings.syncing')}
            {syncState.status === 'idle' &&
              (syncState.lastSyncedAt
                ? t('settings.lastSynced', { time: formatTime(syncState.lastSyncedAt, t.lang) })
                : t('settings.neverSynced'))}
            {syncState.status === 'offline' && t('settings.offline')}
            {syncState.status === 'error' && (
              <span className="text-danger">
                {t('settings.syncFailed', {
                  message: syncState.error?.key
                    ? t(syncState.error.key, { message: syncState.error.message })
                    : (syncState.error?.message ?? ''),
                })}
              </span>
            )}
            <br />
            {t.rich('settings.pending', { count: <span className="tabular text-text">{pending}</span> })}
          </p>
          <Button className="w-full" disabled={syncState.status === 'syncing'} onClick={() => sync.request()}>
            {t('settings.syncNow')}
          </Button>
        </Card>
      ) : (
        <Card>
          <h2 className="font-bold">{t('settings.localMode')}</h2>
          <p className="pt-2 text-sm text-muted">{t('settings.localModeNote')}</p>
          <h3 className="pt-4 font-bold">{t('settings.mock')}</h3>
          <p className="py-2 text-sm text-muted">
            {t('settings.mockNote')}
            {mockCount > 0 && (
              <>
                <br />
                {t.rich('settings.mockCount', { count: <span className="tabular text-text">{mockCount}</span> })}
              </>
            )}
          </p>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => seedMockData(db, todayYmd)}>
              {mockCount > 0 ? t('settings.mockReseed') : t('settings.mockSeed')}
            </Button>
            {mockCount > 0 && (
              <Button variant="danger" onClick={() => clearMockData(db)}>
                {t('settings.mockClear')}
              </Button>
            )}
          </div>
        </Card>
      )}

      {mode === 'cloud' && (
        <Card>
          {confirmSignOut && pending > 0 && (
            <p className="pb-2 text-sm text-danger">{t('settings.unsyncedWarning', { n: pending })}</p>
          )}
          <Button
            variant="danger"
            className="w-full"
            onClick={() => (confirmSignOut ? supabase?.auth.signOut() : setConfirmSignOut(true))}
          >
            {confirmSignOut ? t('settings.confirmSignOut') : t('settings.signOut')}
          </Button>
        </Card>
      )}
    </div>
  )
}
