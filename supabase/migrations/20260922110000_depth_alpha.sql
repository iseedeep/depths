-- Depth Alpha 0.1
-- Core social + private Map schema. `I` is NOT stored as a node.
-- A NULL map_items.node_id means "Unplaced".

create extension if not exists pgcrypto;

-- ---------- helpers ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique,
  display_name text not null default 'Thinker',
  bio text not null default '',
  focus text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_handle_format check (handle ~ '^[a-z0-9_.]{3,30}$')
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  proposed_name text;
begin
  proposed_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Thinker');

  insert into public.profiles (id, handle, display_name)
  values (
    new.id,
    'user_' || replace(substr(new.id::text, 1, 8), '-', ''),
    proposed_name
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- public Paths ----------
create table public.paths (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  intro text,
  tags text[] not null default '{}',
  shelf text not null default 'table' check (shelf in ('table', 'study')),
  status text not null default 'published' check (status in ('draft', 'published')),
  cover_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  constraint paths_title_length check (char_length(title) <= 120)
);

create index paths_author_created_idx on public.paths(author_id, created_at desc);
create index paths_published_created_idx on public.paths(created_at desc) where status = 'published';

create trigger paths_set_updated_at
before update on public.paths
for each row execute function public.set_updated_at();

create table public.path_blocks (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.paths(id) on delete cascade,
  position integer not null check (position >= 0),
  kind text not null check (kind in ('writing', 'poem', 'experience', 'research', 'quote', 'fragment', 'question', 'image')),
  title text,
  body text not null default '',
  source text,
  image_url text,
  caption text,
  created_at timestamptz not null default now(),
  unique(path_id, position)
);

create index path_blocks_path_idx on public.path_blocks(path_id, position);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.paths(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  kind text not null default 'thought' check (kind in ('thought', 'question', 'connection', 'disagreement')),
  body text not null,
  created_at timestamptz not null default now(),
  constraint comments_body_not_blank check (char_length(trim(body)) > 0)
);

create index comments_path_created_idx on public.comments(path_id, created_at);
create index comments_parent_idx on public.comments(parent_id) where parent_id is not null;

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_not_self check (follower_id <> following_id)
);

create index follows_following_idx on public.follows(following_id, created_at desc);

-- ---------- private Map ----------
create table public.map_nodes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.map_nodes(id) on delete restrict,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint map_nodes_title_not_blank check (char_length(trim(title)) > 0),
  constraint map_nodes_not_self_parent check (parent_id is null or parent_id <> id)
);

create index map_nodes_owner_parent_idx on public.map_nodes(owner_id, parent_id, created_at);

create trigger map_nodes_set_updated_at
before update on public.map_nodes
for each row execute function public.set_updated_at();

create or replace function public.validate_map_node()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  sibling_count integer;
  cursor_id uuid;
begin
  if new.parent_id is not null then
    if not exists (
      select 1 from public.map_nodes
      where id = new.parent_id and owner_id = new.owner_id
    ) then
      raise exception 'Parent node must belong to the same user';
    end if;

    cursor_id := new.parent_id;
    while cursor_id is not null loop
      if cursor_id = new.id then
        raise exception 'Map node cycle is not allowed';
      end if;
      select parent_id into cursor_id from public.map_nodes where id = cursor_id;
    end loop;
  end if;

  select count(*) into sibling_count
  from public.map_nodes
  where owner_id = new.owner_id
    and parent_id is not distinct from new.parent_id
    and id <> new.id;

  if sibling_count >= 7 then
    raise exception 'A map point can have at most 7 direct children';
  end if;

  return new;
end;
$$;

create trigger map_nodes_validate
before insert or update of parent_id, owner_id on public.map_nodes
for each row execute function public.validate_map_node();

create table public.map_edges (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  from_node_id uuid not null references public.map_nodes(id) on delete cascade,
  to_node_id uuid not null references public.map_nodes(id) on delete cascade,
  label text not null default '',
  created_at timestamptz not null default now(),
  constraint map_edges_not_self check (from_node_id <> to_node_id)
);

create unique index map_edges_unique_pair_idx
on public.map_edges (
  owner_id,
  least(from_node_id::text, to_node_id::text),
  greatest(from_node_id::text, to_node_id::text)
);
create index map_edges_from_idx on public.map_edges(from_node_id);
create index map_edges_to_idx on public.map_edges(to_node_id);

create or replace function public.validate_map_edge()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  from_count integer;
  to_count integer;
begin
  if not exists (
    select 1 from public.map_nodes
    where id = new.from_node_id and owner_id = new.owner_id
  ) or not exists (
    select 1 from public.map_nodes
    where id = new.to_node_id and owner_id = new.owner_id
  ) then
    raise exception 'Both map points must belong to the same user';
  end if;

  select count(*) into from_count
  from public.map_edges
  where id <> new.id
    and owner_id = new.owner_id
    and (from_node_id = new.from_node_id or to_node_id = new.from_node_id);

  select count(*) into to_count
  from public.map_edges
  where id <> new.id
    and owner_id = new.owner_id
    and (from_node_id = new.to_node_id or to_node_id = new.to_node_id);

  if from_count >= 3 or to_count >= 3 then
    raise exception 'A map point can have at most 3 cross-connections';
  end if;

  return new;
end;
$$;

create trigger map_edges_validate
before insert or update on public.map_edges
for each row execute function public.validate_map_edge();

create table public.map_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  -- NULL means Unplaced. `I` itself is never a database node or storage bucket.
  node_id uuid references public.map_nodes(id) on delete set null,
  title text not null,
  body text not null default '',
  origin text not null check (origin in ('mine', 'encountered', 'source')),
  source_label text,
  source_path_id uuid references public.paths(id) on delete set null,
  source_comment_id uuid references public.comments(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index map_items_owner_node_idx on public.map_items(owner_id, node_id, created_at desc);
create index map_items_unplaced_idx on public.map_items(owner_id, created_at desc) where node_id is null;

create trigger map_items_set_updated_at
before update on public.map_items
for each row execute function public.set_updated_at();

create or replace function public.validate_map_item()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.node_id is not null and not exists (
    select 1 from public.map_nodes
    where id = new.node_id and owner_id = new.owner_id
  ) then
    raise exception 'Map item destination must belong to the same user';
  end if;
  return new;
end;
$$;

create trigger map_items_validate
before insert or update of node_id, owner_id on public.map_items
for each row execute function public.validate_map_item();

-- Atomic Map deletion with the product behavior we designed:
-- children move one level outward; items move to the parent, or Unplaced at root.
create or replace function public.delete_map_node_promote(p_node_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid;
  v_parent uuid;
begin
  select owner_id, parent_id into v_owner, v_parent
  from public.map_nodes
  where id = p_node_id;

  if v_owner is null or v_owner <> (select auth.uid()) then
    raise exception 'Map point not found';
  end if;

  update public.map_nodes
  set parent_id = v_parent
  where owner_id = v_owner and parent_id = p_node_id;

  update public.map_items
  set node_id = v_parent
  where owner_id = v_owner and node_id = p_node_id;

  delete from public.map_edges
  where owner_id = v_owner
    and (from_node_id = p_node_id or to_node_id = p_node_id);

  delete from public.map_nodes where id = p_node_id and owner_id = v_owner;
end;
$$;

-- ---------- Mirror: suggestions are proposals, never automatic truth ----------
create table public.mirror_suggestions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  map_item_id uuid references public.map_items(id) on delete cascade,
  suggestion_kind text not null check (suggestion_kind in ('existing_node', 'new_node', 'merge_nodes', 'rename_node', 'reflection')),
  suggested_node_id uuid references public.map_nodes(id) on delete set null,
  proposed_label text,
  rationale text,
  evidence jsonb not null default '[]'::jsonb,
  model text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'deferred')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index mirror_suggestions_owner_idx on public.mirror_suggestions(owner_id, created_at desc);
create index mirror_suggestions_item_idx on public.mirror_suggestions(map_item_id);

create table public.mirror_feedback (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  suggestion_id uuid not null references public.mirror_suggestions(id) on delete cascade,
  action text not null check (action in ('accepted', 'rejected', 'renamed', 'placed_elsewhere', 'deferred')),
  chosen_node_id uuid references public.map_nodes(id) on delete set null,
  user_label text,
  created_at timestamptz not null default now()
);

create index mirror_feedback_owner_idx on public.mirror_feedback(owner_id, created_at desc);

-- ---------- RLS + grants ----------
alter table public.profiles enable row level security;
alter table public.paths enable row level security;
alter table public.path_blocks enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.map_nodes enable row level security;
alter table public.map_edges enable row level security;
alter table public.map_items enable row level security;
alter table public.mirror_suggestions enable row level security;
alter table public.mirror_feedback enable row level security;

revoke all on table public.profiles, public.paths, public.path_blocks, public.comments, public.follows,
  public.map_nodes, public.map_edges, public.map_items, public.mirror_suggestions, public.mirror_feedback
from anon, authenticated;

grant select on table public.profiles, public.paths, public.path_blocks, public.comments, public.follows to anon, authenticated;
grant insert, update, delete on table public.paths, public.path_blocks, public.comments, public.follows to authenticated;
grant update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.map_nodes, public.map_edges, public.map_items, public.mirror_suggestions, public.mirror_feedback to authenticated;
grant execute on function public.delete_map_node_promote(uuid) to authenticated;

-- Profiles are public identity; only the owner can edit theirs.
create policy profiles_public_read on public.profiles
for select to anon, authenticated using (true);
create policy profiles_owner_update on public.profiles
for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- Paths: published work is public; drafts belong only to their author.
create policy paths_read on public.paths
for select to anon, authenticated
using (status = 'published' or author_id = (select auth.uid()));
create policy paths_insert on public.paths
for insert to authenticated
with check (author_id = (select auth.uid()));
create policy paths_update on public.paths
for update to authenticated
using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()));
create policy paths_delete on public.paths
for delete to authenticated
using (author_id = (select auth.uid()));

create policy path_blocks_read on public.path_blocks
for select to anon, authenticated
using (exists (
  select 1 from public.paths p
  where p.id = path_blocks.path_id
    and (p.status = 'published' or p.author_id = (select auth.uid()))
));
create policy path_blocks_insert on public.path_blocks
for insert to authenticated
with check (exists (
  select 1 from public.paths p
  where p.id = path_blocks.path_id and p.author_id = (select auth.uid())
));
create policy path_blocks_update on public.path_blocks
for update to authenticated
using (exists (
  select 1 from public.paths p
  where p.id = path_blocks.path_id and p.author_id = (select auth.uid())
))
with check (exists (
  select 1 from public.paths p
  where p.id = path_blocks.path_id and p.author_id = (select auth.uid())
));
create policy path_blocks_delete on public.path_blocks
for delete to authenticated
using (exists (
  select 1 from public.paths p
  where p.id = path_blocks.path_id and p.author_id = (select auth.uid())
));

create policy comments_read on public.comments
for select to anon, authenticated
using (exists (
  select 1 from public.paths p
  where p.id = comments.path_id
    and (p.status = 'published' or p.author_id = (select auth.uid()))
));
create policy comments_insert on public.comments
for insert to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.paths p
    where p.id = comments.path_id
      and (p.status = 'published' or p.author_id = (select auth.uid()))
  )
);
create policy comments_update on public.comments
for update to authenticated
using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()));
create policy comments_delete on public.comments
for delete to authenticated
using (author_id = (select auth.uid()));

create policy follows_public_read on public.follows
for select to anon, authenticated using (true);
create policy follows_insert on public.follows
for insert to authenticated
with check (follower_id = (select auth.uid()));
create policy follows_delete on public.follows
for delete to authenticated
using (follower_id = (select auth.uid()));

create policy map_nodes_owner_select on public.map_nodes
for select to authenticated using (owner_id = (select auth.uid()));
create policy map_nodes_owner_insert on public.map_nodes
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy map_nodes_owner_update on public.map_nodes
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy map_nodes_owner_delete on public.map_nodes
for delete to authenticated using (owner_id = (select auth.uid()));

create policy map_edges_owner_select on public.map_edges
for select to authenticated using (owner_id = (select auth.uid()));
create policy map_edges_owner_insert on public.map_edges
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy map_edges_owner_update on public.map_edges
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy map_edges_owner_delete on public.map_edges
for delete to authenticated using (owner_id = (select auth.uid()));

create policy map_items_owner_select on public.map_items
for select to authenticated using (owner_id = (select auth.uid()));
create policy map_items_owner_insert on public.map_items
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy map_items_owner_update on public.map_items
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy map_items_owner_delete on public.map_items
for delete to authenticated using (owner_id = (select auth.uid()));

create policy mirror_suggestions_owner_select on public.mirror_suggestions
for select to authenticated using (owner_id = (select auth.uid()));
create policy mirror_suggestions_owner_insert on public.mirror_suggestions
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy mirror_suggestions_owner_update on public.mirror_suggestions
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy mirror_suggestions_owner_delete on public.mirror_suggestions
for delete to authenticated using (owner_id = (select auth.uid()));

create policy mirror_feedback_owner_select on public.mirror_feedback
for select to authenticated using (owner_id = (select auth.uid()));
create policy mirror_feedback_owner_insert on public.mirror_feedback
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy mirror_feedback_owner_update on public.mirror_feedback
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy mirror_feedback_owner_delete on public.mirror_feedback
for delete to authenticated using (owner_id = (select auth.uid()));

-- ---------- Storage ----------
insert into storage.buckets (id, name, public)
values ('path-media', 'path-media', true), ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy path_media_public_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'path-media');
create policy path_media_owner_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'path-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy path_media_owner_update on storage.objects
for update to authenticated
using (
  bucket_id = 'path-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'path-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy path_media_owner_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'path-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy avatars_public_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'avatars');
create policy avatars_owner_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy avatars_owner_update on storage.objects
for update to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy avatars_owner_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
