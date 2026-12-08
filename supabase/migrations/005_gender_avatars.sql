-- ============================================================================
-- HelloSense Male & Female Avatar Gender Support
--   1. Adds gender ('Male' | 'Female') to public.staff and public.students
--   2. Backfills seeded staff & student genders accurately
--   3. Exposes s.gender in public.today_attendance view
-- ============================================================================

alter table public.staff
  add column if not exists gender text not null default 'Female'
  check (gender in ('Male', 'Female'));

alter table public.students
  add column if not exists gender text not null default 'Female'
  check (gender in ('Male', 'Female'));

update public.staff
set gender = 'Male'
where email in ('david.kim@school.edu', 'omar.patel@school.edu');

update public.staff
set gender = 'Female'
where email in ('admin@school.edu', 'clara.hayes@school.edu', 'hannah.brooks@school.edu');

update public.students
set gender = 'Male'
where student_code in ('STD2026102', 'STD2026105', 'STD2026107', 'STD2026109', 'STD2026110');

update public.students
set gender = 'Female'
where student_code in ('STD2026101', 'STD2026103', 'STD2026104', 'STD2026106', 'STD2026108');

create or replace view public.today_attendance
with (security_invoker = true) as
with gate_clock as (
  select
    coalesce((select timezone from public.gate where id = 1), 'Asia/Jakarta') as tz,
    coalesce((select alpha_cutoff_min from public.gate where id = 1), 720) as alpha_min
),
local_ctx as (
  select
    (now() at time zone tz)::date as today_date,
    extract(hour from (now() at time zone tz))::int * 60
      + extract(minute from (now() at time zone tz))::int as now_min,
    alpha_min
  from gate_clock
)
select
  s.id,
  s.student_code,
  s.name,
  s.homeroom,
  s.class_group,
  s.email,
  s.guardian_name,
  s.guardian_phone,
  s.portrait_seed,
  s.account_status,
  s.allowed_zones,
  coalesce(a.presence, 'Absent') as presence,
  a.check_in_at,
  case
    when a.id is not null then a.status
    when pending_lv.id is not null then 'Awaiting QR'
    when lc.now_min >= lc.alpha_min then 'Alpha'
    else 'Awaiting QR'
  end as status,
  coalesce(
    a.notes,
    case
      when pending_lv.id is not null then format('Pending %s · awaiting review', pending_lv.leave_type)
      when lc.now_min >= lc.alpha_min then 'Did not check in before cutoff · No leave on file'
      else 'Awaiting QR check-in'
    end
  ) as notes,
  coalesce(a.last_station, 'Main Gate QR A1') as last_station,
  coalesce(a.recap_status, 'Needs Review') as recap_status,
  a.parent_notified_at,
  coalesce(stats.present_days, 0) as present_days,
  coalesce(stats.late_count_month, 0) as late_count_month,
  s.gender
from public.students s
cross join local_ctx lc
left join public.attendance a
  on a.student_id = s.id
 and a.attendance_date = lc.today_date
left join lateral (
  select l.id, l.leave_type
  from public.leaves l
  where l.student_id = s.id
    and lc.today_date between l.start_date and l.end_date
    and l.approval_status = 'Pending'
  order by l.created_at desc
  limit 1
) pending_lv on true
left join lateral (
  select
    count(*) filter (where d.presence = 'Check-In')::int as present_days,
    count(*) filter (
      where d.status = 'Late Check-in'
        and date_trunc('month', d.attendance_date) = date_trunc('month', lc.today_date)
    )::int as late_count_month
  from public.attendance d
  where d.student_id = s.id
) stats on true;
