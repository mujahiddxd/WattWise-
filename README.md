# WattWise — Electricity Bill Forensics & Digital Twin

> **Know where your electricity went.**  
> Built for **HLT-CA-04 (Climate Action — Electricity Bill Anomaly Investigation)**.

WattWise is an evidence-first web application that helps hotels, hostels, and small businesses understand unexpectedly high electricity bills. It separates **billing-period changes** from **actual daily consumption increases**, traces every number to a permanent **`[E#]` Exhibit ID**, runs a **Four-Member AI Council** with strict citation guardrails, and lets operators simulate conservation actions inside an interactive **3D Digital Twin** before spending money.

---

## Core Problem & Approach

A higher electricity bill does not automatically mean inefficient equipment. A bill can rise because of:
1. A **longer billing period** (more days covered)
2. **Higher normalized daily consumption** (more kWh/day)
3. **Changed operating hours or schedules** (e.g., overnight base-load or unattended cooling)
4. **Tariff component differences** (energy charge, fixed charge, FAC, electricity duty)

WattWise uses a **deterministic calculation engine** as the single source of truth. AI is strictly an explanatory layer—it cannot invent numbers, fabricate evidence records, or claim equipment faults from monthly bills alone.

---

## Key Features (Stage 1 — Complete Hotel Demo)

### 1. Reconciled 6-Month Hotel Dataset (`data/hotel/*`)
- **Building:** GreenStay Hotel, Mumbai (5 floors × 8 rooms = 40 guest rooms + Reception, Kitchen, Corridors)
- **Inventory:** 253 unique appliances (`30` ACs, `40` ceiling fans, `120` LED lights, `40` TVs, `20` water heaters, `3` refrigerators)
- **Hourly Data:** 4,512 hourly records (`188 days × 24 hours`)
- **Exact Reconciliation:** Every month reconciles to **`0.000000` kWh drift** across `bills.csv`, `hourly-consumption.csv`, and `operating-schedules.json`
- **All synthetic records are clearly labeled `SYNTHETIC DEMO DATA`.**

| Month | Days | Total kWh | Daily kWh | Total Bill (₹10/kWh demo) |
|---|---:|---:|---:|---:|
| March 2026 | 31 | 2,945 | 95.00 | ₹29,450 |
| April 2026 | 30 | 2,940 | 98.00 | ₹29,400 |
| May 2026 | 31 | 3,100 | 100.00 | ₹31,000 |
| June 2026 | 30 | 2,970 | 99.00 | ₹29,700 |
| July 2026 | 30 | 3,000 | 100.00 | ₹30,000 |
| **August 2026** | **36** | **4,200** | **116.67** | **₹42,000** |

**Strict Rupee Attribution (July → August):**
- Total Bill Increase: **₹12,000 (+40.00%)**
- Extended Billing Period (`36` vs `30` days): **₹6,000** (explained)
- Higher Normalized Daily Usage (`+16.67%`): **₹6,000** (investigate)
- Tariff Variance: **₹0**
- *Sub-findings (never added on top of ₹12,000):* Overnight base-load jump (`00:00–05:00`) and ACs operating in unoccupied rooms (`204`, `207`, `302`, `305` = `12.6 kWh/day` / `₹4,536` over 36 days).

### 2. Permanent `[E#]` Exhibit System & Evidence Drawer
- Every billing row, normalized metric, attribution item, anomaly flag, user input, and BEE reference receives a deterministic, frozen Exhibit ID (`[E1]`, `[E2]`, …) scoped to `investigationId`.
- Clicking any **`[E#]`** badge anywhere in the app opens a slide-over **Evidence Drawer** showing its source type, exact formula, and raw record JSON.

### 3. Overview Dashboard (`/dashboard`) & CSV Upload
- 6 KPI cards with inline `[E#]` badges
- 5 Neubrutalist charts: Six-Month Expense, Daily Normalized Consumption, Rupee Attribution Waterfall, Appliance Daily Breakdown, and 24-Hour × 6-Month Heatmap
- Expandable **Configurable Tariff Breakdown** (flat editable ₹10/kWh demo rate OR itemized Energy Charge, prorated Fixed Charge, FAC, and Electricity Duty %)
- **CSV Upload with Alias Mapper:** Supports common column aliases (`month`, `from_date`, `to_date`, `bill_days`, `units`, `kwh`, `consumption_kwh`, `amount`, `bill_amount`, `rate`), detects missing values, duplicates, invalid day counts, and overlapping dates, and falls back honestly to a **Building-Level View Only** for whole-building CSVs without room data.

### 4. Contextual Questionnaire & Four-Member AI Council (`/investigation`)
- Max **3 conditional questions** (plus Skip), clearly labeled **`USER REPORTED ≠ METER EVIDENCE`**
- Single endpoint `POST /api/investigate`:
  1. **Forensics Agent** + **Tariff & Efficiency Agent** run concurrently
  2. **Skeptic Agent** challenges unsupported assumptions and prevents double-counting
  3. **Chief Auditor** consolidates the verdict and prioritizes zero-cost checks
- **Strict Citation Guardrail:** Zod-validated structured outputs; server strips any invented `[E#]` IDs before returning.
- **Live AI + Transparent Fallback:** Supports Gemini (`gemini-3.5-flash-lite` via OpenAI-compatible endpoint) with automatic failover to Groq (`openai/gpt-oss-120b`), or OpenAI (`gpt-4o-mini`). Without API keys, displays a clearly labeled deterministic demo/calculation fallback—never disguised as live AI.
- **Interactive Causal Evidence Graph (`@xyflow/react`):** Click any node or `[E#]` chip to open its underlying evidence.

### 5. Interactive 3D Hotel Digital Twin (`/digital-twin`)
- Built with **React Three Fiber + Drei** in a bright Neubrutalist architectural style (matte materials, crisp `#0A0A0A` outlines, `#F4F1EA` background)
- Floor isolation (`F1`–`F5`), vertical **Explode** view, heatmap toggle, **Room Inspector**, and a **2D Floor-Grid Fallback** (toggleable & automatic on WebGL errors)
- **Custom 3D Building Builder:** Configure any `1–8` floors × `2–10` rooms/floor building with AC/water heater/common area options and live **Expected vs Actual Bill Gap** detection
- **Optional Room-Level Submeter CSV Upload:** Upload `room_number, occupied, ac_hours, measured_kwh` (aliases supported) to upgrade the 3D twin from modelled estimates to real uploaded room records
- Room-level visuals are explicitly labeled as `Modelled Room-Level Estimates (Synthetic)`, `User-Configured Modelled Estimate`, or `Uploaded Room Submeter Data`.

### 6. Savings Lab (`/savings`) — Zero AI Calls
- **Appliance Comparator:** Compare existing units against efficient alternatives (monthly/annual kWh, ₹ savings, investment, payback months)
- **Conservation Simulator:** Interactive sliders for AC hours, AC setpoint shift (editable BEE `6%/°C` modeling assumption), fan/AC fleet swaps, lighting/water heater duration, and occupancy—updating locally without re-running AI
- **Budget-Based Savings Planner:** Preset (`₹0`, `₹5,000`, `₹10,000`, `₹25,000`, `₹50,000`) and custom budgets prioritizing zero-cost operational actions first

### 7. Audit Report (`/report`) & Presenter Mode
- 13-section forensic dossier exportable via **Print / Save PDF**, **Download Markdown (`.md`)**, and **Evidence JSON (`.json`)**
- Floating **Presenter Mode Bar** (`[1]`–`[5]`, `[PREV]`, `[NEXT]`, `[RESET]`) for 7-minute live demos

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v3 (Neubrutalist design system: `Space Grotesk`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **State:** Zustand (immutable original data, single-run investigation state, independent simulation state)
- **Visualization:** Recharts, `@xyflow/react`, Three.js / `@react-three/fiber` / `@react-three/drei`
- **Validation & Parsing:** Zod, Papa Parse
- **Testing:** Vitest (`10` test suites, `39` passing tests)
- **Architecture:** Pure Next.js + TypeScript monolith (no Python backend, no database, no IoT dependencies)

---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Optional: Enable Live 4-Agent AI Council
Create a `.env.local` file in the project root (never commit this file):

```env
# Primary (OpenAI-compatible Gemini endpoint)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

# Optional automatic failover
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b

# Optional tertiary provider
# OPENAI_API_KEY=your_openai_api_key
# OPENAI_MODEL=gpt-4o-mini
```

If no API keys are provided, WattWise runs cleanly in clearly labeled deterministic fallback mode.

### 3. Run the development server
```bash
npm run dev
```

Open:
- Landing Page: `http://localhost:3000`
- Overview Dashboard: `http://localhost:3000/dashboard`
- Investigation & AI Council: `http://localhost:3000/investigation`
- 3D Digital Twin: `http://localhost:3000/digital-twin`
- Savings Lab: `http://localhost:3000/savings`
- Audit Report: `http://localhost:3000/report`

### 4. Run tests, typecheck & build
```bash
npm test
npm run typecheck
npm run build
```

### 5. Regenerate the Hotel dataset
```bash
node scripts/generate-hotel-dataset.mjs
```

---

## Project Structure

```text
├── app/
│   ├── page.tsx                  # Landing page
│   ├── dashboard/                # Overview dashboard & CSV upload
│   ├── investigation/            # Questionnaire, 4-Agent AI Council, Causal Graph
│   ├── digital-twin/             # 3D/2D Hotel Twin, Custom Builder, Room CSV Upload
│   ├── savings/                  # Comparator, Simulator, Budget Planner
│   ├── report/                   # Printable PDF, .md, and .json Audit Report
│   └── api/
│       ├── hotel-data/           # Deterministic hotel engine endpoint
│       └── investigate/          # 4-Agent AI Council endpoint
├── components/                   # Reusable UI, charts, 3D scene, modals
├── data/hotel/                   # Reconciled 6-month synthetic hotel dataset
├── lib/
│   ├── calculations/             # Normalization, anomalies, attribution, tariff, [E#] exhibits
│   ├── ai/                       # Forensics, Efficiency, Skeptic, Auditor & guardrails
│   ├── csv/                      # Bill & Room CSV parsers with alias mapping
│   ├── recommendations/          # Dataset-backed conservation actions
│   ├── simulation/               # Hotel 3D sim, savings lab, custom building generator
│   └── report/                   # 13-section Markdown report builder
├── store/                        # Zustand stores (investigation & simulation)
├── scripts/                      # Canonical deterministic dataset generator
├── types/                        # Shared TypeScript interfaces
└── tests/                        # 10 Vitest test suites (39 tests)
```

---

## Roadmap

- **Stage 1 — GreenStay Hotel Demo:** Complete (Dashboard, CSV Upload, AI Council, Causal Graph, 3D Digital Twin, Custom Building Builder, Room Submeter CSV, Savings Lab, Audit Report, Presenter Mode)
- **Stage 2 — PixelPlay Gaming Café Demo:** Planned next (20-station 3D environment, idle power anomalies, Automatic Sleep Mode simulator)

---

## Research Anchor & Disclaimers

- **Research Anchor (BEE):** Bureau of Energy Efficiency, Ministry of Power, Government of India — [Energy Efficiency in Buildings](https://beeindia.gov.in/show_content.php?level=1&lid=5&ls_id=111)
- **Synthetic Data Notice:** All sample hotel bills, hourly profiles, occupancy logs, and appliance specifications are synthetic demonstration records labeled `SYNTHETIC DEMO DATA`.
- **Projected Savings Notice:** *All simulator, comparator, and budget planner outputs are estimated projections based on editable assumptions. Actual electricity reductions have not been measured or independently verified.*
- **Diagnostic Boundary:** Monthly electricity bills alone cannot prove specific appliance defects. Flagged patterns are investigation leads pending physical inspection by qualified personnel.
- **AI Assistance Disclosure:** Significant portions of this prototype were built with AI coding assistance and reviewed/tested via deterministic unit and reconciliation tests.
