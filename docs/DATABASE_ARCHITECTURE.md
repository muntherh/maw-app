# MAWRID — Future database architecture (design only)

> **Status: blueprint, not implemented.** Nothing in this document is connected to the current app. No Supabase project, tables, credentials or real customer data exist. The current platform runs entirely in the browser through the demo adapter in `src/context/StoreContext.tsx`. This document defines what a production backend should look like when the team decides to build it.

**Target stack:** PostgreSQL 15+ on Supabase (Auth, Storage, Realtime, Edge Functions, pg_cron), with Row-Level Security on every table that holds tenant data. The design is plain PostgreSQL, so it also works on any managed Postgres if Supabase is not chosen.

**Source of truth for the rules:** the current domain layer.

| Concept | Code today | Becomes |
| --- | --- | --- |
| Order state machine | `src/lib/domain/rules.ts` → `TRANSITIONS` | `request_transitions` table + `transition_request()` RPC |
| Commands and their permission checks | `src/lib/domain/commands.ts` | RPC functions / Edge Functions (§14) |
| Who sees what | `src/lib/domain/selectors.ts` | RLS policies (§9) |
| Shape of data | `src/lib/domain/types.ts` | tables (§2) |
| Price and fee snapshot per order | `Order.unitPrice`, `Order.feeRate` | `order_items.unit_price`, `service_requests.fee_rate` |
| Activity log | `StoreState.events` | `audit_logs` + `notifications` |

---

## Contents

1. [Entity relationship diagram](#1-entity-relationship-diagram)
2. [Tables, fields and types](#2-tables-fields-and-types) (covers 2–6: tables, types, keys, relationships, constraints)
3. [Status enums](#7-status-enums)
4. [Role-based authorization](#8-role-based-authorization)
5. [Row-level security](#9-row-level-security)
6. [Sensitive data classification](#10-sensitive-data-classification)
7. [File storage](#11-file-storage-strategy)
8. [Audit logging](#12-audit-logging-strategy)
9. [Server-side validation](#13-server-side-validation-requirements)
10. [API endpoints](#14-api-endpoint-planning)
11. [Migration from the demo](#15-migration-strategy-from-demo-state)
12. [Supabase / PostgreSQL architecture](#16-recommended-supabasepostgresql-architecture)
13. [Backup and recovery](#17-backup-and-recovery)
14. [Payment reconciliation](#18-payment-reconciliation)
15. [Privacy and retention](#19-privacy-and-data-retention)
16. [Roadmap](#20-implementation-roadmap)

Sections 2–6 of the brief (tables, fields, keys, indexes, constraints) are combined in §2 as DDL. DDL is the most precise way to state them, and it's directly reviewable.

---

## 1. Entity relationship diagram

The overview shows every entity and its keys. Detailed columns are in §2.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has"
    AUTH_USERS ||--o{ ORGANIZATION_MEMBERS : "belongs to"
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : "has"
    AUTH_USERS ||--o{ PLATFORM_ROLE_ASSIGNMENTS : "may hold"
    PLATFORM_ROLES ||--o{ PLATFORM_ROLE_ASSIGNMENTS : "granted as"
    PLATFORM_ROLES ||--o{ ROLE_PERMISSIONS : "includes"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "granted by"

    ORGANIZATIONS ||--o| PROVIDER_PROFILES : "is a provider"
    PROVIDER_PROFILES ||--o{ VERIFICATION_REQUESTS : "submits"
    VERIFICATION_REQUESTS ||--o{ VERIFICATION_DOCUMENTS : "contains"
    PROVIDER_PROFILES ||--o{ PROVIDER_STATUS_HISTORY : "approval history"
    PROVIDER_PROFILES ||--o{ PROVIDER_BLACKOUTS : "availability"

    RESOURCE_CATEGORIES ||--o{ RESOURCES : "classifies"
    PROVIDER_PROFILES ||--o{ RESOURCES : "offers"
    LOCATIONS ||--o{ RESOURCES : "based in"
    RESOURCES ||--o{ RESOURCE_PRICES : "priced by"
    RESOURCES ||--o{ RESOURCE_AVAILABILITY : "capacity"
    RESOURCES ||--o{ RESOURCE_MEDIA : "media"
    RESOURCES ||--o{ RESOURCE_STATUS_HISTORY : "approval history"

    ORGANIZATIONS ||--o{ SERVICE_REQUESTS : "customer"
    PROVIDER_PROFILES ||--o{ SERVICE_REQUESTS : "fulfils"
    SERVICE_REQUESTS ||--|{ ORDER_ITEMS : "lines"
    RESOURCES ||--o{ ORDER_ITEMS : "requested"
    SERVICE_REQUESTS ||--o{ ORDER_STATUS_HISTORY : "history"
    SERVICE_REQUESTS ||--o{ PROVIDER_RESPONSES : "answered by"
    ORDER_ITEMS ||--o{ SCHEDULED_ASSIGNMENTS : "scheduled as"
    SERVICE_REQUESTS ||--o| CANCELLATIONS : "may be cancelled"
    SERVICE_REQUESTS ||--o{ ORDER_NOTES : "notes"

    SERVICE_REQUESTS ||--o{ PAYMENT_INTENTS : "paid via"
    PAYMENT_INTENTS ||--o{ PAYMENT_TRANSACTIONS : "events"
    SERVICE_REQUESTS ||--o{ INVOICES : "invoiced"
    SERVICE_REQUESTS ||--o{ REFUND_REQUESTS : "refunds"
    SERVICE_REQUESTS ||--o| PLATFORM_FEES : "fee"
    PROVIDER_PROFILES ||--o{ PROVIDER_SETTLEMENTS : "paid out"
    PROVIDER_SETTLEMENTS ||--|{ SETTLEMENT_ITEMS : "covers"
    SERVICE_REQUESTS ||--o{ SETTLEMENT_ITEMS : "settled in"
    LEDGER_ACCOUNTS ||--o{ LEDGER_ENTRIES : "posts"

    SERVICE_REQUESTS ||--|| CONVERSATIONS : "thread"
    CONVERSATIONS ||--o{ CONVERSATION_PARTICIPANTS : "includes"
    CONVERSATIONS ||--o{ MESSAGES : "contains"
    AUTH_USERS ||--o{ NOTIFICATIONS : "receives"
    AUTH_USERS ||--o{ NOTIFICATION_PREFERENCES : "chooses"

    SERVICE_REQUESTS ||--o| REVIEWS : "reviewed"
    SERVICE_REQUESTS ||--o{ COMPLAINTS : "complaints"
    COMPLAINTS ||--o| DISPUTES : "escalates to"
    SERVICE_REQUESTS ||--o{ DISPUTES : "disputes"
    AUTH_USERS ||--o{ SUPPORT_TICKETS : "opens"
    AUTH_USERS ||--o{ AUDIT_LOGS : "acts"
```

**Tenancy model.** Every business, customer or provider, is an **organization**. Users act on behalf of organizations through **memberships**. Platform staff hold separate **platform roles**. The demo's single "role switch" splits into these two axes in production: *which organization am I acting for* (membership) and *am I platform staff* (platform role).

---

## 2. Tables, fields and types

Blocks below are grouped by domain for reading. **Apply order** for a migration: enums (§7) → `locations`, `resource_categories` → `profiles`, `organizations`, memberships, RBAC → provider tables → resources → requests → `disputes`/`complaints` → financial tables (which reference `disputes`) → communications → `audit_logs`.

Conventions:

- `uuid` primary keys (`gen_random_uuid()`).
- `timestamptz` for every timestamp, stored in UTC and displayed in Asia/Muscat.
- Money is `numeric(12,3)`, because OMR has three decimal places (baisa), and always comes with a `currency char(3)` that defaults to `'OMR'`. Never use `float` for money.
- Bilingual text is stored as `_ar` / `_en` column pairs. Exactly two languages is a product decision, so a translations table would be overkill.
- Every mutable table has `created_at`, `updated_at` (via trigger) and soft-delete only where retention requires it (§19).
- Foreign keys use `on delete restrict` unless stated. Financial and audit rows are never cascaded away.

### 2.1 Authentication & profiles

```sql
-- auth.users is managed by Supabase Auth (email/phone OTP). We never write to it directly.

create table profiles (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  full_name      text not null check (char_length(full_name) between 2 and 120),
  phone_e164     text unique check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  locale         text not null default 'ar' check (locale in ('ar','en')),
  avatar_path    text,                                 -- storage key, never a public URL
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table organizations (
  id               uuid primary key default gen_random_uuid(),
  kind             org_kind not null,                  -- customer | provider | platform
  legal_name_ar    text not null,
  legal_name_en    text,
  cr_number        text,                               -- Commercial Registration (sensitive, §10)
  vat_number       text,
  location_id      uuid references locations(id),
  status           org_status not null default 'active',
  created_by       uuid not null references auth.users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (kind, cr_number)
);

create table organization_members (
  organization_id  uuid not null references organizations(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  role             org_member_role not null default 'member',   -- owner | manager | member
  status           membership_status not null default 'active', -- invited | active | removed
  invited_by       uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index on organization_members (user_id) where status = 'active';

-- Platform staff RBAC (separate from organization membership)
create table platform_roles (
  code        text primary key,          -- platform_owner | admin | reviewer | finance | support
  description text not null
);
create table permissions (
  code        text primary key,          -- e.g. providers.review, disputes.decide, settings.update
  description text not null
);
create table role_permissions (
  role_code        text references platform_roles(code) on delete cascade,
  permission_code  text references permissions(code) on delete cascade,
  primary key (role_code, permission_code)
);
create table platform_role_assignments (
  user_id     uuid references auth.users(id) on delete cascade,
  role_code   text references platform_roles(code),
  granted_by  uuid not null references auth.users(id),
  granted_at  timestamptz not null default now(),
  revoked_at  timestamptz,
  primary key (user_id, role_code)
);
```

### 2.2 Provider management

```sql
create table provider_profiles (
  organization_id  uuid primary key references organizations(id) on delete restrict,
  category_id      smallint not null references resource_categories(id),
  status           provider_status not null default 'pending',   -- §7
  verification     verification_status not null default 'not_submitted',
  status_note      text,                     -- last rejection/suspension reason shown to the provider
  verified_at      timestamptz,
  service_area     uuid[] not null default '{}',                 -- location ids covered
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index on provider_profiles (status, verification);

create table verification_requests (
  id               uuid primary key default gen_random_uuid(),
  provider_id      uuid not null references provider_profiles(organization_id),
  status           verification_status not null default 'submitted',
  submitted_by     uuid not null references auth.users(id),
  submitted_at     timestamptz not null default now(),
  reviewed_by      uuid references auth.users(id),
  reviewed_at      timestamptz,
  decision_note    text,
  check ((status in ('approved','rejected')) = (reviewed_at is not null))
);
create index on verification_requests (status, submitted_at) where status = 'submitted';

create table verification_documents (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references verification_requests(id) on delete cascade,
  doc_type         document_type not null,   -- commercial_registration | national_id | licence | insurance | vehicle_registration
  storage_path     text not null unique,     -- private bucket key (§11)
  mime_type        text not null check (mime_type in ('application/pdf','image/png','image/jpeg')),
  size_bytes       integer not null check (size_bytes between 1 and 10485760),
  sha256           char(64) not null,
  expires_on       date,
  scan_status      scan_status not null default 'pending',     -- pending | clean | infected
  created_at       timestamptz not null default now()
);

create table provider_status_history (               -- approval history
  id               bigint generated always as identity primary key,
  provider_id      uuid not null references provider_profiles(organization_id),
  from_status      provider_status,
  to_status        provider_status not null,
  actor_id         uuid not null references auth.users(id),
  reason           text,
  created_at       timestamptz not null default now(),
  check (to_status not in ('rejected','suspended') or reason is not null)
);
create index on provider_status_history (provider_id, created_at desc);

create table provider_blackouts (                    -- "blocked days" in the provider calendar
  provider_id      uuid references provider_profiles(organization_id) on delete cascade,
  day              date not null,
  reason           text,
  created_by       uuid not null references auth.users(id),
  primary key (provider_id, day)
);
```

### 2.3 Resource management

```sql
create table resource_categories (
  id           smallint primary key,
  code         text not null unique check (code in ('employees','shipping','storage')),
  name_ar      text not null,
  name_en      text not null,
  default_unit pricing_unit not null
);

create table locations (                              -- Oman governorates / wilayats
  id            uuid primary key default gen_random_uuid(),
  governorate   text not null,
  wilayat       text,
  name_ar       text not null,
  name_en       text not null,
  geo           geography(point, 4326),               -- PostGIS, optional
  unique (governorate, wilayat, name_en)
);

create table resources (
  id               uuid primary key default gen_random_uuid(),
  provider_id      uuid not null references provider_profiles(organization_id),
  category_id      smallint not null references resource_categories(id),
  name_ar          text not null check (char_length(name_ar) between 2 and 80),
  name_en          text not null check (char_length(name_en) between 2 and 80),
  description_ar   text check (char_length(description_ar) <= 1000),
  description_en   text check (char_length(description_en) <= 1000),
  location_id      uuid not null references locations(id),
  capacity         integer check (capacity > 0),       -- max units per day (workers, vehicles, storage units)
  status           resource_status not null default 'pending',
  is_active        boolean not null default true,      -- provider pause switch
  status_note      text,
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index on resources (category_id, location_id) where status = 'approved' and is_active;
create index on resources (provider_id);
create index resources_search on resources using gin (to_tsvector('simple', name_ar || ' ' || name_en || ' ' || coalesce(description_ar,'') || ' ' || coalesce(description_en,'')));

create table resource_prices (                        -- pricing models with history
  id               uuid primary key default gen_random_uuid(),
  resource_id      uuid not null references resources(id) on delete cascade,
  model            pricing_model not null default 'per_unit_day',  -- per_unit_day | per_trip | per_hour | fixed
  unit             pricing_unit not null,                          -- worker | shipment | storage_unit | vehicle | hour
  unit_price       numeric(12,3) not null check (unit_price > 0 and unit_price <= 100000),
  currency         char(3) not null default 'OMR',
  min_quantity     integer not null default 1 check (min_quantity >= 1),
  valid_from       timestamptz not null default now(),
  valid_to         timestamptz,
  check (valid_to is null or valid_to > valid_from)
);
-- one open price per resource and model
create unique index on resource_prices (resource_id, model) where valid_to is null;

create table resource_availability (                  -- optional capacity calendar per resource
  resource_id      uuid references resources(id) on delete cascade,
  day              date not null,
  capacity         integer not null check (capacity >= 0),
  primary key (resource_id, day)
);

create table resource_media (
  id               uuid primary key default gen_random_uuid(),
  resource_id      uuid not null references resources(id) on delete cascade,
  storage_path     text not null unique,                -- public-media bucket, moderated
  kind             text not null check (kind in ('image','document')),
  alt_ar           text,
  alt_en           text,
  sort_order       smallint not null default 0,
  moderation       moderation_status not null default 'pending'
);

create table resource_status_history (                -- resource approval status
  id               bigint generated always as identity primary key,
  resource_id      uuid not null references resources(id),
  from_status      resource_status,
  to_status        resource_status not null,
  actor_id         uuid not null references auth.users(id),
  reason           text,
  created_at       timestamptz not null default now()
);
```

**Visibility rule (from `isVisible()`):** customers see a resource only when `resources.status = 'approved' AND resources.is_active AND provider_profiles.status = 'approved' AND provider_profiles.verification = 'approved'`. This is a view, `published_resources`, so the rule lives in one place:

```sql
create view published_resources with (security_invoker = true) as
select r.*, p.unit_price, p.unit, p.currency
from resources r
join provider_profiles pp on pp.organization_id = r.provider_id
join resource_prices p on p.resource_id = r.id and p.valid_to is null
where r.status = 'approved' and r.is_active
  and pp.status = 'approved' and pp.verification = 'approved';
```

### 2.4 Request & order management

The demo's `Order` becomes a **service request** (header) plus **order items** (lines). Today every request has exactly one line. The split lets a future customer request several resources from the same provider in one go without a schema change.

```sql
create sequence service_request_ref_seq start 1043;

create table service_requests (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique default ('MW-' || nextval('service_request_ref_seq')),
  customer_org_id  uuid not null references organizations(id),
  created_by       uuid not null references auth.users(id),
  provider_id      uuid not null references provider_profiles(organization_id),
  status           request_status not null default 'pending_provider',
  start_date       date not null,
  end_date         date not null,
  location_id      uuid references locations(id),
  site_address     text check (char_length(site_address) <= 200),
  customer_notes   text check (char_length(customer_notes) <= 1000),
  -- financial snapshot, frozen at creation (never recomputed from current prices)
  currency         char(3) not null default 'OMR',
  subtotal         numeric(12,3) not null check (subtotal >= 0),
  fee_rate         numeric(5,4) not null check (fee_rate between 0 and 0.3),
  fee_amount       numeric(12,3) generated always as (round(subtotal * fee_rate, 3)) stored,
  provider_net     numeric(12,3) generated always as (subtotal - round(subtotal * fee_rate, 3)) stored,
  paid_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (end_date >= start_date)
);
create index on service_requests (customer_org_id, created_at desc);
create index on service_requests (provider_id, status, start_date);
create index on service_requests (status) where status in ('pending_provider','refund_pending');

create table order_items (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references service_requests(id) on delete cascade,
  resource_id      uuid not null references resources(id),
  quantity         integer not null check (quantity between 1 and 99),
  days             integer not null check (days between 1 and 90),
  unit_price       numeric(12,3) not null check (unit_price > 0),       -- snapshot
  unit             pricing_unit not null,
  line_total       numeric(12,3) generated always as (unit_price * quantity * days) stored
);
create index on order_items (resource_id);

create table order_status_history (
  id               bigint generated always as identity primary key,
  request_id       uuid not null references service_requests(id),
  from_status      request_status,
  to_status        request_status not null,
  action           request_action not null,             -- accept | reject | pay | complete | cancel | refund | decline_refund
  actor_id         uuid references auth.users(id),      -- null = system (e.g. payment webhook)
  actor_role       actor_role not null,                 -- customer | provider | admin | system
  reason           text,
  created_at       timestamptz not null default now()
);
create index on order_status_history (request_id, created_at);

create table provider_responses (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null unique references service_requests(id),
  decision         text not null check (decision in ('accepted','declined')),
  reason           text,
  responded_by     uuid not null references auth.users(id),
  responded_at     timestamptz not null default now()
);

create table scheduled_assignments (                  -- which worker/vehicle/bay serves which day
  id               uuid primary key default gen_random_uuid(),
  order_item_id    uuid not null references order_items(id) on delete cascade,
  day              date not null,
  assignee_label   text not null,                       -- e.g. vehicle plate, crew name (no personal IDs)
  status           assignment_status not null default 'scheduled',
  unique (order_item_id, day, assignee_label)
);

create table cancellations (
  request_id       uuid primary key references service_requests(id),
  requested_by     uuid not null references auth.users(id),
  reason           text,
  refund_required  boolean not null,                    -- true when the request was paid
  created_at       timestamptz not null default now()
);

create table order_notes (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references service_requests(id) on delete cascade,
  author_id        uuid not null references auth.users(id),
  visibility       note_visibility not null,            -- internal (platform only) | parties
  body             text not null check (char_length(body) <= 2000),
  created_at       timestamptz not null default now()
);

-- The state machine as data: mirrors TRANSITIONS in src/lib/domain/rules.ts
create table request_transitions (
  from_status      request_status not null,
  action           request_action not null,
  to_status        request_status not null,
  allowed_role     actor_role not null,
  primary key (from_status, action, allowed_role)
);
insert into request_transitions values
  ('pending_provider','accept','awaiting_payment','provider'),
  ('pending_provider','reject','rejected','provider'),
  ('pending_provider','cancel','cancelled','customer'),
  ('awaiting_payment','pay','in_progress','system'),          -- only the payment webhook may do this
  ('awaiting_payment','cancel','cancelled','customer'),
  ('in_progress','complete','completed','provider'),
  ('in_progress','cancel','refund_pending','customer'),        -- paid → refund flow
  ('refund_pending','refund','refunded','admin'),
  ('refund_pending','decline_refund','in_progress','admin');
```

Note one deliberate change from the demo: **`pay` is performed by `system`**, meaning the payment webhook, not by the customer clicking a button. The demo's "Record payment (demo)" button is exactly what must not exist in production.

### 2.5 Financial operations

```sql
create table payment_intents (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references service_requests(id),
  psp              text not null,                       -- payment service provider code
  psp_intent_id    text unique,
  amount           numeric(12,3) not null check (amount > 0),
  currency         char(3) not null default 'OMR',
  status           payment_intent_status not null default 'created',
  idempotency_key  uuid not null unique,
  expires_at       timestamptz,
  created_at       timestamptz not null default now()
);
-- at most one live intent per request
create unique index on payment_intents (request_id) where status in ('created','requires_action','processing');

create table payment_transactions (                   -- immutable PSP events (webhooks)
  id               uuid primary key default gen_random_uuid(),
  intent_id        uuid not null references payment_intents(id),
  kind             payment_txn_kind not null,           -- authorization | capture | refund | chargeback | void
  psp_event_id     text not null unique,                -- dedupes webhook retries
  amount           numeric(12,3) not null,
  status           text not null,
  raw              jsonb not null,                      -- full signed payload (PCI-safe: no PAN)
  occurred_at      timestamptz not null,
  received_at      timestamptz not null default now()
);

create table invoices (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references service_requests(id),
  number           text not null unique,                -- legal sequential numbering per year
  issued_to_org_id uuid not null references organizations(id),
  subtotal         numeric(12,3) not null,
  vat_rate         numeric(5,4) not null,               -- Oman VAT; confirm treatment with tax advisor
  vat_amount       numeric(12,3) not null,
  total            numeric(12,3) not null,
  status           invoice_status not null default 'issued',
  pdf_path         text,                                -- private bucket
  issued_at        timestamptz not null default now(),
  check (total = subtotal + vat_amount)
);

create table refund_requests (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references service_requests(id),
  dispute_id       uuid references disputes(id),
  amount           numeric(12,3) not null check (amount > 0),
  reason           text,
  status           refund_status not null default 'pending',    -- pending | approved | declined | processed | failed
  decided_by       uuid references auth.users(id),
  decided_at       timestamptz,
  psp_refund_id    text unique
);

create table platform_fees (
  request_id       uuid primary key references service_requests(id),
  basis_amount     numeric(12,3) not null,
  fee_rate         numeric(5,4) not null,
  fee_amount       numeric(12,3) not null,
  recognized_at    timestamptz                         -- when the service completed
);

create table provider_settlements (
  id               uuid primary key default gen_random_uuid(),
  provider_id      uuid not null references provider_profiles(organization_id),
  period_start     date not null,
  period_end       date not null,
  gross            numeric(12,3) not null,
  fees             numeric(12,3) not null,
  adjustments      numeric(12,3) not null default 0,
  net              numeric(12,3) generated always as (gross - fees + adjustments) stored,
  status           settlement_status not null default 'draft',  -- draft | approved | paid | failed
  bank_reference   text,
  approved_by      uuid references auth.users(id),
  paid_at          timestamptz,
  unique (provider_id, period_start, period_end)
);
create table settlement_items (
  settlement_id    uuid references provider_settlements(id) on delete cascade,
  request_id       uuid references service_requests(id),
  amount           numeric(12,3) not null,
  primary key (settlement_id, request_id)
);
-- a request is settled once
create unique index on settlement_items (request_id);

-- Double-entry ledger: the source of truth for reconciliation (§18)
create table ledger_accounts (
  id    text primary key   -- customer_receivable | psp_clearing | provider_payable:<org> | platform_revenue | refunds
);
create table ledger_entries (
  id               bigint generated always as identity primary key,
  journal_id       uuid not null,                       -- groups the balanced lines of one event
  account_id       text not null references ledger_accounts(id),
  request_id       uuid references service_requests(id),
  debit            numeric(12,3) not null default 0 check (debit >= 0),
  credit           numeric(12,3) not null default 0 check (credit >= 0),
  memo             text,
  created_at       timestamptz not null default now(),
  check ((debit = 0) <> (credit = 0))
);
create index on ledger_entries (journal_id);
-- constraint trigger: sum(debit) = sum(credit) per journal_id (deferred to commit)
```

### 2.6 Communications

```sql
create table conversations (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null unique references service_requests(id),
  created_at       timestamptz not null default now()
);
create table conversation_participants (
  conversation_id  uuid references conversations(id) on delete cascade,
  user_id          uuid references auth.users(id) on delete cascade,
  last_read_at     timestamptz,
  primary key (conversation_id, user_id)
);
create table messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references conversations(id),
  sender_id        uuid not null references auth.users(id),
  sender_role      actor_role not null,
  body             text not null check (char_length(body) between 1 and 2000),
  attachment_path  text,
  created_at       timestamptz not null default now(),
  deleted_at       timestamptz                          -- soft delete: body hidden, row kept for disputes
);
create index on messages (conversation_id, created_at);

create table notifications (
  id               uuid primary key default gen_random_uuid(),
  recipient_id     uuid not null references auth.users(id) on delete cascade,
  type             text not null,                       -- same vocabulary as ActivityType in the demo
  entity_type      text not null,
  entity_id        uuid not null,
  payload          jsonb not null default '{}',         -- ids only; text is rendered client-side in ar/en
  read_at          timestamptz,
  created_at       timestamptz not null default now()
);
create index on notifications (recipient_id, created_at desc) where read_at is null;

create table notification_preferences (
  user_id          uuid references auth.users(id) on delete cascade,
  type             text not null,
  channel          notification_channel not null,       -- in_app | email | sms | push
  enabled          boolean not null default true,
  primary key (user_id, type, channel)
);
```

### 2.7 Trust & support

```sql
create table reviews (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null unique references service_requests(id),   -- one review per request
  provider_id      uuid not null references provider_profiles(organization_id),
  author_id        uuid not null references auth.users(id),
  rating           smallint not null check (rating between 1 and 5),
  comment          text check (char_length(comment) <= 1000),
  status           review_status not null default 'published',             -- published | hidden
  created_at       timestamptz not null default now()
);
create index on reviews (provider_id, created_at desc) where status = 'published';
-- provider rating = materialized view refreshed on review insert (never a stored hand-typed number)

create table complaints (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references service_requests(id),
  opened_by        uuid not null references auth.users(id),
  category         text not null,                       -- quality | delay | conduct | damage | other
  description      text not null check (char_length(description) between 5 and 2000),
  status           complaint_status not null default 'open',
  created_at       timestamptz not null default now()
);

create table disputes (                               -- formal, may move money
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references service_requests(id),
  complaint_id     uuid unique references complaints(id),
  type             dispute_type not null,               -- refund | complaint
  reason           text not null,
  status           dispute_status not null default 'pending',
  resolution       text,
  decided_by       uuid references auth.users(id),
  decided_at       timestamptz,
  created_at       timestamptz not null default now(),
  check ((status = 'pending') = (decided_at is null)),
  check (status <> 'declined' or resolution is not null)
);
create unique index on disputes (request_id) where status = 'pending';

create table support_tickets (
  id               uuid primary key default gen_random_uuid(),
  opened_by        uuid not null references auth.users(id),
  organization_id  uuid references organizations(id),
  request_id       uuid references service_requests(id),
  subject          text not null,
  body             text not null,
  priority         ticket_priority not null default 'normal',
  status           ticket_status not null default 'open',
  assigned_to      uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  closed_at        timestamptz
);

create table audit_logs (                             -- append-only (§12)
  id               bigint generated always as identity primary key,
  occurred_at      timestamptz not null default now(),
  actor_id         uuid,                                -- null = system
  actor_role       actor_role not null,
  organization_id  uuid,
  action           text not null,                       -- e.g. request.accepted, provider.suspended
  entity_type      text not null,
  entity_id        text not null,
  before           jsonb,
  after            jsonb,
  reason           text,
  ip               inet,
  user_agent       text,
  correlation_id   uuid
) partition by range (occurred_at);                     -- monthly partitions via pg_partman/pg_cron
create index on audit_logs (entity_type, entity_id, occurred_at desc);
create index on audit_logs (actor_id, occurred_at desc);
```

### Indexing strategy (summary)

| Access pattern | Index |
| --- | --- |
| Browse: category + city, published only | partial `resources (category_id, location_id) where approved and active` |
| Search by text in two languages | GIN `to_tsvector('simple', …)` on names and descriptions (or `pg_trgm` for fuzzy Arabic matching) |
| Customer "my requests" newest first | `service_requests (customer_org_id, created_at desc)` |
| Provider queue and calendar | `service_requests (provider_id, status, start_date)` |
| Admin queues (pending only) | partial indexes on `status = 'pending_provider' / 'refund_pending'`, `verification_requests where status = 'submitted'` |
| Timelines | `order_status_history (request_id, created_at)`, `messages (conversation_id, created_at)` |
| Unread notifications | partial `notifications (recipient_id, created_at desc) where read_at is null` |
| Webhook idempotency | unique `payment_transactions.psp_event_id` |
| Audit lookup | `audit_logs (entity_type, entity_id, occurred_at desc)`, monthly partitions |

Every foreign key column used in joins gets an index. Partial indexes keep hot queues small.

---

## 7. Status enums

```sql
create type org_kind              as enum ('customer','provider','platform');
create type org_status            as enum ('active','suspended','closed');
create type org_member_role       as enum ('owner','manager','member');
create type membership_status     as enum ('invited','active','removed');
create type actor_role            as enum ('customer','provider','admin','system');

create type provider_status       as enum ('pending','approved','rejected','suspended');
create type verification_status   as enum ('not_submitted','submitted','approved','rejected','expired');
create type document_type         as enum ('commercial_registration','national_id','licence','insurance','vehicle_registration');
create type scan_status           as enum ('pending','clean','infected');

create type resource_status       as enum ('pending','approved','rejected','suspended');
create type moderation_status     as enum ('pending','approved','rejected');
create type pricing_model         as enum ('per_unit_day','per_trip','per_hour','fixed');
create type pricing_unit          as enum ('worker','shipment','storage_unit','vehicle','hour');

create type request_status        as enum ('pending_provider','awaiting_payment','in_progress','completed',
                                           'cancelled','rejected','refund_pending','refunded');
create type request_action        as enum ('accept','reject','pay','complete','cancel','refund','decline_refund');
create type assignment_status     as enum ('scheduled','in_service','done','no_show');
create type note_visibility       as enum ('internal','parties');

create type payment_intent_status as enum ('created','requires_action','processing','succeeded','failed','cancelled','expired');
create type payment_txn_kind      as enum ('authorization','capture','refund','chargeback','void');
create type invoice_status        as enum ('issued','void','credited');
create type refund_status         as enum ('pending','approved','declined','processed','failed');
create type settlement_status     as enum ('draft','approved','paid','failed');

create type notification_channel  as enum ('in_app','email','sms','push');
create type review_status         as enum ('published','hidden');
create type complaint_status      as enum ('open','escalated','closed');
create type dispute_type          as enum ('refund','complaint');
create type dispute_status        as enum ('pending','refunded','resolved','declined');
create type ticket_priority       as enum ('low','normal','high','urgent');
create type ticket_status         as enum ('open','pending','resolved','closed');
```

The request lifecycle is the core of the platform:

```mermaid
stateDiagram-v2
    [*] --> pending_provider: customer submits
    pending_provider --> awaiting_payment: provider accepts
    pending_provider --> rejected: provider declines (reason)
    pending_provider --> cancelled: customer cancels
    awaiting_payment --> in_progress: PSP webhook confirms payment
    awaiting_payment --> cancelled: customer cancels / intent expires
    in_progress --> completed: provider completes
    in_progress --> refund_pending: customer cancels a paid request
    refund_pending --> refunded: admin approves + PSP refund succeeds
    refund_pending --> in_progress: admin declines (reason)
    completed --> [*]
    rejected --> [*]
    cancelled --> [*]
    refunded --> [*]
```

---

## 8. Role-based authorization

Two independent axes:

1. **Organization membership** decides what a user can do *for* an organization: `owner`, `manager` or `member`.
2. **Platform role** decides what platform staff can do *across* organizations: `platform_owner`, `admin`, `reviewer`, `finance` or `support`.

| Capability | Customer member | Customer owner/manager | Provider member | Provider owner/manager | Reviewer | Support | Finance | Admin | Platform owner |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Browse published resources | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create a request | ✓ | ✓ | – | – | – | – | – | – | – |
| Cancel own org's request | – | ✓ | – | – | – | – | – | – | – |
| Message on own requests | ✓ | ✓ | ✓ | ✓ | – | read | – | ✓ | ✓ |
| Accept / decline / complete | – | – | ✓ | ✓ | – | – | – | – | – |
| Edit services, prices, calendar | – | – | – | ✓ | – | – | – | – | – |
| Upload verification documents | – | – | – | ✓ | – | – | – | – | – |
| Review providers & resources | – | – | – | – | ✓ | – | – | ✓ | ✓ |
| Decide disputes and refunds | – | – | – | – | – | – | ✓ (refunds) | ✓ | ✓ |
| Approve settlements | – | – | – | – | – | – | ✓ | – | ✓ |
| Change platform settings (fee rate) | – | – | – | – | – | – | – | – | ✓ |
| Read audit log | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ |
| Manage platform roles | – | – | – | – | – | – | – | – | ✓ |

Permissions are stored as codes (`providers.review`, `disputes.decide`, `settlements.approve`, `settings.update`, …) in `role_permissions`. They are checked server-side by `has_permission(code)`, never by hiding buttons alone. The UI hides what the user can't do, **and** the database refuses it.

---

## 9. Row-level security

Enable RLS on every table in the `public` schema. Default deny: no policy means no access. Helper functions are `security definer`, `stable`, and use a fixed `search_path`:

```sql
create function app.my_org_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select organization_id from organization_members
  where user_id = auth.uid() and status = 'active'
$$;

create function app.has_permission(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from platform_role_assignments a
    join role_permissions rp on rp.role_code = a.role_code
    where a.user_id = auth.uid() and a.revoked_at is null and rp.permission_code = p)
$$;

create function app.is_party(req uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from service_requests r
                 where r.id = req and (r.customer_org_id in (select app.my_org_ids())
                                    or r.provider_id     in (select app.my_org_ids())))
$$;
```

Representative policies (one per pattern):

```sql
-- Published catalog: anyone signed in reads; only the owning provider writes; status changes via RPC only
alter table resources enable row level security;
create policy resources_read on resources for select using (
  (status = 'approved' and is_active and exists (select 1 from provider_profiles p where p.organization_id = provider_id and p.status='approved' and p.verification='approved'))
  or provider_id in (select app.my_org_ids())
  or app.has_permission('resources.review'));
create policy resources_provider_write on resources for update using (provider_id in (select app.my_org_ids()))
  with check (provider_id in (select app.my_org_ids()));
-- column privileges: providers cannot set status/published_at directly
revoke update (status, status_note, published_at) on resources from authenticated;

-- Requests: the two parties and authorized staff
alter table service_requests enable row level security;
create policy requests_read on service_requests for select using (app.is_party(id) or app.has_permission('requests.read_all'));
create policy requests_insert on service_requests for insert with check (customer_org_id in (select app.my_org_ids()) and created_by = auth.uid());
-- no UPDATE policy: every status change goes through transition_request() (security definer)

-- History, messages, reviews: readable by parties, insert-only through RPC
alter table order_status_history enable row level security;
create policy history_read on order_status_history for select using (app.is_party(request_id) or app.has_permission('requests.read_all'));

alter table messages enable row level security;
create policy messages_read on messages for select using (
  exists (select 1 from conversation_participants cp where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid())
  or app.has_permission('messages.read_all'));
create policy messages_send on messages for insert with check (
  sender_id = auth.uid() and exists (select 1 from conversation_participants cp where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()));

-- Verification documents: provider owners/managers and reviewers only — never other customers
alter table verification_documents enable row level security;
create policy docs_read on verification_documents for select using (
  exists (select 1 from verification_requests v join organization_members m on m.organization_id = v.provider_id
          where v.id = request_id and m.user_id = auth.uid() and m.role in ('owner','manager') and m.status='active')
  or app.has_permission('providers.review'));

-- Financial tables: parties read their own rows; writes only from service role (webhooks, settlement jobs)
alter table payment_transactions enable row level security;
create policy payments_read on payment_transactions for select using (
  exists (select 1 from payment_intents i where i.id = intent_id and app.is_party(i.request_id)) or app.has_permission('finance.read'));

-- Notifications: strictly per recipient
alter table notifications enable row level security;
create policy notif_own on notifications for all using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

-- Audit log: no insert/update/delete policies for any client role; readable by permitted staff
alter table audit_logs enable row level security;
create policy audit_read on audit_logs for select using (app.has_permission('audit.read'));
```

**Rules of thumb.** The `service_role` key lives only in Edge Functions and is never shipped to the browser. Every `security definer` function re-checks `auth.uid()` and the permission it needs. pgTAP tests assert that a customer of organization A cannot read organization B's requests, messages or documents.

---

## 10. Sensitive data classification

| Class | Examples | Handling |
| --- | --- | --- |
| **Restricted** | National ID numbers, commercial registration documents, bank account / IBAN for settlements, PSP tokens | Private storage bucket or column encryption (`pgsodium`/Vault); access limited to owner org + reviewers/finance; every read audited; never in logs, analytics or notifications |
| **Confidential** | Phone numbers, emails, personal names, site addresses, messages, complaints, invoices, prices agreed on a request | RLS to parties + permitted staff; masked in admin lists (e.g. `+968 9•••• 123`) until opened; excluded from exports unless required |
| **Internal** | Order statuses, provider performance, fee rates, audit metadata | Staff and owning org; aggregated in reports |
| **Public** | Published resource names, descriptions, city, unit price, provider display name, aggregate rating | Readable by signed-in users (optionally anonymous for SEO) |

Card data never touches MAWRID systems. Use hosted payment pages or the PSP's tokenization so the platform stays out of PCI DSS cardholder-data scope (SAQ A).

---

## 11. File storage strategy

| Bucket | Visibility | Content | Rules |
| --- | --- | --- | --- |
| `verification-docs` | **private** | CR, ID, licences, insurance | Path `provider/{org_id}/{request_id}/{uuid}.{ext}`; signed upload URL issued by an Edge Function after checking membership; read via 5-minute signed URLs for owner/manager and reviewers only |
| `invoices` | **private** | Generated invoice PDFs | Written only by the invoicing function; parties read via signed URLs |
| `message-attachments` | **private** | Files shared in a request thread | Readable by conversation participants |
| `resource-media` | **public after moderation** | Service photos | Uploaded to a `pending/` prefix; copied to the public prefix when moderation approves |

Every upload follows this process:

- **Allow-list MIME and extension.** Accept PDF, PNG and JPEG only.
- **Limit size.** Cap uploads at 10 MB (matches the demo's UI limit).
- **Hash and store.** Compute `sha256` and store it in `verification_documents`.
- **Virus scan.** Scan asynchronously (`scan_status`). Infected files are quarantined and the provider is notified.
- **Strip image metadata.** Remove EXIF from images.
- **Never store public URLs.** Keep only object keys. Retention is in §19.

---

## 12. Audit logging strategy

- **What.** Every state change that matters to money, trust or access is logged:
  - request transitions
  - provider and resource decisions
  - document views
  - dispute and refund decisions
  - settlement approvals
  - fee changes
  - role grants and revocations
  - sign-ins and failed privileged attempts

  The demo's `ActivityType` list is the starting vocabulary.
- **How.** Logging happens inside the same transaction as the change. RPCs call `app.audit(action, entity, before, after, reason)`. Table triggers act as a safety net for direct writes by the service role. A `correlation_id` from the request header ties together the app log, the DB audit and PSP events.
- **Immutability.** `audit_logs` has no update or delete grants for any role, including the service role. Revoke the grants and add a `before update or delete` trigger that raises. Partition the table monthly. Optionally ship partitions daily to WORM storage (object lock).
- **Reasons.** Rejecting, suspending, declining a refund or changing the fee requires `reason`, enforced by `check` constraints and RPC validation (the demo already requires these in the UI).
- **Reading.** Restrict access with `audit.read`. Reads of Restricted data such as documents and bank details are themselves audited.

---

## 13. Server-side validation requirements

The browser validates for convenience; **the server is the authority.** The checks below exist today in `validateDraft()` and `commands.ts`. They must be re-implemented in RPC functions or Edge Functions, plus table constraints:

- **Create a request**
  - The resource is visible: approved, active, and its provider is approved and verified.
  - `quantity` is 1–99, `days` is 1–90, `start_date` ≥ today in Asia/Muscat, location ≤ 200 characters, notes ≤ 1,000 characters.
  - No overlap with `provider_blackouts`, and within `resource_availability.capacity` when that is used.
  - `unit_price` and `fee_rate` are **read on the server** at creation. The client never sends prices.
- **Transitions**
  - Look up `(from_status, action, role)` in `request_transitions` under `select … for update` (row lock) to prevent double-accept races.
  - The provider must belong to `provider_id`, and the customer to `customer_org_id`.
  - A paid request can't be cancelled directly; cancelling it creates a refund flow.
- **Payment**
  - `in_progress` happens only from a **verified PSP webhook** (signature checked, `psp_event_id` deduplicated, amount and currency equal to `subtotal`).
- **Reviews**
  - Only on `completed`, once per request (unique constraint), and only by a customer org member.
- **Provider and resource review**
  - Approval requires a submitted, clean document (`scan_status = 'clean'`).
  - A resource can't be approved before its provider.
  - Rejecting or suspending requires a reason.
- **Settings**
  - `fee_rate` must be between 0 and 0.30, and changing it requires `settings.update`. It affects new requests only, because existing ones keep their snapshot.
- **Rate limits**
  - Message sending, OTP requests and request creation are rate-limited per user and per IP (Edge Function or `pg_net` + a counter table).
- **Text inputs**
  - Trim, apply Unicode normalization (NFC), cap lengths, and render as text.
  - Never render user content as HTML; the current UI already treats all of it as plain text.

---

## 14. API endpoint planning

Every function in the demo `api` object maps to one endpoint. Reads use PostgREST (`supabase-js` `.from(...)`) under RLS. Writes that change state use RPC (`supabase.rpc`) or Edge Functions when a third party is involved.

| Demo `api.*` | Endpoint | Kind | Auth |
| --- | --- | --- | --- |
| `signIn` | `POST /auth/v1/otp` + verify | Supabase Auth | public |
| `registerProvider` | `rpc/register_provider(org, category, phone)` | RPC | signed in |
| `updateProfile` | `PATCH /rest/v1/profiles?user_id=eq.{me}` | REST | self |
| `createOrder` | `rpc/create_request(resource_id, qty, days, start_date, location, notes)` → `{ reference }` | RPC | customer member |
| `accept` / `reject` / `complete` | `rpc/transition_request(id, action, reason)` | RPC | provider member |
| `pay` | `POST /functions/v1/payments/intent` → PSP hosted page; `POST /functions/v1/payments/webhook` | Edge | customer / PSP signature |
| `cancel` | `rpc/cancel_request(id, reason)` (creates refund + dispute when paid) | RPC | customer owner/manager |
| `rate` | `rpc/submit_review(request_id, rating, comment)` | RPC | customer member |
| `complain` | `rpc/open_complaint(request_id, category, description)` | RPC | party |
| `sendMessage` | `POST /rest/v1/messages` (RLS) + Realtime channel `request:{id}` | REST + Realtime | participant |
| `submitDocument` | `POST /functions/v1/documents/upload-url` → signed upload → `rpc/submit_verification(request)` | Edge + RPC | provider owner/manager |
| `saveResource` | `rpc/save_resource(payload)` (sets status `pending`, writes price row) | RPC | provider owner/manager |
| `setResourceActive` | `PATCH /rest/v1/resources?id=eq.{id}` (`is_active` only) | REST | provider owner/manager |
| `toggleBlocked` | `POST/DELETE /rest/v1/provider_blackouts` | REST | provider owner/manager |
| `reviewProvider` | `rpc/review_provider(id, decision, reason)` | RPC | `providers.review` |
| `reviewResource` | `rpc/review_resource(id, decision, reason)` | RPC | `resources.review` |
| `settleDispute` | `rpc/decide_dispute(id, decision, note)` → triggers PSP refund Edge Function | RPC + Edge | `disputes.decide` |
| `updateSettings` | `rpc/update_platform_settings(fee_rate)` | RPC | `settings.update` |
| `exportJSON` / CSV exports | `GET /functions/v1/exports/{kind}?from=&to=` (streams CSV, audited) | Edge | `reports.export` |
| `markSeen` | `PATCH /rest/v1/notifications?recipient_id=eq.{me}&read_at=is.null` | REST | self |

All write endpoints:

- accept an `Idempotency-Key` header
- return the same `{ ok, error, field }` shape that `Result` uses today, so `useCommand` keeps working unchanged
- emit an audit entry and the relevant notifications in the same transaction

---

## 15. Migration strategy from demo state

The demo's data is **fictional**. None of it is migrated into production. What migrates is the *shape*, and the export proves the mapping works:

1. **Adapter swap (code).** `src/context/StoreContext.tsx` already isolates persistence behind the `api` object, which returns `Promise<Result>`. Add a `supabaseAdapter` that implements the same functions with `supabase-js`, chosen by an environment flag (`NEXT_PUBLIC_DATA_MODE=demo|live`). Screens don't change. `useStore()` becomes a small query cache (for example TanStack Query, or the current `useSyncExternalStore` fed by Realtime).
2. **Schema dry-run.** Load the JSON export (Account → "Download JSON", or Admin → Settings) into a **staging** database with `scripts/import-demo.ts` (to be written). The mapping:
   - `providers[]` → `organizations` (kind `provider`) + `provider_profiles` + a synthetic owner user
   - `resources[]` → `resources` + `resource_prices` (`price` → `unit_price`, `unitEn` → `unit`)
   - `orders[]` → `service_requests` + one `order_items` row (`unitPrice`, `feeRate` copied as the snapshot) + `order_status_history` from `history[]`
   - `messages{}` → `conversations` + `messages`, `disputes[]` → `disputes`, `events[]` → `audit_logs`
   - Demo string IDs (`p1`, `r3`, `MW-1043`) are kept in an `import_id_map` table for traceability. `MW-` references are preserved.

   This validates every constraint against realistic data before real users arrive.
3. **Seed production with reference data only.** That means resource categories, Oman locations, platform roles, permissions and the transition table. Real providers onboard through the real verification flow.
4. **Cut-over.** Run beta with `live` mode for invited providers and customers while the public demo stays on `demo`. Turn off the "workspace switch", the "Record payment (demo)" button and the demo admin entry in `live` mode. They are gated by the same flag.
5. **Rollback.** The flag flips back to `demo` instantly. Live data stays intact in the database.

---

## 16. Recommended Supabase/PostgreSQL architecture

```
Next.js (Vercel)  ──supabase-js (anon key, user JWT)──▶  PostgREST + RLS      (reads, simple writes)
        │                                              ├─▶ RPC (security definer) (state transitions)
        │                                              └─▶ Realtime            (messages, notifications)
        └──server actions / route handlers──▶ Edge Functions (service role)
                                                ├─ payments: intents + signed webhooks (PSP)
                                                ├─ documents: signed upload URLs, scan callback
                                                ├─ notifications: email/SMS/push fan-out
                                                └─ exports, settlements (scheduled)
pg_cron: expire unpaid intents, nightly settlement drafts, refresh rating MV, partition maintenance
Storage: private buckets (docs, invoices, attachments) + moderated public media
```

- **Auth.** Use phone OTP, the primary channel in Oman, plus email OTP. Add MFA (TOTP) for every platform-staff account, enforced in RLS via `auth.jwt() ->> 'aal' = 'aal2'` for staff permissions.
- **Region and residency.** Choose the closest region that satisfies the data-residency position agreed with counsel (§19). Keep staging and production in separate projects. The demo stays on its own deployment with no database.
- **Environments.** Use `local` (Supabase CLI), `staging` and `production`. Migrations are SQL files in `supabase/migrations`, applied by CI. Never click-ops schema changes.
- **Testing.** Use pgTAP for RLS and transitions. The existing `tests/domain.test.ts` cases are ported one-to-one as database tests, so the state machine has a single specification.
- **Observability.** Use `pg_stat_statements`, slow-query alerts, Edge Function logs carrying `correlation_id`, and an uptime check on the webhook endpoint.

---

## 17. Backup and recovery

| Item | Target |
| --- | --- |
| Point-in-time recovery | Enabled on production (Supabase PITR add-on) — retain ≥ 14 days |
| RPO (data loss tolerance) | ≤ 5 minutes |
| RTO (time to restore) | ≤ 4 hours for full restore; ≤ 1 hour for single-table recovery into staging then copy-back |
| Logical backups | Nightly `pg_dump` of the schema + critical tables (financial, audit) to an encrypted bucket in a second region, retained per §19 |
| Storage objects | Versioning on private buckets; nightly sync of `verification-docs` and `invoices` to a second region |
| Restore drills | Quarterly: restore to staging, run pgTAP + a reconciliation check, record the timing |
| Secrets | PSP keys and service-role key in a secrets manager; rotation runbook; never in the repo |

Financial truth is the ledger plus PSP records. After any restore, re-run the reconciliation job (§18) for the affected window before re-opening payments.

---

## 18. Payment reconciliation

1. **Intent.** `create_payment_intent(request)` checks `status = 'awaiting_payment'`, freezes `amount = subtotal`, stores an `idempotency_key`, and redirects to the PSP's hosted page.
2. **Webhook.** The signature is verified, and `psp_event_id` is unique, so a retry is a no-op. The amount and currency must match the intent. Then, in one transaction:
   - insert into `payment_transactions`
   - set the intent to `succeeded`
   - call `transition_request(…, 'pay', role => 'system')`
   - post the ledger journal: debit `psp_clearing`, credit `customer_receivable`; then debit `customer_receivable`, credit `provider_payable:<org>` (net) and `platform_revenue` (fee)
   - write `audit_logs`
3. **Refund.** An approved dispute calls the PSP refund API with its own idempotency key. On the refund webhook, post the reversing journal and set the request to `refunded`. A request in `refund_pending` is excluded from settlement.
4. **Settlement.** A nightly job drafts `provider_settlements` from `completed` requests that are not yet in `settlement_items`. Finance approves (four-eyes: approver ≠ preparer), a bank transfer is made, and `paid_at` plus the bank reference are recorded.
5. **Daily reconciliation job** (pg_cron + Edge Function):
   - **PSP settlement report ↔ `payment_transactions`.** Match on PSP ids and amounts. Flag missing, duplicate or mismatched rows.
   - **`payment_transactions` ↔ ledger.** Every succeeded capture or refund has exactly one balanced journal.
   - **Ledger ↔ requests.** The sum of `provider_payable` equals the unpaid settlement total, and `platform_revenue` equals the sum of fees on completed requests.
   - **Bank statement ↔ `provider_settlements`.** Paid settlements match outgoing transfers.

   Mismatches open a `support_tickets` row assigned to finance. Nothing auto-corrects money.
6. **Reports.** The finance dashboard reads ledger balances, never recomputed prices. This is the production version of the demo's Payments and Settlements pages.

---

## 19. Privacy and data retention

- **Law.** Oman's Personal Data Protection Law (Royal Decree 6/2022) and its executive regulations apply to personal data of people in Oman. Requirements to confirm with legal counsel before launch:
  - lawful basis and consent wording (Arabic first)
  - processing records
  - breach notification duties
  - rules on cross-border transfer, which affect the hosting region
  - appointing a responsible officer where required
- **Minimization.** Collect only what each flow needs. The demo asks for no ID numbers on the customer side, and production should keep it that way. Provider IDs and CRs are collected only for verification.
- **Data subject requests.** An export endpoint lets a user download their own data (profile, requests, messages, reviews) as JSON. Deletion requests anonymize personal fields (`profiles.full_name` → "Deleted user", phone/email cleared) while keeping financial and audit rows that the law requires.
- **Retention schedule (proposed — confirm with counsel and the accountant):**

| Data | Retention |
| --- | --- |
| Invoices, payment transactions, ledger, settlements | As required by Omani tax/commercial record-keeping rules (commonly up to 10 years) |
| Audit logs | 5 years, then archived/deleted |
| Verification documents | Life of provider account + 1 year; expired documents replaced and old copies deleted after 90 days |
| Messages & order notes | 2 years after request closure (longer if under dispute) |
| Notifications | 90 days |
| Rejected provider applications | 1 year |
| Marketing/analytics events | 13 months, pseudonymized |

- **Mechanics.** pg_cron jobs enforce retention and are themselves audited. Backups age out on the same schedule.

---

## 20. Implementation roadmap

| Phase | Scope | Exit criteria |
| --- | --- | --- |
| **0 — Decisions (1–2 weeks)** | Choose PSP; legal review (PDPL, terms, provider agreement, VAT treatment); hosting region; Arabic SMS provider | Signed decisions recorded in `docs/` |
| **1 — Foundation (2–3 weeks)** | Supabase projects; migrations for §2.1–2.3 + enums + reference data; Auth (phone/email OTP); RLS + pgTAP for orgs/resources; `supabaseAdapter` for reads behind `NEXT_PUBLIC_DATA_MODE` | Browse + resource details served live in staging; RLS tests green |
| **2 — Request lifecycle (2–3 weeks)** | `service_requests`, items, history, `transition_request`, provider responses, blackouts, messages via Realtime, notifications (in-app) | Full demo flow minus payment works in staging with two real orgs; domain tests ported to pgTAP |
| **3 — Verification & admin (2 weeks)** | Documents bucket + signed uploads + scanning; provider/resource review RPCs; disputes; audit log; staff MFA | Reviewer can onboard a provider end-to-end; audit entries for every decision |
| **4 — Payments (3–4 weeks)** | Payment intents, webhooks, ledger, refunds, invoices, settlements, daily reconciliation | Sandbox reconciliation clean for 2 weeks of synthetic traffic; finance sign-off |
| **5 — Hardening & beta (2–3 weeks)** | Rate limits, observability, backups + restore drill, privacy export/delete, load test of browse + webhook | Restore drill within RTO; security review; invited beta in `live` mode while the public demo stays on `demo` |

**Not in scope until after beta:** multi-resource carts, dynamic pricing, GPS/TMS tracking integrations, worker-level timesheets, provider payouts to multiple bank accounts, and public API for partners.
