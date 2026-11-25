-- Depth Alpha 0.2
-- Accept a requested handle from Auth metadata while keeping profile creation automatic.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  proposed_name text;
  proposed_handle text;
  fallback_handle text;
begin
  proposed_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Thinker');
  proposed_handle := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'handle', ''), '^@', ''));
  fallback_handle := 'user_' || replace(substr(new.id::text, 1, 8), '-', '');

  if proposed_handle !~ '^[a-z0-9_.]{3,30}$'
     or exists (select 1 from public.profiles p where p.handle = proposed_handle) then
    proposed_handle := fallback_handle;
  end if;

  insert into public.profiles (id, handle, display_name)
  values (new.id, proposed_handle, proposed_name)
  on conflict (id) do nothing;

  return new;
end;
$$;
