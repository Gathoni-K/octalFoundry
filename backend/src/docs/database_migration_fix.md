# Database Migration Fix Report

## Overview
This document details the troubleshooting and resolution of the database migration issue where `drizzle-kit push` would silently hang or fail when attempting to migrate tables to Supabase.

## The Problem
When running the migration command (`npm run db:push`), the terminal output would show the initial configuration steps and then hang indefinitely at:
```text
Using 'pg' driver for database querying
```
No further output or clear error messages were displayed, and the tables were not created in Supabase.

## Root Causes
Upon investigating the database connection parameters in the `.env` file, two critical issues were identified:

1. **Incorrect Project Reference**:
   The database connection strings (`DATABASE_URL` and `DIRECT_URL`) were using an incorrect project reference (`zgyyevgwobynheygcksq`). However, the `SUPABASE_URL` environment variable clearly indicated that the actual project reference was `izuumgareidinlyjhhcz`. Because the connection string was pointing to a non-existent or inaccessible tenant on the Supabase pooler, the connection could not be established.

2. **Strict SSL Certificate Validation**:
   The `DIRECT_URL` originally used `sslmode=verify-full`. Supabase's connection pooler uses certificates that can cause strict validation to fail in the Node.js `pg` driver with a `SELF_SIGNED_CERT_IN_CHAIN` error. Due to how Drizzle handles internal connection errors during schema introspection, this error was swallowed, causing the CLI to silently hang instead of exiting with a helpful message.

## The Fix
To resolve these issues, the following changes were made to the `.env` file:

1. **Updated Project Reference**:
   Modified `DATABASE_URL` and `DIRECT_URL` to use the correct project reference (`izuumgareidinlyjhhcz`) so the driver connects to the correct Supabase instance.

2. **Adjusted SSL Mode for Compatibility**:
   Changed the SSL query parameters in the `DIRECT_URL` to `?uselibpqcompat=true&sslmode=require`. 
   - `sslmode=require` ensures that the connection is encrypted.
   - `uselibpqcompat=true` instructs the Node `pg` driver to use standard libpq compatibility semantics, preventing it from strictly rejecting the certificate chain while still maintaining an encrypted connection.

### Before
```env
DATABASE_URL=postgresql://postgres.zgyyevgwobynheygcksq:***@aws-0-eu-west-1.pooler.supabase.com:6543/postgres
DIRECT_URL=postgresql://postgres.zgyyevgwobynheygcksq:***@aws-0-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=verify-full
```

### After
```env
DATABASE_URL=postgresql://postgres.izuumgareidinlyjhhcz:***@aws-0-eu-west-1.pooler.supabase.com:6543/postgres
DIRECT_URL=postgresql://postgres.izuumgareidinlyjhhcz:***@aws-0-eu-west-1.pooler.supabase.com:5432/postgres?uselibpqcompat=true&sslmode=require
```

## Verification
After applying the fixes to the `.env` file, running `npm run db:push` successfully authenticated the user, executed the schema introspection, and pushed the new tables to the Supabase database.



**The following trigger functions were run:**

      -- ============================================================
   -- Migration: auth sync triggers + updated_at trigger + profiles view
   -- ============================================================

   -- 1. Auto-create a public.users row whenever a new auth.users row is created
   create or replace function public.handle_new_user()
   returns trigger
   language plpgsql
   security definer
   set search_path = public
   as $$
   begin
   insert into public.users (id, email, display_name, university_id)
   values (
      new.id,
      new.email,
      coalesce(new.raw_user_meta_data ->> 'display_name', null),
      (new.raw_user_meta_data ->> 'university_id')::uuid
   );
   return new;
   end;
   $$;

   create trigger on_auth_user_created
   after insert on auth.users
   for each row
   execute function public.handle_new_user();


   -- 2. Auto-update updated_at on every row update
   create or replace function public.set_updated_at()
   returns trigger
   language plpgsql
   as $$
   begin
   new.updated_at = now();
   return new;
   end;
   $$;

   create trigger on_users_updated
   before update on public.users
   for each row
   execute function public.set_updated_at();


   -- 3. Public-safe view exposing only non-sensitive profile fields
   create view public.profiles
   with (security_invoker = true)
   as
   select
   id,
   display_name,
   created_at
   from public.users;