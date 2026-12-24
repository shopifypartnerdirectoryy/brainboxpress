-- Preserve genuine reviews when optional book/date metadata was not supplied.
alter table public.reviews alter column book_title drop not null;
alter table public.reviews alter column review_date drop not null;
