-- Read-only. Run in the Smart Classroom project before any remote-control DDL.
select current_database(),
  to_regclass('public.sc_remote_display') as display_table,
  to_regclass('public.sc_remote_keys') as keys_table,
  to_regprocedure('public.sc_remote_call(text,uuid,uuid,text,integer)') as remote_rpc,
  exists (select 1 from pg_publication where pubname='supabase_realtime') as has_realtime_publication;
