-- DMA 26 Quant Trading AI: apply only to a NEW, dedicated Supabase project.
-- Do not run this against the existing DMA 26 Chat project.
create table if not exists public.saved_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled analysis',
  market text,
  symbol text,
  timeframe text,
  analysis_text text not null,
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists saved_analyses_user_created_idx
  on public.saved_analyses(user_id, created_at desc);
alter table public.saved_analyses enable row level security;
create policy "Users can read their own analyses"
  on public.saved_analyses for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own analyses"
  on public.saved_analyses for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own analyses"
  on public.saved_analyses for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own analyses"
  on public.saved_analyses for delete to authenticated
  using ((select auth.uid()) = user_id);
