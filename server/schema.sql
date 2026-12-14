-- Hirely database schema (SRS Appendix B.3, OR-1, OR-2).
-- Safe to run many times: every statement only creates what is missing.
-- All times are stored in UTC (timestamptz); dates such as deadlines are PKT calendar dates (OR-12).

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('student', 'employer', 'admin')),
  full_name text not null,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  activated_at timestamptz
);

create table if not exists employers (
  user_id uuid primary key references users(id) on delete cascade,
  org_name text not null,
  contact_person text not null,
  description text not null,
  website text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  status_reason text,
  resubmitted boolean not null default false,
  terms_accepted_at timestamptz not null,
  submitted_at timestamptz not null default now()
);

create table if not exists skills (
  id serial primary key,
  name text not null unique,
  grp text not null
);

create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references users(id) on delete cascade,
  title text not null,
  description text not null,
  weekly_hours integer not null check (weekly_hours between 1 and 40),
  experience_level text not null check (experience_level in ('beginner', 'intermediate', 'advanced')),
  deadline date not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'closed', 'removed')),
  status_reason text,
  created_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  approved_at timestamptz,
  closed_at timestamptz,
  removed_at timestamptz
);

create table if not exists listing_skills (
  listing_id uuid not null references listings(id) on delete cascade,
  skill_id integer not null references skills(id),
  primary key (listing_id, skill_id)
);

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references users(id) on delete cascade,
  listing_id uuid references listings(id) on delete set null,
  listing_title text not null,
  employer_name text not null,
  cv_path text,
  note text,
  status text not null default 'submitted'
    check (status in ('submitted', 'under_review', 'shortlisted', 'accepted', 'rejected')),
  applied_at timestamptz not null default now(),
  status_changed_at timestamptz not null default now(),
  follow_up_date date not null,
  listing_gone_at timestamptz,
  unique (student_id, listing_id)
);

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  reporter_id uuid references users(id) on delete set null,
  reason text not null,
  comment text,
  status text not null default 'open'
    check (status in ('open', 'resolved_removed', 'resolved_suspended', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_by uuid,
  resolved_at timestamptz,
  unique (reporter_id, listing_id)
);

create table if not exists sessions (
  id_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);

create table if not exists consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  version text not null,
  consented_at timestamptz not null default now()
);

create table if not exists admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid,
  action text not null,
  target_type text not null,
  target_id uuid,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists mentors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  dept_batch text not null,
  role_title text not null,
  areas text not null,
  email text not null,
  agreed_on date not null,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists session_requests (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references mentors(id) on delete cascade,
  student_id uuid not null references users(id) on delete cascade,
  topic text not null,
  message text not null,
  created_at timestamptz not null default now(),
  forwarded_at timestamptz
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users(id) on delete cascade,
  parent_id uuid references posts(id) on delete cascade,
  title text,
  body text not null,
  status text not null default 'visible' check (status in ('visible', 'removed')),
  created_at timestamptz not null default now()
);

create table if not exists post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  reporter_id uuid references users(id) on delete set null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'removed', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_by uuid,
  resolved_at timestamptz,
  unique (reporter_id, post_id)
);

create table if not exists rate_events (
  id bigserial primary key,
  kind text not null,
  key text not null,
  created_at timestamptz not null default now()
);

create index if not exists listings_employer_idx on listings (employer_id);
create index if not exists listings_status_idx on listings (status, deadline);
create index if not exists applications_listing_idx on applications (listing_id);
create index if not exists applications_student_idx on applications (student_id);
create index if not exists reports_listing_idx on reports (listing_id, status);
create index if not exists sessions_user_idx on sessions (user_id);
create index if not exists posts_parent_idx on posts (parent_id, created_at);
create index if not exists rate_events_idx on rate_events (kind, key, created_at);

-- SEC-14: Row Level Security on every table with no policies, so the Supabase
-- public API (anon / authenticated roles) can read nothing. The API connects as
-- the table owner, which RLS does not restrict.
alter table users enable row level security;
alter table employers enable row level security;
alter table skills enable row level security;
alter table listings enable row level security;
alter table listing_skills enable row level security;
alter table applications enable row level security;
alter table reports enable row level security;
alter table sessions enable row level security;
alter table reset_tokens enable row level security;
alter table consent_records enable row level security;
alter table admin_actions enable row level security;
alter table mentors enable row level security;
alter table session_requests enable row level security;
alter table posts enable row level security;
alter table post_reports enable row level security;
alter table rate_events enable row level security;
