create table cards (
  code text primary key,
  owner uuid references auth.users on delete set null,
  name text not null default '',
  title text not null default '',
  phone text not null default '',
  email text not null default '',
  website text not null default '',
  color text not null default '#1f3a5f' check (color ~ '^#[0-9a-fA-F]{6}$')
);
alter table cards enable row level security;
create policy "owner reads" on cards for select using (auth.uid() = owner);
create policy "owner edits" on cards for update using (auth.uid() = owner) with check (auth.uid() = owner);
revoke insert, update, delete on cards from anon, authenticated;
grant update (name, title, phone, email, website, color) on cards to authenticated;

-- public card page: one card by its code, no listing
create function get_card(p_code text) returns setof cards
language sql security definer set search_path = public as
$$ select * from cards where code = p_code and owner is not null $$;

create function claim_card(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  update cards set owner = auth.uid() where code = p_code and owner is null;
  return found;
end $$;

-- test codes (use long random ones for real cards)
insert into cards (code) values ('test-001'), ('test-002');
