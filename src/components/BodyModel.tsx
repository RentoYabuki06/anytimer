// 筋肉ごとに分かれた簡易の人体模型。球とカプセルを組み合わせて作っている（外部の 3D データは使わない）。
// 横にドラッグすると回り、筋肉をタップすると選べる。three.js が大きいので、このファイルは遅延読み込みする。

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { MuscleId } from '../lib/muscles'

type V3 = [number, number, number]

/** 楕円体 1 つ。右半身（x > 0）で書き、mirror で左にも置く */
interface Blob {
  at: V3
  size: V3
  /** z 軸まわりの傾き（ラジアン） */
  tilt?: number
  mirror?: boolean
}

// 単位は m。足元が y = 0、正面が +z。
const MUSCLE_BLOBS: Record<MuscleId, Blob[]> = {
  chestUpper: [{ at: [0.078, 1.352, 0.062], size: [0.082, 0.036, 0.036], tilt: 0.28, mirror: true }],
  chestLower: [{ at: [0.08, 1.285, 0.068], size: [0.084, 0.052, 0.04], mirror: true }],
  deltFront: [{ at: [0.198, 1.4, 0.04], size: [0.043, 0.06, 0.042], mirror: true }],
  deltSide: [{ at: [0.236, 1.395, 0], size: [0.04, 0.066, 0.046], mirror: true }],
  deltRear: [{ at: [0.198, 1.4, -0.04], size: [0.043, 0.06, 0.042], mirror: true }],
  traps: [
    { at: [0.075, 1.465, -0.03], size: [0.085, 0.034, 0.048], tilt: -0.45, mirror: true },
    { at: [0, 1.33, -0.088], size: [0.075, 0.13, 0.03] },
  ],
  lats: [{ at: [0.112, 1.17, -0.068], size: [0.066, 0.14, 0.046], tilt: 0.2, mirror: true }],
  erectors: [{ at: [0.034, 1.0, -0.082], size: [0.027, 0.115, 0.026], mirror: true }],
  biceps: [{ at: [0.236, 1.26, 0.03], size: [0.034, 0.09, 0.036], tilt: 0.16, mirror: true }],
  triceps: [{ at: [0.242, 1.255, -0.03], size: [0.036, 0.1, 0.038], tilt: 0.16, mirror: true }],
  forearms: [{ at: [0.278, 1.01, 0.012], size: [0.035, 0.105, 0.038], tilt: 0.12, mirror: true }],
  abs: [
    { at: [0.036, 1.15, 0.076], size: [0.032, 0.03, 0.02], mirror: true },
    { at: [0.036, 1.085, 0.08], size: [0.032, 0.03, 0.02], mirror: true },
    { at: [0.036, 1.02, 0.08], size: [0.032, 0.03, 0.02], mirror: true },
    { at: [0.034, 0.945, 0.084], size: [0.03, 0.042, 0.02], mirror: true },
  ],
  obliques: [{ at: [0.122, 1.05, 0.042], size: [0.034, 0.11, 0.062], mirror: true }],
  glutes: [{ at: [0.082, 0.875, -0.07], size: [0.084, 0.082, 0.066], mirror: true }],
  quads: [{ at: [0.096, 0.68, 0.032], size: [0.064, 0.17, 0.062], mirror: true }],
  hams: [{ at: [0.096, 0.68, -0.04], size: [0.06, 0.16, 0.056], mirror: true }],
  calves: [{ at: [0.1, 0.32, -0.032], size: [0.044, 0.11, 0.046], mirror: true }],
}

/** 筋肉の下地になる体（色は変えない） */
const BODY_BLOBS: Blob[] = [
  { at: [0, 1.63, 0.005], size: [0.088, 0.108, 0.098] }, // 頭
  { at: [0, 1.25, 0], size: [0.172, 0.2, 0.098] }, // 胸郭
  { at: [0, 1.04, 0], size: [0.142, 0.17, 0.088] }, // 腹
  { at: [0, 0.9, 0], size: [0.16, 0.11, 0.1] }, // 骨盤
  { at: [0.3, 0.78, 0.03], size: [0.026, 0.055, 0.036], mirror: true }, // 手
  { at: [0.1, 0.03, 0.05], size: [0.044, 0.03, 0.105], mirror: true }, // 足
]

/** 2 点を結ぶカプセル（右半身で書き、左にも置く） */
const BODY_LIMBS: { from: V3; to: V3; radius: number; center?: boolean }[] = [
  { from: [0, 1.44, 0], to: [0, 1.56, 0.005], radius: 0.05, center: true }, // 首
  { from: [0.212, 1.4, 0], to: [0.258, 1.13, 0], radius: 0.04 }, // 上腕
  { from: [0.258, 1.13, 0], to: [0.295, 0.86, 0.02], radius: 0.031 }, // 前腕
  { from: [0.09, 0.86, 0], to: [0.1, 0.5, 0], radius: 0.068 }, // 太もも
  { from: [0.1, 0.5, 0], to: [0.1, 0.08, 0], radius: 0.043 }, // すね
]

const PALETTE = {
  light: { body: '#dcdce1', muscle: '#c3c4cc', accent: '#257de0', glow: 0.12 },
  dark: { body: '#34343a', muscle: '#4b4b53', accent: '#338ced', glow: 0.55 },
}

const UP = new THREE.Vector3(0, 1, 0)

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
  /** 見た目を塗り直す関数。three.js の用意ができたら入る */
  const paintRef = useRef<((levels: Record<MuscleId, number>, selected: MuscleId | null) => void) | null>(null)
  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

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
    camera.position.set(0, 0.92, 3.75)
    camera.lookAt(0, 0.88, 0)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x777788, 1.5))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6)
    sun.position.set(1.5, 3, 4)
    scene.add(sun)

    const figure = new THREE.Group()
    scene.add(figure)

    const sphere = new THREE.SphereGeometry(1, 28, 18)
    const geometries: THREE.BufferGeometry[] = [sphere]
    const bodyMaterial = new THREE.MeshStandardMaterial({ roughness: 0.85 })
    const muscleMaterials = new Map<MuscleId, THREE.MeshStandardMaterial>()
    const muscleMeshes: THREE.Mesh[] = []

    const addBlob = (blob: Blob, material: THREE.Material, muscle?: MuscleId) => {
      for (const side of blob.mirror ? [1, -1] : [1]) {
        const mesh = new THREE.Mesh(sphere, material)
        mesh.position.set(blob.at[0] * side, blob.at[1], blob.at[2])
        mesh.scale.set(...blob.size)
        mesh.rotation.z = (blob.tilt ?? 0) * side
        figure.add(mesh)
        if (muscle) {
          mesh.userData.muscle = muscle
          mesh.userData.size = blob.size
          muscleMeshes.push(mesh)
        }
      }
    }

    for (const blob of BODY_BLOBS) addBlob(blob, bodyMaterial)
    for (const limb of BODY_LIMBS) {
      for (const side of limb.center ? [1] : [1, -1]) {
        const a = new THREE.Vector3(limb.from[0] * side, limb.from[1], limb.from[2])
        const b = new THREE.Vector3(limb.to[0] * side, limb.to[1], limb.to[2])
        const geometry = new THREE.CapsuleGeometry(limb.radius, a.distanceTo(b), 6, 16)
        geometries.push(geometry)
        const mesh = new THREE.Mesh(geometry, bodyMaterial)
        mesh.position.copy(a).add(b).multiplyScalar(0.5)
        mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize())
        figure.add(mesh)
      }
    }
    for (const [id, blobs] of Object.entries(MUSCLE_BLOBS) as [MuscleId, Blob[]][]) {
      const material = new THREE.MeshStandardMaterial({ roughness: 0.55 })
      muscleMaterials.set(id, material)
      for (const blob of blobs) addBlob(blob, material, id)
    }

    let dirty = true
    const dark = window.matchMedia('(prefers-color-scheme: dark)')
    let last: { levels: Record<MuscleId, number>; selected: MuscleId | null } | null = null

    const paint = (levels: Record<MuscleId, number>, selected: MuscleId | null) => {
      last = { levels, selected }
      const palette = dark.matches ? PALETTE.dark : PALETTE.light
      const accent = new THREE.Color(palette.accent)
      bodyMaterial.color.set(palette.body)
      for (const [id, material] of muscleMaterials) {
        const level = Math.min(1, Math.max(0, levels[id] ?? 0))
        material.color.set(palette.muscle)
        if (level > 0) material.color.lerp(accent, 0.35 + 0.65 * level)
        material.emissive.copy(accent).multiplyScalar(level * palette.glow + (id === selected ? 0.35 : 0))
      }
      for (const mesh of muscleMeshes) {
        const grow = mesh.userData.muscle === selected ? 1.08 : 1
        const [x, y, z] = mesh.userData.size as V3
        mesh.scale.set(x * grow, y * grow, z * grow)
      }
      dirty = true
    }
    paintRef.current = paint
    const repaint = () => last && paint(last.levels, last.selected)
    dark.addEventListener('change', repaint)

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
    figure.rotation.y = -0.5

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
      const hit = raycaster.intersectObjects(figure.children)[0]
      onSelectRef.current((hit?.object.userData.muscle as MuscleId | undefined) ?? null)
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
      cancelAnimationFrame(frame)
      observer.disconnect()
      dark.removeEventListener('change', repaint)
      paintRef.current = null
      for (const g of geometries) g.dispose()
      bodyMaterial.dispose()
      for (const m of muscleMaterials.values()) m.dispose()
      renderer.dispose()
      canvas.remove()
    }
  }, [])

  useEffect(() => {
    paintRef.current?.(levels, selected)
  }, [levels, selected])

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label="筋肉ごとの人体模型。色が濃い筋肉ほどセット数が多い。内容は下の一覧と同じ"
      className="h-full w-full"
    />
  )
}
