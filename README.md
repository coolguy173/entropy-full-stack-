# entropy

A small social network for curious teenagers. Feed for thoughts and open questions, collaborator matching, rooms, direct messages, a moderated debate arena, mini games and a Wikipedia rabbit hole.

React + Vite single-page app. All data, auth and image storage live in Supabase Postgres, so the frontend is static and can be hosted anywhere.

## What is in this folder

```
src/                 the whole frontend
  pages/             Feed, Discover, Communities, Messages, Arena, Arcade, Rabbit hole, Profile, Auth, Onboarding
  components/        Sidebar, PostCard, UI kit (Avatar, buttons, modals)
  store.jsx          every Supabase read/write and the auth session
  lib/supabase.js    client + image upload helper
supabase/schema.sql  tables, RLS policies, RPCs, storage bucket
supabase/seed.sql    the six fictional founding profiles and their content
workers/             tiny Cloudflare Worker that serves the built SPA (used by Freebuff Sites)
scripts/gen-seed.mjs regenerates seed.sql from a live database (optional, not needed to run)
```

## 1. Run it locally

```bash
npm install
cp .env.example .env      # then fill in your own Supabase URL + anon key
npm run dev               # http://localhost:5173
```

Node 18+ is required.

## 2. Point it at a Supabase project

The app has no server of its own; Supabase is the backend.

1. Create a project at [supabase.com](https://supabase.com) (or use an existing one).
2. Open **SQL Editor** and run the whole of `supabase/schema.sql`.
3. In the same editor, run `supabase/seed.sql` to get the founding profiles and starter content. Skip it for an empty network.
4. Copy **Project URL** and the **anon / publishable key** from **Project Settings → API** into `.env`:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

5. Storage: `schema.sql` creates the public `post-images` bucket and its policies. Post images, DM attachments and profile photos all go there under `<user-id>/…`.

The anon key is public by design. All access control is enforced by row level security in `schema.sql`, so never put the `service_role` key in this app.

## 3. Accounts

Sign-up is username + password, with no email and no confirmation link. The `signup_username(uname, pass)` function creates a confirmed auth user with a synthetic `<username>@entropy.local` address and a profile row. Sign-in accepts a username or an email address.

### Making a moderator

Moderators can delete any post, comment or argument and archive a debate. They get a `MOD` badge and extra controls in the feed and arena.

```sql
-- create the account first from the app's sign-up form (e.g. handle "ivy_mod"),
-- then promote it:
update public.profiles set is_mod = true where handle = 'ivy_mod';
```

`is_mod` is protected by a trigger, so a normal user cannot promote themselves through the API, even though they can update their own profile.

## 4. Host it somewhere else

The build is plain static files, so anything that can serve a folder works.

```bash
npm run build     # writes dist/
```

- **Vercel**: import the repo, framework preset Vite, add the two `VITE_` environment variables. `vercel.json` already rewrites every route to `index.html`.
- **Netlify**: build command `npm run build`, publish directory `dist`, and add a redirect rule `/* /index.html 200` (Site settings → Redirects).
- **Cloudflare Pages**: build command `npm run build`, output directory `dist`; Pages handles SPA fallback automatically for a Vite project.
- **GitHub Pages**: publish `dist` and keep the fallback in mind for deep links; project pages live under a sub-path, so set Vite's `base` accordingly.
- **Any bucket / nginx**: upload `dist` and rewrite unknown paths to `/index.html`.

Environment variables are baked in at build time, so rebuild after changing them. If you host on a new domain and keep the same Supabase project, add that domain to **Authentication → URL configuration** only if you later enable email or OAuth flows.

## Notes

- Dark mode is stored in `localStorage` and respects the system preference on first load.
- Images are compressed in the browser and uploaded to Supabase Storage.
- Messaging is request-gated for strangers, with read receipts and image attachments.
- Realtime subscriptions are not implemented; the feed refreshes after each write.
