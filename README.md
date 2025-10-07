# Indah Samudra Condo Painting – Voting

One-time PIN voting for 3 designs. Unit+Name required. One vote per unit, one-use PIN via unique links.

## 1-click style deploy (Vercel)
1) Import this repo to Vercel (New Project → Import). Vercel will ask to **Install Supabase Integration** – accept it.
2) The integration creates a Supabase project and injects `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` automatically.
3) After first deploy, run the SQL below in Supabase.

## Supabase SQL
See `supabase.sql` in this project (creates `votes` and `pins` tables + RLS policies).

## Admin
- Generate 1-time PINs + links (CSV) from Admin.
- Send link as QR or WhatsApp message. Page shows resident their PIN and requires typing it before voting.
