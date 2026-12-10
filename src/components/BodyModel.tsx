// 筋肉ごとに分かれた人体模型。横にドラッグすると回り、筋肉をタップすると選べる。
// 形状は BodyParts3D（© ライフサイエンス統合データベースセンター、CC BY 4.0）を軽くしたもので、
// scripts/build-body-model.mjs が public/model/ に書き出す。
// three.js と模型のデータが大きいので、このファイルは遅延読み込みする。
// メッシュと筋肉の対応（色の濃さ、選んだときに光らせるメッシュ）は src/lib/bodyMeshes.ts で決める。

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useT } from '../i18n'
import { meshLevel, meshMuscle, meshSelected } from '../lib/bodyMeshes'
import type { AnyMuscleId } from '../lib/muscles'

interface Manifest {
  min: [number, number, number]
  size: [number, number, number]
  groups: { id: string; vertexCount: number; indexCount: number; positions: number; indices: number }[]
}

const PALETTE = {
  light: { idle: '#cdb3ad', other: '#ddd3cf', hot: '#d8321f', skin: '#8f9aa6', skinOpacity: 0.13, glow: 0.1 },
  dark: { idle: '#6f5a56', other: '#514a48', hot: '#ff4a2e', skin: '#b4c0cc', skinOpacity: 0.1, glow: 0.5 },
}

type Levels = Partial<Record<AnyMuscleId, number>>

const DISTANCE = 3.75
const CENTER_Y = 0.87
const BODY_HEIGHT = 1.73
const MAX_ZOOM = 4
/** ボタンで最初に拡大したときに映す高さ（胸のあたり） */
const UPPER_BODY_Y = 1.22
const CONTROL = 'h-11 rounded-full border border-border bg-surface shadow-sm active:bg-surface-2'
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

async function loadModel(): Promise<{ manifest: Manifest; data: ArrayBuffer }> {
  const [manifest, data] = await Promise.all([
    fetch('/model/body.json').then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.json() as Promise<Manifest>
    }),
    fetch('/model/body.bin').then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.arrayBuffer()
    }),
  ])
  return { manifest, data }
}

export default function BodyModel({
  levels,
  selected,
  onSelect,
}: {
  /** 筋肉ごとの濃さ（0〜1）。部位の id でも細かい筋肉の id でもよい */
  levels: Levels
  selected: AnyMuscleId | null
  /** タップしたメッシュの筋肉（いまの模型では細かい筋肉の id） */
  onSelect: (id: AnyMuscleId | null) => void
}) {
  const t = useT()
  const hostRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [zoomed, setZoomed] = useState(false)
  /** 拡大・縮小のボタンから three.js 側を動かす関数 */
  const controlsRef = useRef<{ zoomBy: (factor: number) => void; reset: () => void } | null>(null)
  /** 見た目を塗り直す関数。模型の用意ができたら入る */
  const paintRef = useRef<((levels: Levels, selected: AnyMuscleId | null) => void) | null>(null)
  const latest = useRef({ levels, selected, onSelect })
  useEffect(() => {
    latest.current = { levels, selected, onSelect }
    paintRef.current?.(levels, selected)
  }, [levels, selected, onSelect])

  useEffect(() => {
    const host = hostRef.current!
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    const canvas = renderer.domElement
    canvas.style.cursor = 'grab'
    canvas.style.display = 'block'
    host.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8078, 1.1))
    const key = new THREE.DirectionalLight(0xffffff, 2.2)
    key.position.set(1.2, 2.5, 3)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0xffffff, 0.9)
    rim.position.set(-2, 1.5, -2.5)
    scene.add(rim)

    const figure = new THREE.Group()
    figure.rotation.y = -0.45
    scene.add(figure)

    const disposables: { dispose: () => void }[] = [renderer]
    /** 筋肉のメッシュごとの材質（メッシュの筋肉 → 材質） */
    const muscleMaterials = new Map<AnyMuscleId, THREE.MeshStandardMaterial>()
    const otherMaterial = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide })
    const skinMaterial = new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, depthWrite: false })
    disposables.push(otherMaterial, skinMaterial)
    const solid: THREE.Mesh[] = []

    let dirty = true
    let disposed = false
    const dark = window.matchMedia('(prefers-color-scheme: dark)')

    const paint = (levels: Levels, selected: AnyMuscleId | null) => {
      const palette = dark.matches ? PALETTE.dark : PALETTE.light
      const hot = new THREE.Color(palette.hot)
      otherMaterial.color.set(palette.other)
      skinMaterial.color.set(palette.skin)
      skinMaterial.opacity = palette.skinOpacity
      const meshes = new Set(muscleMaterials.keys())
      for (const [id, material] of muscleMaterials) {
        const level = meshLevel(id, levels)
        const lit = meshSelected(id, selected, meshes)
        material.color.set(palette.idle)
        if (level > 0) material.color.lerp(hot, 0.3 + 0.7 * level)
        material.emissive.copy(hot).multiplyScalar(level * palette.glow + (lit ? 0.45 : 0))
      }
      dirty = true
    }
    const repaint = () => paint(latest.current.levels, latest.current.selected)
    dark.addEventListener('change', repaint)

    loadModel()
      .then(({ manifest, data }) => {
        if (disposed) return
        for (const group of manifest.groups) {
          const packed = new Uint16Array(data, group.positions, group.vertexCount * 3)
          const positions = new Float32Array(packed.length)
          for (let i = 0; i < packed.length; i++) {
            positions[i] = manifest.min[i % 3] + (packed[i] / 65535) * manifest.size[i % 3]
          }
          const geometry = new THREE.BufferGeometry()
          geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
          geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(data, group.indices, group.indexCount), 1))
          geometry.computeVertexNormals()
          disposables.push(geometry)

          const muscle = meshMuscle(group.id)
          let material: THREE.Material = otherMaterial
          if (group.id === 'skin') material = skinMaterial
          else if (muscle) {
            const own = new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide })
            muscleMaterials.set(muscle, own)
            disposables.push(own)
            material = own
          }
          const mesh = new THREE.Mesh(geometry, material)
          if (group.id === 'skin') mesh.renderOrder = 1
          else {
            mesh.userData.muscle = muscle
            solid.push(mesh)
          }
          figure.add(mesh)
        }
        paintRef.current = paint
        repaint()
        setStatus('ready')
      })
      .catch(() => {
        if (!disposed) setStatus('error')
      })

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host
      if (w === 0 || h === 0) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      dirty = true
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()

    // 触るまではゆっくり回す（動きを減らす設定の端末では回さない）
    let auto = !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // --- 拡大と上下の移動。拡大は画角を狭めて行う（近づくより形がゆがまない） ---
    let zoom = 1
    let targetY = CENTER_Y
    /** 画面の縦いっぱいに映る高さ（m） */
    const visibleHeight = () => (2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / zoom
    const applyView = () => {
      zoom = clamp(zoom, 1, MAX_ZOOM)
      const half = visibleHeight() / 2
      // 体が画面から出ていかない範囲に収める。等倍では中央に戻る
      targetY = clamp(targetY, Math.min(CENTER_Y, half - 0.05), Math.max(CENTER_Y, BODY_HEIGHT + 0.05 - half))
      camera.position.set(0, targetY, DISTANCE)
      camera.lookAt(0, targetY, 0)
      camera.zoom = zoom
      camera.updateProjectionMatrix()
      // 等倍のときは縦のスワイプをページのスクロールに通す。拡大中は上下の移動に使う
      canvas.style.touchAction = zoom > 1 ? 'none' : 'pan-y'
      setZoomed(zoom > 1.01)
      dirty = true
    }
    applyView()
    /** 画面上の高さ（clientY）に映っている、模型の高さ（m） */
    const worldYAt = (clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      return targetY + (0.5 - (clientY - rect.top) / rect.height) * visibleHeight()
    }
    /** anchorY（clientY）に映っている場所を動かさずに、倍率を変える */
    const zoomAround = (nextZoom: number, anchorY: number) => {
      const rect = canvas.getBoundingClientRect()
      const world = worldYAt(anchorY)
      zoom = clamp(nextZoom, 1, MAX_ZOOM)
      targetY = world - (0.5 - (anchorY - rect.top) / rect.height) * visibleHeight()
      applyView()
    }
    controlsRef.current = {
      zoomBy: (factor) => {
        auto = false
        if (zoom === 1 && factor > 1) targetY = UPPER_BODY_Y
        zoom *= factor
        applyView()
      },
      reset: () => {
        zoom = 1
        applyView()
      },
    }

    // --- 指の操作: 1 本で回転（拡大中は上下の移動も）、2 本でピンチ ---
    const pointers = new Map<number, { x: number; y: number }>()
    let drag: { startX: number; startY: number; moved: boolean } | null = null
    let pinch: { distance: number; zoom: number } | null = null
    const pinchState = () => {
      const [a, b] = [...pointers.values()]
      return { distance: Math.hypot(a.x - b.x, a.y - b.y), midY: (a.y + b.y) / 2 }
    }

    const onDown = (e: PointerEvent) => {
      auto = false
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      canvas.setPointerCapture(e.pointerId)
      if (pointers.size === 1) {
        drag = { startX: e.clientX, startY: e.clientY, moved: false }
        canvas.style.cursor = 'grabbing'
      } else if (pointers.size === 2) {
        pinch = { distance: pinchState().distance, zoom }
        if (drag) drag.moved = true // ピンチのあとに指を離しても、タップとして扱わない
      }
    }
    const onMove = (e: PointerEvent) => {
      const previous = pointers.get(e.pointerId)
      if (!previous) return
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch && pointers.size === 2) {
        const now = pinchState()
        if (pinch.distance > 0) zoomAround((pinch.zoom * now.distance) / pinch.distance, now.midY)
        return
      }
      if (!drag || pointers.size !== 1) return
      figure.rotation.y += (e.clientX - previous.x) * (0.012 / Math.sqrt(zoom))
      if (zoom > 1) {
        targetY += ((e.clientY - previous.y) / canvas.clientHeight) * visibleHeight()
        applyView()
      }
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) drag.moved = true
      dirty = true
    }
    const raycaster = new THREE.Raycaster()
    const onUp = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return
      pinch = null
      if (pointers.size > 0) return
      const tapped = drag !== null && !drag.moved
      drag = null
      canvas.style.cursor = 'grab'
      if (!tapped) return
      const rect = canvas.getBoundingClientRect()
      const point = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(point, camera)
      const hit = raycaster.intersectObjects(solid)[0]
      latest.current.onSelect((hit?.object.userData.muscle as AnyMuscleId | null | undefined) ?? null)
    }
    const onCancel = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      pinch = null
      if (pointers.size === 0) {
        drag = null
        canvas.style.cursor = 'grab'
      }
    }
    // 2 本指のときは、ブラウザ側のスクロールや拡大を止めて、ピンチをこちらで受け取る
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2 && e.cancelable) e.preventDefault()
    }
    // パソコン: トラックパッドのピンチ（ctrl + ホイールとして届く）で拡大する。ふつうのホイールはページのスクロール
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      auto = false
      zoomAround(zoom * Math.exp(-e.deltaY * 0.01), e.clientY)
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onCancel)
    canvas.addEventListener('touchstart', onTouchStart, { passive: false })
    canvas.addEventListener('touchmove', onTouchStart, { passive: false })
    canvas.addEventListener('wheel', onWheel, { passive: false })

    let frame = 0
    let before = performance.now()
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - before) / 1000)
      before = now
      if (auto) {
        figure.rotation.y += dt * 0.5
        dirty = true
      }
      if (!dirty) return
      dirty = false
      renderer.render(scene, camera)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      dark.removeEventListener('change', repaint)
      paintRef.current = null
      controlsRef.current = null
      for (const d of disposables) d.dispose()
      canvas.remove()
    }
  }, [])

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={t('body.label')}
      className="relative h-full w-full"
    >
      {status !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center text-sm text-muted">
          {status === 'loading' ? t('body.loading') : t('body.failed')}
        </div>
      )}
      {status === 'ready' && (
        <div className="absolute bottom-2 right-0 flex flex-col items-end gap-2">
          {zoomed && (
            <button type="button" className={`${CONTROL} px-3 text-sm`} onClick={() => controlsRef.current?.reset()}>
              {t('body.reset')}
            </button>
          )}
          <button
            type="button"
            aria-label={t('body.zoomIn')}
            className={`${CONTROL} w-11 text-xl`}
            onClick={() => controlsRef.current?.zoomBy(1.5)}
          >
            ＋
          </button>
          <button
            type="button"
            aria-label={t('body.zoomOut')}
            className={`${CONTROL} w-11 text-xl disabled:opacity-40`}
            disabled={!zoomed}
            onClick={() => controlsRef.current?.zoomBy(1 / 1.5)}
          >
            −
          </button>
        </div>
      )}
    </div>
  )
}
