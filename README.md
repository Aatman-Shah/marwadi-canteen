# Marwadi Canteen

A campus canteen ordering app for Marwadi University. Students can browse the menu, place orders, and track them. The owner gets a separate dashboard to manage orders, kitchen flow, menu items, inventory, payments, and reports.

**Live app:** https://marwadi-canteen.vercel.app/

## Demo

![Marwadi Canteen demo](docs/marwadi-canteen-promo.webp)

![Marwadi Canteen landing page](docs/screenshots/landing.png)

## Features

**Customer**
- Sign in with name and phone number (no password)
- Browse the menu with real food photos
- Add items to cart, checkout, and place an order
- Track order status and view order history/receipts

**Owner dashboard**
- Secure owner login
- Live order and kitchen management
- Menu, inventory, payment, and report screens
- Quick order search

**UI**
- iOS-style liquid glass look
- Light/dark mode (dark by default)
- Animated gradient background and hover interactions
- Mobile-friendly layout

## Screenshots

### Customer menu
![Customer menu](docs/screenshots/menu.png)

### Customer login
![Customer login](docs/screenshots/customer-login.png)

### Owner dashboard
![Owner dashboard](docs/screenshots/owner-dashboard.png)

## Tech stack

- **Frontend:** React + Vite
- **Database:** Supabase PostgreSQL (existing live data)
- **Images:** served through `/api/image?id=...` via the existing `canteen-db` bridge

The browser talks to the app’s `/api/*` routes. Supabase secrets stay on the server side.

## Design notes

- The UI uses a custom liquid-glass treatment built for this project.
- Food photos come from the original Supabase data, not template stock images.
- Third-party credits and references are listed in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
