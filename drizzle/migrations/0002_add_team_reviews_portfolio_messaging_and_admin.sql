create type public.app_role as enum ('admin', 'expert');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  specialty text not null,
  category text not null,
  genres text[] not null default '{}',
  photo_path text,
  bio text not null default '',
  is_vetted boolean not null default true,
  published boolean not null default true,
  user_id uuid,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.team_members to anon, authenticated;
grant all on public.team_members to service_role;
alter table public.team_members enable row level security;
create policy "Published team members are public" on public.team_members for select to anon, authenticated using (published = true);
create policy "Administrators manage team members" on public.team_members for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Experts can read their own staff profile" on public.team_members for select to authenticated using (user_id = auth.uid());

create table public.portfolio_entries (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author_name text,
  genre text,
  service_id text,
  category text not null,
  kind text not null default 'concept',
  image_url text,
  thumbnail_url text,
  sample_url text,
  before_text text,
  after_text text,
  what_we_did text,
  result_text text,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint portfolio_kind_valid check (kind in ('concept', 'sample', 'illustrative', 'client')),
  constraint portfolio_category_valid check (category in ('covers', 'websites', 'trailers', 'marketing', 'books'))
);
grant select on public.portfolio_entries to anon, authenticated;
grant all on public.portfolio_entries to service_role;
alter table public.portfolio_entries enable row level security;
create policy "Published portfolio entries are public" on public.portfolio_entries for select to anon, authenticated using (published = true);
create policy "Administrators manage portfolio entries" on public.portfolio_entries for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_photo_path text,
  book_title text not null,
  book_cover_path text,
  genre text not null,
  service_id text not null,
  expert_id uuid references public.team_members(id) on delete set null,
  review_text text not null,
  rating integer not null,
  review_date date not null,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint review_rating_valid check (rating between 1 and 5),
  constraint review_text_length check (char_length(review_text) between 2 and 10000)
);
grant select on public.reviews to anon, authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "Published reviews are public" on public.reviews for select to anon, authenticated using (published = true);
create policy "Administrators manage reviews" on public.reviews for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create index reviews_public_date_idx on public.reviews (published, review_date desc, id);
create index reviews_public_service_idx on public.reviews (service_id, published);
create index reviews_public_genre_idx on public.reviews (genre, published);
create index reviews_public_rating_idx on public.reviews (rating, published);
create index reviews_expert_idx on public.reviews (expert_id) where expert_id is not null;

create or replace function public.review_stats()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'total', count(*),
    'average', coalesce(round(avg(rating)::numeric, 1), 0),
    'fiveStar', count(*) filter (where rating = 5),
    'byService', coalesce((select jsonb_object_agg(service_id, service_count) from (select service_id, count(*) as service_count from public.reviews where published = true group by service_id) s), '{}'::jsonb)
  ) from public.reviews where published = true;
$$;
grant execute on function public.review_stats() to anon, authenticated;

create or replace function public.expert_review_stats()
returns table (expert_id uuid, review_count bigint, average_rating numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select expert_id, count(*) as review_count, round(avg(rating)::numeric, 1) as average_rating
  from public.reviews
  where published = true and expert_id is not null
  group by expert_id;
$$;
grant execute on function public.expert_review_stats() to anon, authenticated;

create table public.site_metrics (
  id uuid primary key default gen_random_uuid(),
  metric_key text not null unique,
  label text not null,
  value integer not null default 0,
  suffix text not null default '',
  published boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint metric_value_nonnegative check (value >= 0)
);
grant select on public.site_metrics to anon, authenticated;
grant all on public.site_metrics to service_role;
alter table public.site_metrics enable row level security;
create policy "Published metrics are public" on public.site_metrics for select to anon, authenticated using (published = true);
create policy "Administrators manage metrics" on public.site_metrics for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
insert into public.site_metrics (metric_key, label, value, suffix, published, sort_order) values
  ('authors_helped', 'Authors Helped', 800, '+', true, 1),
  ('books_completed', 'Books Completed', 0, '', false, 2),
  ('five_star_reviews', '5-Star Reviews', 0, '', false, 3);

create table public.promotional_offers (
  id uuid primary key default gen_random_uuid(),
  offer_key text not null unique,
  title text not null,
  benefits text[] not null default '{}',
  discount_percent integer not null default 0,
  supporting_text text not null default '',
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint offer_discount_valid check (discount_percent between 0 and 100)
);
grant select on public.promotional_offers to anon, authenticated;
grant all on public.promotional_offers to service_role;
alter table public.promotional_offers enable row level security;
create policy "Active offers are public" on public.promotional_offers for select to anon, authenticated using (active = true);
create policy "Administrators manage offers" on public.promotional_offers for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
insert into public.promotional_offers (offer_key, title, benefits, discount_percent, supporting_text) values
  ('limited-book-offer', 'Limited Book Offer', array['Free Book Assessment', 'Free Cover Mockup Preview', '10% Off First Service'], 10, 'Limited slots available per month.');

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.faqs to anon, authenticated;
grant all on public.faqs to service_role;
alter table public.faqs enable row level security;
create policy "Published FAQs are public" on public.faqs for select to anon, authenticated using (published = true);
create policy "Administrators manage FAQs" on public.faqs for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.service_content (
  service_id text primary key,
  what_you_get text not null default '',
  timeline text not null default 'Your estimated completion timeframe will be confirmed in the project quote.',
  what_happens_next text not null default 'Send your project details. We will review them, assign the relevant specialist and provide a clear quote before work begins.',
  updated_at timestamptz not null default now()
);
grant select on public.service_content to anon, authenticated;
grant all on public.service_content to service_role;
alter table public.service_content enable row level security;
create policy "Service guidance is public" on public.service_content for select to anon, authenticated using (true);
create policy "Administrators manage service guidance" on public.service_content for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  visitor_key uuid not null,
  client_request_id uuid unique,
  visitor_name text,
  visitor_email text,
  subject text not null default 'Website conversation',
  source text not null default 'chat',
  service_id text,
  assigned_expert_id uuid references public.team_members(id) on delete set null,
  status text not null default 'open',
  human_requested boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversation_source_valid check (source in ('chat', 'enquiry', 'assessment', 'offer', 'quote')),
  constraint conversation_status_valid check (status in ('open', 'waiting', 'closed'))
);
grant select, insert, update on public.conversations to authenticated;
grant all on public.conversations to service_role;
alter table public.conversations enable row level security;
create policy "Administrators manage conversations" on public.conversations for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Experts read assigned conversations" on public.conversations for select to authenticated using (
  exists (select 1 from public.team_members tm where tm.id = assigned_expert_id and tm.user_id = auth.uid())
);
create index conversations_updated_idx on public.conversations (updated_at desc);
create index conversations_expert_idx on public.conversations (assigned_expert_id, updated_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_type text not null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint message_sender_valid check (sender_type in ('visitor', 'expert', 'admin', 'bot')),
  constraint message_body_length check (char_length(body) between 1 and 10000)
);
grant select, insert on public.messages to authenticated;
grant all on public.messages to service_role;
alter table public.messages enable row level security;
create policy "Administrators read and write messages" on public.messages for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Experts read assigned messages" on public.messages for select to authenticated using (
  exists (select 1 from public.conversations c join public.team_members tm on tm.id = c.assigned_expert_id where c.id = conversation_id and tm.user_id = auth.uid())
);
create policy "Experts reply to assigned messages" on public.messages for insert to authenticated with check (
  sender_type = 'expert' and exists (select 1 from public.conversations c join public.team_members tm on tm.id = c.assigned_expert_id where c.id = conversation_id and tm.user_id = auth.uid())
);
create index messages_conversation_idx on public.messages (conversation_id, created_at, id);

create table public.staff_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  title text not null,
  body text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, update on public.staff_notifications to authenticated;
grant all on public.staff_notifications to service_role;
alter table public.staff_notifications enable row level security;
create policy "Staff read their notifications" on public.staff_notifications for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Staff mark their notifications read" on public.staff_notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create index staff_notifications_user_idx on public.staff_notifications (user_id, read, created_at desc);

create or replace function public.notify_staff_of_visitor_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_user uuid;
  conversation_record record;
begin
  if TG_TABLE_NAME = 'messages' and NEW.sender_type <> 'visitor' then
    return NEW;
  end if;
  if TG_TABLE_NAME = 'messages' then
    select * into conversation_record from public.conversations where id = NEW.conversation_id;
  else
    conversation_record := NEW;
  end if;
  if conversation_record.assigned_expert_id is not null then
    select user_id into target_user from public.team_members where id = conversation_record.assigned_expert_id;
    if target_user is not null then
      insert into public.staff_notifications (user_id, conversation_id, title, body)
      values (target_user, conversation_record.id, 'New visitor message', conversation_record.subject);
    end if;
  else
    insert into public.staff_notifications (user_id, conversation_id, title, body)
    select ur.user_id, conversation_record.id, 'New website enquiry', conversation_record.subject
    from public.user_roles ur where ur.role = 'admin';
  end if;
  return NEW;
end;
$$;
revoke all on function public.notify_staff_of_visitor_message() from public, anon, authenticated;
create trigger conversations_notify_staff after insert on public.conversations for each row execute function public.notify_staff_of_visitor_message();
create trigger messages_notify_staff after insert on public.messages for each row execute function public.notify_staff_of_visitor_message();

create or replace function public.touch_content_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  NEW.updated_at = now();
  return NEW;
end;
$$;
create trigger team_members_touch before update on public.team_members for each row execute function public.touch_content_updated_at();
create trigger portfolio_entries_touch before update on public.portfolio_entries for each row execute function public.touch_content_updated_at();
create trigger reviews_touch before update on public.reviews for each row execute function public.touch_content_updated_at();
create trigger site_metrics_touch before update on public.site_metrics for each row execute function public.touch_content_updated_at();
create trigger promotional_offers_touch before update on public.promotional_offers for each row execute function public.touch_content_updated_at();
create trigger faqs_touch before update on public.faqs for each row execute function public.touch_content_updated_at();
create trigger service_content_touch before update on public.service_content for each row execute function public.touch_content_updated_at();
create trigger conversations_touch before update on public.conversations for each row execute function public.touch_content_updated_at();

insert into public.team_members (slug, name, specialty, category, photo_path, sort_order) values
  ('adam-a', 'Adam A.', 'Book Marketing Strategy & Campaigns', 'Marketers', '/team/adam-a.jpg', 1),
  ('sarah-b', 'Sarah B.', 'Book Editing', 'Editors', '/team/sarah-b.jpg', 2),
  ('sophia-c', 'Sophia C.', 'Book Editing', 'Editors', '/team/sophia-c.jpg', 3),
  ('arctic-g', 'Arctic G.', 'Book Cover Design', 'Designers', '/team/arctic-g.jpg', 4),
  ('adam-s', 'Adam S.', 'Proofreading', 'Editors', '/team/adam-s.jpg', 5),
  ('hannah-c', 'Hannah C.', 'Book Editing', 'Editors', '/team/hannah-c.jpg', 6),
  ('emily-g', 'Emily G.', 'Ghostwriter', 'Ghostwriters', '/team/emily-g.jpg', 7),
  ('magnolia-c', 'Magnolia C.', 'Book Formatting', 'Designers', '/team/magnolia-c.jpg', 8),
  ('leonora-b', 'Leonora B.', 'Book Discoverability Optimization', 'Marketers', '/team/leonora-b.jpg', 9),
  ('cecilia-c', 'Cecilia C.', 'Book Trailer Creation', 'Designers', '/team/cecilia-c.jpg', 10),
  ('elisabeth-l', 'Elisabeth L.', 'TikTok / Instagram Feature', 'Marketers', '/team/elisabeth-l.jpg', 11),
  ('eliana-b', 'Eliana B.', 'Book Editing', 'Editors', '/team/eliana-b.jpg', 12),
  ('serena-l', 'Serena L.', 'Website Design', 'Web Designers', '/team/serena-l.jpg', 13),
  ('elisabeth-m', 'Elisabeth M.', 'ARC Reader Coordination', 'Reader Engagement', '/team/elisabeth-m.jpg', 14),
  ('madeline-c', 'Madeline C.', 'Book Cover Design', 'Designers', '/team/madeline-c.jpg', 15),
  ('norah-b', 'Norah B.', 'Proofreading', 'Editors', '/team/norah-b.jpg', 16),
  ('isabella-l', 'Isabella L.', 'Amazon KDP Optimization', 'Marketers', '/team/isabella-l.jpg', 17),
  ('avalyn-b', 'Avalyn B.', 'Website Redesign', 'Web Designers', '/team/avalyn-b.jpg', 18),
  ('evelyn-m', 'Evelyn M.', 'Author Newsletter Setup', 'Reader Engagement', '/team/evelyn-m.jpg', 19),
  ('emily-b', 'Emily B.', 'Amazon KDP Publishing Assistance', 'Publishing', '/team/emily-b.jpg', 20),
  ('donna-t', 'Donna T.', 'Goodreads Listopia Placement', 'Marketers', '/team/donna-t.jpg', 21),
  ('elena-f', 'Elena F.', 'Book Translation Coordination', 'Translators', '/team/elena-f.jpg', 22),
  ('teresa-g', 'Teresa G.', 'Book Editing', 'Editors', '/team/teresa-g.jpg', 23),
  ('fawaz-b', 'Fawaz B.', 'Audiobook Services', 'Publishing', '/team/fawaz-b.jpg', 24),
  ('ester-m', 'Ester M.', 'Book-to-Screen Adaptation Support', 'Publishing', '/team/ester-m.jpg', 25),
  ('mou-s', 'Mou S.', 'Book Challenge', 'Marketers', '/team/mou-s.jpg', 26);

insert into public.portfolio_entries (title, category, kind, image_url, thumbnail_url, service_id, what_we_did, sort_order) values
  ('Book Trailer Examples', 'trailers', 'concept', '/portfolio/portfolio-trailer.webp', '/portfolio/portfolio-trailer-640.webp', 'book-trailer', 'An illustrative cinematic presentation demonstrating the visual direction available for book trailers.', 1),
  ('3D Book Mockup Designs', 'covers', 'sample', '/portfolio/portfolio-mockup.webp', '/portfolio/portfolio-mockup-640.webp', 'book-mockup', 'A sample 3D presentation showing hardcover and paperback mockup styles.', 2),
  ('TikTok and Instagram Book Features', 'marketing', 'illustrative', '/portfolio/portfolio-social-feature.webp', '/portfolio/portfolio-social-feature-640.webp', 'tiktok-book-feature', 'An illustrative vertical-content layout for social book discovery.', 3),
  ('Social Media Promotional Designs', 'marketing', 'sample', '/portfolio/portfolio-social-designs.webp', '/portfolio/portfolio-social-designs-640.webp', 'social-media-management', 'Sample static post layouts demonstrating a consistent author presence.', 4),
  ('Author Website Designs', 'websites', 'concept', '/portfolio/portfolio-website.webp', '/portfolio/portfolio-website-640.webp', 'website-design', 'A concept author website layout centred on clear book presentation.', 5),
  ('Goodreads Promotional Graphics', 'books', 'illustrative', '/portfolio/portfolio-goodreads.webp', '/portfolio/portfolio-goodreads-640.webp', 'goodreads-listopia', 'Illustrative book-list and reading graphics; not a completed client project.', 6);

insert into public.faqs (question, answer, sort_order) values
  ('What does BrainboxPress do?', 'BrainboxPress is an author-services and book-growth brand. We help authors present their books professionally and reach new readers through editing, design, publishing support, book features, trailers, websites and reader-growth services.', 1),
  ('How much does it cost?', 'Prices are displayed on each service. Custom projects receive a personalized quote. Existing package prices remain visible on the relevant service page.', 2),
  ('What is the difference between the TikTok and Instagram Book Features?', 'They are two separate services, each prepared for its own platform. The TikTok Book Feature is $25 per book and the Instagram Book Feature is $35 per book.', 3),
  ('How long are your book trailers?', 'Basic is a 15-second trailer ($65), Standard is a 30-second trailer ($125) and Premium is a 60-second — one-minute — trailer ($265).', 4),
  ('How is email marketing priced?', 'Email marketing is $0.50 per contact. For example, 1,000 contacts is $500, 5,000 contacts is $2,500 and 10,000 contacts is $5,000.', 5),
  ('How is audiobook pricing calculated?', 'Audiobook pricing is based on the number of pages in your book. Send us your page count through the enquiry form and we will prepare a custom quote.', 6),
  ('What are the Book Challenge packages?', 'The Book Challenge is available as Basic ($150), Standard ($275) and Premium ($395). Get in touch and we will explain how each package works for your book.', 7),
  ('Do you guarantee sales, views or rankings?', 'No. Our services are designed to present your book professionally and improve its discoverability, but no honest promotional service can guarantee sales, views, reviews, rankings or reader numbers.', 8),
  ('Will I see the content before it is shared?', 'Where applicable, yes. You review and approve work before final delivery, and every TikTok Book Feature includes proposed wording for your approval.', 9),
  ('How do I start?', 'Request a Free Book Assessment or use the Discuss Your Book option. You can also choose a service and send an enquiry.', 10),
  ('How long does it take?', 'Your project timeline will be communicated before work begins.', 11),
  ('Can I request a specific expert?', 'Yes. You can explore the Team page and request a specific expert.', 12),
  ('Do I keep my rights?', 'Yes. You retain 100% of your book rights and royalties.', 13),
  ('Do you offer refunds?', 'Please see Terms and Refunds in the website footer.', 14);

create policy "Public can read media files" on storage.objects for select to anon, authenticated using (bucket_id = 'media');
create policy "Administrators upload media files" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.has_role(auth.uid(), 'admin'));
create policy "Administrators update media files" on storage.objects for update to authenticated using (bucket_id = 'media' and public.has_role(auth.uid(), 'admin')) with check (bucket_id = 'media' and public.has_role(auth.uid(), 'admin'));
create policy "Administrators delete media files" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.has_role(auth.uid(), 'admin'));
