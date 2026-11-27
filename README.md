# Marwadi Canteen — Vercel + Supabase

This is the cloud-only rebuild of the canteen app. There is **no PHP** and no InfinityFree dependency.

- **Frontend:** React + Vite
- **Database:** Supabase PostgreSQL (the existing live data)
- **Server-side helpers:** Vercel functions in `api/` — the browser never queries Supabase tables directly
- **Images:** streamed through `/api/image?id=...` using the existing Supabase `canteen-db` bridge
- **Orders:** reuse the `canteen_place_order` and `canteen_update_order_status` RPCs

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Fill in the Supabase URL, publishable key, bridge URL, bridge secret, and a random `OWNER_AUTH_SECRET`.
3. Install and run:

```bash
npm install
npm run dev
```

`.env.local` is gitignored. Never commit the bridge secret or any service-role key.

## Deploy to Vercel

1. Create a GitHub repository and upload this folder.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. Add the same variables from `.env.local` to **Project Settings → Environment Variables**.
5. Deploy.

## Environment variables

| Name | Where used | Notes |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Optional | Legacy value; current UI does not query Supabase directly |
| `VITE_SUPABASE_ANON_KEY` | Optional | Legacy value; current UI does not query Supabase directly |
| `SUPABASE_ANON_KEY` | Vercel functions | Needed by the Supabase Edge Function gateway |
| `CANTEEN_BRIDGE_URL` | Vercel functions | Existing `canteen-db` Edge Function URL |
| `CANTEEN_BRIDGE_SECRET` | Vercel functions | Shared secret; server-only |
| `OWNER_AUTH_SECRET` | Vercel functions | Signs owner session tokens |

## Owner login

```text
admin / admin@6666
```

Owner login is verified inside a Vercel function using the existing `owner_users` bcrypt hash. The browser only receives a short-lived signed token.

## Design

The owner dashboard uses the supplied Sedap template’s visual language — green primary, white soft-shadow cards, 14px corners, Barlow/Poppins typography, and the mint active sidebar row. The customer site uses the same design language but with a storefront layout instead of an admin sidebar.

Food photos are **not** taken from the template. They are streamed from your original Supabase data through `/api/image?id=...`.

The UI is isolated in:

- `src/styles/app.css`
- `src/components/`
- `src/pages/`

The data layer in `src/lib/` and the Vercel functions in `api/` do not need to change just to refresh the look.

## Security note

The RPC functions were originally granted to `anon`. Before public deployment, run `supabase/harden_rpc.sql` in the Supabase SQL Editor. It removes public access to `canteen_update_order_status` while keeping `canteen_place_order` public for the existing passwordless name + phone flow.
