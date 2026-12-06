begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(1);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values
  ('da7a0000-0000-4000-8000-000000000001', 'public-farmer-a@farmerbook.invalid', '{}', '{}'),
  ('da7a0002-0000-4000-8000-000000000002', 'public-farmer-b@farmerbook.invalid', '{}', '{}'),
  ('da7a0003-0000-4000-8000-000000000003', 'private-farmer-c@farmerbook.invalid', '{}', '{}'),
  ('da7a0004-0000-4000-8000-000000000004', 'public-farmer-d@farmerbook.invalid', '{}', '{}');

update public.ecosystem_release_controls set enabled = true
where control_key = 'resumable_onboarding';

insert into public.onboarding_progress (profile_id, account_role, completed_steps, draft_data)
values (
  'da7a0000-0000-4000-8000-000000000001',
  'farmer',
  array['language', 'role', 'identity_location', 'agriculture', 'role_details', 'review_visibility'],
  '{
    "locale": "en-IN",
    "accountRole": "farmer",
    "identity": {
      "fullName": "Public Test Farmer",
      "handle": "test_self_service_farm",
      "state": "Telangana",
      "district": "Hyderabad"
    },
    "selectedCategorySlugs": ["rice"],
    "customCategoryLabels": [],
    "roleDetails": {"accountRole": "farmer", "experienceYears": 5, "farmingMethod": "natural"},
    "reviewVisibility": {"profileVisibility": "public", "termsAccepted": true}
  }'
);

update public.profiles
set
  full_name = 'Test Connection',
  handle = case id
    when 'da7a0002-0000-4000-8000-000000000002' then 'test_mutual_farmer'
    when 'da7a0003-0000-4000-8000-000000000003' then 'test_private_farmer'
    else 'test_one_way_farmer'
  end,
  onboarding_complete = true,
  account_role = 'farmer',
  public_profile_enabled = id <> 'da7a0003-0000-4000-8000-000000000003'
where id in (
  'da7a0002-0000-4000-8000-000000000002',
  'da7a0003-0000-4000-8000-000000000003',
  'da7a0004-0000-4000-8000-000000000004'
);

set local role authenticated;
set local request.jwt.claim.sub = 'da7a0000-0000-4000-8000-000000000001';

do $$
begin
  if (select code from public.finalize_onboarding(0, 'da7a0000-0000-4000-8000-000000000010'))
    is distinct from 'COMPLETED' then
    raise exception 'A farmer must be able to finish public onboarding without a social account';
  end if;
end;
$$;

insert into public.farmer_profile_details (
  profile_id, farm_address, google_maps_url, contact_phone, verification_links, show_connections
)
values (
  'da7a0000-0000-4000-8000-000000000001',
  'Test Farm Road, Hyderabad',
  'https://www.google.com/maps/search/?api=1&query=Hyderabad',
  '+919876543210',
  '[{"label":"Farm page","url":"https://farm.example/"},
    {"label":"Unsafe link","url":"javascript:alert(1)"},
    {"label":"Credential link","url":"https://farm.example@other.example/"}]',
  true
);

reset role;

insert into public.farmer_profile_details (profile_id, show_connections)
values
  ('da7a0002-0000-4000-8000-000000000002', false),
  ('da7a0003-0000-4000-8000-000000000003', true),
  ('da7a0004-0000-4000-8000-000000000004', true);

insert into public.follows (follower_id, followed_id)
values
  ('da7a0000-0000-4000-8000-000000000001', 'da7a0002-0000-4000-8000-000000000002'),
  ('da7a0002-0000-4000-8000-000000000002', 'da7a0000-0000-4000-8000-000000000001'),
  ('da7a0000-0000-4000-8000-000000000001', 'da7a0003-0000-4000-8000-000000000003'),
  ('da7a0003-0000-4000-8000-000000000003', 'da7a0000-0000-4000-8000-000000000001'),
  ('da7a0000-0000-4000-8000-000000000001', 'da7a0004-0000-4000-8000-000000000004');

set local role authenticated;
set local request.jwt.claim.sub = 'da7a0002-0000-4000-8000-000000000002';

do $$
begin
  if exists (
    select 1 from public.farmer_profile_details
    where profile_id = 'da7a0000-0000-4000-8000-000000000001'
  ) then
    raise exception 'Another farmer can read private contact details';
  end if;
  update public.farmer_profile_details set show_contact_details = true
  where profile_id = 'da7a0000-0000-4000-8000-000000000001';
  if found then
    raise exception 'Another farmer can change contact visibility';
  end if;
end;
$$;

reset role;
set local role anon;

do $$
declare
  details jsonb := public.get_public_farmer_details('test_self_service_farm');
begin
  if details is null
    or details ->> 'farmAddress' is not null
    or details ->> 'googleMapsUrl' is not null
    or details ->> 'contactPhone' is not null
    or details -> 'connections' is distinct from '[]'::jsonb
    or details -> 'verificationLinks' is distinct from '[{"label":"Farm page","url":"https://farm.example/"}]'::jsonb
  then
    raise exception 'The public projection bypassed contact, connection, or link rules';
  end if;
  if public.get_public_farmer_details('test_private_farmer') is not null
    or has_table_privilege('public.farmer_profile_details', 'SELECT')
    or has_table_privilege('public.follows', 'SELECT')
  then
    raise exception 'Anonymous access can read private profiles or raw tables';
  end if;
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'da7a0000-0000-4000-8000-000000000001';

insert into public.farmer_profile_details (profile_id, show_contact_details)
values ('da7a0000-0000-4000-8000-000000000001', true)
on conflict (profile_id) do update
set profile_id = excluded.profile_id, show_contact_details = excluded.show_contact_details;

set local request.jwt.claim.sub = 'da7a0002-0000-4000-8000-000000000002';
update public.farmer_profile_details set show_connections = true
where profile_id = 'da7a0002-0000-4000-8000-000000000002';

reset role;
set local role anon;

do $$
declare
  details jsonb := public.get_public_farmer_details('test_self_service_farm');
begin
  if details ->> 'farmAddress' is distinct from 'Test Farm Road, Hyderabad'
    or details ->> 'contactPhone' is distinct from '+919876543210'
    or details ->> 'googleMapsUrl' is distinct from 'https://www.google.com/maps/search/?api=1&query=Hyderabad'
    or details -> 'connections' is distinct from '[{"handle":"test_mutual_farmer","fullName":"Test Connection"}]'::jsonb
  then
    raise exception 'Opted-in contacts and mutual public farmers were not projected correctly';
  end if;
end;
$$;

reset role;
insert into public.blocks (blocker_id, blocked_id)
values ('da7a0002-0000-4000-8000-000000000002', 'da7a0000-0000-4000-8000-000000000001');

set local role anon;
do $$
begin
  if public.get_public_farmer_details('test_self_service_farm') -> 'connections' is distinct from '[]'::jsonb then
    raise exception 'A blocked profile appeared in public connections';
  end if;
end;
$$;

reset role;
update public.profiles set public_profile_enabled = false
where handle = 'test_self_service_farm';

set local role anon;
do $$
begin
  if public.get_public_farmer_details('test_self_service_farm') is not null then
    raise exception 'Unpublishing left public farm details exposed';
  end if;
end;
$$;

reset role;
select extensions.pass('Farmer public onboarding, owner-only writes, opt-in visibility, and mutual connections');
select * from extensions.finish();
rollback;
