# Deploy FastBite POS to Vercel (with Supabase)

Your app is already configured for Vercel. Follow these steps to go live.

---

## 1. Push your code to GitHub

If you haven’t already:

```bash
git add .
git commit -m "Ready for Vercel deploy with Supabase"
git push origin main
```

(Use your real branch name if it’s not `main`.)

---

## 2. Import the project on Vercel

1. Go to **[vercel.com](https://vercel.com)** and sign in (GitHub is easiest).
2. Click **“Add New…”** → **“Project”**.
3. **Import** the `fast-lane-pos` (or your repo) from GitHub.
4. Leave **Framework Preset** as **Vite** (auto-detected).
5. **Root Directory**: leave as `.` (project root).
6. **Build Command**: `npm run build` (default).
7. **Output Directory**: `dist` (Vite default).
8. Do **not** click Deploy yet — add env vars first.

---

## 3. Add Supabase environment variables

Before the first deploy, add your Supabase keys so the app can talk to your DB.

1. In the import screen, open **“Environment Variables”**.
2. Add these **three** variables (use your real values from `.env`):

| Name | Value | Environment |
|------|--------|-------------|
| `VITE_SUPABASE_URL` | `https://epljdlfpbzrsenhvxrxt.supabase.co` | Production, Preview, Development |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Your **anon public** key (starts with `eyJ...`) | Production, Preview, Development |
| `VITE_SUPABASE_PROJECT_ID` | `epljdlfpbzrsenhvxrxt` | Production, Preview, Development |

3. Get the anon key from: **Supabase Dashboard** → your project → **Project Settings** → **API** → **Project API keys** → **anon public**.
4. Enable the variable for **Production** (and optionally Preview/Development) for each one.

---

## 4. Deploy

1. Click **“Deploy”**.
2. Wait for the build (about 2–3 minutes).
3. Your app will be live at `https://your-project.vercel.app`.

---

## 5. After deploy (optional)

- **Custom domain:** Project → **Settings** → **Domains** → add your domain.
- **Env changes:** Change env vars in **Settings** → **Environment Variables**, then **Redeploy**.
- **Supabase Auth:** In Supabase Dashboard → **Authentication** → **URL Configuration**, add your Vercel URL to **Redirect URLs** and **Site URL** if you use email magic links or redirects.

---

## Summary

| Step | Action |
|------|--------|
| 1 | Push code to GitHub |
| 2 | Vercel → Add New → Project → Import repo |
| 3 | Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` |
| 4 | Deploy |

Your `vercel.json` already has SPA rewrites and security headers — no code changes needed for a basic deploy.
