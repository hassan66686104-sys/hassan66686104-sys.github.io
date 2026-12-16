-- Smart Classroom coin sync backend candidate. Apply in a test project first.
-- New storage only. Source balances remain in their existing browser databases.
-- The signed-in teacher explicitly chooses ONE legacy source before first activation.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '25s';
-- Repeat the metadata-only preflight inside the same transaction; refuse partial installs.
do $$
declare chk record;
begin
  select * into strict chk from (
  with expected(schema_name,table_name,column_name,kind) as (values
   ('auth','users','id','uuid'),
   ('public','sc_students','id','uuid'),('public','sc_students','owner_id','uuid'),('public','sc_students','classroom_id','uuid'),
   ('public','sc_grade_columns','id','uuid'),('public','sc_grade_columns','owner_id','uuid'),('public','sc_grade_columns','classroom_id','uuid'),('public','sc_grade_columns','max_score','number'),
   ('public','sc_grades','owner_id','uuid'),('public','sc_grades','student_id','uuid'),('public','sc_grades','column_id','uuid'),('public','sc_grades','score','number')
  ), checks as (
   select e.*, c.data_type, coalesce(case when e.kind='uuid' then c.udt_name='uuid'
     else c.data_type in ('numeric','integer','smallint','bigint','real','double precision') end,false) as ok
   from expected e left join information_schema.columns c
   on c.table_schema=e.schema_name and c.table_name=e.table_name and c.column_name=e.column_name
  ), collisions as (
   select c.relname::text name from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relname like 'sc\_coin\_%'
   union select p.proname::text from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname like 'sc\_coin\_%'
  ), pub as (
   select pubname, puballtables, pg_has_role(current_user,pubowner,'USAGE') as alter_role from pg_catalog.pg_publication where pubname='supabase_realtime'
  )
  select current_user as editor_role, current_setting('transaction_read_only')='off' as can_start_write_transaction,
   has_schema_privilege(current_user,'public','CREATE') as can_create_in_public,
   exists(select 1 from pg_catalog.pg_roles where rolname='authenticated') and exists(select 1 from pg_catalog.pg_roles where rolname='anon') as app_roles,
   to_regprocedure('auth.uid()') is not null as auth_helper,
   coalesce((select jsonb_agg(jsonb_build_object('column',schema_name||'.'||table_name||'.'||column_name,'actual',data_type)) from checks where not ok),'[]'::jsonb) as schema_mismatches,
   coalesce((select jsonb_agg(name) from collisions),'[]'::jsonb) as coin_name_collisions,
   coalesce((select jsonb_agg(to_jsonb(pub)) from pub),'[]'::jsonb) as realtime_publication
  ) prepared;
  if not chk.can_start_write_transaction or not chk.can_create_in_public or not chk.app_roles or not chk.auth_helper
    or chk.schema_mismatches <> '[]'::jsonb or chk.coin_name_collisions <> '[]'::jsonb
    or exists (select 1 from jsonb_array_elements(chk.realtime_publication) as p(c) where not (p.c->>'puballtables')::boolean and not (p.c->>'alter_role')::boolean)
  then raise exception 'Coin sync preflight failed: migration not applied'; end if;
end $$;
create table public.sc_coin_setup (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  request_id uuid not null,
  created_at timestamptz not null default now()
);
create table public.sc_coin_wallets (
  owner_id uuid not null references public.sc_coin_setup(owner_id) on delete cascade,
  student_id uuid not null references public.sc_students(id) on delete cascade,
  manual_balance bigint not null check (manual_balance between -1000000000 and 1000000000),
  revision uuid not null,
  primary key (owner_id, student_id)
);
create table public.sc_coin_events (
  owner_id uuid not null references public.sc_coin_setup(owner_id) on delete cascade,
  event_id uuid not null,
  student_id uuid not null references public.sc_students(id) on delete cascade,
  kind text not null check (kind in ('add','deduct','redeem','undo')),
  amount integer not null,
  related_id uuid,
  reward text,
  before_balance bigint not null,
  after_balance bigint not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, event_id)
);
create index sc_coin_events_student on public.sc_coin_events(owner_id, student_id, created_at desc);
create table public.sc_coin_grade_rules (
  owner_id uuid not null references public.sc_coin_setup(owner_id) on delete cascade,
  column_id uuid not null references public.sc_grade_columns(id) on delete cascade,
  tiers jsonb not null check (jsonb_typeof(tiers) = 'array'),
  primary key (owner_id, column_id)
);
alter table public.sc_coin_setup enable row level security;
alter table public.sc_coin_wallets enable row level security;
alter table public.sc_coin_events enable row level security;
alter table public.sc_coin_grade_rules enable row level security;
create policy sc_coin_setup_own on public.sc_coin_setup for select to authenticated using ((select auth.uid()) = owner_id);
create policy sc_coin_wallets_own on public.sc_coin_wallets for select to authenticated using ((select auth.uid()) = owner_id);
create policy sc_coin_events_own on public.sc_coin_events for select to authenticated using ((select auth.uid()) = owner_id);
create policy sc_coin_grade_rules_own on public.sc_coin_grade_rules for select to authenticated using ((select auth.uid()) = owner_id);
revoke all on public.sc_coin_setup,public.sc_coin_wallets,public.sc_coin_events,public.sc_coin_grade_rules from public,anon,authenticated;
grant select on public.sc_coin_setup,public.sc_coin_wallets,public.sc_coin_events,public.sc_coin_grade_rules to authenticated;

create function public.sc_coin_set_rule(p_column uuid, p_tiers jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare who uuid := auth.uid();
begin
  if who is null or not exists (select 1 from public.sc_coin_setup a where a.owner_id=who)
    or not exists (select 1 from public.sc_grade_columns c where c.id=p_column and c.owner_id=who)
  then raise exception 'operation unavailable' using errcode='42501'; end if;
  if p_tiers is null then
    delete from public.sc_coin_grade_rules r where r.owner_id=who and r.column_id=p_column;
    return;
  end if;
  if jsonb_typeof(p_tiers) <> 'array' then raise exception 'invalid tiers'; end if;
  if jsonb_array_length(p_tiers) not between 1 and 20 or exists (
    select 1 from jsonb_array_elements(p_tiers) as x(tier)
    where jsonb_typeof(tier->'pct') is distinct from 'number'
       or jsonb_typeof(tier->'points') is distinct from 'number'
       or not ((tier->>'pct')::numeric between 0 and 100 and (tier->>'points')::numeric between 0 and 9999
          and trunc((tier->>'points')::numeric) = (tier->>'points')::numeric)
  ) then raise exception 'invalid tiers'; end if;
  insert into public.sc_coin_grade_rules(owner_id, column_id, tiers) values(who,p_column,p_tiers)
  on conflict(owner_id,column_id) do update set tiers=excluded.tiers;
end $$;

create function public.sc_coin_initialize(p_owner uuid, p_request uuid, p_balances jsonb, p_rules jsonb default '[]'::jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare who uuid := auth.uid(); setup_request uuid; item record;
begin
  if who is null or p_owner is distinct from who then raise exception 'operation unavailable' using errcode='42501'; end if;
  if p_request is null or jsonb_typeof(p_balances) is distinct from 'array' or jsonb_typeof(p_rules) is distinct from 'array'
  then raise exception 'invalid setup'; end if;
  if jsonb_array_length(p_balances)>10000 or jsonb_array_length(p_rules)>2000 then raise exception 'invalid setup'; end if;
  insert into public.sc_coin_setup(owner_id,request_id) values(who,p_request)
    on conflict(owner_id) do nothing returning request_id into setup_request;
  if not found then
    select a.request_id into setup_request from public.sc_coin_setup a where a.owner_id=who;
    return case when setup_request=p_request then 'already_applied' else 'other_source' end;
  end if;
  for item in select * from jsonb_to_recordset(p_balances) as t(student_id uuid, manual_balance bigint) loop
    if not exists (select 1 from public.sc_students s where s.id=item.student_id and s.owner_id=who)
      then raise exception 'operation unavailable' using errcode='42501'; end if;
    insert into public.sc_coin_wallets(owner_id,student_id,manual_balance,revision)
      values(who,item.student_id,item.manual_balance,p_request);
  end loop;
  for item in select * from jsonb_to_recordset(p_rules) as t(column_id uuid, tiers jsonb) loop
    perform public.sc_coin_set_rule(item.column_id,item.tiers);
  end loop;
  return 'applied';
end $$;

create function public.sc_coin_apply(p_student uuid, p_event uuid, p_kind text, p_amount integer,
  p_related uuid default null, p_reward text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare who uuid := auth.uid(); wallet public.sc_coin_wallets%rowtype;
        prior public.sc_coin_events%rowtype; changed public.sc_coin_events%rowtype;
        n bigint; credit bigint;
begin
  if who is null or not exists (select 1 from public.sc_coin_setup a where a.owner_id=who)
    or not exists(select 1 from public.sc_students s where s.id=p_student and s.owner_id=who)
  then raise exception 'operation unavailable' using errcode='42501'; end if;
  if p_event is null or p_kind is null or p_amount is null or p_kind not in ('add','deduct','redeem','undo')
    or (p_kind='undo' and (p_amount<>0 or p_related is null))
    or (p_kind<>'undo' and (p_amount<1 or p_amount>19998 or p_related is not null))
    or (p_kind='redeem' and (p_reward is null or p_amount>9999 or p_reward not in ('seat-choice','activity-leader','closing-choice','vip-lesson','class-helper','pick-quiz-theme')))
    or (p_kind<>'redeem' and p_reward is not null)
  then raise exception 'invalid coin event'; end if;
  insert into public.sc_coin_wallets(owner_id,student_id,manual_balance,revision) values(who,p_student,0,gen_random_uuid())
    on conflict(owner_id,student_id) do nothing;
  select * into strict wallet from public.sc_coin_wallets w where w.owner_id=who and w.student_id=p_student for update;
  select * into changed from public.sc_coin_events e where e.owner_id=who and e.event_id=p_event;
  if found then
    if changed.student_id<>p_student or changed.kind<>p_kind or changed.amount<>p_amount
       or changed.related_id is distinct from p_related or changed.reward is distinct from p_reward
    then raise exception 'coin event ID already in use'; end if;
    return jsonb_build_object('event',to_jsonb(changed),'manual_balance',wallet.manual_balance,'revision',wallet.revision);
  end if;
  select coalesce(sum(b.points),0) into credit
  from public.sc_grades g
  join public.sc_grade_columns c on c.id=g.column_id and c.owner_id=who and c.max_score>0
  join public.sc_coin_grade_rules r on r.column_id=c.id and r.owner_id=who
  cross join lateral (
    select (t.elem->>'points')::bigint as points from jsonb_array_elements(r.tiers) t(elem)
    where g.score::numeric / nullif(c.max_score::numeric,0) * 100 + 0.00000001 >= (t.elem->>'pct')::numeric
    order by (t.elem->>'pct')::numeric desc limit 1
  ) b where g.owner_id=who and g.student_id=p_student and g.score is not null
    and c.classroom_id=(select st.classroom_id from public.sc_students st where st.id=p_student and st.owner_id=who);
  n := wallet.manual_balance;
  case p_kind
    when 'add' then n := n + p_amount;
    when 'deduct' then n := n - least(p_amount,greatest(0,n+credit));
    when 'redeem' then
      if greatest(0,n+credit)<p_amount then raise exception 'insufficient coin balance'; end if;
      n := n - p_amount;
    when 'undo' then
      select * into prior from public.sc_coin_events e where e.owner_id=who and e.event_id=p_related and e.student_id=p_student;
      if not found or prior.kind not in ('add','deduct') or wallet.revision<>p_related
      then raise exception 'coin balance has changed'; end if;
      n := prior.before_balance;
  end case;
  insert into public.sc_coin_events(owner_id,event_id,student_id,kind,amount,related_id,reward,before_balance,after_balance)
    values(who,p_event,p_student,p_kind,p_amount,p_related,p_reward,wallet.manual_balance,n) returning * into changed;
  update public.sc_coin_wallets w set manual_balance=n,revision=p_event where w.owner_id=who and w.student_id=p_student;
  return jsonb_build_object('event',to_jsonb(changed),'manual_balance',n,'revision',p_event);
end $$;
revoke all on function public.sc_coin_set_rule(uuid,jsonb),public.sc_coin_initialize(uuid,uuid,jsonb,jsonb),public.sc_coin_apply(uuid,uuid,text,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.sc_coin_set_rule(uuid,jsonb),public.sc_coin_initialize(uuid,uuid,jsonb,jsonb),public.sc_coin_apply(uuid,uuid,text,integer,uuid,text) to authenticated;
-- Supabase Realtime applies the SELECT/RLS rules above. No event-history publication.
do $$
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime' and not puballtables) then
    alter publication supabase_realtime add table public.sc_coin_setup,public.sc_coin_wallets,public.sc_coin_grade_rules;
  end if;
end $$;
commit;
