<p align="center">
  <a href="https://wattguard.wattguard-pk.workers.dev">
    <img src="docs/images/banner-animated.svg" alt="WattGuard — Pakistan Electricity Slab & AI Energy Planner" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://wattguard.wattguard-pk.workers.dev">
    <img src="https://img.shields.io/badge/LIVE_DEMO-wattguard.wattguard--pk.workers.dev-10b981?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/Theme_05-Sustainability_%26_Resilience-14b8a6?style=for-the-badge" alt="Theme 05" />
  <img src="https://img.shields.io/badge/React_19_+_R3F-3D_Energy_Meter-0f172a?style=for-the-badge&logo=react&logoColor=38bdf8" alt="React 19 + R3F" />
  <img src="https://img.shields.io/badge/Clerk_+_Supabase-Cloud_Sync-0f172a?style=for-the-badge&logo=supabase&logoColor=34d399" alt="Clerk + Supabase" />
  <img src="https://img.shields.io/badge/Dual--AI-Cloudflare_AI_+_Gemini-0f172a?style=for-the-badge&logo=google-gemini&logoColor=fbbf24" alt="Dual-AI Failover" />
</p>

<p align="center">
  <a href="#1-the-real-world-problem">Problem</a> &nbsp;·&nbsp;
  <a href="#2-features-14-live-capabilities">Features</a> &nbsp;·&nbsp;
  <a href="#3-visual-tour">Screenshots</a> &nbsp;·&nbsp;
  <a href="#4-system-architecture--dual-ai-failover">Architecture</a> &nbsp;·&nbsp;
  <a href="#5-database-erd-diagram">ERD</a> &nbsp;·&nbsp;
  <a href="#6-demo-videos">Videos</a> &nbsp;·&nbsp;
  <a href="#8-judge-quick-test-guide">Judge Guide</a> &nbsp;·&nbsp;
  <a href="#9-local-setup--deployment">Setup</a>
</p>

---

## 1. The Real-World Problem

Across **Pakistan** (**LESCO, K-Electric, IESCO, MEPCO, FESCO, and GEPCO**), households, shared university flats, and student hostels face a sudden **200-unit protected tariff cliff**:

- Crossing **200 kWh** by even **1 unit (`201 kWh`)** shifts the entire bill from **Protected** (`Rs 11.69–14.16/kWh`) to **Unprotected** (`Rs 23.59–34.26/kWh` + fixed charges + 18% GST), nearly doubling the bill overnight.
- Worse, crossing `200 kWh` **removes Protected status for the next 6 consecutive months**, costing a typical Pakistani family or student flat **Rs 18,000–25,000+ extra** over half a year.
- **Broken workarounds today:** Waiting blindly for the paper bill, chaotic roommate WhatsApp arguments after bill day, or guessing appliance draw in spreadsheets.

---

## 2. Features (14 Live Capabilities)

**WattGuard** turns a 5-digit meter reading into an actionable stay-under-slab plan in under 30 seconds—working immediately in guest mode with zero login friction:

| Workspace | Live Features |
| :--- | :--- |
| **Header & Hero** | All-Pakistan **Multi-DISCO Switcher** (`LESCO`, `KE`, `IESCO`, `MEPCO`, `FESCO`, `GEPCO`) · **1-Click Urdu / English (`اردو` / `EN`) RTL Toggle** · Backlit digital kWh drum counter · Hardware-grade **3D Energy Rotor** (`@react-three/fiber`) whose speed and emerald/amber/crimson arc react live to daily `kWh/day` burn rate. |
| **Tab 1 — Overview & Simulator** | Interactive **Slab Cliff Meter** · **6-Month Protected Status Shield** (exposes half-year financial penalty) · **30-Day Burn-Rate Pace Chart** · **Custom Appliance Builder** + **Roommate Bill Split (`1–6`)** · Itemized bill breakdown (ED 1.5%, GST 18%, Fixed Charge, PTV Fee) · **English & Urdu WhatsApp Group Plan Export**. |
| **Tab 2 — AI Tools & Voice** | **AI Meter Photo Scanner** (upload meter photo or 1-click sample) · **AI Electricity Cutback Coach** (3 tailored daily trims + 1-click Apply) · **AI Paper Bill Overbilling Auditor** (flags estimation errors + copies ready-to-file DISCO SDO complaint letter) · **Voice-First Urdu / English Assistant** (`EN-PK` / `اردو-PK`). |
| **Tab 3 — Solar, TOU & Report** | **Solar Net-Metering (`3/5/10 kW`) & UPS Charging Loss Simulator** · **24-Hour Peak (`6–10 PM`) / Off-Peak TOU Scheduler** · **Downloadable PNG Energy Report Card + `kg CO₂` Prevented**. |
| **Auth & Cloud Sync** | **Clerk Authentication** (`@clerk/react`) + **Supabase PostgreSQL** cloud sync (`ap-south-1`) with automatic `localStorage` guest fallback. |

---

## 3. Visual Tour

<p align="center">
  <img src="docs/images/01-desktop-hero-3d-meter.png" alt="WattGuard Desktop Hero and 3D Energy Meter" width="100%" />
</p>

| 6-Month Protected Shield & Pace Chart | AI Bill Auditor & Voice Assistant |
| :---: | :---: |
| ![6-Month Protected Shield](docs/images/02-protected-shield-pace-chart.png) | ![AI Auditor and Voice Assistant](docs/images/03-ai-auditor-voice.png) |

| Solar ROI, 24h Peak TOU & PNG Report | Full Urdu RTL Mode (`اردو`) |
| :---: | :---: |
| ![Solar ROI and TOU Scheduler](docs/images/04-solar-tou-report.png) | ![Urdu RTL Mode](docs/images/05-urdu-rtl-mode.png) |

<details>
<summary><strong>View Mobile Responsive Preview (375×812 — Verified 0 Horizontal Overflow)</strong></summary>
<br />
<p align="center">
  <img src="docs/images/06-mobile-responsive-375px.png" alt="WattGuard Mobile 375px Responsive View" width="320" />
</p>
</details>

---

## 4. System Architecture & Dual-AI Failover

<p align="center">
  <img src="docs/images/dual-ai-flow.svg" alt="Dual-AI Failover Flow" width="100%" />
</p>

```mermaid
flowchart LR
  User["User / Judge\n(Mobile 375px · Desktop 1280px+)"] --> SPA["React 19 + TypeScript + Tailwind v4\n+ React Three Fiber 3D Meter"]
  SPA -->|Optional Modal Sign-In| Clerk["Clerk Auth\n(@clerk/react)"]
  SPA -->|Upsert / Hydrate Profile| Supabase["Supabase Postgres\n(ap-south-1 · wattguard_meters)"]
  SPA -->|POST /api/ai/scan-meter\nPOST /api/ai/coach| Worker["Cloudflare Worker\n(Static Assets + Dual-AI Router)"]
  Worker -->|Primary / Failover| CF_AI["Cloudflare Workers AI\n(Llama 3.1 Fast + Llama 3.2 Vision)"]
  Worker <-->|429 / Quota Auto-Failover| Gemini["Google Gemini API\n(Server Secret GEMINI_API_KEY)"]
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete Dual-AI failover sequence diagram, performance budget, and 20-feature startup roadmap.

---

## 5. Database ERD Diagram

```mermaid
erDiagram
  CLERK_USER ||--o| WATTGUARD_METERS : owns
  WATTGUARD_METERS ||--|{ APPLIANCE_JSONB : contains
  WATTGUARD_METERS ||--|{ METER_LOG_JSONB : tracks

  CLERK_USER {
    text id PK "Clerk user_id"
    text email
    text full_name
  }

  WATTGUARD_METERS {
    uuid id PK
    text clerk_user_id UK "FK to Clerk user_id"
    text household_name
    integer previous_reading
    integer current_reading
    integer days_elapsed
    integer billing_cycle_days
    integer target_slab_units
    boolean is_protected_eligible
    integer roommate_count
    jsonb appliances
    jsonb meter_log
    jsonb six_month_history
    timestamptz updated_at
  }

  APPLIANCE_JSONB {
    text id
    text name
    integer watts
    integer quantity
    float currentHoursPerDay
    float targetHoursPerDay
  }

  METER_LOG_JSONB {
    text id
    integer dayOfCycle
    integer reading
    text dateLabel
  }
```

---

## 6. Demo Videos

- **Full Narrated Project Explainer (`1920×1080`, `86s`, Spoken Voiceover):** [`videos/wattguard-full-explainer.mp4`](videos/wattguard-full-explainer.mp4)
- **Motion Graphics Promo (`1920×1080`, `20s`):** [`videos/wattguard-motion-promo.mp4`](videos/wattguard-motion-promo.mp4)
- **Live App Walkthrough (`1920×1080`, `27.5s`):** [`videos/wattguard-walkthrough.mp4`](videos/wattguard-walkthrough.mp4)

---

## 7. Tech Stack & Folder Structure

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Three.js / React Three Fiber (`@react-three/fiber`)
- **Auth & Database:** Clerk (`@clerk/react`) + Supabase PostgreSQL (`@supabase/supabase-js`, DDL in `supabase/schema.sql`)
- **Edge Hosting & AI:** Cloudflare Workers (Static Assets + Dual-AI Router combining **Cloudflare Workers AI** & **Google Gemini API**)

<details>
<summary><strong>Expand Project Folder Tree</strong></summary>

```text
wattguard/
├── src/
│   ├── components/
│   │   ├── AIBillAuditor.tsx       # Overbilling detector & DISCO SDO complaint generator
│   │   ├── AICutbackCoach.tsx      # Dual-AI 3-step electricity cutback advisor
│   │   ├── AIMeterScanner.tsx      # Vision AI meter photo scanner + sample demo
│   │   ├── ApplianceSimulator.tsx  # Interactive sliders, custom devices & roommate split
│   │   ├── AuthControls.tsx        # Clerk Sign-In / UserButton + Supabase cloud sync
│   │   ├── BillBreakdownTable.tsx  # Itemized bill + per-roommate share
│   │   ├── EnergyMeter3D.tsx       # Code-split React Three Fiber 3D induction rotor
│   │   ├── EnergyReportCard.tsx    # Canvas PNG report card download + CO2 impact
│   │   ├── MeterCounter.tsx        # Backlit digital kWh drum counter
│   │   ├── MeterInputPanel.tsx     # Readings, billing cycle & daily log
│   │   ├── PaceChart.tsx           # 30-day actual vs. pace vs. plan SVG chart
│   │   ├── ProtectedShield.tsx     # 6-month protected streak & half-year penalty
│   │   ├── SlabCliffGauge.tsx      # Interactive horizontal slab cliff meter
│   │   ├── SolarUpsSimulator.tsx   # 3/5/10 kW Solar ROI & UPS battery loss estimator
│   │   ├── TouScheduler.tsx        # 24-hour Peak (6–10 PM) / Off-Peak scheduler
│   │   ├── VoiceAssistant.tsx      # Hands-free Urdu / English voice command parser
│   │   └── WhatsAppPlanModal.tsx   # English & Urdu WhatsApp group export
│   ├── lib/
│   │   ├── i18n.ts                 # EN / اردو translations & RTL WhatsApp generator
│   │   ├── lesco.ts                # Multi-DISCO progressive tariff engine
│   │   ├── presets.ts              # 3 realistic Pakistani household & hostel presets
│   │   └── supabase.ts             # Supabase Postgres client & cloud sync helpers
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── worker/
│   └── index.ts                    # Cloudflare Worker: SPA assets + Dual-AI failover API
├── supabase/
│   └── schema.sql                  # PostgreSQL DDL & Row-Level Security policy
├── docs/
│   ├── ARCHITECTURE.md             # Dual-AI failover sequence & 20-feature roadmap
│   └── images/                     # Animated SVG banners & 6 verified app screenshots
├── videos/                         # 1080p Motion Promo & Product Walkthrough MP4s
├── wrangler.jsonc                  # Cloudflare Workers & Workers AI configuration
└── .env.example                    # Safe environment variable template
```

</details>

---

## 8. Judge Quick-Test Guide (No Login Required)

1. Open **[https://wattguard.wattguard-pk.workers.dev](https://wattguard.wattguard-pk.workers.dev)** on desktop or mobile.
2. **Overview & Simulator (Tab 1):** Switch between the 3 sample households or switch DISCO (`LESCO` / `KE` / `IESCO`), click **Auto-fit under 200 kWh**, and watch the **3D Energy Rotor**, **Slab Cliff Meter**, **Pace Chart**, and **Bill Breakdown** update live. Toggle **اردو / EN** in the header and test **Copy text** in the WhatsApp section.
3. **AI Scanner, Auditor & Voice (Tab 2):** Click **Try sample LESCO meter** → **Apply reading**, click **Generate AI plan** (hits live Cloudflare Workers AI / Gemini failover), click **Test overbill case** → **Copy complaint letter**, and try any quick voice phrase (*"Meter reading 14390"*).
4. **Solar ROI, Peak TOU & Report (Tab 3):** Click **Download PNG report** to export a monthly summary card with `kg CO₂` prevented.
5. **Optional Cloud Sync:** Click **Sign in** (Clerk) to persist and reload your meter profile from **Supabase Postgres**.

---

## 9. Local Setup & Deployment

```bash
# 1. Install dependencies
npm install

# 2. Configure local environment (never commit .env.local)
cp .env.example .env.local

# 3. Run local dev server
npm run dev

# 4. Build & deploy to Cloudflare Workers
npm run build
npx wrangler deploy

# 5. (Optional) Set Gemini API key as a secure server-side Worker secret
npx wrangler secret put GEMINI_API_KEY
```
