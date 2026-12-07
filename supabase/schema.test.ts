// マイグレーションを本物の Postgres（PGlite）に流し、権限と集計を確かめる。
// Supabase が用意する auth スキーマと役割は、ここで最小限だけ代用する。
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { PRESET_EXERCISES } from '../src/db/presets'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
const C = '33333333-3333-4333-8333-333333333333'
const BENCH = '00000000-0000-4000-8000-000000000001'
const SQUAT = '00000000-0000-4000-8000-000000000002'
const SET_A1 = 'aaaaaaaa-0000-4000-8000-000000000001'

let db: PGlite
let inviteCode: string
let groupId: string

/** 指定した利用者としてログインした状態で実行する */
async function as<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId])
  await db.exec('set role authenticated')
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}

const addSet = (id: string, user: string, exercise: string, day: string, kg: number, reps: number) =>
  db.query(
    `insert into public.sets (id, user_id, exercise_id, performed_on, weight_kg, reps)
     values ($1, $2, $3, $4, $5, $6)`,
    [id, user, exercise, day, kg, reps],
  )

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
  `)
  await db.exec(readFileSync(new URL('./migrations/0001_init.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('./migrations/0002_exercise_muscles.sql', import.meta.url), 'utf8'))
  // 0003 は何度流しても失敗しない（既にある id は飛ばす）
  const variations = readFileSync(new URL('./migrations/0003_exercise_variations.sql', import.meta.url), 'utf8')
  await db.exec(variations)
  await db.exec(variations)

  await db.query(`insert into auth.users values ($1, 'a@example.com', '{"full_name": "Aさん"}')`, [A])
  await db.query(`insert into auth.users values ($1, 'b@example.com', '{}')`, [B])
  await db.query(`insert into auth.users values ($1, null, null)`, [C])

  await as(A, async () => {
    await addSet(SET_A1, A, BENCH, '2026-12-01', 60, 10)
    await addSet('aaaaaaaa-0000-4000-8000-000000000002', A, BENCH, '2026-12-01', 70, 5)
    await addSet('aaaaaaaa-0000-4000-8000-000000000003', A, BENCH, '2026-12-01', 40, 20) // 13 回以上は 1RM の対象外
    await addSet('aaaaaaaa-0000-4000-8000-000000000004', A, SQUAT, '2026-12-01', 100, 5)
    await addSet('aaaaaaaa-0000-4000-8000-000000000005', A, BENCH, '2026-11-20', 100, 1)
    const g = await db.query<{ id: string; invite_code: string }>(`select * from public.create_group('筋肉会')`)
    groupId = g.rows[0].id
    inviteCode = g.rows[0].invite_code
  })
})

describe('初回ログイン', () => {
  it('profiles が自動で作られ、名前は Google の名前 → メールの @ より前 → 既定値の順で決まる', async () => {
    const r = await db.query<{ id: string; display_name: string }>(
      'select id, display_name from public.profiles order by id',
    )
    expect(r.rows.map((x) => x.display_name)).toEqual(['Aさん', 'b', 'ななし'])
  })
})

describe('グループに入る前', () => {
  it('他人の記録・プロフィール・グループは見えない', async () => {
    await as(B, async () => {
      expect((await db.query('select * from public.sets')).rows).toHaveLength(0)
      expect((await db.query('select * from public.profiles')).rows).toHaveLength(1) // 自分だけ
      expect((await db.query('select * from public.groups')).rows).toHaveLength(0)
      expect((await db.query('select * from public.group_members')).rows).toHaveLength(0)
    })
  })

  it('プリセット種目は誰でも読める', async () => {
    await as(B, async () => {
      const r = await db.query('select * from public.exercises')
      expect(r.rows).toHaveLength(PRESET_EXERCISES.length)
    })
  })

  it('招待コードを通さずにメンバーにはなれない', async () => {
    await as(B, async () => {
      await expect(
        db.query('insert into public.group_members (group_id, user_id) values ($1, $2)', [groupId, B]),
      ).rejects.toThrow(/permission denied/)
    })
  })

  it('メンバーでなければ集計を取れない', async () => {
    await as(B, async () => {
      await expect(db.query('select public.group_daily_stats($1, $2)', [groupId, BENCH])).rejects.toThrow(
        /not a member/,
      )
    })
  })

  it('間違った招待コードでは参加できない', async () => {
    await as(B, async () => {
      await expect(db.query(`select public.join_group('nope')`)).rejects.toThrow(/invalid invite code/)
    })
  })
})

describe('グループに入ったあと', () => {
  beforeAll(async () => {
    await as(B, async () => {
      // 前後の空白と大文字は無視される
      await db.query('select public.join_group($1)', [` ${inviteCode.toUpperCase()} `])
      await addSet('bbbbbbbb-0000-4000-8000-000000000001', B, BENCH, '2026-12-02', 80, 3)
    })
  })

  it('仲間の記録とプロフィールが読める', async () => {
    await as(B, async () => {
      expect((await db.query('select * from public.sets where user_id = $1', [A])).rows).toHaveLength(5)
      expect((await db.query('select * from public.profiles')).rows).toHaveLength(2)
      expect((await db.query('select * from public.group_members')).rows).toHaveLength(2)
    })
  })

  it('仲間の記録は書き換えられない', async () => {
    await as(B, async () => {
      const r = await db.query('update public.sets set weight_kg = 999 where id = $1', [SET_A1])
      expect(r.affectedRows).toBe(0)
      await expect(
        addSet('bbbbbbbb-0000-4000-8000-000000000009', A, BENCH, '2026-12-02', 999, 1),
      ).rejects.toThrow(/row-level security/)
    })
    const check = await db.query<{ weight_kg: string }>('select weight_kg from public.sets where id = $1', [SET_A1])
    expect(Number(check.rows[0].weight_kg)).toBe(60)
  })

  it('仲間のプロフィールは書き換えられない', async () => {
    await as(B, async () => {
      const r = await db.query(`update public.profiles set display_name = 'x' where id = $1`, [A])
      expect(r.affectedRows).toBe(0)
    })
  })

  it('グループ外の人には何も見えない', async () => {
    await as(C, async () => {
      expect((await db.query('select * from public.sets')).rows).toHaveLength(0)
      expect((await db.query('select * from public.groups')).rows).toHaveLength(0)
    })
  })

  it('集計: メンバー、日ごとの総挙上量、日ごとの最高推定 1RM', async () => {
    const stats = await as(B, async () => {
      const r = await db.query<{ s: Stats }>('select public.group_daily_stats($1, $2) as s', [groupId, BENCH])
      return r.rows[0].s
    })
    expect(stats.members.map((m) => m.display_name).sort()).toEqual(['Aさん', 'b'])
    expect(stats.members[0].weekly_goal).toBe(3)

    const day = (u: string, d: string) => stats.days.find((x) => x.u === u && x.d === d)
    expect(Number(day(A, '2026-12-01')?.v)).toBe(600 + 350 + 800 + 500)
    expect(Number(day(A, '2026-11-20')?.v)).toBe(100)
    expect(Number(day(B, '2026-12-02')?.v)).toBe(240)

    const best = (u: string, d: string) => Number(stats.e1rm.find((x) => x.u === u && x.d === d)?.e)
    expect(best(A, '2026-12-01')).toBeCloseTo(70 * (1 + 5 / 30), 4) // 60×10 = 80 より大きい
    expect(best(A, '2026-11-20')).toBe(100) // 1 回は重量そのもの
    expect(best(B, '2026-12-02')).toBeCloseTo(88, 4)
    expect(stats.e1rm).toHaveLength(3)
  })

  it('削除済みのセットは集計に入らない', async () => {
    await as(B, async () => {
      await db.query(`update public.sets set deleted_at = now() where user_id = $1`, [B])
      const r = await db.query<{ s: Stats }>('select public.group_daily_stats($1, $2) as s', [groupId, BENCH])
      expect(r.rows[0].s.days.filter((x) => x.u === B)).toHaveLength(0)
    })
  })

  it('退出すると、また見えなくなる', async () => {
    await as(B, async () => {
      await db.query('delete from public.group_members where group_id = $1 and user_id = $2', [groupId, B])
      expect((await db.query('select * from public.sets where user_id = $1', [A])).rows).toHaveLength(0)
    })
  })
})

describe('同期で使う書き込み', () => {
  it('同じ id の upsert で上書きでき、updated_at はサーバー時刻で進む', async () => {
    await as(A, async () => {
      const before = await db.query<{ updated_at: Date }>('select updated_at from public.sets where id = $1', [SET_A1])
      await db.query(
        `insert into public.sets (id, user_id, exercise_id, performed_on, weight_kg, reps, updated_at)
         values ($1, $2, $3, '2026-12-01', 62.5, 10, '2000-01-01')
         on conflict (id) do update set weight_kg = excluded.weight_kg, updated_at = excluded.updated_at`,
        [SET_A1, A, BENCH],
      )
      const after = await db.query<{ updated_at: Date; weight_kg: string }>(
        'select updated_at, weight_kg from public.sets where id = $1',
        [SET_A1],
      )
      expect(Number(after.rows[0].weight_kg)).toBe(62.5)
      // 端末が送った古い時刻（2000 年）は採用されない
      expect(after.rows[0].updated_at.getTime()).toBeGreaterThanOrEqual(before.rows[0].updated_at.getTime())
    })
  })

  it('自分の種目を作れる。他人名義やプリセットとしては作れない', async () => {
    await as(A, async () => {
      await db.query(`insert into public.exercises (id, owner_id, name) values (gen_random_uuid(), $1, 'ケーブルカール')`, [A])
      await expect(
        db.query(`insert into public.exercises (id, owner_id, name) values (gen_random_uuid(), null, '偽プリセット')`),
      ).rejects.toThrow(/row-level security/)
      await expect(
        db.query(`insert into public.exercises (id, owner_id, name) values (gen_random_uuid(), $1, 'x')`, [B]),
      ).rejects.toThrow(/row-level security/)
    })
  })

  it('種目と筋肉の紐付けは、本人だけが読み書きできる（同じグループの人にも見えない）', async () => {
    const upsert = (user: string, weights: string) =>
      db.query(
        `insert into public.exercise_muscles (user_id, exercise_id, weights) values ($1, $2, $3::jsonb)
         on conflict (user_id, exercise_id) do update set weights = excluded.weights, deleted_at = null`,
        [user, BENCH, weights],
      )
    await as(A, async () => {
      await upsert(A, '{"triceps": 1}')
      await upsert(A, '{"triceps": 1, "chestLower": 0.5}')
      await expect(upsert(B, '{"abs": 1}')).rejects.toThrow(/row-level security/)
      const mine = await db.query<{ weights: Record<string, number> }>(`select weights from public.exercise_muscles`)
      expect(mine.rows).toEqual([{ weights: { triceps: 1, chestLower: 0.5 } }])
      // マニアモードの細かい紐付け（src/sync/sync.ts の encodeWeights の形）も、移行なしでそのまま入る
      const detailed = { chestLower: 1, triceps: 0.41, _detail: { pecSternal: 1, tricepsLateral: 0.33 } }
      await upsert(A, JSON.stringify(detailed))
      const after = await db.query<{ weights: unknown }>(`select weights from public.exercise_muscles`)
      expect(after.rows).toEqual([{ weights: detailed }])
      await upsert(A, '{"triceps": 1, "chestLower": 0.5}')
    })
    await as(B, async () => {
      const seen = await db.query(`select * from public.exercise_muscles`)
      expect(seen.rows).toHaveLength(0)
      const touched = await db.query(`update public.exercise_muscles set weights = '{}' where user_id = $1`, [A])
      expect(touched.affectedRows).toBe(0)
    })
  })
})

interface Stats {
  members: { user_id: string; display_name: string; weekly_goal: number }[]
  days: { u: string; d: string; v: number }[]
  e1rm: { u: string; d: string; e: number }[]
}
