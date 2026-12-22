# Entropy

A React and Supabase social app for sharing projects, finding collaborators, and chatting.

## Local setup

1. Install Node.js 18 or newer and run `npm ci`.
2. Create a Supabase project and copy its project URL and anon key into a local `.env` file:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. For a new project, run `supabase/schema.sql` in the Supabase SQL editor. For an existing project, run `supabase/realtime.sql` to enable chat Realtime and set the profile status default offline.
4. Optionally run `supabase/seed.sql` for founding profiles and content.
5. Start the app with `npm run dev`.

The chat uses Supabase Realtime database changes, and online/away presence is based on active browser sessions. Keep `.env` out of version control; only the Supabase anon key belongs in this client app.

The “For you” feed combines 48-hour freshness decay, skill and interest relevance, accepted collaborations, and post engagement, with a penalty for repeatedly showing the same author. “Recent” stays chronological. Discover ranks uncontacted profiles by skill/interest overlap.

## Checks

- `npm test` runs the focused recommendation tests.
- `npm run build` creates the production bundle.
