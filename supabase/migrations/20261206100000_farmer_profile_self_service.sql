-- Farmer-owned publication is separate from the evidence rules for managed profiles.
drop trigger if exists profiles_require_social_link_for_public_farmer on public.profiles;

create table public.farmer_profile_details (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  farm_address text check (char_length(farm_address) <= 300),
  google_maps_url text check (
    char_length(google_maps_url) <= 600
    and google_maps_url ~* '^https://((www\.)?google\.(com|co\.in)/maps([/?#]|$)|maps\.google\.(com|co\.in)([/?#]|$)|maps\.app\.goo\.gl/[a-z0-9]|goo\.gl/maps/)'
    and google_maps_url !~ '[[:space:][:cntrl:]]'
    and strpos(google_maps_url, chr(92)) = 0
  ),
  contact_phone text check (contact_phone ~ '^\+[1-9][0-9]{6,14}$'),
  verification_links jsonb not null default '[]'::jsonb check (
    jsonb_typeof(verification_links) = 'array'
    and jsonb_array_length(verification_links) <= 6
    and octet_length(verification_links::text) <= 8192
  ),
  show_contact_details boolean not null default false,
  show_connections boolean not null default false
);

alter table public.farmer_profile_details enable row level security;
revoke all on public.farmer_profile_details from public, anon, authenticated;
grant select, insert, update on public.farmer_profile_details to authenticated;

create policy "farmers read their own profile details"
  on public.farmer_profile_details for select to authenticated
  using (profile_id = (select auth.uid()));

create policy "active farmers create their own profile details"
  on public.farmer_profile_details for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = profile_id
        and profile.account_role = 'farmer'
        and profile.status = 'active'
        and profile.onboarding_complete
    )
  );

create policy "active farmers update their own profile details"
  on public.farmer_profile_details for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = profile_id
        and profile.account_role = 'farmer'
        and profile.status = 'active'
        and profile.onboarding_complete
    )
  );

create function public.get_public_farmer_details(profile_handle text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'farmAddress', case when details.show_contact_details then details.farm_address end,
    'googleMapsUrl', case when details.show_contact_details then details.google_maps_url end,
    'contactPhone', case when details.show_contact_details then details.contact_phone end,
    'verificationLinks', coalesce((
      select jsonb_agg(jsonb_build_object('label', link.value ->> 'label', 'url', link.value ->> 'url') order by link.position)
      from jsonb_array_elements(details.verification_links) with ordinality as link(value, position)
      where jsonb_typeof(link.value -> 'label') = 'string'
        and char_length(btrim(link.value ->> 'label')) between 1 and 80
        and jsonb_typeof(link.value -> 'url') = 'string'
        and char_length(link.value ->> 'url') <= 600
        and link.value ->> 'url' ~* '^https://[^[:space:]/?#@]+([/?#]|$)'
        and link.value ->> 'url' !~ '[[:space:][:cntrl:]]'
        and strpos(link.value ->> 'url', chr(92)) = 0
    ), '[]'::jsonb),
    'connections', case when details.show_connections then coalesce((
      select jsonb_agg(jsonb_build_object('handle', mutual.handle, 'fullName', mutual.full_name) order by mutual.handle)
      from (
        select connected.handle, connected.full_name
        from public.follows as outgoing
        join public.follows as incoming
          on incoming.follower_id = outgoing.followed_id
          and incoming.followed_id = outgoing.follower_id
        join public.profiles as connected on connected.id = outgoing.followed_id
        join public.farmer_profile_details as connected_details on connected_details.profile_id = connected.id
        where outgoing.follower_id = profile.id
          and connected.account_role = 'farmer'
          and connected.status = 'active'
          and connected.onboarding_complete
          and connected.public_profile_enabled
          and connected_details.show_connections
          and not public.is_blocked(profile.id, connected.id)
        order by connected.handle
        limit 12
      ) as mutual
    ), '[]'::jsonb) else '[]'::jsonb end
  )
  from public.profiles as profile
  left join public.farmer_profile_details as details on details.profile_id = profile.id
  where profile.handle = profile_handle
    and profile.account_role = 'farmer'
    and profile.status = 'active'
    and profile.onboarding_complete
    and profile.public_profile_enabled;
$$;

revoke all on function public.get_public_farmer_details(text) from public, anon, authenticated;
grant execute on function public.get_public_farmer_details(text) to anon, authenticated;
