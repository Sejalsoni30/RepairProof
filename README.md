# RepairProof — Digital Phone Repair Transparency Platform

**Your Phone. Your Proof. Your Peace of Mind.**

RepairProof is a neutral, bilingual (**English / हिंदी**), local-first and cloud-synced digital before-and-after smartphone repair documentation platform built for phone owners and independent mobile repair shops in India.

Customers and repair shops occasionally disagree about whether a physical defect or hardware issue existed before service or appeared afterward. RepairProof resolves this neutrally by guiding both sides through a shared, timestamped condition record—from pre-repair hardware/damage checks and itemized estimates to dual acknowledgements, replacement parts, warranty terms, post-repair comparison, and printable PDF proof reports.

> **Neutrality First:** RepairProof documents observations and changes factually (`No change`, `Issue resolved`, `New issue detected`, `Unable to test`). It never automatically accuses a repair shop or customer of wrongdoing.

---

## Key Capabilities

### 1. Customer & Repair Shop Workflows
- **Customer & Shop Role Accounts (`/auth`):** Supports separate **Customer** and **Repair Shop** roles backed by Firebase Authentication + Cloud Firestore (`users` collection) when configured, or passwordless Local-First workspace profiles in IndexedDB.
- **Customer & Shop Dashboards (`/dashboard`, `/shop-dashboard`):** Dynamic repair counters (total, active, pending confirmation, completed), interactive status charts, search/filter controls, shop work queue, and average post-repair transparency ratings.
- **Saved Device Profiles (`/devices`):** Store smartphone brands, models, OS versions, storage capacities, and notes in IndexedDB / Firestore `device_profiles` for one-click repair intake.

### 2. Guided Before-Repair Inspection (`/repair/new` -> `/repair/:id/before`)
1. **Device Information:** Preset Indian market smartphone brand/model/OS dropdowns with `Other` custom text entry, owner name, and optional IMEI (disabled by default; masked in PDF exports).
2. **Hardware Condition Checklist (12 Checks):** Screen touch, display colours, front/rear cameras, microphone, speaker, vibration, volume/power buttons, charging, battery level, and battery temperature—with bilingual EN/HI instructions, optional Web Speech voice guidance, skip reasons, and interactive **In-Browser Guided Tests** (24-tile Touch Grid, Fullscreen Colour Uniformity Inspector, Web Audio speaker chime, and `navigator.vibrate` actuator test).
3. **Software Configuration Snapshot:** User-declared fields for Android/OS version, available storage, Accessibility services, Device Administrators, Notification access, and installed apps notes.
4. **Physical Damage Mapper & Evidence (`/repair/:id`):** Interactive front/back smartphone silhouette (`DamageMapper`) for placing severity-coded pins (`minor`, `moderate`, `severe`), alongside categorized before/after **photo & short video evidence** (MP4/WebM up to 25 MB, client-side compressed photos).
5. **Repair Scope & Itemized Estimate Builder:** Preset + custom reported issues, itemized parts/labour/diagnostic line items with GST/tax calculation, and formal customer estimate approval (`Approve`, `Request Changes`, `Decline`).
6. **Review & Dual Signatures (`/repair/:id/sign`):** Canvas-based customer and technician signatures captured on one device without requiring a separate shop app install.

### 3. No-App Repair Shop Portal, After-Repair & Proof Reports
- **Expiring QR / Invite Shop Portal (`/shop/:token`):** Generate expiring (`24h`, `7d`, `30d`, or manual) QR codes and share tokens so shops can inspect pre-repair notes, log replacement parts (OEM/compatible/refurbished + batch/warranty), post live lifecycle timeline updates, and record service warranty terms directly from any browser.
- **Active Link Auditing & Revocation (`/privacy`):** Customers can audit and immediately revoke any active share token.
- **After-Repair Comparison & Pickup Handover (`/repair/:id/after`):** Repeat the 12-point checklist, highlight changes neutrally (`No change`, `Issue resolved`, `New issue detected`, `Unable to test`), and capture pickup handover dual acknowledgements.
- **PDF Reports & Backups (`jsPDF`):** Download, print, or share clean structured PDF reports with QR verification links, plus export/import full JSON + attachment backups (`/records`).
- **Notifications, Offline Support & PWA:** Derived navbar notification bell for estimate approvals, pickup readiness, and expiring warranties; reactive online/offline draft continuity banner; production service worker (`public/sw.js`); web manifest (`public/manifest.webmanifest`); and install prompt.

### 4. Opt-In Gemini AI Repair Assistant (Server-Proxied)
- Available during pre-repair review (`ReviewStep`), full record review (`RecordDetailPage`), and after-repair comparison (`AfterRepairPage`).
- Generates structured, neutral EN/HI guidance (**Checks to Verify**, **Questions to Clarify**, **Practical Reminders**) powered by Google Gemini (`gemini-3.5-flash-lite`) strictly via `/api/gemini-assistant`.
- Automatically excludes owner names, IMEI numbers, phones, emails, shop contacts, and signatures before leaving the browser.

---

## Honesty, Privacy & Security Boundaries

RepairProof explicitly distinguishes web capabilities from restricted Android OS permissions:
- **No Fake System Inspection:** Browsers cannot inspect Android Accessibility Services, Device Administrators, notification listeners, private messages, or hidden hardware telemetry. Every diagnostic test is clearly labeled as **user/shop-reported** or interactive browser-supported verification.
- **No Passwords/OTPs in Local Mode:** Local-First mode stores records locally in browser IndexedDB without accounts, OTPs, analytics, or third-party tracking.
- **Zero Exposed AI Keys:** `GEMINI_API_KEY` has **no `VITE_` prefix** and is handled exclusively inside [server/geminiProxyPlugin.ts](server/geminiProxyPlugin.ts) (local dev/preview) and [api/gemini-assistant.ts](api/gemini-assistant.ts) (serverless deployments), never compiled into browser bundles.
- **Rule-Enforced Cloud Access:** [firestore.rules](firestore.rules) scopes `users` and `device_profiles` strictly to authenticated `ownerUid`, scopes `repair_records` to owner/assigned shop or active non-expired `shareToken` windows, and locks unauthenticated `/shop/:token` updates to workflow fields only.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend Framework** | React 19, TypeScript 7 (`~7.1.2`), Vite 8 (`^8.4.5`) |
| **Styling & Design System** | Tailwind CSS v4 (`@tailwindcss/vite`), CSS Design Tokens (`#059669` Emerald, `#111827` Charcoal, `#F8FAFC` Soft White, Light/Dark/System modes) |
| **Forms & Validation** | React Hook Form + `@hookform/resolvers` + Zod v4 |
| **Motion & Icons** | Framer Motion + Lucide React |
| **Routing** | React Router v7 |
| **Local Offline Persistence** | IndexedDB via `idb` (`repairproof-db` v2) + PWA Service Worker |
| **Cloud Backend (Primary)** | Firebase Auth, Cloud Firestore (`persistentLocalCache`), Firebase Storage + Rule Files (`firestore.rules`, `storage.rules`) |
| **Cloud Backend (Optional)** | Supabase schema, RLS policies & RPCs ([supabase/schema.sql](supabase/schema.sql)) |
| **AI Server Proxy** | Google Gemini REST (`gemini-3.5-flash-lite`) behind `/api/gemini-assistant` |
| **PDF, QR & Voice** | `jsPDF`, `qrcode`, Browser Web Speech API (`speechSynthesis`) |
| **Linting & Build** | `oxlint` (`0` warnings / `0` errors), `tsc -b && vite build` |

---

## Application Routes

| Route | View / Purpose |
| --- | --- |
| `/` | Landing page — hero diagnostic visual, problem statement, 5-step flow, privacy highlights |
| `/dashboard` | Customer Dashboard — metrics, charts, search/status filters, recent activity |
| `/shop-dashboard` | Repair Shop Dashboard — shop work queue, estimates, parts & feedback ratings |
| `/devices` | Saved Customer Device Profiles CRUD + one-click Start Repair prefill |
| `/auth` | Customer / Repair Shop Sign-In, Registration (Firebase / Supabase) & Local Profiles |
| `/repair/new` | Creates a draft repair record (optionally prefilled from `?deviceId=`) |
| `/repair/:id/before` | 6-step Before-Repair inspection wizard |
| `/repair/:id/sign` | Interactive before-repair Customer & Shop dual signature capture |
| `/repair/:id/after` | After-repair checklist, automatic neutral diff comparison & pickup signatures |
| `/repair/:id` | Complete repair record, timeline, itemized approval, parts, warranty, feedback, PDF/QR & AI helper |
| `/shop/:token` | Expiring no-app Repair Shop Portal scoped by secure invite token |
| `/records` | Records management, sorting, search/filtering, JSON backup export/import |
| `/how-it-works` | Detailed step-by-step documentation & diagnostic test overview |
| `/privacy` | Privacy promises, AI proxy disclosure, IndexedDB usage & active share link revocation |
| `/about` | Project mission, neutrality principles & disclaimers |

---

## Project Structure

```text
RepairProof/
├── api/
│   └── gemini-assistant.ts        # Vercel/Node serverless proxy handler (/api/gemini-assistant)
├── public/
│   ├── favicon.svg                # App icon
│   ├── manifest.webmanifest       # PWA manifest & app shortcuts (/repair/new, /records, /shop-dashboard)
│   ├── pwa-192.png / pwa-512.png  # Installable PWA icons (any & maskable)
│   └── sw.js                      # Production service worker for offline app-shell caching
├── server/
│   ├── geminiCore.ts              # Request validation, PII sanitization & Gemini REST client
│   └── geminiProxyPlugin.ts       # Vite dev/preview middleware for /api/gemini-assistant
├── src/
│   ├── components/
│   │   ├── dashboard/             # Charts & analytics breakdown
│   │   ├── illustrations/         # Custom smartphone diagnostic vector illustration
│   │   ├── layout/                # Navbar, Footer, NotificationBell, OfflineBanner, ThemeSwitcher, PwaInstallButton
│   │   ├── records/               # Record cards & status badges
│   │   ├── repair/                # Wizard steps, DamageMapper, GuidedDiagnostics, EvidenceManager, EstimateBuilder, ReplacementPartsPanel, WarrantyPanel, CustomerFeedbackPanel, AiRepairAssistant, SignaturePad, PrintReportView
│   │   └── ui/                    # Reusable primitives (Button, Card, Input, Modal, SelectWithOther, Badge, etc.)
│   ├── constants/                 # Preset phone catalog, hardware tests, form options, demo records
│   ├── context/                   # AuthProvider / AuthContext, ThemeProvider / ThemeContext
│   ├── hooks/                     # useRecords, useSpeechGuidance, ToastProvider / useToast
│   ├── i18n/                      # Complete English (en.ts) & Hindi (hi.ts) translations
│   ├── lib/                       # db.ts (IndexedDB), firebase.ts, firestoreDb.ts, dataService.ts, geminiService.ts, pdfGenerator.ts, backup.ts, comparison.ts, lifecycle.ts, pwa.ts, qr.ts, supabase.ts
│   ├── pages/                     # Route pages listed above
│   ├── schemas/                   # Zod validation schemas
│   └── types/                     # Shared TypeScript domain interfaces
├── supabase/
│   └── schema.sql                 # Optional Postgres schema, RLS policies & invite RPCs
├── .env.example                   # Environment variable template (safe to commit)
├── firebase.json                  # Firebase rules & hosting config
├── firestore.rules                # Strict Cloud Firestore authorization & share-link rules
├── storage.rules                  # Firebase Storage path/size/MIME rules
└── vite.config.ts                 # Vite + Tailwind v4 + Gemini dev/preview plugin + vendor chunks
```

---

## Local Development Quick Start

### Prerequisites
- **Node.js** `>= 20` (tested on Node 24) and **npm**

### Setup & Run
```bash
git clone https://github.com/Sejalsoni30/RepairProof.git
cd RepairProof
npm install
cp .env.example .env
```

- **Local-First Mode (Immediate Start):** Leave `.env` blank and run `npm run dev`. All records, checklists, photos/videos, signatures, and PDF exports work offline in IndexedDB.
- **With Cloud Firestore + Gemini AI:** Fill the Firebase and `GEMINI_API_KEY` values in `.env` (`.env` is strictly git-ignored).

```bash
# Start local development server (http://localhost:5173/)
npm run dev

# Type-check and build production bundle into dist/
npm run build

# Run Oxlint static analysis
npm run lint

# Preview production build locally (serves dist/ + PWA SW + /api/gemini-assistant)
npm run preview
```

---

## Environment Variables & Deployment

Never commit `.env` to GitHub. Configure these environment variables in **Vercel** or **Render** when deploying:

| Variable | Required For | Scope | Keep Secret from GitHub? |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | `/api/gemini-assistant` AI Helper | **Server-only** *(never prefix with `VITE_`)* | **Yes (Server secret)** |
| `VITE_FIREBASE_API_KEY` | Firebase Auth & Cloud Firestore | Client build (`dist/`) | Never commit `.env`; restrict by HTTP referrers in GCP |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth | Client build (`dist/`) | Keep in platform env |
| `VITE_FIREBASE_PROJECT_ID` | Cloud Firestore database | Client build (`dist/`) | Keep in platform env |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage evidence uploads | Client build (`dist/`) | Keep in platform env |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Web SDK | Client build (`dist/`) | Keep in platform env |
| `VITE_FIREBASE_APP_ID` | Firebase Web SDK | Client build (`dist/`) | Keep in platform env |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | Optional Postgres mode *(skip when using Firebase)* | Client build (`dist/`) | Keep in platform env |

### Deploying on Vercel (Recommended)
1. Import `Sejalsoni30/RepairProof` on Vercel (**Root Directory:** `./`, **Framework Preset:** `Vite`, **Build Command:** `npm run build`, **Output Directory:** `dist`).
2. Add `GEMINI_API_KEY` and all 6 `VITE_FIREBASE_*` environment variables under **Project Settings -> Environment Variables**.
3. Ensure a root `vercel.json` rewrite maps non-`/api/` paths to `/index.html` (`"source": "/((?!api/).*)"`) so React Router deep links and QR links (`/shop/:token`) load cleanly on refresh.

### Deploying on Render
- **Web Service (Full App + Gemini AI):** Use a Node runtime (`Build Command: npm ci && npm run build`) paired with a Node server entrypoint or `preview.allowedHosts` enabled on `vite.config.ts` so `*.onrender.com` hosts are permitted while serving `dist/` and `/api/gemini-assistant`.
- **Static Site (Frontend + Firestore Only):** `Build Command: npm ci && npm run build`, `Publish Directory: dist`, Rewrite `/* -> /index.html` *(note: Render Static Sites do not execute `/api/gemini-assistant`)*.

### Post-Deploy Firebase Console Checklist
1. **Authentication -> Sign-in method:** Enable **Email/Password** and add your deployed domain under **Authentication -> Settings -> Authorized domains**.
2. **Firestore Database -> Rules:** Publish the rules from [firestore.rules](firestore.rules) (and [storage.rules](storage.rules) if Firebase Storage is enabled).
3. **Google Cloud Credentials:** Restrict browser keys to `http://localhost:5173/*` and your deployed production domain HTTP referrers.

---

## Links & Connect

- **GitHub:** [github.com/Sejalsoni30](https://github.com/Sejalsoni30)
- **LinkedIn:** [linkedin.com/in/sejal-soni-361897303](https://www.linkedin.com/in/sejal-soni-361897303/)
- **X (Twitter):** [x.com/Sejalsoni02](https://x.com/Sejalsoni02)
