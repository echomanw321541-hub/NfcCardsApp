# Setup
1. Supabase: new project, run supabase/schema.sql in the SQL Editor.
2. Copy .env.example to .env.local and fill in the project URL and anon (or publishable) key.
3. `npm install`, then `npm run dev`.
4. Push with GitHub Desktop, import into Vercel, add the same two env variables.
5. In Supabase > Authentication > URL Configuration, set Site URL to your Vercel address.

Test codes: test-001, test-002.
