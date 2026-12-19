# Grill Talab — React + TypeScript + Tailwind + Motion

A single unified React application for **Grill Talab, Karkala** with the customer experience, real 12-page 3D flip-book menu, mobile-first specials, table reservations, order tracking, **open-access Cashier POS**, **Admin Analytics**, and **Smart Loyalty Rewards**.

## Quick start

```sh
npm install
npm run dev
```

Or double-click `start-site.command` on macOS to build and launch the preview at [http://localhost:8000](http://localhost:8000).

## Project structure

- `src/App.tsx` — Unified root state (Cart, Orders, Members, Bookings, 2× Boost, View switching).
- `src/components/CustomerView.tsx` — Cinematic hero, fire embers canvas, mobile-first *Tonight's heat*, real 12-page 3D booklet, *Pick your craving* (Specials + categories + search), *Book a table*, *Track your food*, and Home Rewards pop-up.
- `src/components/StaffPortal.tsx` — Open-access **Cashier POS** (numbered `#1..#N` codes, `12*3` shorthand, middle-row `+` insert, custom extras, discounts, kitchen notes) + **Admin Dashboard** (7-day revenue chart, top sellers, payment/category breakdowns, orders queue, manual points desk, 2× boost, bookings, CSV export).
- `src/components/Modals.tsx` — Animated Bag Drawer, Dish Size Modal, Rewards Modal, 3-step Checkout Modal, and Printable Receipt Modal.
- `src/data/catalog.ts` — Canonical 81-dish menu catalog + numbered variants.
- `src/lib/store.ts` — Local persistence (`localStorage`), smart points engine, and sample data seeder.
- `public/assets/` — Dish photos, category fallbacks, logo, fonts, and the 12 printed menu booklet pages (`p01.jpg`–`p12.jpg`).
