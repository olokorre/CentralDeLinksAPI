alter table public."user" add column if not exists avatar_version integer not null default 0;

create table if not exists public.avatar (
    user_id varchar primary key references public."user"(id) on delete cascade,
    mime varchar not null,
    size integer not null,
    data bytea not null,
    updated_at timestamp not null default now()
);
