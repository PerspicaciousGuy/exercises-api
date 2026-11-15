-- Catalog v16: the order of an exercise's progressions and regressions.
-- The Frevo coach suggests the FIRST link as the next step up (or down), so
-- the order is data, not an accident of A-Z sorting. sort_order is the index in
-- the curated list, 0 first. Nullable: a link with no sort_order (every
-- variation, and any row not yet seeded) sorts after the ordered ones, by slug.

alter table public.exercise_variations
  add column if not exists sort_order integer;

alter table public.exercise_progressions
  add column if not exists sort_order integer;

alter table public.exercise_regressions
  add column if not exists sort_order integer;

alter table public.exercise_variations
  drop constraint if exists exercise_variations_sort_order_check,
  add constraint exercise_variations_sort_order_check
  check (sort_order is null or sort_order >= 0);

alter table public.exercise_progressions
  drop constraint if exists exercise_progressions_sort_order_check,
  add constraint exercise_progressions_sort_order_check
  check (sort_order is null or sort_order >= 0);

alter table public.exercise_regressions
  drop constraint if exists exercise_regressions_sort_order_check,
  add constraint exercise_regressions_sort_order_check
  check (sort_order is null or sort_order >= 0);
