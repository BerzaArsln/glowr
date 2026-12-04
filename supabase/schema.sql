-- Glowr bulut yedeği. Supabase > SQL Editor'da bir kez çalıştır.
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Her kullanıcı yalnızca kendi satırını okuyup yazabilir.
alter table public.user_state enable row level security;

create policy "kendi verisini okur" on public.user_state for select using (auth.uid() = user_id);
create policy "kendi verisini ekler" on public.user_state for insert with check (auth.uid() = user_id);
create policy "kendi verisini günceller" on public.user_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "kendi verisini siler" on public.user_state for delete using (auth.uid() = user_id);
