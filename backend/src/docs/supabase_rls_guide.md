# Supabase Row Level Security (RLS) Guide

## 1. What is RLS and Why is it Important?

**Row Level Security (RLS)** is a PostgreSQL feature that allows you to restrict which rows in a database table a user can read, insert, update, or delete based on their authorization context. 

When you use Supabase, your database is typically exposed directly to the frontend via an API (PostgREST). Without RLS, anyone with your public `anon` key could potentially query or modify **any** data in your tables. 

**Why it is critical:**
* **Security at the Lowest Level**: Instead of relying on backend server logic to filter data securely, security is enforced natively by the database engine. Even if an attacker finds an endpoint, the database itself will reject unauthorized queries.
* **Granular Control**: You can write policies that say "Users can only read rows where the `user_id` matches their own authentication ID," or "Only admins can delete rows."
* **Simpler Application Logic**: By handling authorization at the database level, your application code doesn't need complex `if/else` checks to determine what data a user is allowed to see.

---

## 2. Core Concepts

Before writing policies, you need to understand three core concepts:

1. **Enabling RLS**: By default, tables do not have RLS enabled. If a table does not have RLS enabled, it is considered **public** and fully accessible to anyone with an API key. You must explicitly turn it on.
2. **Policies**: Policies are SQL rules attached to tables. They act like a `WHERE` clause added automatically to every query. If a policy evaluates to `true`, the action is allowed. If `false`, it is blocked.
3. **`auth.uid()`**: Supabase injects the authenticated user's ID into the database session context. You can use the special Supabase SQL function `auth.uid()` to compare the row data against the currently logged-in user.

---

## 3. How to Implement RLS (A Step-by-Step Workflow)

When starting a new project, follow this standard workflow to secure your tables.

### Step 1: Enable RLS on your Tables
For every table that contains sensitive or user-specific data, you must enable RLS.
```sql
-- Enable RLS on a table named 'documents'
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
```
*(Once enabled, ALL access to the table via the API is blocked by default until you add a policy granting access).*

### Step 2: Determine Your Access Patterns
Ask yourself these questions for each table:
* Who should be able to **READ** this data? (Everyone? Only the creator? Admins?)
* Who should be able to **INSERT** this data? (Any logged-in user?)
* Who should be able to **UPDATE** or **DELETE** this data?

### Step 3: Write the Policies

Here are the most common policy templates you will use across projects:

#### A. Read-Only Access for Everyone
Useful for public data like blog posts or product catalogs.
```sql
CREATE POLICY "Allow public read access"
ON documents
FOR SELECT
TO public
USING (true);
```

#### B. Authenticated Users Can Insert Data
Only users who are logged in can create new rows.
```sql
CREATE POLICY "Allow authenticated inserts"
ON documents
FOR INSERT
TO authenticated
WITH CHECK (true);
```

#### C. Users Can Only Read/Update/Delete Their Own Data
This is the most common pattern for user-generated content. It assumes your table has a `user_id` column that references the Supabase `auth.users` table.

```sql
-- SELECT (Read)
CREATE POLICY "Users can view their own documents"
ON documents
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- UPDATE
CREATE POLICY "Users can update their own documents"
ON documents
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- DELETE
CREATE POLICY "Users can delete their own documents"
ON documents
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
```

---

## 4. How to Manage RLS Policies in Your Stack (Drizzle ORM)

Since you are using **Drizzle ORM**, Drizzle's schema definitions (`drizzle-kit generate`) do not automatically create Supabase RLS policies. To manage RLS while using an ORM, you have two options:

### Option A: Custom SQL Migrations (Recommended for Version Control)
1. Generate your normal table migrations using `drizzle-kit generate`.
2. Create an empty custom SQL migration file using Drizzle.
3. Write raw SQL `CREATE POLICY` and `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` statements inside that file.
4. Run `drizzle-kit migrate` or `drizzle-kit push`. The policies will be applied alongside your table schemas and tracked in Git.

### Option B: The Supabase Dashboard
1. Push your tables using `drizzle-kit push`.
2. Open your Supabase Dashboard, go to **Authentication > Policies**.
3. Use the visual editor to click "Enable RLS" on your tables and use their built-in templates to create policies.
*(Note: This is faster but means your security rules are not stored in your codebase).*

---

## 5. Best Practices Checklist

- [ ] **Default to Deny**: If you are unsure, do not write a policy. Supabase defaults to blocking access when RLS is enabled.
- [ ] **Use the `authenticated` Role**: When writing policies for logged-in users, always specify `TO authenticated`. This prevents anonymous users from evaluating the policy.
- [ ] **Beware of `USING` vs `WITH CHECK`**: 
    - `USING` filters rows that already exist (used for `SELECT`, `UPDATE`, `DELETE`).
    - `WITH CHECK` validates data being written (used for `INSERT`, `UPDATE`).
- [ ] **Service Role Bypass**: Your backend Node.js server (using the `SUPABASE_SERVICE_ROLE_KEY` from your `.env`) automatically bypasses RLS. You should **only** use the service role key for admin scripts, backend webhooks, or cron jobs. Never expose it to the frontend.

---

## 6. Applied Policies for this Project

We have generated the RLS policies specifically for this project's schema. You can view the full SQL script in `backend/src/migrations/0001_rls_policies.sql`.

Here is a summary of the policies that were created:

### 1. Enabled RLS Globally
RLS was explicitly enabled on all 12 tables in the schema (`tracks`, `university`, `weeks`, `users`, `badges`, `capstones`, `debt_log`, `proof_of_work`, `sessions`, `timetable`, `practicals`, `timetable_blocks`).

### 2. Public / Reference Tables
The `tracks`, `university`, and `weeks` tables are configured as read-only for all users:
```sql
CREATE POLICY "Allow public read access on tracks" ON "tracks" FOR SELECT USING (true);
```

### 3. User-Scoped Tables
The following tables are scoped to the user, meaning a user can only query or modify rows where the `user_id` matches their authenticated ID (`auth.uid()`):
- `users` (Matches `id = auth.uid()`)
- `badges`, `capstones`, `debt_log`, `proof_of_work`, `sessions`, `timetable` (Matches `user_id = auth.uid()`)

### 4. Deeply Nested Tables
Some tables belong to a parent record and do not have a direct `user_id`. We used subqueries to verify ownership. For example, for `practicals`:
```sql
CREATE POLICY "Users can manage own practicals" ON "practicals" FOR ALL 
USING (session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid()));
```
