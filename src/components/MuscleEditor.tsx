// 種目 → 筋肉の紐付けを見る・変える部品。
// 候補は辞書（src/lib/muscleDictionary.ts）から出し、利用者が直したものだけを保存する。

import { useState } from 'react'
import { useApp, useExercises, useManiacMode, useMuscleOverrides } from '../app/context'
import { clearMuscleOverride, saveMuscleOverride } from '../db'
import { BODY_PARTS } from '../db/presets'
import { useT } from '../i18n'
import { bodyPartName, exerciseName, muscleName, nameMatches } from '../i18n/names'
import { suggestMuscles } from '../lib/muscleDictionary'
import {
  describeWeights,
  equivalentWeights,
  MUSCLES,
  normalizeDetailed,
  sameWeights,
  sourceLabel,
  toCoarseSteps,
  toDetailed,
  type DetailedMuscleId,
  type MuscleId,
  type Weights,
} from '../lib/muscles'
import { childrenOf } from '../lib/muscleTaxonomy'
import { Button, Sheet } from './ui'

/** 紐付けを選ぶ部品。マニアモードなら細かい筋肉ごと、そうでなければ部位ごと */
export function MuscleChips({ weights, onChange }: { weights: Weights; onChange: (weights: Weights) => void }) {
  return useManiacMode() ? (
    <DetailedMuscleSteps weights={weights} onChange={onChange} />
  ) : (
    <CoarseMuscleChips weights={weights} onChange={onChange} />
  )
}

/** 部位ごとのチップ。タップするたびに なし → 主 → 補助 → なし と切り替わる */
function CoarseMuscleChips({ weights, onChange }: { weights: Weights; onChange: (weights: Weights) => void }) {
  const t = useT()
  // 細かい筋肉の紐付け（マニアモードで作ったもの）は、部位にまとめて主か補助に丸めて見せる
  const shown = toCoarseSteps(weights)
  const converted = !sameWeights(shown, weights)
  const cycle = (id: MuscleId) => {
    const next = { ...shown }
    if (!next[id]) next[id] = 1
    else if (next[id] === 1) next[id] = 0.5
    else delete next[id]
    onChange(next)
  }
  // マニアモードで足した部位は、紐付けてあるときだけ出す
  const visible = MUSCLES.filter((m) => !m.detailOnly || shown[m.id])
  const groups = [...new Set(visible.map((m) => m.group))]
  return (
    <div className="flex flex-col gap-2">
      {converted && (
        <p className="text-xs text-muted">{t('muscleEditor.converted')}</p>
      )}
      {groups.map((group) => (
        <div key={group} className="flex items-start gap-2">
          <span className="w-8 shrink-0 pt-2 text-xs text-muted">{bodyPartName(group, t.lang)}</span>
          <div className="flex flex-wrap gap-1.5">
            {visible
              .filter((m) => m.group === group)
              .map((m) => {
                const value = shown[m.id] ?? 0
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-label={t('muscleEditor.chip', {
                      name: muscleName(m.id, t.lang),
                      state: t(
                        value === 1
                          ? 'muscleEditor.stateMain'
                          : value === 0.5
                            ? 'muscleEditor.stateAssist'
                            : 'muscleEditor.stateNone',
                      ),
                    })}
                    className={`min-h-9 rounded-full border px-3 text-sm ${
                      value === 1
                        ? 'border-muscle bg-muscle font-bold text-white'
                        : value === 0.5
                          ? 'border-muscle bg-muscle/15'
                          : 'border-border text-muted'
                    }`}
                    onClick={() => cycle(m.id)}
                  >
                    {muscleName(m.id, t.lang)}
                    {value > 0 && (
                      <span className="pl-1 text-xs font-normal">
                        {value === 1 ? t('muscleEditor.main') : t('muscleEditor.assist')}
                      </span>
                    )}
                  </button>
                )
              })}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted">{t('muscleEditor.coarseHelp')}</p>
    </div>
  )
}

/** マニアモードで選べる値（いちばん多く使う筋肉 = 1 に対する割合） */
const STEPS = [1, 0.75, 0.5, 0.25, 0]
const formatValue = (v: number) => String(Math.round(v * 100) / 100)

/** 細かい筋肉ごとに値を選ぶ。部位の見出しでたたむ */
function DetailedMuscleSteps({ weights, onChange }: { weights: Weights; onChange: (weights: Weights) => void }) {
  const t = useT()
  // 部位の紐付け（辞書の候補など）は、既定の割合で細かい筋肉に配って見せる
  const detailed = toDetailed(weights)
  const total = Object.values(detailed).reduce((a, b) => a + b, 0)
  const valueOf = (id: DetailedMuscleId) => detailed[id] ?? 0
  /** 開いている部位。最初は紐付けのある部位を開いておく */
  const [open, setOpen] = useState<ReadonlySet<MuscleId>>(
    () => new Set(MUSCLES.filter((m) => childrenOf(m.id).some((c) => valueOf(c.id) > 0)).map((m) => m.id)),
  )
  const toggle = (id: MuscleId) => {
    const next = new Set(open)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setOpen(next)
  }
  const choose = (id: DetailedMuscleId, step: number) => {
    const next: Weights = { ...detailed }
    if (step === 0) delete next[id]
    else next[id] = step
    onChange(next)
  }

  return (
    <div className="flex flex-col">
      {MUSCLES.map((m) => {
        const children = childrenOf(m.id)
        const used = children.filter((c) => valueOf(c.id) > 0)
        const isOpen = open.has(m.id)
        return (
          <div key={m.id} className="border-b border-border">
            <button
              type="button"
              aria-expanded={isOpen}
              className="flex min-h-11 w-full items-center gap-2 text-left active:bg-surface-2"
              onClick={() => toggle(m.id)}
            >
              <span className="w-6 shrink-0 text-xs text-muted">{bodyPartName(m.group, t.lang)}</span>
              <span className={`flex-1 ${used.length > 0 ? 'font-bold' : ''}`}>{muscleName(m.id, t.lang)}</span>
              {used.length > 0 && (
                <span className="tabular text-xs text-muscle">
                  {Math.round((used.reduce((a, c) => a + valueOf(c.id), 0) / total) * 100)}%
                </span>
              )}
              <span aria-hidden="true" className={`text-muted transition-transform ${isOpen ? 'rotate-90' : ''}`}>
                ›
              </span>
            </button>
            {isOpen && (
              <ul className="pb-2">
                {children.map((c) => {
                  const value = valueOf(c.id)
                  const onStep = STEPS.some((s) => Math.abs(s - value) < 0.005)
                  return (
                    <li key={c.id} className="flex flex-col gap-1 py-1.5 pl-8">
                      <span className="flex items-baseline justify-between gap-2 text-sm">
                        <span>{muscleName(c.id, t.lang)}</span>
                        {value > 0 && (
                          <span className="tabular shrink-0 text-xs text-muted">
                            {!onStep && formatValue(value) + t('common.dotSep')}
                            {Math.round((value / total) * 100)}%
                          </span>
                        )}
                      </span>
                      <span role="group" aria-label={t('muscleEditor.stepGroup', { name: muscleName(c.id, t.lang) })} className="flex gap-1">
                        {STEPS.map((step) => {
                          const active = Math.abs(step - value) < 0.005
                          return (
                            <button
                              key={step}
                              type="button"
                              aria-pressed={active}
                              className={`tabular min-h-9 flex-1 rounded-lg border text-sm ${
                                active
                                  ? step === 0
                                    ? 'border-border bg-surface-2 font-bold'
                                    : 'border-muscle bg-muscle font-bold text-white'
                                  : 'border-border text-muted'
                              }`}
                              onClick={() => choose(c.id, step)}
                            >
                              {step === 0 ? t('muscleEditor.none') : formatValue(step)}
                            </button>
                          )
                        })}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
      <p className="pt-2 text-xs text-muted">{t('muscleEditor.detailedHelp')}</p>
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
  const t = useT()
  const override = useMuscleOverrides().get(exercise.id)
  const suggestion = suggestMuscles(exercise)
  /** 編集中の内容。null なら保存済みの内容（なければ候補）を出す */
  const [draft, setDraft] = useState<Weights | null>(null)
  const weights = draft ?? override ?? suggestion.weights
  const atSuggestion = equivalentWeights(weights, suggestion.weights)

  const save = async () => {
    // 候補と同じなら保存しない（辞書を直したときに、その内容が反映されるようにする）
    if (atSuggestion) await clearMuscleOverride(db, exercise.id)
    else await saveMuscleOverride(db, exercise.id, normalizeDetailed(weights))
    onClose()
  }

  return (
    <Sheet title={exerciseName(exercise.name, t.lang)} onClose={onClose}>
      <p className="pb-3 text-xs text-muted">
        {t('muscleEditor.suggestion', { source: sourceLabel(suggestion.source, exercise.bodyPart, t) })}
        {suggestion.research && t('muscleEditor.fromResearch')}
        {!atSuggestion && t('muscleEditor.changed')}
      </p>
      <MuscleChips weights={weights} onChange={setDraft} />
      <div className="flex gap-2 pb-2 pt-4">
        <Button className="flex-1" disabled={atSuggestion} onClick={() => setDraft(suggestion.weights)}>
          {t('muscleEditor.reset')}
        </Button>
        <Button variant="primary" className="flex-1" onClick={save}>
          {t('common.save')}
        </Button>
      </div>
    </Sheet>
  )
}

/** すべての種目の紐付けを一覧し、選んだ種目を編集するシート */
export function ExerciseMuscleManager({ onClose }: { onClose: () => void }) {
  const exercises = useExercises()
  const overrides = useMuscleOverrides()
  const maniac = useManiacMode()
  const t = useT()
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const editing = exercises.find((e) => e.id === editingId)

  const q = query.trim()
  const groups = BODY_PARTS.map((part) => ({
    part,
    items: exercises.filter((e) => e.bodyPart === part && nameMatches(e.name, exerciseName(e.name, t.lang), q)),
  })).filter((g) => g.items.length > 0)

  return (
    <>
      <Sheet title={t('mapping.title')} onClose={onClose}>
        <input
          type="search"
          aria-label={t('picker.search')}
          placeholder={t('picker.search')}
          className="mb-2 min-h-12 w-full rounded-xl bg-surface-2 px-4 outline-none"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {groups.map((g) => (
          <div key={g.part}>
            <h3 className="pt-3 text-xs font-bold text-muted">{bodyPartName(g.part, t.lang)}</h3>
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
                        <span>{exerciseName(e.name, t.lang)}</span>
                        {override && <span className="shrink-0 text-xs text-muscle">{t('mapping.edited')}</span>}
                      </span>
                      <span className="block text-xs text-muted">
                        {describeWeights(override ?? suggestMuscles(e).weights, maniac, t)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        {groups.length === 0 && <p className="py-6 text-center text-muted">{t('common.noMatch')}</p>}
      </Sheet>
      {editing && <MuscleEditor key={editing.id} exercise={editing} onClose={() => setEditingId(null)} />}
    </>
  )
}
