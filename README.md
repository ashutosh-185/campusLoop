# CampusLoop – Student Marketplace

> **Your Campus. Your Community. Your Marketplace.**  
> Buy, sell, exchange, rent, and donate college essentials within your verified student community.

---

## Architecture Overview

CampusLoop is a full-stack web application built with:

- **Frontend**: React 19, Vite, React Router DOM, Tailwind CSS, Lucide React
- **Backend**: Node.js, Express.js REST API (`server.ts`, `backend/`)
- **Database**:
  - **Local / Self-Contained Mode (Active by default)**: Built-in SQLite (`node:sqlite` at `data/campusloop.db`) with schema parity to PostgreSQL, `scrypt` salted password hashing, HMAC-SHA256 HTTP-only session cookies, and local `/uploads` image storage.
  - **Cloud PostgreSQL / Supabase Mode**: Complete SQL schema (`database/schema.sql`), Row Level Security (`database/policies.sql`), and Supabase Storage integration (`backend/config/supabase.ts`).

---

## Project Structure

```text
campusloop/
├── backend/
│   ├── config/          # Environment, SQLite DB & seeding, Supabase Storage adapter
│   ├── controllers/     # Auth, listings, favourites, requests, reports, admin
│   ├── middleware/      # JWT session verification & Admin role guard
│   ├── routes/          # Express REST API routers
│   └── services/        # Password hashing & token signing
├── database/
│   ├── schema.sql       # PostgreSQL tables, indexes, constraints & triggers
│   └── policies.sql     # Supabase Row Level Security (RLS) policies
├── src/
│   ├── components/      # Navbar, Footer, ProductCard, ProductGrid, Forms, Guards
│   ├── context/         # AuthContext & ToastContext
│   ├── pages/           # Landing, Auth, Marketplace, Details, Sell, Dashboard, Exchanges, Admin
│   ├── services/        # Typed REST API client (src/services/api.ts)
│   ├── types/           # Shared TypeScript interfaces
│   └── utils/           # Pure logic (domain validation, fair price, barter matching) + unit tests
├── server.ts            # Full-stack Express + Vite server entry point (Port 3000)
├── .env.example         # Environment variable template
└── package.json
```

---

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` to set a strong `JWT_SECRET` and customize `ALLOWED_COLLEGE_DOMAINS`.

3. **Run the full-stack application**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Run unit tests & typecheck**:
   ```bash
   npm test
   npm run lint
   ```

### Demo Accounts (Seeded on First Boot)
- **Student**: `aarav@campus.edu` / `Student@123`
- **Student**: `priya@campus.edu` / `Student@123`
- **Admin**: `admin@campus.edu` / `Admin@123`

---

## Configuring Supabase (PostgreSQL + Storage)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in Supabase and run `database/schema.sql`, followed by `database/policies.sql`.
3. Copy your Project URL, Anon Key, and Service Role Key into `.env`:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Uploaded listing images will automatically route to the `listing-images` Supabase Storage bucket when configured.

---

## GitHub & Deployment Guide

### Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: CampusLoop Student Marketplace"
git branch -M main
git remote add origin https://github.com/<your-username>/campusloop.git
git push -u origin main
```

### Deploy Backend + Frontend
- **Single-service deployment (Render / Railway / Cloud Run)**:
  - Build command: `npm install && npm run build`
  - Start command: `NODE_ENV=production node server.ts` (or `npx tsx server.ts`)
  - Set `PORT=3000` (or platform port) and `JWT_SECRET` in environment variables.
- **Split deployment (Vercel + Render)**:
  - Deploy `dist/` from `npm run build` to Vercel and point `/api/*` rewrites to your Render backend URL.

---

## Feature Status Checklist

- **Implemented**:
  - College-domain email registration, login, logout, password strength validation, and password reset flow
  - Full PostgreSQL schema (`schema.sql`), RLS policies (`policies.sql`), and live working REST API with SQLite persistence
  - Real multipart product image uploads (`/api/upload` to disk or Supabase Storage)
  - Marketplace catalog with search, category, condition, listing type, min/max price filters, and sorting
  - Product detail pages with multi-image gallery, public-only seller info, favourites, purchase/rental/exchange requests, and listing reporting
  - Student Dashboard (Profile edit, Active & Sold listings with edit/delete confirmation, Favourites, Purchase/Rental & Exchange requests)
  - Dedicated Exchange Hub with Accept / Reject / Complete status transitions and Smart Barter Matching recommendations
  - Fair Price Suggestion calculator based on original price, category retention, and condition
  - Role-gated Admin Moderation Console (marketplace statistics, user suspension, listing removal/restoration, report resolution)
- **Partially Implemented**:
  - Supabase integration: PostgreSQL schema, RLS policies, and Supabase Storage uploader are ready; local runtime uses built-in SQLite (`node:sqlite`) and `/uploads` when Supabase credentials are not set
  - Password reset delivery: generates time-limited reset tokens in the database and displays a demo preview code instead of sending external SMTP emails
- **Planned for Future Development**:
  - Multi-college campus federation and campus switcher
  - Real-time student-to-student WebSocket messaging
  - Campus UPI / escrow payment verification
