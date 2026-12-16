create table if not exists public."user" (
    id varchar primary key,
    nick varchar not null,
    password varchar not null,
    bio varchar not null default '',
    avatar_version integer not null default 0,
    created_at timestamp not null default now(),
    excluido_em timestamptz
);

create table if not exists public.link (
    id varchar primary key,
    description varchar not null,
    url varchar not null,
    user_id varchar not null,
    is_public boolean not null default false,
    created_at timestamp not null default now()
);

create unique index if not exists link_url_idx on public.link (url, user_id);

create table if not exists public.users_data (
    id uuid primary key,
    user1_id varchar not null,
    user2_id varchar not null,
    data text not null,
    created_at timestamp not null default now()
);

alter table public."user" add column if not exists bio varchar not null default '';
alter table public.link add column if not exists is_public boolean not null default false;

create table if not exists public.follow (
    follower_id varchar not null references public."user"(id),
    followee_id varchar not null references public."user"(id),
    created_at timestamp not null default now(),
    primary key (follower_id, followee_id)
);

create table if not exists public.avatar (
    user_id varchar primary key references public."user"(id) on delete cascade,
    mime varchar not null,
    size integer not null,
    data bytea not null,
    updated_at timestamp not null default now()
);

create table if not exists public.entitlement (
    id varchar primary key,
    user_id varchar not null references public."user"(id) on delete cascade,
    feature_key varchar not null,
    source varchar not null default 'purchase',
    payment_id varchar,
    granted_at timestamp not null default now(),
    revoked_at timestamp
);
create index if not exists entitlement_user_idx on public.entitlement (user_id);
create unique index if not exists entitlement_payment_feature_idx
    on public.entitlement (payment_id, feature_key)
    where payment_id is not null and revoked_at is null;

create table if not exists public.payment (
    id varchar primary key,
    user_id varchar not null,
    feature_key varchar not null,
    amount_cents integer not null,
    method varchar not null default 'PIX',
    provider varchar not null default 'abacatepay',
    provider_charge_id varchar,
    external_id varchar not null,
    status varchar not null default 'PENDING',
    br_code text,
    br_code_base64 text,
    expires_at timestamp,
    paid_at timestamp,
    created_at timestamp not null default now(),
    updated_at timestamp not null default now()
);
create unique index if not exists payment_external_idx on public.payment (external_id);
create unique index if not exists payment_charge_idx
    on public.payment (provider_charge_id) where provider_charge_id is not null;
create index if not exists payment_user_idx on public.payment (user_id);

create table if not exists public.payment_event (
    event_id varchar primary key,
    event varchar not null,
    payload text not null,
    received_at timestamp not null default now(),
    processed_at timestamp
);

alter table public."user" add column if not exists theme varchar not null default 'default';
