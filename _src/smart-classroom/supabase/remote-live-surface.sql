-- Separate opt-in migration for live whiteboard strokes and dismissing a draw.
-- No ink, screen content, student data, or coin data is stored by this migration.
begin;
create function public.sc_remote_live_topic(p_session uuid,p_key uuid)
returns text language sql stable security definer set search_path=pg_catalog as $$
  select 'sc-ink:'||d.id::text||':'||encode(sha256(convert_to('sc-ink:v1:'||k.display_key::text||':'||k.remote_key::text,'UTF8')),'hex')
  from public.sc_remote_display d join public.sc_remote_keys k on k.id=d.id
  where d.id=p_session and d.owner_id=auth.uid() and d.paired and d.expires_at>now()
    and d.heartbeat>now()-interval '55 seconds' and p_key in (k.display_key,k.remote_key)
    and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
$$;
create function public.sc_remote_live_allowed(topic_arg text)
returns boolean language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  if topic_arg is null or topic_arg !~ '^sc-ink:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}:[a-f0-9]{64}$'
    or auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then return false; end if;
  return exists (
    select 1 from public.sc_remote_display d join public.sc_remote_keys k on k.id=d.id
    where d.id=split_part(topic_arg,':',2)::uuid and d.owner_id=auth.uid() and d.paired
      and d.expires_at>now() and d.heartbeat>now()-interval '55 seconds'
      and split_part(topic_arg,':',3)=encode(sha256(convert_to('sc-ink:v1:'||k.display_key::text||':'||k.remote_key::text,'UTF8')),'hex')
  );
end $$;
revoke all on function public.sc_remote_live_topic(uuid,uuid),public.sc_remote_live_allowed(text) from public,anon,authenticated;
grant execute on function public.sc_remote_live_topic(uuid,uuid),public.sc_remote_live_allowed(text) to authenticated;

-- Only the new namespace is restricted by these guards. No changes to existing grants or policies.
create policy sc_ink_read_guard on realtime.messages as restrictive for select to authenticated using (
  case when left(realtime.topic(),7)='sc-ink:' then extension='broadcast' and public.sc_remote_live_allowed(realtime.topic()) else true end);
create policy sc_ink_write_guard on realtime.messages as restrictive for insert to authenticated with check (
  case when left(realtime.topic(),7)='sc-ink:' then extension='broadcast' and public.sc_remote_live_allowed(realtime.topic()) else true end);
create policy sc_ink_anon_read_guard on realtime.messages as restrictive for select to anon using (coalesce(left(realtime.topic(),7),'')<>'sc-ink:');
create policy sc_ink_anon_write_guard on realtime.messages as restrictive for insert to anon with check (coalesce(left(realtime.topic(),7),'')<>'sc-ink:');
create policy sc_ink_read on realtime.messages for select to authenticated using (
  extension='broadcast' and left(realtime.topic(),7)='sc-ink:' and public.sc_remote_live_allowed(realtime.topic()));
create policy sc_ink_write on realtime.messages for insert to authenticated with check (
  extension='broadcast' and left(realtime.topic(),7)='sc-ink:' and public.sc_remote_live_allowed(realtime.topic()));
commit;
