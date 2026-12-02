-- 種目 → 筋肉の紐付け（利用者ごと）。
-- 行がない種目は、アプリ側の辞書（src/lib/muscleDictionary.ts）からの候補を使う。
-- プリセット種目も人によって変えられるよう、「利用者 × 種目」で持つ。

create table public.exercise_muscles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  -- 例: {"lats": 1, "biceps": 0.5}（主に使う筋肉 = 1、補助 = 0.5）
  weights jsonb not null default '{}'::jsonb check (jsonb_typeof(weights) = 'object'),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, exercise_id)
);

create index exercise_muscles_user_updated_idx on public.exercise_muscles (user_id, updated_at, exercise_id);

create trigger exercise_muscles_touch before insert or update on public.exercise_muscles
  for each row execute function public.touch_updated_at();

alter table public.exercise_muscles enable row level security;

-- 読めるのも書けるのも本人だけ。削除は deleted_at で表す。
create policy exercise_muscles_select on public.exercise_muscles for select to authenticated
  using (user_id = (select auth.uid()));
create policy exercise_muscles_insert on public.exercise_muscles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy exercise_muscles_update on public.exercise_muscles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update on public.exercise_muscles to authenticated;
