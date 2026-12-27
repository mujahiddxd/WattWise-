export type ConsumerCategory =
  | "commercial_lt"
  | "hostel_pg"
  | "small_business"
  | "residential"
  | "other";

export interface ConsumerCategoryOption {
  value: ConsumerCategory;
  labelEn: string;
  labelHi: string;
  noteEn: string;
  noteHi: string;
}

export const CONSUMER_CATEGORIES: ConsumerCategoryOption[] = [
  {
    value: "commercial_lt",
    labelEn: "Commercial LT (Hotel / Office)",
    labelHi: "कमर्शियल LT (होटल / ऑफिस)",
    noteEn: "Typically includes Energy Charge + Demand/Fixed Charge + FAC + Duty.",
    noteHi: "सामान्यतः ऊर्जा शुल्क + डिमांड/फिक्स्ड शुल्क + FAC + बिजली ड्यूटी शामिल होती है।",
  },
  {
    value: "hostel_pg",
    labelEn: "Hostel / PG / Institution",
    labelHi: "हॉस्टल / PG / संस्थान",
    noteEn: "Check your bill category — hostels may be billed on residential, institutional, or commercial slabs.",
    noteHi: "अपने बिल की श्रेणी जांचें — हॉस्टल पर आवासीय, संस्थान या कमर्शियल स्लैब लागू हो सकता है।",
  },
  {
    value: "small_business",
    labelEn: "Small Business / Café / Shop",
    labelHi: "छोटा व्यवसाय / कैफे / दुकान",
    noteEn: "Often billed on LT-II commercial slabs; verify sanctioned load to avoid demand penalties.",
    noteHi: "अक्सर कमर्शियल स्लैब लागू होता है; पेनल्टी से बचने के लिए स्वीकृत लोड जांचें।",
  },
  {
    value: "residential",
    labelEn: "Residential / Flat / House",
    labelHi: "आवासीय / फ्लैट / घर",
    noteEn: "Usually telescopic unit slabs (rates rise with monthly kWh usage).",
    noteHi: "आमतौर पर स्लैब के अनुसार दरें (अधिक यूनिट पर अधिक प्रति यूनिट दर)।",
  },
  {
    value: "other",
    labelEn: "Other / Not Sure",
    labelHi: "अन्य / पक्का नहीं",
    noteEn: "Verify exact category and charges printed on your electricity bill.",
    noteHi: "सटीक श्रेणी और शुल्क के लिए अपना प्रिंटेड बिजली बिल देखें।",
  },
];

import type { TariffConfig } from "@/types";
import { roundTo } from "@/lib/calculations/normalization";

export const DISCOM_NAMES_HI: Record<string, string> = {
  "adani-mumbai": "अडानी इलेक्ट्रिसिटी मुंबई",
  "tata-mumbai": "टाटा पावर (मुंबई वितरण)",
  msedcl: "महावितरण (MSEDCL)",
  "best-mumbai": "बेस्ट अंडरटेकिंग (BEST)",
  other: "अन्य राज्य / बिजली कंपनी",
};

const DISCOM_BASE_ENERGY: Record<
  string,
  { name: string; energy: number; fixed: number; fac: number; dutyPct: number }
> = {
  "adani-mumbai": {
    name: "Adani Electricity Mumbai",
    energy: 8.15,
    fixed: 1200,
    fac: 0.7,
    dutyPct: 16,
  },
  "tata-mumbai": {
    name: "Tata Power Mumbai",
    energy: 7.45,
    fixed: 1100,
    fac: 0.6,
    dutyPct: 16,
  },
  msedcl: {
    name: "MSEDCL (Mahavitaran)",
    energy: 9.2,
    fixed: 1350,
    fac: 0.85,
    dutyPct: 16,
  },
  "best-mumbai": {
    name: "BEST Undertaking",
    energy: 7.9,
    fixed: 1050,
    fac: 0.65,
    dutyPct: 16,
  },
  other: {
    name: "Other DISCOM",
    energy: 8.0,
    fixed: 1000,
    fac: 0.5,
    dutyPct: 16,
  },
};

const CATEGORY_MULTIPLIER: Record<
  ConsumerCategory,
  { energyDelta: number; fixedMult: number; label: string }
> = {
  commercial_lt: { energyDelta: 0.8, fixedMult: 1.25, label: "Commercial LT" },
  small_business: { energyDelta: 0.4, fixedMult: 1.0, label: "Small Business" },
  hostel_pg: { energyDelta: -0.35, fixedMult: 0.85, label: "Hostel / PG" },
  residential: { energyDelta: -1.65, fixedMult: 0.35, label: "Residential" },
  other: { energyDelta: 0, fixedMult: 1.0, label: "General" },
};

/**
 * Returns an ILLUSTRATIVE, EDITABLE itemized tariff starting template for the
 * selected DISCOM × consumer category. Never claimed as an exact utility slab
 * order; users should verify against their printed electricity bill.
 */
export function getIllustrativeTariffTemplate(
  discomId: string,
  category: ConsumerCategory
): TariffConfig {
  const base = DISCOM_BASE_ENERGY[discomId] ?? DISCOM_BASE_ENERGY.other;
  const cat = CATEGORY_MULTIPLIER[category] ?? CATEGORY_MULTIPLIER.other;
  const energyChargePerKwh = roundTo(Math.max(3, base.energy + cat.energyDelta), 2);
  const fixedChargePerCycleInr = Math.round(base.fixed * cat.fixedMult);

  return {
    mode: "itemized",
    flatRatePerKwh: 10,
    energyChargePerKwh,
    fixedChargePerCycleInr,
    fuelAdjustmentChargePerKwh: base.fac,
    electricityDutyPercent: base.dutyPct,
    tariffLabel: `Illustrative ${base.name} · ${cat.label} (Editable)`,
    isEditableAssumption: true,
  };
}
