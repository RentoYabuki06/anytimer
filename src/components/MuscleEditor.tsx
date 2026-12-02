// 種目 → 筋肉の紐付けを見る・変える部品。
// 候補は辞書（src/lib/muscleDictionary.ts）から出し、利用者が直したものだけを保存する。

import { useState } from 'react'
import { useApp, useExercises, useMuscleOverrides } from '../app/context'
import { clearMuscleOverride, saveMuscleOverride } from '../db'
import { BODY_PARTS } from '../db/presets'
import { sourceLabel, suggestMuscles } from '../lib/muscleDictionary'
import { describeWeights, MUSCLES, sameWeights, type MuscleId, type Weights } from '../lib/muscles'
import { Button, Sheet } from './ui'

const GROUPS = [...new Set(MUSCLES.map((m) => m.group))]

/** 筋肉ごとのチップ。タップするたびに なし → 主 → 補助 → なし と切り替わる */
export function MuscleChips({ weights, onChange }: { weights: Weights; onChange: (weights: Weights) => void }) {
  const cycle = (id: MuscleId) => {
    const next = { ...weights }
    if (!next[id]) next[id] = 1
    else if (next[id] === 1) next[id] = 0.5
    else delete next[id]
    onChange(next)
  }
  return (
    <div className="flex flex-col gap-2">
      {GROUPS.map((group) => (
        <div key={group} className="flex items-start gap-2">
          <span className="w-8 shrink-0 pt-2 text-xs text-muted">{group}</span>
          <div className="flex flex-wrap gap-1.5">
            {MUSCLES.filter((m) => m.group === group).map((m) => {
              const value = weights[m.id] ?? 0
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-label={`${m.name}: ${value === 1 ? '主に使う' : value === 0.5 ? '補助で使う' : '使わない'}`}
                  className={`min-h-9 rounded-full border px-3 text-sm ${
                    value === 1
                      ? 'border-muscle bg-muscle font-bold text-white'
                      : value === 0.5
                        ? 'border-muscle bg-muscle/15'
                        : 'border-border text-muted'
                  }`}
                  onClick={() => cycle(m.id)}
                >
                  {m.name}
                  {value > 0 && <span className="pl-1 text-xs font-normal">{value === 1 ? '主' : '補助'}</span>}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted">
        タップするたびに「主 → 補助 → なし」と切り替わります。主は 1 セット、補助は 0.5 セットと数えます。
      </p>
    </div>
  )
}

/** 1 つの種目の紐付けを変えるシート */
export function MuscleEditor({
  exercise,
  onClose,
}: {
  exercise: { id: string; name: string; bodyPart: string }
  onClose: () => void
}) {
  const { db } = useApp()
  const override = useMuscleOverrides().get(exercise.id)
  const suggestion = suggestMuscles(exercise)
  /** 編集中の内容。null なら保存済みの内容（なければ候補）を出す */
  const [draft, setDraft] = useState<Weights | null>(null)
  const weights = draft ?? override ?? suggestion.weights
  const atSuggestion = sameWeights(weights, suggestion.weights)

  const save = async () => {
    // 候補と同じなら保存しない（辞書を直したときに、その内容が反映されるようにする）
    if (atSuggestion) await clearMuscleOverride(db, exercise.id)
    else await saveMuscleOverride(db, exercise.id, weights)
    onClose()
  }

  return (
    <Sheet title={exercise.name} onClose={onClose}>
      <p className="pb-3 text-xs text-muted">
        候補: {sourceLabel(suggestion.source, exercise.bodyPart)}
        {!atSuggestion && '（いまは候補から変えてあります）'}
      </p>
      <MuscleChips weights={weights} onChange={setDraft} />
      <div className="flex gap-2 pb-2 pt-4">
        <Button className="flex-1" disabled={atSuggestion} onClick={() => setDraft(suggestion.weights)}>
          候補に戻す
        </Button>
        <Button variant="primary" className="flex-1" onClick={save}>
          保存する
        </Button>
      </div>
    </Sheet>
  )
}

/** すべての種目の紐付けを一覧し、選んだ種目を編集するシート */
export function ExerciseMuscleManager({ onClose }: { onClose: () => void }) {
  const exercises = useExercises()
  const overrides = useMuscleOverrides()
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const editing = exercises.find((e) => e.id === editingId)

  const q = query.trim()
  const groups = BODY_PARTS.map((part) => ({
    part,
    items: exercises.filter((e) => e.bodyPart === part && e.name.includes(q)),
  })).filter((g) => g.items.length > 0)

  return (
    <>
      <Sheet title="種目と筋肉の紐付け" onClose={onClose}>
        <input
          type="search"
          aria-label="種目を検索"
          placeholder="種目を検索"
          className="mb-2 min-h-12 w-full rounded-xl bg-surface-2 px-4 outline-none"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {groups.map((g) => (
          <div key={g.part}>
            <h3 className="pt-3 text-xs font-bold text-muted">{g.part}</h3>
            <ul>
              {g.items.map((e) => {
                const override = overrides.get(e.id)
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      className="w-full border-b border-border py-2.5 text-left active:bg-surface-2"
                      onClick={() => setEditingId(e.id)}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span>{e.name}</span>
                        {override && <span className="shrink-0 text-xs text-muscle">変更済み</span>}
                      </span>
                      <span className="block text-xs text-muted">
                        {describeWeights(override ?? suggestMuscles(e).weights)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        {groups.length === 0 && <p className="py-6 text-center text-muted">該当なし</p>}
      </Sheet>
      {editing && <MuscleEditor key={editing.id} exercise={editing} onClose={() => setEditingId(null)} />}
    </>
  )
}
