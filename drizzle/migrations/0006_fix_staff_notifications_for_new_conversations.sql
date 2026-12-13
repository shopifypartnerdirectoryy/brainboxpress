create or replace function public.notify_staff_of_visitor_message()
returns trigger language plpgsql security definer set search_path = public as $$
declare target_user uuid; conversation_record record;
begin
 if TG_TABLE_NAME = 'messages' then
  if NEW.sender_type <> 'visitor' then return NEW; end if;
  select * into conversation_record from public.conversations where id = NEW.conversation_id;
 else
  conversation_record := NEW;
 end if;
 if conversation_record.assigned_expert_id is not null then
  select user_id into target_user from public.team_members where id = conversation_record.assigned_expert_id;
 end if;
 if target_user is not null then
  insert into public.staff_notifications(user_id, conversation_id, title, body) values(target_user, conversation_record.id, 'New visitor message', conversation_record.subject);
 else
  insert into public.staff_notifications(user_id, conversation_id, title, body) select user_id, conversation_record.id, 'New website enquiry', conversation_record.subject from public.user_roles where role = 'admin';
 end if;
 return NEW;
end;
$$;
revoke all on function public.notify_staff_of_visitor_message() from public, anon, authenticated;