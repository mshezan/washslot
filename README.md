# WashSlot

WashSlot is a dark, minimal hostel washing-machine reservation app built with Next.js, Tailwind, and Supabase.

## Features
- Live slot availability and reservation flow
- Login and registration experience
- Current and past reservation views
- Demo mode that runs locally without Supabase credentials

## Local setup
1. Copy `.env.local.example` to `.env.local`.
2. Fill in your Supabase project URL and anon key if you want to connect to a real backend.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run the app:
   ```bash
   npm run dev
   ```
5. Open http://localhost:3000.

## Testing
- Demo login: `test@washslot.com` / `password123`

## Supabase notes
- Create a Supabase project and run the SQL schema from the project brief.
- Enable row-level security for `profiles` and `reservations`.
- Add the required env vars to `.env.local`.
