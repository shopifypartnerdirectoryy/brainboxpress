create or replace function public.approve_brainboxpress_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
 if lower(NEW.email) = 'brainboxpress@gmail.com' and NEW.email_confirmed_at is not null then
  insert into public.user_roles(user_id, role) values (NEW.id, 'admin') on conflict(user_id, role) do nothing;
 end if;
 return NEW;
end;
$$;
revoke all on function public.approve_brainboxpress_owner() from public, anon, authenticated;
create trigger brainboxpress_owner_approval after insert or update of email_confirmed_at, email on auth.users for each row execute function public.approve_brainboxpress_owner();
insert into public.user_roles(user_id, role) select id, 'admin'::public.app_role from auth.users where lower(email) = 'brainboxpress@gmail.com' and email_confirmed_at is not null on conflict(user_id, role) do nothing;
create index if not exists team_members_user_id_idx on public.team_members(user_id);
