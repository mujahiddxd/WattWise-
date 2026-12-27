# WattWise Sample Test Data

All files in this folder are **SYNTHETIC DEMO / TEST DATA** created strictly for testing WattWise CSV uploads, alias mapping, room submeters, and electricity bill OCR scanning. They are **not** real utility bills.

## 1. Monthly Bills CSVs (`samples/csv/`)

| File | Purpose | What to Expect |
|---|---|---|
| `hotel-bills-standard.csv` | Canonical 6-month bill CSV (Mar–Aug 2026, with consumer no., meter ID, readings, demand) | August jumps `₹18,000 → ₹27,000` (`+₹9,000`: **`₹3,600`** extra 6 days + **`₹5,400`** higher daily usage) |
| `hostel-bills-aliases.csv` | Tests column alias mapper (`month`, `from_date`, `to_date`, `bill_days`, `consumption_kwh`, `amount`, `rate`) | Shows alias mapping chips before import; August jumps `₹9,000 → ₹13,680` (`+26.67%` daily) |
| `small-cafe-bills.csv` | Non-hotel small business CSV (4 months, `₹11/kWh`) | Normal 31-day billing period with a genuine usage jump (`21 → 30 kWh/day`) |

## 2. Optional Room-Level Submeter CSV (`samples/csv/`)

| File | Purpose | What to Expect |
|---|---|---|
| `room-submeters-sample.csv` | 8 rooms across 2 floors (`room_number`, `floor`, `occupied`, `ac_hours`, `measured_kwh`, `ac_power_watts`) | Upload on `/digital-twin` → **Rooms `103` and `202` glow RED** (unoccupied with AC > 1 hr/day) |

## 3. Sample Electricity Bill Images for OCR (`samples/ocr-bills/`)

Upload either or both on `/dashboard` → **Upload CSV** → **Scan Bill (OCR)** tab:

| File | Key Extracted Values |
|---|---|
| `greenstay-september-2026-bill.png` | **Use this directly on the loaded GreenStay Hotel demo (no overlap!)** — `September 2026`, `2026-09-05` → `2026-10-04` (`30` days), `3,120 kWh` (`29,155 → 32,275`), **`₹31,200`**, `GS-MUM-1042`, `MTR-88412` |
| `sunrise-residency-july-2026-bill.png` | `July 2026`, `2026-07-01` → `2026-07-30` (`30` days), `1,800 kWh` (`11,643 → 13,443`), **`₹18,000`**, `SR-MUM-2041`, `MTR-55102` (use with a non-overlapping CSV, e.g., upload first rows or test overlap detection!) |
| `sunrise-residency-august-2026-bill.png` | `August 2026`, `2026-07-31` → `2026-09-04` (`36` days), `2,700 kWh` (`13,443 → 16,143`), **`₹27,000`**, `SR-MUM-2041`, `MTR-55102` |

Note: Uploading `sunrise-residency-july-2026-bill.png` while the GreenStay Hotel demo (`2026-03-01` → `2026-09-04`) is already loaded intentionally triggers WattWise's **date-overlap guard**. To append directly onto GreenStay Hotel with zero overlap, upload **`greenstay-september-2026-bill.png`**!
