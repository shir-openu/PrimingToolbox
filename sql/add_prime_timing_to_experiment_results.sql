-- How long the prime was really on the screen, beside prime_duration, which is what was asked.
--
-- Since 2026-12-28 every task with a brief prime measures this (PTK.brief in js/paradigm_kit_fab.js):
-- number priming, masked repetition, AMP, semantic, affective, and every experiment built here.
-- Until this column exists the value reaches the results screen and the CSV / Excel files only:
-- js/core_fab.js drops a column the table does not have rather than lose the run.
--
-- 0 = the prime was never painted; null = not measured, or a task without a prime.
--
-- HOW TO RUN:  Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to run more than once. Adds one column; touches no existing data.

alter table public.experiment_results
  add column if not exists prime_actual_ms numeric;

comment on column public.experiment_results.prime_actual_ms is
  'Measured time of the prime on the screen in ms. Compare with prime_duration, the requested value. 0 = never painted.';

-- verification
select 'prime_actual_ms' as column_name,
       case when exists (select 1 from information_schema.columns
                         where table_schema = 'public' and table_name = 'experiment_results'
                           and column_name = 'prime_actual_ms') then 'PASS' else 'FAIL' end as result;
