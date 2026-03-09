# Running Supabase Migrations (FastBite POS)

This project uses **Supabase** for the database. Your new project:

- **URL:** `https://epljdlfpbzrsenhvxrxt.supabase.co`
- **Project ref:** `epljdlfpbzrsenhvxrxt`

## 1. Fix your `.env` API key (important)

Your `VITE_SUPABASE_PUBLISHABLE_KEY` should be the **anon public** key from Supabase (a long JWT starting with `eyJ...`).

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project **epljdlfpbzrsenhvxrxt**.
2. Go to **Project Settings** (gear) → **API**.
3. Under **Project API keys**, copy **anon** / **public**.
4. In `.env`, set:
   ```env
   VITE_SUPABASE_PUBLISHABLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...."
   ```
   (Use the full key you copied.)

## 2. Supabase CLI (no global install needed)

The Supabase CLI does **not** support `npm install -g supabase`. Use **npx** from your project folder:

```bash
npx supabase --version
```

Use `npx supabase <command>` for all steps below (login, link, db push).

## 3. Log in to Supabase

```bash
npx supabase login
```

This opens the browser to get an access token. Complete the login.

## 4. Link this repo to your remote project

From the project root:

```bash
cd D:\fast-lane-pos
npx supabase link --project-ref epljdlfpbzrsenhvxrxt
```

When prompted, enter your **database password** (from Dashboard → **Project Settings** → **Database** → “Database password”).  
If you don’t have it, use **Reset database password** there (and save the new one).

## 5. Push migrations to the new database

```bash
npx supabase db push
```

This applies all 19 migrations in `supabase/migrations/` to `https://epljdlfpbzrsenhvxrxt.supabase.co` in order.

Optional: see what would be applied without changing the DB:

```bash
npx supabase db push --dry-run
```

## 6. Check migration status

```bash
npx supabase migration list
```

Shows which migrations are applied on the linked remote project.

## 7. Run the app

```bash
npm install
npm run dev
```

The app will use the new Supabase URL and key from `.env`.

---

## Summary

| Step | Command |
|------|--------|
| Login | `npx supabase login` |
| Link project | `npx supabase link --project-ref epljdlfpbzrsenhvxrxt` |
| Run migrations | `npx supabase db push` |
| Run app | `npm run dev` |

**Config updated:** `supabase/config.toml` already has `project_id = "epljdlfpbzrsenhvxrxt"`.
