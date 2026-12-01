# WeCare Hospital — Multi-Specialty Care & Appointment Platform

A full-stack hospital management and online appointment booking web application built with **React, TypeScript, Vite, Tailwind CSS, Express, and Firebase**.

Designed for split cloud deployment with the frontend hosted on **Vercel**, the REST API backend hosted on **Render**, and persistent authentication and clinical booking records powered by **Firebase Authentication & Cloud Firestore**.

---

## 1. Project Overview

WeCare Hospital provides patients with a clean editorial interface to explore clinical departments, inspect doctor credentials and availability, authenticate securely, and book or reschedule appointments. Hospital administrators have a dedicated, dual-verified Operations Portal to search, filter, reschedule, cancel, restore, and register walk-in bookings across the hospital.

---

## 2. Features

- **Home Page**: Hospital overview, key clinical metrics, featured departments, physician highlights, and instant booking entry points.
- **About Page**: Clinical philosophy, hospital campus overview, patient-centered standards, and leadership information.
- **Departments Page**: 6 specialized clinical departments (Cardiology, Neurology, Orthopedics, Pediatrics, Dermatology, Oncology), each staffed with 3 dedicated specialists.
- **Doctors Directory & Profile Modal**: Searchable/filterable roster of 18 physicians with credentials, education, consultation schedule, languages, and direct booking.
- **Patient Authentication (`LoginPage` & `AuthModal`)**: Email/password sign-up & sign-in (with email verification) and Google Sign-In via Firebase Authentication, plus private patient profile management.
- **Patient Appointment Booking & Management (`BookingModal` & `AppointmentsPage`)**: Multi-step booking workflow (department, doctor, date, time slot, in-person or video visit, patient details), booking reference codes (`WC-XXXX`), live appointment list, rescheduling, and cancellation.
- **Restricted Admin Operations Portal (`AdminPortalPage`)**: Dual-layer verification combining an Express server-side passcode + HMAC-SHA256 Bearer session token and Firebase verified admin Google account (`puneet17shrama@gmail.com`). Includes live metrics, search/department/status filters, status updates, editing/rescheduling, and walk-in booking creation.

---

## 3. System Architecture

```text
+-----------------------------------+        HTTPS + CORS         +-----------------------------------+
|      Frontend (Vercel SPA)        | --------------------------> |   Backend (Render Web Service)    |
|  React 19 + Vite + Tailwind CSS   |   VITE_API_BASE_URL/api/*   |  Node.js + Express + TypeScript   |
|  https://YOUR-PROJECT.vercel.app  | <-------------------------- | https://YOUR-BACKEND.onrender.com |
+-----------------------------------+       JSON + Bearer Auth    +-----------------------------------+
                 |
                 | Firebase Web SDK (Auth + Real-time Firestore)
                 v
+-----------------------------------+
|        Firebase Platform          |
|  - Firebase Authentication        |
|  - Cloud Firestore + Rules        |
+-----------------------------------+
```

- **Frontend (Vercel)** serves static Vite build assets (`dist/`) and communicates with Cloud Firestore for user profiles/appointments and with the Render Express API for server-side admin verification.
- **Backend (Render)** runs `server.ts` on `0.0.0.0:$PORT`, enforces strict origin CORS (`FRONTEND_URL`), exposes `/api/health` and `/api/admin/*` endpoints, and does not serve frontend files in production.

---

## 4. Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Motion
- **Backend**: Node.js, Express 4, TypeScript (`tsx`), `dotenv`, `node:crypto`
- **Package Manager**: Bun (`bun install`, `bun run dev`, `bun run build`, `bun run start`)
- **Database & Auth**: Firebase Authentication, Cloud Firestore (`firestore.rules`)

---

## 5. Project Folder Structure

```text
.
├── .env.example                 # Environment variable template (backend & frontend)
├── .gitignore                   # Ignores node_modules, dist, .env*, .vercel, logs
├── bun.lock                     # Bun dependency lockfile
├── eslint.config.js             # ESLint & Firestore security rules lint config
├── firebase-applet-config.json  # Public Firebase Web SDK & Firestore database config
├── firebase-blueprint.json      # Firestore schema & entity blueprint
├── firestore.rules              # Cloud Firestore security rules
├── firestore.rules.test.ts      # Security rules test suite
├── index.html                   # HTML entry point & SEO metadata
├── metadata.json                # Application metadata & capabilities
├── package.json                 # Scripts (dev, build, start, lint) & dependencies
├── README.md                    # Project documentation & deployment guide
├── server.ts                    # Express API entry point (dev Vite middleware + prod API)
├── tsconfig.json                # TypeScript compiler configuration
├── vercel.json                  # Vercel build & SPA rewrite configuration
├── vite.config.ts               # Vite bundler & Tailwind CSS configuration
└── src/
    ├── App.tsx                  # Root application state & route switcher
    ├── index.css                # Tailwind CSS & theme tokens
    ├── main.tsx                 # React DOM mount
    ├── vite-env.d.ts            # Vite client env type definitions
    ├── assets/images/           # Bundled hospital & doctor imagery
    ├── components/              # Pages, modals, navbar, footer, error boundary
    ├── data/hospitalData.ts     # 6 clinical departments & 18 doctor profiles
    ├── lib/
    │   ├── api.ts               # Central API client reading VITE_API_BASE_URL
    │   └── firebase.ts          # Firebase App, Auth & Firestore initialization
    ├── services/
    │   └── hospitalFirestore.ts # Firestore CRUD & real-time subscriptions
    └── types/hospital.ts        # Shared TypeScript interfaces
```

---

## 6. Prerequisites

- [Bun](https://bun.sh/) (`>= 1.1`) or Node.js (`>= 20`)
- Git and a GitHub account
- A Firebase project (`wecare-hospital-1cf3b`) with Authentication and Firestore enabled
- A [Render](https://render.com/) account (for backend Web Service)
- A [Vercel](https://vercel.com/) account (for frontend static deployment)

---

## 7. Local Setup Instructions

1. **Install dependencies**:
   ```bash
   bun install
   ```

2. **Create a local `.env` file** from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Fill in `ADMIN_PASSCODE` and `ADMIN_SESSION_SECRET` for local backend admin testing. Leave `VITE_API_BASE_URL` blank when running the combined local dev server on port `3000`.

3. **Start the local full-stack development server**:
   ```bash
   bun run dev
   ```
   Open `http://localhost:3000`. In development (`NODE_ENV !== 'production'`), `server.ts` serves both the `/api/*` endpoints and the Vite React frontend together.

---

## 8. Environment Variables

### Render Backend Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | Set to `production` so Vite dev middleware is disabled. |
| `PORT` | Auto | Injected automatically by Render (defaults to `3000` locally). |
| `FRONTEND_URL` | Yes | Exact deployed Vercel URL (e.g. `https://your-project.vercel.app`), no trailing slash. |
| `ADMIN_EMAIL` | Yes | Designated admin Google email (`puneet17shrama@gmail.com`). |
| `ADMIN_PASSCODE` | Yes | Secret passcode checked on `/api/admin/login`. Set in Render dashboard so restarts never reset admin auth. |
| `ADMIN_SESSION_SECRET` | Yes | Long random hex string (`openssl rand -hex 32`) used to sign HMAC-SHA256 admin session tokens. |

### Vercel Frontend Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | Public URL of your deployed Render backend (e.g. `https://wecare-hospital-backend.onrender.com`), with no trailing slash and no `/api` suffix. |

> **Security note**: Never prefix backend secrets (`ADMIN_PASSCODE`, `ADMIN_SESSION_SECRET`) with `VITE_`. Any `VITE_*` variable is bundled into public browser JavaScript.

---

## 9. API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check returning service status, environment, and timestamp. |
| `GET` | `/api/admin/status` | Public | Returns `{ configured, mode, adminEmail }` without exposing secrets. |
| `POST` | `/api/admin/setup` | Public (first-run only) | Claims an in-memory passcode hash when `ADMIN_PASSCODE` is unset. Returns `409` if already configured. |
| `POST` | `/api/admin/login` | Admin Email + Passcode | Constant-time verification (`timingSafeEqual` / `scryptSync`), returns an 8-hour signed Bearer token. |
| `GET` | `/api/admin/session` | `Authorization: Bearer <token>` | Validates the HMAC-SHA256 admin session token (`200` if valid, `401` if invalid/expired). |

---

## 10. Frontend Build & Run Commands

```bash
# Start full-stack local development (port 3000)
bun run dev

# Type-check TypeScript
bun run lint

# Build production static frontend into dist/
bun run build

# Preview built frontend locally
bun run preview
```

---

## 11. Backend Run Commands

```bash
# Development mode (with Vite middleware)
bun run dev

# Production API-only mode (used by Render)
NODE_ENV=production bun run start
```

---

## 12. Firebase Setup & Security Rules

1. The frontend reads public Firebase Web SDK identifiers from `firebase-applet-config.json` (`projectId: "wecare-hospital-1cf3b"`, `firestoreDatabaseId: "ai-studio-wecarehospitalpo-9c0b11f3-39a8-4ebb-ab0f-8f7fdff0a0ce"`), and initializes Firestore in `src/lib/firebase.ts` with `getFirestore(app, firebaseConfig.firestoreDatabaseId)`.
2. Access control is enforced server-side by Cloud Firestore using `firestore.rules`:
   - Patients must be signed in with a verified email (`request.auth.token.email_verified == true`) and can only read/write their own `/users/{userId}`, `/users/{userId}/private/info`, and `/appointments/{appointmentId}` documents.
   - Administrators (`puneet17shrama@gmail.com` or `/admins/{uid}`) can list and manage all hospital appointments.
3. **Important for Vercel Deployment**:
   In the **Firebase Console -> Authentication -> Settings -> Authorized domains**, add your deployed Vercel domain (e.g. `your-project.vercel.app`) so Google Sign-In popups work on the live URL.

---

## 13. Render Backend Deployment Guide

1. Push the repository to your public GitHub repo (`https://github.com/puneet17shrama-dev/WeCare-Hospital`).
2. In **Render**, click **New + -> Web Service** and connect the GitHub repository.
3. Configure the service:
   - **Name**: `wecare-hospital-backend`
   - **Region**: Choose nearest region
   - **Branch**: `main`
   - **Root Directory**: `.` (repository root)
   - **Build Command**: `bun install` (or `npm install` if using the standard Node runtime)
   - **Start Command**: `bun run start` (or `npm run start` — both execute `tsx server.ts`)
   - **Health Check Path**: `/api/health`
4. Add **Environment Variables** in Render:
   - `NODE_ENV` = `production`
   - `ADMIN_EMAIL` = `puneet17shrama@gmail.com`
   - `ADMIN_PASSCODE` = `<your-admin-passcode>`
   - `ADMIN_SESSION_SECRET` = `<random-64-char-hex-string>`
   - `FRONTEND_URL` = `https://YOUR-PROJECT.vercel.app` (update after Vercel deployment)
5. Deploy and verify `https://YOUR-BACKEND.onrender.com/api/health` returns `{ "ok": true, ... }`.

---

## 14. Vercel Frontend Deployment Guide

1. In **Vercel**, click **Add New -> Project** and import `WeCare-Hospital` from GitHub.
2. Verify build settings (auto-detected from `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Build Command**: `bun run build`
   - **Output Directory**: `dist`
3. Add **Environment Variable**:
   - `VITE_API_BASE_URL` = `https://YOUR-BACKEND.onrender.com`
4. Click **Deploy** and note your live URL (`https://YOUR-PROJECT.vercel.app`).

---

## 15. Connecting Frontend and Backend

1. Copy your live Vercel URL (`https://YOUR-PROJECT.vercel.app`) and set it as `FRONTEND_URL` in **Render -> Environment**. Save changes so Render redeploys with the updated CORS allowlist.
2. Ensure `VITE_API_BASE_URL` in **Vercel -> Settings -> Environment Variables** matches your Render backend URL (`https://YOUR-BACKEND.onrender.com`) with no trailing slash, and redeploy Vercel if you changed it after the initial build (Vite inlines `VITE_*` variables at build time).
3. Add `YOUR-PROJECT.vercel.app` to **Firebase Console -> Authentication -> Settings -> Authorized domains**.

---

## 16. Troubleshooting Common Deployment Issues

- **CORS error in browser console when opening Admin Portal**:
  Confirm `FRONTEND_URL` on Render matches your exact Vercel origin (`https://...vercel.app`, no trailing slash) and that Render redeployed after editing env vars.
- **Admin login fails with "Unable to reach the backend server"**:
  Render free-tier services sleep after 15 minutes of inactivity. Wait 30–60 seconds and retry, or check `https://YOUR-BACKEND.onrender.com/api/health`.
- **Admin login says "Received an unexpected non-JSON response"**:
  `VITE_API_BASE_URL` was not set before Vercel built the app, causing `/api/...` to hit Vercel's SPA rewrite (`index.html`). Add `VITE_API_BASE_URL` in Vercel and trigger a fresh **Redeploy**.
- **Google Sign-In popup closes with `auth/unauthorized-domain`**:
  Add your `*.vercel.app` domain in Firebase Console -> Authentication -> Settings -> Authorized domains.
- **Admin passcode resets after Render restart**:
  Ensure `ADMIN_PASSCODE` and `ADMIN_SESSION_SECRET` are set in Render Environment Variables rather than relying on first-run in-memory setup.

---

## 17. Security Notes

- Passcodes are verified with constant-time comparisons (`crypto.timingSafeEqual` / `crypto.scryptSync`).
- Admin session tokens are signed with HMAC-SHA256, carry an 8-hour expiration, and are kept strictly in React memory (never persisted to `localStorage` or `sessionStorage`).
- Backend CORS enforces an explicit allowlist (`FRONTEND_URL` + local dev origins) and rejects unauthorized cross-origin API requests.
- Cloud Firestore enforces authenticated ownership and admin role checks server-side via `firestore.rules`.

---

## 18. Academic Assessment & Repository

- **Project**: WeCare Hospital
- **Repository**: `https://github.com/puneet17shrama-dev/WeCare-Hospital`
- **Assessment**: College Assessment 5 — Full-Stack Development & Split Cloud Deployment (Vercel + Render + Firebase)
