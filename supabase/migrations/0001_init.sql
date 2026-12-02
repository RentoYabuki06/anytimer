-- anytimer: 初期スキーマ
-- Supabase の SQL Editor に貼り付けて実行するか、`supabase db push` で適用する。

-- ---------------------------------------------------------------------------
-- テーブル
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  avatar_url text,
  weekly_goal int not null default 3 check (weekly_goal between 1 and 7),
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  invite_code text not null unique
    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);

-- owner_id が null の行は全員共通のプリセット種目
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  body_part text not null default 'その他',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index exercises_owner_idx on public.exercises (owner_id, updated_at);

-- 1 行 = 1 セット。同じ performed_on のセットが 1 回のトレーニングになる。
-- id は端末で採番する（オフラインで作って後から送るため）。
create table public.sets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id),
  performed_on date not null,
  weight_kg numeric(6, 2) not null check (weight_kg >= 0 and weight_kg <= 1000),
  reps int not null check (reps between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index sets_user_updated_idx on public.sets (user_id, updated_at, id);
create index sets_user_day_idx on public.sets (user_id, performed_on);

-- ---------------------------------------------------------------------------
-- updated_at はサーバー時刻で上書きする（端末の時計のずれを同期に持ち込まない）
-- ---------------------------------------------------------------------------

create function public.touch_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger sets_touch before insert or update on public.sets
  for each row execute function public.touch_updated_at();
create trigger exercises_touch before insert or update on public.exercises
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 初回ログイン時に profiles を自動作成する
-- ---------------------------------------------------------------------------

create function public.handle_new_user() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'ななし'
    ), 30),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 権限判定の関数
-- group_members のポリシーが group_members 自身を読むと再帰するので、
-- security definer の関数に寄せる。
-- ---------------------------------------------------------------------------

create function public.is_member(gid uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = gid and m.user_id = (select auth.uid())
  );
$$;

create function public.is_group_mate(target uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members me
    join public.group_members other on other.group_id = me.group_id
    where me.user_id = (select auth.uid()) and other.user_id = target
  );
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.exercises enable row level security;
alter table public.sets enable row level security;

-- profiles: 本人と同じグループの人が読める。書けるのは本人だけ。
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_group_mate(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- groups / group_members: メンバーだけが読める。
-- 作成と参加は下の RPC（create_group / join_group）だけを経路にする。
create policy groups_select on public.groups for select to authenticated
  using (public.is_member(id));
create policy group_members_select on public.group_members for select to authenticated
  using (public.is_member(group_id));
create policy group_members_leave on public.group_members for delete to authenticated
  using (user_id = (select auth.uid()));

-- exercises: プリセット・自分の種目・同じグループの人の種目が読める。
create policy exercises_select on public.exercises for select to authenticated
  using (
    owner_id is null
    or owner_id = (select auth.uid())
    or public.is_group_mate(owner_id)
  );
create policy exercises_insert on public.exercises for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy exercises_update on public.exercises for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- sets: 本人と同じグループの人が読める。書けるのは本人だけ。削除は deleted_at で表す。
create policy sets_select on public.sets for select to authenticated
  using (user_id = (select auth.uid()) or public.is_group_mate(user_id));
create policy sets_insert on public.sets for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy sets_update on public.sets for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------

create function public.create_group(p_name text) returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.groups;
begin
  if (select auth.uid()) is null then
    raise exception 'not authenticated';
  end if;
  insert into public.groups (name, created_by)
  values (btrim(p_name), (select auth.uid()))
  returning * into g;
  insert into public.group_members (group_id, user_id) values (g.id, (select auth.uid()));
  return g;
end;
$$;

create function public.join_group(p_invite_code text) returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.groups;
begin
  if (select auth.uid()) is null then
    raise exception 'not authenticated';
  end if;
  select * into g from public.groups where invite_code = lower(btrim(p_invite_code));
  if not found then
    raise exception 'invalid invite code';
  end if;
  insert into public.group_members (group_id, user_id)
  values (g.id, (select auth.uid()))
  on conflict do nothing;
  return g;
end;
$$;

-- ランキング用の日別集計を 1 つの JSON で返す。
-- （行で返すと PostgREST の 1000 行上限に掛かるため）
-- 指標そのもの（伸び率・継続・回数・総挙上量）は端末側の src/lib/metrics.ts で計算する。
-- security invoker なので、読める範囲は RLS が決める。
create function public.group_daily_stats(p_group uuid, p_exercise uuid) returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not public.is_member(p_group) then
    raise exception 'not a member of this group';
  end if;

  select jsonb_build_object(
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', p.id,
        'display_name', p.display_name,
        'avatar_url', p.avatar_url,
        'weekly_goal', p.weekly_goal
      ))
      from public.group_members m
      join public.profiles p on p.id = m.user_id
      where m.group_id = p_group
    ), '[]'::jsonb),
    -- 日ごとの総挙上量（その日にトレーニングした、という事実も兼ねる）
    'days', coalesce((
      select jsonb_agg(jsonb_build_object('u', t.user_id, 'd', t.performed_on, 'v', t.volume))
      from (
        select s.user_id, s.performed_on, sum(s.weight_kg * s.reps) as volume
        from public.sets s
        join public.group_members m on m.user_id = s.user_id and m.group_id = p_group
        where s.deleted_at is null
        group by s.user_id, s.performed_on
      ) t
    ), '[]'::jsonb),
    -- 指定した種目の、日ごとの最高推定 1RM（Epley 式。12 回以下のセットだけ）
    'e1rm', coalesce((
      select jsonb_agg(jsonb_build_object('u', t.user_id, 'd', t.performed_on, 'e', t.best))
      from (
        select s.user_id, s.performed_on,
          max(case when s.reps = 1 then s.weight_kg
                   else s.weight_kg * (1 + s.reps / 30.0) end) as best
        from public.sets s
        join public.group_members m on m.user_id = s.user_id and m.group_id = p_group
        where s.deleted_at is null
          and s.exercise_id = p_exercise
          and s.reps <= 12
          and s.weight_kg > 0
        group by s.user_id, s.performed_on
      ) t
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

-- ---------------------------------------------------------------------------
-- 権限の付与（RLS とは別に、テーブルと関数そのものへの権限が要る）
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant select, insert, update on public.exercises to authenticated;
grant select, insert, update on public.sets to authenticated;

revoke execute on function public.create_group(text) from public, anon;
revoke execute on function public.join_group(text) from public, anon;
revoke execute on function public.group_daily_stats(uuid, uuid) from public, anon;
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group(text) to authenticated;
grant execute on function public.group_daily_stats(uuid, uuid) to authenticated;
grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.is_group_mate(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- プリセット種目（id を固定しておくと、環境を作り直しても記録と対応が取れる）
-- ---------------------------------------------------------------------------

insert into public.exercises (id, owner_id, name, body_part) values
  ('00000000-0000-4000-8000-000000000001', null, 'ベンチプレス', '胸'),
  ('00000000-0000-4000-8000-000000000002', null, 'スクワット', '脚'),
  ('00000000-0000-4000-8000-000000000003', null, 'デッドリフト', '背中'),
  ('00000000-0000-4000-8000-000000000004', null, 'ショルダープレス', '肩'),
  ('00000000-0000-4000-8000-000000000005', null, 'ラットプルダウン', '背中'),
  ('00000000-0000-4000-8000-000000000006', null, '懸垂', '背中'),
  ('00000000-0000-4000-8000-000000000007', null, 'ベントオーバーロウ', '背中'),
  ('00000000-0000-4000-8000-000000000008', null, 'シーテッドロウ', '背中'),
  ('00000000-0000-4000-8000-000000000009', null, 'インクラインベンチプレス', '胸'),
  ('00000000-0000-4000-8000-00000000000a', null, 'ダンベルプレス', '胸'),
  ('00000000-0000-4000-8000-00000000000b', null, 'チェストフライ', '胸'),
  ('00000000-0000-4000-8000-00000000000c', null, 'ディップス', '胸'),
  ('00000000-0000-4000-8000-00000000000d', null, 'レッグプレス', '脚'),
  ('00000000-0000-4000-8000-00000000000e', null, 'レッグエクステンション', '脚'),
  ('00000000-0000-4000-8000-00000000000f', null, 'レッグカール', '脚'),
  ('00000000-0000-4000-8000-000000000010', null, 'ブルガリアンスクワット', '脚'),
  ('00000000-0000-4000-8000-000000000011', null, 'サイドレイズ', '肩'),
  ('00000000-0000-4000-8000-000000000012', null, 'アームカール', '腕'),
  ('00000000-0000-4000-8000-000000000013', null, 'トライセプスプレスダウン', '腕'),
  ('00000000-0000-4000-8000-000000000014', null, 'アブローラー', '腹')
on conflict (id) do nothing;
