-- QueueLess optional Supabase adapter. This intentionally grants full queue
-- visibility to authenticated staff only; it is a staff workspace, not a
-- public customer API. Apply with a Supabase project owner/service role.
create table if not exists public.queue_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'staff',
  created_at timestamptz not null default now()
);
alter table public.queue_staff drop constraint if exists queue_staff_role_check;
update public.queue_staff set role = 'staff' where role = 'operator';
alter table public.queue_staff add constraint queue_staff_role_check check (role in ('visitor', 'staff', 'admin'));
alter table public.queue_staff enable row level security;
drop policy if exists queue_staff_read_self on public.queue_staff;
create policy queue_staff_read_self on public.queue_staff for select to authenticated using (user_id = auth.uid());
grant select on public.queue_staff to authenticated;

create table if not exists public.queue_state (
  id text primary key,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);
alter table public.queue_state add column if not exists revision integer not null default 0;
alter table public.queue_state enable row level security;
drop policy if exists queue_state_staff_read on public.queue_state;
create policy queue_state_staff_read on public.queue_state for select to authenticated
  using (exists (select 1 from public.queue_staff s where s.user_id = auth.uid() and s.role in ('staff', 'admin')));
grant select on public.queue_state to authenticated;
-- No direct insert/update/delete policy: mutations must use the atomic RPCs.
revoke insert, update, delete on public.queue_state from anon, authenticated;
revoke insert, update, delete on public.queue_staff from anon, authenticated;

create or replace function public.queueless_save_demo_state(p_id text, p_payload jsonb, p_expected_revision integer)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare current_revision integer;
begin
  if auth.uid() is null or not exists (select 1 from public.queue_staff where user_id = auth.uid() and role in ('staff', 'admin')) then
    raise exception 'QueueLess staff access required' using errcode = '42501';
  end if;
  if p_id <> 'queueless-demo' or jsonb_typeof(p_payload) <> 'object' or jsonb_typeof(p_payload->'tokens') <> 'array' then
    raise exception 'Invalid QueueLess queue payload' using errcode = '22023';
  end if;
  select revision into current_revision from public.queue_state where id = p_id for update;
  if not found then
    if p_expected_revision <> 0 then raise exception 'Queue revision conflict' using errcode = '40001'; end if;
    insert into public.queue_state(id, payload, revision, updated_at)
      values (p_id, jsonb_set(p_payload, '{revision}', '1'::jsonb, true), 1, now());
    return jsonb_build_object('ok', true, 'revision', 1);
  end if;
  if current_revision <> p_expected_revision then
    return jsonb_build_object('ok', false, 'revision', current_revision);
  end if;
  update public.queue_state set payload = jsonb_set(p_payload, '{revision}', to_jsonb(current_revision + 1), true),
    revision = current_revision + 1, updated_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'revision', current_revision + 1);
end;
$$;
revoke all on function public.queueless_save_demo_state(text, jsonb, integer) from public, anon;
grant execute on function public.queueless_save_demo_state(text, jsonb, integer) to authenticated;

create or replace function public.queueless_validate_qr(p_token_id text, p_proof text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare q record; target jsonb; patched jsonb; token_status text; nonce text; expiry timestamptz;
begin
  if auth.uid() is null or not exists (select 1 from public.queue_staff where user_id = auth.uid() and role in ('staff', 'admin')) then
    raise exception 'QueueLess staff access required' using errcode = '42501';
  end if;
  select id, payload, revision into q from public.queue_state where id = 'queueless-demo' for update;
  if not found then return jsonb_build_object('ok', false, 'message', 'Queue state not found'); end if;
  select value into target from jsonb_array_elements(q.payload->'tokens') value where value->>'id' = p_token_id limit 1;
  if target is null then return jsonb_build_object('ok', false, 'message', 'Token not found'); end if;
  nonce := target->>'qrNonce';
  if nonce is null or p_proof is null or nonce <> p_proof then return jsonb_build_object('ok', false, 'message', 'QR proof is invalid'); end if;
  if target ? 'expiresAt' then
    expiry := (target->>'expiresAt')::timestamptz;
    if expiry <= now() then return jsonb_build_object('ok', false, 'message', 'QR pass expired'); end if;
  end if;
  token_status := target->>'status';
  if token_status <> 'called' then return jsonb_build_object('ok', false, 'message', 'Token must be called before check-in'); end if;
  if target ? 'qrValidatedAt' then return jsonb_build_object('ok', false, 'message', 'QR pass already used'); end if;
  target := jsonb_set(jsonb_set(jsonb_set(target, '{status}', '"serving"'::jsonb, true), '{serviceStartedAt}', to_jsonb(now()), true), '{qrValidatedAt}', to_jsonb(now()), true);
  select jsonb_agg(case when value->>'id' = p_token_id then target else value end order by ordinality)
    into patched from jsonb_array_elements(q.payload->'tokens') with ordinality as rows(value, ordinality);
  update public.queue_state set payload = jsonb_set(jsonb_set(q.payload, '{tokens}', coalesce(patched, '[]'::jsonb), true), '{revision}', to_jsonb(q.revision + 1), true),
    revision = q.revision + 1, updated_at = now() where id = q.id;
  return jsonb_build_object('ok', true, 'message', 'Token checked in', 'revision', q.revision + 1);
end;
$$;
revoke all on function public.queueless_validate_qr(text, text) from public, anon;
grant execute on function public.queueless_validate_qr(text, text) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.queue_state;
exception when duplicate_object then null;
when undefined_object then raise notice 'supabase_realtime publication missing; enable Realtime for public.queue_state in Supabase Dashboard';
end $$;
