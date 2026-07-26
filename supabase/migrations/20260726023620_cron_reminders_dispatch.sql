-- Schedule reminder dispatch against the Next.js app.
-- Set vault secrets after deploy:
--   select vault.create_secret('https://your-app.vercel.app', 'vita_app_url');
--   select vault.create_secret('your-cron-shared-secret', 'vita_cron_secret');

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Safe no-op schedule stub: only registers if vault secrets exist.
do $$
begin
  if exists (
    select 1 from vault.decrypted_secrets where name = 'vita_app_url'
  ) and exists (
    select 1 from vault.decrypted_secrets where name = 'vita_cron_secret'
  ) then
    perform cron.schedule(
      'vita-dispatch-reminders',
      '*/5 * * * *',
      $cron$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'vita_app_url')
               || '/api/cron/reminders',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'vita_cron_secret')
        ),
        body := jsonb_build_object('source', 'pg_cron', 'at', now()),
        timeout_milliseconds := 15000
      );
      $cron$
    );
  end if;
exception
  when undefined_table then
    -- vault may be unavailable in local CI; ignore
    null;
  when undefined_function then
    null;
end $$;
