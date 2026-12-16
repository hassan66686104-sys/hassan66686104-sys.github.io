-- Read only: looks at schema metadata, not account or classroom records.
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
 coalesce((select jsonb_agg(to_jsonb(pub)) from pub),'[]'::jsonb) as realtime_publication;
