// 筋肉ごとに分かれた人体模型。横にドラッグすると回り、筋肉をタップすると選べる。
// 形状は BodyParts3D（© ライフサイエンス統合データベースセンター、CC BY 4.0）を軽くしたもので、
// scripts/build-body-model.mjs が public/model/ に書き出す。
// three.js と模型のデータが大きいので、このファイルは遅延読み込みする。

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { MUSCLES, type MuscleId } from '../lib/muscles'

interface Manifest {
  min: [number, number, number]
  size: [number, number, number]
  groups: { id: string; vertexCount: number; indexCount: number; positions: number; indices: number }[]
}

const PALETTE = {
  light: { idle: '#cdb3ad', other: '#ddd3cf', hot: '#d8321f', skin: '#8f9aa6', skinOpacity: 0.13, glow: 0.1 },
  dark: { idle: '#6f5a56', other: '#514a48', hot: '#ff4a2e', skin: '#b4c0cc', skinOpacity: 0.1, glow: 0.5 },
}

const MUSCLE_IDS = new Set<string>(MUSCLES.map((m) => m.id))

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
  /** 筋肉ごとの濃さ（0〜1） */
  levels: Record<MuscleId, number>
  selected: MuscleId | null
  onSelect: (id: MuscleId | null) => void
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  /** 見た目を塗り直す関数。模型の用意ができたら入る */
  const paintRef = useRef<((levels: Record<MuscleId, number>, selected: MuscleId | null) => void) | null>(null)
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
    canvas.style.touchAction = 'pan-y' // 縦のスクロールは通し、横のドラッグだけ回転に使う
    canvas.style.cursor = 'grab'
    canvas.style.display = 'block'
    host.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20)
    camera.position.set(0, 0.9, 3.75)
    camera.lookAt(0, 0.87, 0)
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
    const muscleMaterials = new Map<MuscleId, THREE.MeshStandardMaterial>()
    const otherMaterial = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide })
    const skinMaterial = new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, depthWrite: false })
    disposables.push(otherMaterial, skinMaterial)
    const solid: THREE.Mesh[] = []

    let dirty = true
    let disposed = false
    const dark = window.matchMedia('(prefers-color-scheme: dark)')

    const paint = (levels: Record<MuscleId, number>, selected: MuscleId | null) => {
      const palette = dark.matches ? PALETTE.dark : PALETTE.light
      const hot = new THREE.Color(palette.hot)
      otherMaterial.color.set(palette.other)
      skinMaterial.color.set(palette.skin)
      skinMaterial.opacity = palette.skinOpacity
      for (const [id, material] of muscleMaterials) {
        const level = Math.min(1, Math.max(0, levels[id] ?? 0))
        material.color.set(palette.idle)
        if (level > 0) material.color.lerp(hot, 0.3 + 0.7 * level)
        material.emissive.copy(hot).multiplyScalar(level * palette.glow + (id === selected ? 0.45 : 0))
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

          let material: THREE.Material = otherMaterial
          if (group.id === 'skin') material = skinMaterial
          else if (MUSCLE_IDS.has(group.id)) {
            const own = new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide })
            muscleMaterials.set(group.id as MuscleId, own)
            disposables.push(own)
            material = own
          }
          const mesh = new THREE.Mesh(geometry, material)
          if (group.id === 'skin') mesh.renderOrder = 1
          else {
            mesh.userData.muscle = MUSCLE_IDS.has(group.id) ? group.id : null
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
    let drag: { x: number; startX: number; startY: number; moved: boolean } | null = null

    const onDown = (e: PointerEvent) => {
      auto = false
      drag = { x: e.clientX, startX: e.clientX, startY: e.clientY, moved: false }
      canvas.setPointerCapture(e.pointerId)
      canvas.style.cursor = 'grabbing'
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      figure.rotation.y += (e.clientX - drag.x) * 0.012
      drag.x = e.clientX
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) drag.moved = true
      dirty = true
    }
    const raycaster = new THREE.Raycaster()
    const onUp = (e: PointerEvent) => {
      if (!drag) return
      const tapped = !drag.moved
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
      latest.current.onSelect((hit?.object.userData.muscle as MuscleId | null | undefined) ?? null)
    }
    const onCancel = () => {
      drag = null
      canvas.style.cursor = 'grab'
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onCancel)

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
      for (const d of disposables) d.dispose()
      canvas.remove()
    }
  }, [])

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label="筋肉ごとの人体模型。色が濃い筋肉ほどセット数が多い。内容は下の一覧と同じ"
      className="relative h-full w-full"
    >
      {status !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center text-sm text-muted">
          {status === 'loading' ? '模型を読み込み中…' : '模型を読み込めませんでした。'}
        </div>
      )}
    </div>
  )
}
