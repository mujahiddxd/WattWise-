export interface CsvSamplePreset {
  id: "hostel_aliases" | "small_cafe";
  fileName: string;
  labelEn: string;
  labelHi: string;
  tagEn: string;
  tagHi: string;
  csv: string;
}

export const CSV_SAMPLE_PRESETS: CsvSamplePreset[] = [
  {
    id: "hostel_aliases",
    fileName: "hostel-bills-aliases.csv",
    labelEn: "Try Hostel CSV",
    labelHi: "हॉस्टल CSV आज़माएं",
    tagEn: "6 mo · Alias columns · 36d spike",
    tagHi: "6 माह · अलग कॉलम नाम · 36 दिन",
    csv: [
      "month,from_date,to_date,bill_days,consumption_kwh,amount,rate",
      "March 2026,2026-03-01,2026-03-31,31,930,9300,10",
      "April 2026,2026-04-01,2026-04-30,30,900,9000,10",
      "May 2026,2026-05-01,2026-05-31,31,992,9920,10",
      "June 2026,2026-06-01,2026-06-30,30,900,9000,10",
      "July 2026,2026-07-01,2026-07-30,30,900,9000,10",
      "August 2026,2026-07-31,2026-09-04,36,1368,13680,10",
    ].join("\n"),
  },
  {
    id: "small_cafe",
    fileName: "small-cafe-bills.csv",
    labelEn: "Try Small Café CSV",
    labelHi: "छोटा कैफे CSV आज़माएं",
    tagEn: "4 mo · Commercial ₹11/kWh",
    tagHi: "4 माह · कमर्शियल ₹11/kWh",
    csv: [
      "bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr,tariff_rate_per_kwh,tariff_category",
      "May 2026,2026-05-01,2026-05-31,31,620,6820,11,Small Commercial",
      "June 2026,2026-06-01,2026-06-30,30,600,6600,11,Small Commercial",
      "July 2026,2026-07-01,2026-07-30,30,630,6930,11,Small Commercial",
      "August 2026,2026-07-31,2026-08-30,31,930,10230,11,Small Commercial",
    ].join("\n"),
  },
];
