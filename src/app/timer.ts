// 動いているタイマー（同時に 1 つ）。画面を移っても読み込み直しても続くよう、React の外と localStorage に持つ。

import { useSyncExternalStore } from 'react'
import { adjustedTimer, parseTimer, remainingMs, startedTimer, type ExerciseTimer } from '../lib/timer'

const STORAGE_KEY = 'anytimer:timer'

function readStored(): ExerciseTimer | null {
  try {
    return parseTimer(localStorage.getItem(STORAGE_KEY), Date.now())
  } catch {
    return null
  }
}

/** 動いているタイマーと残り時間（ミリ秒）。終わってから閉じるまでは残り 0 */
interface ActiveTimer {
  timer: ExerciseTimer
  remaining: number
}

const TICK_MS = 200

let active: ActiveTimer | null = null
let interval: ReturnType<typeof setInterval> | undefined
const listeners = new Set<() => void>()

/** 残り時間を更新する。0 になったら 1 回だけ知らせて止まる */
function tick() {
  if (!active) return
  const remaining = remainingMs(active.timer, Date.now())
  active = { timer: active.timer, remaining }
  if (remaining === 0) {
    clearInterval(interval)
    alertDone()
  }
  listeners.forEach((notify) => notify())
}

function run(timer: ExerciseTimer | null) {
  clearInterval(interval)
  active = timer && { timer, remaining: remainingMs(timer, Date.now()) }
  if (timer) interval = setInterval(tick, TICK_MS)
  listeners.forEach((notify) => notify())
}

function set(next: ExerciseTimer | null) {
  run(next)
  try {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 保存できない環境では、開いている間だけ動かす
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

let audio: AudioContext | undefined

/** 音はタップの処理の中で準備しないと、あとから鳴らせない（ブラウザの自動再生の制限） */
function prepareSound() {
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => {})
  } catch {
    // 音を出せない環境では、振動と表示だけで知らせる
  }
}

/** 終わりを音（短く 3 回）と振動で知らせる */
function alertDone() {
  navigator.vibrate?.([200, 100, 200, 100, 200])
  if (audio?.state !== 'running') return
  for (let i = 0; i < 3; i++) {
    const at = audio.currentTime + i * 0.3
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.3, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.2)
    osc.connect(gain).connect(audio.destination)
    osc.start(at)
    osc.stop(at + 0.2)
  }
}

export function startTimer(exerciseId: string) {
  prepareSound()
  set(startedTimer(exerciseId, Date.now()))
}

export function adjustTimer(deltaMs: number) {
  prepareSound()
  if (active) set(adjustedTimer(active.timer, deltaMs, Date.now()))
}

export function stopTimer() {
  set(null)
}

/** 動いているタイマー。なければ null */
export function useTimer(): ActiveTimer | null {
  return useSyncExternalStore(subscribe, () => active)
}

run(readStored())
