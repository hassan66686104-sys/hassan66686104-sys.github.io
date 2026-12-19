-- Independent Smart Classroom display remote. No access to class/coin data.
begin;
create table public.sc_remote_display (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  heartbeat timestamptz not null default clock_timestamp(),
  paired boolean not null default false,
  seq integer not null default 0,
  command text check (command in ('pick','next','previous','whiteboard','volume_up','volume_down')),
  command_at timestamptz,
  claimed_seq integer not null default 0,
  ack_seq integer not null default 0,
  result text check (result in ('ok','boundary','no_slides','no_students','busy','hidden','error'))
);
create index sc_remote_display_owner_idx on public.sc_remote_display(owner_id, expires_at);
create table public.sc_remote_keys (
  id uuid primary key references public.sc_remote_display(id) on delete cascade,
  display_key uuid not null,
  code text unique,
  pair_until timestamptz not null,
  remote_key uuid
);
alter table public.sc_remote_display enable row level security;
alter table public.sc_remote_keys enable row level security;
revoke all on public.sc_remote_display,public.sc_remote_keys from public,anon,authenticated;
grant select on public.sc_remote_display to authenticated;
create policy sc_remote_owner_read on public.sc_remote_display for select to authenticated
  using (owner_id = (select auth.uid()) and expires_at > now());

create function public.sc_remote_call(p_action text,p_session uuid default null,p_key uuid default null,p_value text default null,p_seq integer default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  v_owner uuid := auth.uid();
  instant timestamptz := clock_timestamp();
  d public.sc_remote_display;
  k public.sc_remote_keys;
  pin text;
  new_key uuid;
  new_id uuid;
begin
  if v_owner is null then return jsonb_build_object('error','signin'); end if;
  if p_action = 'start' then
    -- Serialize only new sessions for this owner. Session commands use a row lock.
    perform pg_advisory_xact_lock(hashtextextended(v_owner::text,510220));
    delete from public.sc_remote_display where owner_id=v_owner and (expires_at<=instant or heartbeat<instant-interval '2 minutes');
    if (select count(*) from public.sc_remote_display where owner_id=v_owner) >= 8 then
      return jsonb_build_object('error','too_many');
    end if;
    new_id:=gen_random_uuid(); new_key:=gen_random_uuid();
    insert into public.sc_remote_display(id,owner_id,expires_at,heartbeat) values(new_id,v_owner,instant+interval '2 hours',instant);
    for attempt in 1..6 loop
      pin:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
      insert into public.sc_remote_keys(id,display_key,code,pair_until) values(new_id,new_key,pin,instant+interval '5 minutes') on conflict (code) do nothing;
      if found then return jsonb_build_object('id',new_id,'key',new_key,'code',pin,'pair_until',instant+interval '5 minutes','expires_at',instant+interval '2 hours'); end if;
    end loop;
    delete from public.sc_remote_display where id=new_id;
    return jsonb_build_object('error','unavailable');
  end if;
  if p_action = 'pair' then
    if p_value is null or p_value !~ '^[0-9A-F]{8}$' then return jsonb_build_object('error','bad_code'); end if;
    select x.* into d from public.sc_remote_display x join public.sc_remote_keys y on x.id=y.id
      where y.code=p_value and x.owner_id=v_owner and x.expires_at>instant and x.heartbeat>instant-interval '55 seconds' and y.pair_until>instant
      for update of x;
    if d.id is null then return jsonb_build_object('error','bad_code'); end if;
    new_key:=gen_random_uuid();
    update public.sc_remote_keys set code=null,remote_key=new_key where id=d.id and code=p_value;
    if not found then return jsonb_build_object('error','bad_code'); end if;
    update public.sc_remote_display set paired=true where id=d.id;
    return jsonb_build_object('id',d.id,'key',new_key,'expires_at',d.expires_at);
  end if;
  select * into d from public.sc_remote_display where id=p_session and owner_id=v_owner and expires_at>instant for update;
  if d.id is null then return jsonb_build_object('error','ended'); end if;
  select * into k from public.sc_remote_keys where id=d.id;
  if p_key is null then return jsonb_build_object('error','denied'); end if;
  if ((p_action in ('heartbeat','claim','ack','end') and p_key=k.display_key) or (p_action='end' and p_key=k.remote_key)) then
    if p_action='end' then
      update public.sc_remote_display set paired=false,command=null,heartbeat='epoch' where id=d.id;
      -- Preserve a brief non-secret tombstone for the remote subscriber.
      update public.sc_remote_keys set code=null,remote_key=null where id=d.id;
      update public.sc_remote_display set expires_at=instant+interval '2 seconds' where id=d.id;
    elsif p_action='heartbeat' then
      if d.heartbeat='epoch' then return jsonb_build_object('error','ended'); end if;
      update public.sc_remote_display set heartbeat=instant where id=d.id;
    elsif p_action='claim' then
      if not d.paired or p_seq is distinct from d.seq or d.seq<=d.claimed_seq or d.command_at is null or d.command_at<instant-interval '7 seconds' then
        return jsonb_build_object('error','stale');
      end if;
      update public.sc_remote_display set claimed_seq=d.seq where id=d.id;
      return jsonb_build_object('command',d.command,'seq',d.seq);
    elsif p_action='ack' then
      if not d.paired or p_seq is distinct from d.seq or d.claimed_seq<>d.seq or d.ack_seq>=d.seq or p_value is null
        or p_value not in ('ok','boundary','no_slides','no_students','busy','hidden','error') then return jsonb_build_object('error','stale'); end if;
      update public.sc_remote_display set ack_seq=d.seq,result=p_value where id=d.id;
    end if;
    return jsonb_build_object('ok',true);
  end if;
  if p_action='send' and d.paired and p_key=k.remote_key then
    if p_value is null or p_value not in ('pick','next','previous','whiteboard','volume_up','volume_down') then return jsonb_build_object('error','invalid'); end if;
    if d.heartbeat<instant-interval '55 seconds' then return jsonb_build_object('error','offline'); end if;
    if d.ack_seq<d.seq and d.command_at>instant-interval '8 seconds' then return jsonb_build_object('error','busy'); end if;
    update public.sc_remote_display set seq=d.seq+1,command=p_value,command_at=instant,result=null where id=d.id;
    return jsonb_build_object('seq',d.seq+1);
  end if;
  return jsonb_build_object('error','denied');
end $$;
revoke all on function public.sc_remote_call(text,uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.sc_remote_call(text,uuid,uuid,text,integer) to authenticated;
alter publication supabase_realtime add table public.sc_remote_display;
commit;
