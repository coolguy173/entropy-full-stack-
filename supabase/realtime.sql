-- Apply to existing projects to enable live chat and avoid stale online flags.
alter table public.profiles alter column status set default 'offline';

drop policy if exists th_upd on public.threads;
drop policy if exists th_del_request on public.threads;
create policy th_del_request on public.threads for delete to authenticated using (
  public.is_thread_member(id) and status = 'request' and requested_by <> auth.uid()
);

create or replace function public.accept_thread(tid uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  update threads set status = 'inbox'
  where id = tid
    and status = 'request'
    and requested_by <> me
    and exists (select 1 from thread_members where thread_id = tid and user_id = me);
  if not found then raise exception 'request not found or not permitted'; end if;
end
$$;
grant execute on function public.accept_thread(uuid) to authenticated;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array['thread_messages', 'thread_reads', 'threads'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = table_name
      ) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end
$$;
