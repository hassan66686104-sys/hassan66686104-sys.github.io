select to_regclass('realtime.messages') as realtime_messages,
       to_regprocedure('realtime.topic()') as topic_helper,
       (select relrowsecurity from pg_class where oid=to_regclass('realtime.messages')) as realtime_rls,
       to_regclass('public.sc_remote_keys') as base_remote,
       to_regprocedure('public.sc_remote_live_topic(uuid,uuid)') as new_topic_rpc,
       exists(select 1 from pg_policies where schemaname='realtime' and tablename='messages' and policyname like 'sc_ink_%') as existing_ink_policy;
