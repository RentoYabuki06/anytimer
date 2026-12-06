// 解説が指す写真が public/exercises に揃っているか。足りなければ node scripts/fetch-exercise-photos.mjs を実行する。
import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { EXERCISE_GUIDES } from '../src/lib/exerciseGuides'

it('解説が指す写真のファイルがすべてある', () => {
  const missing: string[] = []
  for (const guide of EXERCISE_GUIDES.values()) {
    if (!guide.photo) continue
    for (const file of ['0.webp', '1.webp', 'thumb.webp']) {
      const path = `public/exercises/${guide.photo}/${file}`
      if (!existsSync(path)) missing.push(path)
    }
  }
  expect(missing).toEqual([])
})
