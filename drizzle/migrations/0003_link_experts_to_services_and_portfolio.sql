alter table public.team_members add column service_id text;
alter table public.portfolio_entries add column expert_id uuid references public.team_members(id) on delete set null;
create index portfolio_entries_expert_idx on public.portfolio_entries(expert_id) where expert_id is not null;

update public.team_members set service_id = case slug
  when 'adam-a' then 'book-marketing-strategy'
  when 'sarah-b' then 'book-editing'
  when 'sophia-c' then 'book-editing'
  when 'arctic-g' then 'book-cover-design'
  when 'adam-s' then 'proofreading'
  when 'hannah-c' then 'book-editing'
  when 'emily-g' then 'ghostwriting'
  when 'magnolia-c' then 'book-formatting'
  when 'leonora-b' then 'discoverability-optimization'
  when 'cecilia-c' then 'book-trailer'
  when 'elisabeth-l' then 'tiktok-book-feature'
  when 'eliana-b' then 'book-editing'
  when 'serena-l' then 'website-design'
  when 'elisabeth-m' then 'arc-reader-coordination'
  when 'madeline-c' then 'book-cover-design'
  when 'norah-b' then 'proofreading'
  when 'isabella-l' then 'amazon-kdp-optimization'
  when 'avalyn-b' then 'website-redesign'
  when 'evelyn-m' then 'author-newsletter-setup'
  when 'emily-b' then 'kdp-publishing-assistance'
  when 'donna-t' then 'goodreads-listopia'
  when 'elena-f' then 'book-translation'
  when 'teresa-g' then 'book-editing'
  when 'fawaz-b' then 'audiobook'
  when 'ester-m' then 'book-adaptation'
  when 'mou-s' then 'book-challenge'
end;
