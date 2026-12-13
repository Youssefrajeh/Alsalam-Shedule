# Alsalam Supermarket shift schedule

A weekly shift schedule for the South and North stores, saved in Supabase.

- **Staff** open the link and see the schedule, read-only, with no sign-in needed.
- **Managers** sign in to add, edit, copy and clear shifts, import text, and manage staff and stores.
- Changes show up live on every open screen.
- "Copy as text" gives the week in the usual group-chat format.

## Files

- `index.html`: the whole app (static, no build step)
- `config.js`: the Supabase URL and publishable key
- `supabase/schema.sql`: tables, security rules and the two stores
- `supabase/seed.sql`: the week of Dec 14, 2026

## Setup

1. Create a Supabase project and run `supabase/schema.sql`, then `supabase/seed.sql`, in the SQL editor.
2. Put the project URL and publishable key in `config.js`.
3. Each manager creates an account with "Create account" in the app and confirms their email.
4. Make them a manager in the SQL editor:
   ```sql
   insert into public.editors (email) values ('manager@example.com');
   ```
5. Deploy the folder as a static site (Vercel: New Project → import the folder or repo, framework "Other", no build command).

## Who can do what

| | View | Edit |
|---|---|---|
| Anyone with the link | Yes | No |
| Signed in, not in `editors` | Yes | No |
| Email listed in `editors` | Yes | Yes |
