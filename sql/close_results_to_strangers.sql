-- Close the results to strangers. NOT APPLIED: it changes who can read the data, so it waits for Shir's yes.
--
-- THE PROBLEM. The page carries a public key - every page of this kind does - and with it anybody could read
-- every row of the three results tables and of the event log: the answers, the time zones, and the e-mail
-- address of everyone who built an experiment. sql/allow_reading_ec_and_subliminal.sql wrote down that this
-- was so and that it was "worth deciding on purpose". With classes using the site it is time to decide.
--
-- AFTER THIS FILE
--   Anybody can still SAVE a row (the experiments go on working as before).
--   Nobody can read a table with the public key, and nobody can change or delete a row with it.
--   A researcher gets the rows of one experiment by giving BOTH its e-mail address and its experiment ID,
--   exactly as typed in the builder ("Get My Data" on the page asks for the same two things as before).
--   "Has this participant ID taken part already?" is answered yes or no, without giving any row away.
--
-- The page works before and after: it calls the two functions, and where they do not exist yet it reads the
-- tables as it used to (js/core_fab.js, PTA.fetchExperimenterData).
-- Safe to run more than once. To undo: the last lines of this file.

create or replace function public.ptbx_my_results(p_table text, p_email text, p_experiment text)
returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_table not in ('experiment_results', 'ec_results', 'subliminal_results') then
    raise exception 'there is no results table of this name';
  end if;
  if btrim(coalesce(p_email, '')) = '' or btrim(coalesce(p_experiment, '')) = '' then
    return;                                                    -- half a key opens nothing
  end if;
  return query execute format(
    'select to_jsonb(r) from public.%I r
      where r.experimenter_email = $1 and r.user_experiment_id = $2
      order by r.created_at, r.participant_id, r.trial_number', p_table)
    using p_email, p_experiment;
end $$;

create or replace function public.ptbx_already_took_part(p_table text, p_experiment text, p_external text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  found_one boolean := false;
begin
  if p_table not in ('experiment_results', 'ec_results', 'subliminal_results') then
    raise exception 'there is no results table of this name';
  end if;
  if btrim(coalesce(p_experiment, '')) = '' or btrim(coalesce(p_external, '')) = '' then
    return false;
  end if;
  -- two of the three tables have no external_id column: nobody can have taken part with one there
  if not exists (select 1 from pg_catalog.pg_attribute
                  where attrelid = format('public.%I', p_table)::regclass
                    and attname = 'external_id' and not attisdropped) then
    return false;
  end if;
  execute format('select exists (select 1 from public.%I r where r.user_experiment_id = $1 and r.external_id = $2)', p_table)
    into found_one using p_experiment, p_external;
  return found_one;
end $$;

revoke all on function public.ptbx_my_results(text, text, text) from public;
revoke all on function public.ptbx_already_took_part(text, text, text) from public;
grant execute on function public.ptbx_my_results(text, text, text) to anon, authenticated;
grant execute on function public.ptbx_already_took_part(text, text, text) to anon, authenticated;

-- every rule that lets the public key read one of these tables, whatever its name
do $$
declare
  p record;
begin
  for p in select tablename, policyname from pg_catalog.pg_policies
            where schemaname = 'public' and cmd = 'SELECT'
              and tablename in ('experiment_results', 'ec_results', 'subliminal_results', 'platform_events')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.experiment_results enable row level security;
alter table public.ec_results enable row level security;
alter table public.subliminal_results enable row level security;
alter table public.platform_events enable row level security;

revoke select on public.experiment_results, public.ec_results, public.subliminal_results,
                 public.platform_events from anon, authenticated;
-- the page only ever adds rows
revoke update, delete, truncate on public.experiment_results, public.ec_results, public.subliminal_results,
                                   public.platform_events from anon, authenticated;
do $$
begin
  if to_regclass('public.experimenter_metrics') is not null then
    revoke select on public.experimenter_metrics from anon, authenticated;       -- it holds e-mail addresses too
  end if;
end $$;

-- the page's programming interface learns about the new functions
notify pgrst, 'reload schema';

-- did it work? Every line must say PASS
select 'experiment_results closed' as what,
       case when has_table_privilege('anon', 'public.experiment_results', 'select') then 'FAIL' else 'PASS' end as result
union all select 'ec_results closed',
       case when has_table_privilege('anon', 'public.ec_results', 'select') then 'FAIL' else 'PASS' end
union all select 'subliminal_results closed',
       case when has_table_privilege('anon', 'public.subliminal_results', 'select') then 'FAIL' else 'PASS' end
union all select 'platform_events closed',
       case when has_table_privilege('anon', 'public.platform_events', 'select') then 'FAIL' else 'PASS' end
union all select 'no saved row can be changed or deleted',
       case when has_table_privilege('anon', 'public.experiment_results', 'update, delete, truncate')
              or has_table_privilege('anon', 'public.ec_results', 'update, delete, truncate')
              or has_table_privilege('anon', 'public.subliminal_results', 'update, delete, truncate')
              or has_table_privilege('anon', 'public.platform_events', 'update, delete, truncate') then 'FAIL' else 'PASS' end
union all select 'saving still allowed',
       case when has_table_privilege('anon', 'public.experiment_results', 'insert')
             and has_table_privilege('anon', 'public.ec_results', 'insert')
             and has_table_privilege('anon', 'public.subliminal_results', 'insert')
             and has_table_privilege('anon', 'public.platform_events', 'insert') then 'PASS' else 'FAIL' end
union all select 'a researcher can ask for their own rows',
       case when has_function_privilege('anon', 'public.ptbx_my_results(text, text, text)', 'execute') then 'PASS' else 'FAIL' end;

-- TO UNDO (the tables become readable by anybody again; changing and deleting stays closed, the page never does it):
--   grant select on public.experiment_results, public.ec_results, public.subliminal_results, public.platform_events to anon;
--   create policy ptbx_anon_select on public.experiment_results for select to anon using (true);
--   create policy ptbx_anon_select on public.ec_results for select to anon using (true);
--   create policy ptbx_anon_select on public.subliminal_results for select to anon using (true);
--   create policy ptbx_anon_select on public.platform_events for select to anon using (true);
