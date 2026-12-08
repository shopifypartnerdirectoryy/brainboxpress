create or replace function public.touch_conversation_from_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations set updated_at = now() where id = NEW.conversation_id;
  return NEW;
end;
$$;
revoke all on function public.touch_conversation_from_message() from public, anon, authenticated;
create trigger messages_touch_conversation after insert on public.messages for each row execute function public.touch_conversation_from_message();
