<p align="center">
  <img src="docs/images/wattwise-hero.jpg" alt="WattWise — Electricity Bill Forensics & Digital Twin" width="100%" />
</p>

<h1 align="center">WattWise — Electricity Bill Forensics &amp; Digital Twin</h1>

<p align="center">
  <strong>Know where your electricity went.</strong><br/>
  Built for <strong>HLT-CA-04 (Climate Action — Electricity Bill Anomaly Investigation)</strong>.
</p>

<p align="center">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-0A0A0A?style=for-the-badge&logo=nextdotjs&logoColor=FACC15" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-0A0A0A?style=for-the-badge&logo=typescript&logoColor=3B82F6" />
  <img alt="Vitest" src="https://img.shields.io/badge/Tests-18%20Suites%20%7C%2082%20Passed-22C55E?style=for-the-badge" />
  <img alt="Bilingual" src="https://img.shields.io/badge/Language-EN%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%82%E0%A4%A6%E0%A5%80-FACC15?style=for-the-badge" />
</p>

---

**WattWise** helps hotels, hostels, and small businesses investigate unexpectedly high electricity bills with **deterministic math, strict evidence traceability, and zero hardware**.

It separates **longer billing periods** from **higher daily consumption**, links every claim to a permanent **`[E#]` Exhibit ID**, scans real bill images via **OCR with human review**, explains findings through a **Live 4-Member AI Council** (in **English or plain Hindi**), simulates practical fixes inside an interactive **3D Digital Twin**, and prepares **ready-to-send utility complaint drafts / maintenance checklists**.

> **Core Principle:** The deterministic TypeScript calculation engine is the single source of truth. AI is strictly an explanation layer — it cannot invent numbers, fabricate `[E#]` exhibits, or claim equipment faults from monthly bills alone.

---

## Product Screenshots

### 1. Overview Dashboard — Quick Answer (`EN | हिंदी`)
Immediately splits the `₹12,000` increase into **`₹6,000` extra billing days (`+6d`)** and **`₹6,000` higher daily usage (`+16.67%`)** — never double-counting overnight or room clues.

![WattWise Overview Dashboard in Hindi](docs/images/dashboard-quick-answer-hi.png)

### 2. Live 4-Agent AI Council — Plain Hindi Output
When `हिंदी` is toggled, the entire interface **and** the live Gemini/Groq 4-agent investigation respond in clear Devanagari Hindi while preserving exact numbers, room IDs, units, and `[E#]` references.

![WattWise Live 4-Agent AI Council in Hindi](docs/images/ai-council-hindi.png)

### 3. Electricity Bill OCR Scanner with Review & Overlap Guard
Upload PNG/JPG/WEBP/PDF electricity bills. Every extracted field displays its confidence score and requires manual review — nothing is auto-imported blindly, and overlapping billing periods are automatically caught.

![WattWise OCR Bill Scanner and Overlap Guard](docs/images/ocr-bill-review.png)

### 4. Hourly Consumption Heatmap & Reconciled Billing Ledger
24-hour × 6-month heatmap clearly highlights August's `00:00–05:00` overnight base-load jump alongside the full normalized ledger (`daily kWh = total kWh ÷ billing days`) and clickable `[E#]` Exhibit badges.

![WattWise Hourly Consumption Heatmap and Billing Ledger](docs/images/hourly-heatmap-ledger.png)

---

## Key Features

### Deterministic Forensics & Reconciled Dataset
- **6-Month Reconciled Hotel Demo (`data/hotel/*`):** GreenStay Hotel, Mumbai (`5` floors × `8` rooms = `40` rooms, `253` appliances, `4,512` hourly records). Exact `0.000000` kWh drift across monthly bills, hourly consumption, and operating schedules.
- **Explicit Anomaly Rules (Zero Hardcoding):**
  - Extended billing period: `billingDays > 32`
  - Overnight base-load spike: `00:00–05:00` avg kWh `> baseline × 1.25`
  - Unoccupied AC operation: `room.occupied === false && room.acHours > 1`
- **Strict Rupee Attribution (July → August):**
  - Total Increase: **`₹12,000 (+40.00%)`**
  - Extra Billing Days (`36` vs `30` days): **`₹6,000`**
  - Higher Normalized Daily Usage (`100 → 116.67 kWh/day`): **`₹6,000`**
  - Tariff Variance: **`₹0`**
  - *Sub-findings (overnight load & unoccupied rooms `204`, `207`, `302`, `305`) explain the `₹6,000` usage jump — never added on top of `₹12,000`.*

| Month | Days | Meter Reading | Total kWh | Daily kWh | Total Bill (₹10/kWh demo) |
|---|---:|---:|---:|---:|---:|
| March 2026 | 31 | `10,000 → 12,945` | 2,945 | 95.00 | ₹29,450 |
| April 2026 | 30 | `12,945 → 15,885` | 2,940 | 98.00 | ₹29,400 |
| May 2026 | 31 | `15,885 → 18,985` | 3,100 | 100.00 | ₹31,000 |
| June 2026 | 30 | `18,985 → 21,955` | 2,970 | 99.00 | ₹29,700 |
| July 2026 | 30 | `21,955 → 24,955` | 3,000 | 100.00 | ₹30,000 |
| **August 2026** | **36** | **`24,955 → 29,155`** | **4,200** | **116.67** | **₹42,000** |

### Real-World Inputs (Hostels, Hotels & Small Businesses)
- **CSV Upload with Column Alias Mapper:** Accepts `month`, `from_date`, `to_date`, `bill_days`, `units`, `kwh`, `consumption_kwh`, `amount`, `bill_amount`, `rate`, etc., validates missing values, duplicates, and overlaps locally in the browser.
- **1-Click Sample Presets in Upload Modal:** Instantly load **`Try Hostel CSV`** (`hostel-bills-aliases.csv` — 6 months, alias headers, 36-day spike) or **`Try Small Café CSV`** (`small-cafe-bills.csv` — 4 months, `₹11/kWh` commercial rate) to test both PS target settings in one click.
- **Electricity Bill OCR (`/api/ocr-bill`):** Extracts fields from PNG/JPG/WEBP/PDF bills via Gemini vision with confidence tags, editable review form, and overlap validation.
- **Permanent `[E#]` Exhibit System & Evidence Drawer:** Every metric, bill row, anomaly, user note, and assumption maps to a frozen Exhibit ID scoped to `investigationId`.

### Investigation, Bilingual UI & Resolution Workflow
- **Business Load & Equipment Check (`/investigation`):** Describe your building, add appliances (or leave watts/hours blank to auto-estimate), and compare modelled connected load vs actual billed `kWh/day`. Clearly tagged **`USER REPORTED ≠ METER EVIDENCE`**.
- **Live 4-Member AI Council (`POST /api/investigate`):**
  - `Forensics` + `Efficiency` run concurrently → `Skeptic` checks assumptions & double-counting → `Chief Auditor` delivers a plain-language summary.
  - Server-side Zod validation + citation guardrail strips any invented `[E#]` IDs.
  - Gemini primary (`gemini-3.5-flash-lite`) with automatic failover to Groq (`openai/gpt-oss-120b`), plus transparent deterministic fallback when no API key is set.
- **Global `EN | हिंदी` Toggle:** Switches navigation, dashboards, charts, questionnaire, 3D Digital Twin, Savings Lab, Executive Summary, Maintenance Checklist, and live AI Council output between English and plain Hindi — **without Marathi and without altering any numbers, room IDs, or `[E#]` IDs**.
- **Official Utility Complaint & Escalation Drafts (`Report / Send Finding`):** Generates ready-to-copy/download drafts routed to verified Indian portals (Adani Electricity Mumbai, Tata Power Mumbai, MSEDCL, BEST Undertaking), **National Consumer Helpline (`1915`)**, **MERC**, or a printable **EN / हिंदी Maintenance Staff Checklist**.

### Interactive 3D Digital Twin & Savings Lab (Zero AI Calls)
- **3D Hotel Twin + 2D Fallback (`/digital-twin`):** Floor isolation (`F1–F5`), Explode mode, heatmap overlay, Room `204` inspector, **Custom 3D Building Builder**, and **Optional Room Submeter CSV Upload**.
- **Savings Lab (`/savings`):** Phased **Draft Savings Plan** (`₹0` quick wins first), custom device brand catalog, interactive what-if sliders, editable BEE `~6%/°C` AC setpoint assumption, budget planner, and appliance comparator — all computed locally with zero AI calls.
- **1-Page Printable Executive Summary & 13-Section Audit Report (`/report`):** Export as **Print / Save PDF**, **Markdown (`.md`)**, or **Evidence JSON (`.json`)**.
- **Presenter Mode Bar:** Guided demo bar for quick judge walkthroughs (`1`–`5`, `PREV`, `NEXT`, `RESET`).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v3 (Neubrutalist design system: `Space Grotesk`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **State:** Zustand (immutable original dataset, independent simulation & language stores)
- **Visualization:** Recharts, `@xyflow/react`, Three.js / `@react-three/fiber` / `@react-three/drei`
- **Parsing & Validation:** Zod, Papa Parse
- **AI Providers:** Gemini (`gemini-3.5-flash-lite`) + automatic Groq failover (`openai/gpt-oss-120b`)
- **Testing:** Vitest (**18 test suites, 82 passing tests**)

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Optional: Enable Live AI Council & Bill OCR
Create `.env.local` in the project root (gitignored — never commit secrets):

```env
# Primary LLM + Vision OCR (OpenAI-compatible Gemini endpoint)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

# Optional automatic failover for AI Council
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b

# Optional tertiary provider
# OPENAI_API_KEY=your_openai_api_key
# OPENAI_MODEL=gpt-4o-mini
```

Without API keys, WattWise runs cleanly in clearly labeled deterministic fallback mode.

### 3. Start the app
```bash
npm run dev
```

| Route | Purpose |
|---|---|
| `/` | Landing page with animated 3D meter breakdown |
| `/dashboard` | Overview, Quick Answer, CSV upload, 1-click presets, OCR, charts, tariff breakdown |
| `/investigation` | Business/equipment load check, Live 4-Agent AI Council, Causal Evidence Graph |
| `/digital-twin` | 3D/2D Digital Twin, Custom Building Builder, Room Submeter CSV upload |
| `/savings` | Draft Savings Plan, quick-win actions, sliders, budget tiers, brand comparator |
| `/report` | 1-Page Executive Summary, 13-section forensic dossier, PDF/MD/JSON & complaint drafts |

### 4. Verify tests, types & build
```bash
npm test
npm run typecheck
npm run build
```

---

## Ready-to-Use Test Samples (`samples/`)

| File | What It Tests |
|---|---|
| `samples/csv/hotel-bills-standard.csv` | Standard 6-month commercial hotel CSV (36-day bill + spike) |
| `samples/csv/hostel-bills-aliases.csv` | Column alias mapper (`month`, `consumption_kwh`, `amount`, etc.) — also available 1-click in modal |
| `samples/csv/small-cafe-bills.csv` | Small commercial café (4 months, `₹11/kWh`) — also available 1-click in modal |
| `samples/csv/room-submeters-sample.csv` | Optional room-level submeter upload for the 3D Digital Twin |
| `samples/ocr-bills/greenstay-september-2026-bill.png` | Clean non-overlapping OCR bill that appends to the Hotel Demo |
| `samples/ocr-bills/sunrise-residency-july-2026-bill.png` | Overlapping-period OCR bill (tests overlap guard rejection) |
| `samples/ocr-bills/sunrise-residency-august-2026-bill.png` | Extended-period OCR bill (`36` days) |

---

## Project Structure

```text
├── app/
│   ├── api/investigate/          # Live 4-Agent AI Council (EN / हिंदी) + citation guardrails
│   ├── api/ocr-bill/             # Electricity bill OCR extraction API
│   ├── dashboard/                # Overview, Quick Answer, Charts, Tariff, Ledger
│   ├── investigation/            # Questionnaire, AI Council, Causal Evidence Graph
│   ├── digital-twin/             # 3D/2D Twin, Custom Builder, Room CSV Upload
│   ├── savings/                  # Draft Savings Plan, Simulator, Brand Comparator
│   └── report/                   # Executive Summary, 13-section Dossier, Exports
├── components/                   # Neubrutalist UI, charts, 3D scene, OCR & report modals
├── data/
│   ├── hotel/                    # Reconciled 6-month GreenStay Hotel synthetic dataset
│   ├── appliance-alternatives/   # Brand & energy-rating catalog
│   └── utilities/                # Verified official Indian DISCOM portals & helplines
├── docs/images/                  # README hero banner & real UI screenshots
├── lib/
│   ├── ai/                       # 4-agent prompts, schemas, failover client & fallbacks
│   ├── calculations/             # Normalization, anomalies, attribution, tariff, [E#] exhibits
│   ├── csv/                      # Bill/room parsers, alias mapper & 1-click sample presets
│   ├── i18n/                     # Global EN | हिंदी dictionaries & dynamic display translators
│   ├── recommendations/          # Dataset-backed conservation actions
│   ├── report/                   # Markdown dossier & DISCOM/CGRF/checklist draft builders
│   └── simulation/               # 3D room sim, savings lab, savings plan & custom building
├── samples/                      # Validated CSVs & synthetic OCR bill images
├── store/                        # Zustand stores (investigation, simulation, language)
└── tests/                        # 18 Vitest suites (82 tests)
```

> **Note:** `data/hotel/bills.csv` includes meter-reading and sanctioned-load columns (`consumer_number`, `meter_id`, `previous_reading_kwh`, `current_reading_kwh`, `sanctioned_load_kw`, `max_demand_kw`). Do not blindly overwrite it with the older `scripts/generate-hotel-dataset.mjs` script.

---

## Research Anchor & Disclaimers

- **Research Anchor (BEE):** Bureau of Energy Efficiency, Ministry of Power, Government of India — [Energy Efficiency in Buildings](https://beeindia.gov.in/show_content.php?level=1&lid=5&ls_id=111)
- **Synthetic Data Notice:** All demo hotel records, hourly profiles, occupancy logs, and `samples/` OCR bills are synthetic demonstration data labeled `SYNTHETIC DEMO DATA`.
- **Projected Savings Notice:** *All simulator, comparator, and budget planner outputs are estimated projections based on editable assumptions (such as `~6%/°C` AC setpoint savings). Actual electricity reductions have not been measured or independently verified.*
- **Diagnostic Boundary:** Monthly electricity bills alone cannot prove specific appliance faults. Flagged patterns are investigation leads pending physical inspection by qualified staff.
- **No Auto-Submission:** Utility complaint and escalation drafts are generated locally for the user to review and submit directly on official portals — WattWise never claims to file complaints on a user's behalf.
