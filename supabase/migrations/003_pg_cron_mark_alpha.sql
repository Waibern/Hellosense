-- ============================================================================
-- HelloSense Daily Auto-Alpha Cron Schedule (12:05 WIB Mon-Fri = 05:05 UTC)
-- ============================================================================

do $$
begin
  create extension if not exists pg_cron with schema extensions;
exception
  when others then null;
end $$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      perform cron.unschedule('hellosense-daily-mark-alpha');
    exception when others then null;
    end;
    perform cron.schedule(
      'hellosense-daily-mark-alpha',
      '5 5 * * 1-5',
      'select public.mark_alpha();'
    );
  end if;
end $$;
