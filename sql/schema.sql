-- SupaOpsDocker — esquema de la aplicación «Tareas». Idempotente: se puede ejecutar varias veces.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < sql/schema.sql
-- Contiene: tablas con seguridad por filas (RLS), perfiles automáticos al registrarse, buckets de Storage con
-- sus políticas, publicación para Realtime y una función RPC de estadísticas.

-- ───────────────────────── Tablas ─────────────────────────
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  avatar_path  text,
  created_at   timestamptz not null default now()
);

create table if not exists public.groups (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  color      text not null default '#6366f1' check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  group_id     bigint references public.groups (id) on delete set null,
  title        text not null check (char_length(title) between 1 and 200),
  notes        text check (char_length(notes) <= 4000),
  done         boolean not null default false,
  priority     smallint not null default 2 check (priority between 1 and 3),   -- 1 alta, 2 normal, 3 baja
  due_date     date,
  image_path   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists tasks_user_idx  on public.tasks (user_id, done, due_date);
create index if not exists tasks_group_idx on public.tasks (group_id);
create index if not exists groups_user_idx on public.groups (user_id);

-- ───────────────────────── Triggers ─────────────────────────
create or replace function public.tasks_before_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.done and (tg_op = 'INSERT' or not old.done) then new.completed_at := now();
  elsif not new.done then new.completed_at := null; end if;
  return new;
end $$;
drop trigger if exists tasks_before_write on public.tasks;
create trigger tasks_before_write before insert or update on public.tasks
  for each row execute function public.tasks_before_write();

-- perfil automático al registrarse (el nombre sale de los metadatos del alta o del correo)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- perfiles de usuarios que ya existían antes de crear el trigger
insert into public.profiles (id, display_name)
select u.id, split_part(u.email, '@', 1) from auth.users u on conflict (id) do nothing;

-- ───────────────────────── Seguridad por filas (RLS) ─────────────────────────
alter table public.profiles enable row level security;
alter table public.groups   enable row level security;
alter table public.tasks    enable row level security;

drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists groups_all on public.groups;
create policy groups_all on public.groups for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists tasks_select on public.tasks;
drop policy if exists tasks_insert on public.tasks;
drop policy if exists tasks_update on public.tasks;
drop policy if exists tasks_delete on public.tasks;
create policy tasks_select on public.tasks for select to authenticated using (user_id = (select auth.uid()));
create policy tasks_delete on public.tasks for delete to authenticated using (user_id = (select auth.uid()));
-- al crear o mover una tarea, el grupo tiene que ser del mismo usuario
create policy tasks_insert on public.tasks for insert to authenticated with check (
  user_id = (select auth.uid())
  and (group_id is null or exists (select 1 from public.groups g where g.id = group_id and g.user_id = (select auth.uid()))));
create policy tasks_update on public.tasks for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (group_id is null or exists (select 1 from public.groups g where g.id = group_id and g.user_id = (select auth.uid()))));

-- permisos: solo usuarios autenticados; el rol anónimo no toca nada
revoke all on public.profiles, public.groups, public.tasks from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.groups, public.tasks to authenticated;

-- ───────────────────────── RPC: estadísticas del usuario ─────────────────────────
create or replace function public.task_stats() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'total',     count(*),
    'done',      count(*) filter (where done),
    'pending',   count(*) filter (where not done),
    'overdue',   count(*) filter (where not done and due_date < current_date),
    'due_today', count(*) filter (where not done and due_date = current_date),
    'high',      count(*) filter (where not done and priority = 1))
  from public.tasks;            -- security invoker: la RLS limita el resultado a las tareas del propio usuario
$$;
revoke all on function public.task_stats() from public, anon;
grant execute on function public.task_stats() to authenticated;

-- ───────────────────────── Storage ─────────────────────────
-- Ruta de cada fichero: <id-del-usuario>/<nombre>. Las políticas solo dejan tocar la carpeta propia.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('task-images', 'task-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('avatars',     'avatars',     true,  2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
                               allowed_mime_types = excluded.allowed_mime_types;

do $$
declare b text; op text;
begin
  foreach b in array array['task-images', 'avatars'] loop
    foreach op in array array['select', 'insert', 'update', 'delete'] loop
      execute format('drop policy if exists %I on storage.objects', b || '_' || op || '_own');
    end loop;
    execute format($f$create policy %I on storage.objects for select to authenticated
      using (bucket_id = %L and (storage.foldername(name))[1] = (select auth.uid())::text)$f$, b || '_select_own', b);
    execute format($f$create policy %I on storage.objects for insert to authenticated
      with check (bucket_id = %L and (storage.foldername(name))[1] = (select auth.uid())::text)$f$, b || '_insert_own', b);
    execute format($f$create policy %I on storage.objects for update to authenticated
      using (bucket_id = %L and (storage.foldername(name))[1] = (select auth.uid())::text)
      with check (bucket_id = %L and (storage.foldername(name))[1] = (select auth.uid())::text)$f$, b || '_update_own', b, b);
    execute format($f$create policy %I on storage.objects for delete to authenticated
      using (bucket_id = %L and (storage.foldername(name))[1] = (select auth.uid())::text)$f$, b || '_delete_own', b);
  end loop;
end $$;

-- ───────────────────────── Realtime ─────────────────────────
-- Los cambios de estas tablas llegan por WebSocket a los clientes suscritos (respetando la RLS).
do $$ begin
  alter publication supabase_realtime add table public.tasks;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.groups;
exception when duplicate_object then null; end $$;
