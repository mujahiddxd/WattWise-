"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
} from "recharts";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { formatInr } from "@/lib/calculations/format";
import { calculateApplianceEnergy } from "@/lib/calculations/appliance-energy";
import { useLanguageStore } from "@/store/languageStore";
import type {
  ApplianceRecord,
  AttributionResult,
  HourlyConsumptionRecord,
  NormalizedBillRecord,
  OperatingSchedulesFile,
} from "@/types";

interface DashboardChartsProps {
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult | null;
  hourlyConsumption: HourlyConsumptionRecord[];
  appliances: ApplianceRecord[];
  operatingSchedules: OperatingSchedulesFile | null;
  isHotelDemo: boolean;
}

const SHORT_LABEL = (label: string) => label.replace(/\s+\d{4}$/, "").slice(0, 3).toUpperCase();

function BrutalTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: Record<string, unknown> }>;
  label?: string;
  formatter?: (val: number, name: string, raw?: Record<string, unknown>) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="border-2 border-[#0A0A0A] bg-white p-2 font-mono text-xs shadow-[4px_4px_0px_#0A0A0A]">
      <p className="font-bold uppercase text-[#0A0A0A]">{label}</p>
      {payload.map((entry, idx) => {
        const val = Number(entry.value ?? 0);
        const name = String(entry.name ?? "");
        if (name === "base") return null;
        return (
          <p key={idx} className="mt-0.5 tabular-nums-mono text-[#0A0A0A]">
            {name}:{" "}
            <span className="font-bold">
              {formatter ? formatter(val, name, entry.payload) : val.toLocaleString("en-IN")}
            </span>
          </p>
        );
      })}
    </div>
  );
}

export function DashboardCharts({
  normalizedBills,
  attribution,
  hourlyConsumption,
  appliances,
  operatingSchedules,
  isHotelDemo,
}: DashboardChartsProps) {
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";
  const latestLabel = normalizedBills[normalizedBills.length - 1]?.billLabel;

  // 1 & 2. Six-month expense + daily normalized consumption
  const monthlyData = normalizedBills.map((b) => ({
    label: SHORT_LABEL(b.billLabel),
    fullLabel: b.billLabel,
    bill: b.totalBillInr,
    dailyKwh: b.dailyKwh,
    days: b.billingDays,
    isCurrent: b.billLabel === latestLabel,
  }));

  // 3. Rupee Attribution Waterfall (use barColor instead of fill so Recharts 3
  // does not paint the transparent offset base bar with the step's color)
  const waterfallData = attribution
    ? [
        {
          step: SHORT_LABEL(attribution.previousBillLabel),
          base: 0,
          amount: attribution.previousBillInr,
          display: attribution.previousBillInr,
          barColor: "#0A0A0A",
        },
        {
          step: hi ? "+दिन" : "+DAYS",
          base: Math.min(attribution.previousBillInr, attribution.previousBillInr + attribution.billingPeriodImpactInr),
          amount: Math.abs(attribution.billingPeriodImpactInr),
          display: attribution.billingPeriodImpactInr,
          barColor: "#3B82F6",
        },
        {
          step: hi ? "+खपत" : "+USAGE",
          base: Math.min(
            attribution.previousBillInr + attribution.billingPeriodImpactInr,
            attribution.previousBillInr + attribution.billingPeriodImpactInr + attribution.usageIncreaseImpactInr
          ),
          amount: Math.abs(attribution.usageIncreaseImpactInr),
          display: attribution.usageIncreaseImpactInr,
          barColor: "#FF4D4D",
        },
        {
          step: hi ? "दर" : "TARIFF",
          base: Math.min(
            attribution.currentBillInr - attribution.tariffVarianceImpactInr,
            attribution.currentBillInr
          ),
          amount: Math.abs(attribution.tariffVarianceImpactInr),
          display: attribution.tariffVarianceImpactInr,
          barColor: "#A855F7",
        },
        {
          step: SHORT_LABEL(attribution.currentBillLabel),
          base: 0,
          amount: attribution.currentBillInr,
          display: attribution.currentBillInr,
          barColor: "#FACC15",
        },
      ]
    : [];

  // 4. Hourly Heatmap (average kWh per hour of day for each month)
  const heatmapMonths: Array<{ label: string; short: string; avgByHour: number[] }> = [];
  let maxHourAvg = 0.01;
  if (isHotelDemo && hourlyConsumption.length > 0) {
    const byMonth = new Map<string, Array<{ sum: number; count: number }>>();
    for (const row of hourlyConsumption) {
      let arr = byMonth.get(row.billLabel);
      if (!arr) {
        arr = Array.from({ length: 24 }, () => ({ sum: 0, count: 0 }));
        byMonth.set(row.billLabel, arr);
      }
      arr[row.hour].sum += row.kwh;
      arr[row.hour].count += 1;
    }
    for (const b of normalizedBills) {
      const arr = byMonth.get(b.billLabel);
      if (!arr) continue;
      const avgByHour = arr.map((x) => (x.count > 0 ? x.sum / x.count : 0));
      maxHourAvg = Math.max(maxHourAvg, ...avgByHour);
      heatmapMonths.push({
        label: b.billLabel,
        short: SHORT_LABEL(b.billLabel),
        avgByHour,
      });
    }
  }

  const heatColor = (val: number, isOvernight: boolean) => {
    const ratio = val / maxHourAvg;
    if (isOvernight && val >= 3.5) return "#FF4D4D";
    if (ratio >= 0.78) return "#FF4D4D";
    if (ratio >= 0.58) return "#FB923C";
    if (ratio >= 0.40) return "#FACC15";
    return "#22C55E";
  };

  // 5. Appliance Consumption Breakdown (daily kWh: previous vs current month)
  const applianceBreakdown: Array<{ name: string; prev: number; curr: number }> = [];
  if (isHotelDemo && operatingSchedules && normalizedBills.length >= 2) {
    const appMap = new Map(appliances.map((a) => [a.id, a]));
    const prevLabel = normalizedBills[normalizedBills.length - 2].billLabel;
    const currLabel = normalizedBills[normalizedBills.length - 1].billLabel;
    const typeNames: Record<string, string> = hi
      ? {
          ac: "AC",
          fan: "पंखे",
          water_heater: "गीज़र",
          refrigerator: "फ्रिज",
          tv: "TV",
          led: "LED",
        }
      : {
          ac: "ACs",
          fan: "Fans",
          water_heater: "Geysers",
          refrigerator: "Fridges",
          tv: "TVs",
          led: "LEDs",
        };

    const sumByType = (label: string) => {
      const res: Record<string, number> = {};
      const month = operatingSchedules.months[label];
      if (!month) return res;
      for (const s of month.schedules) {
        const app = appMap.get(s.applianceId);
        if (!app) continue;
        res[app.type] =
          (res[app.type] ?? 0) + calculateApplianceEnergy(app.avgOperatingPowerWatts, s.dailyOperatingHours, 1);
      }
      return res;
    };

    const prevMap = sumByType(prevLabel);
    const currMap = sumByType(currLabel);
    Object.keys(typeNames).forEach((t) => {
      applianceBreakdown.push({
        name: typeNames[t],
        prev: Number((prevMap[t] ?? 0).toFixed(2)),
        curr: Number((currMap[t] ?? 0).toFixed(2)),
      });
    });
  }

  return (
    <div className="space-y-6">
      {/* Row 1: Expense & Normalized Daily */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-brutal p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-tight">
                {hi ? "6-माह बिजली खर्च (₹)" : "Six-Month Electricity Expense (₹)"}
              </h3>
              <p className="font-mono text-[11px] text-[#404040]">
                {hi
                  ? "कुल बिल राशि — बिल अवधि की लंबाई का असर शामिल"
                  : "Total billed amount — affected by billing period length"}
              </p>
            </div>
            {attribution && <ExhibitBadge id={attribution.exhibitIds.currentBill} />}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#0A0A0A" strokeOpacity={0.15} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} />
                <YAxis tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<BrutalTooltip formatter={(val) => formatInr(val)} />} />
                <Bar dataKey="bill" name={hi ? "बिल" : "Bill"} stroke="#0A0A0A" strokeWidth={2}>
                  {monthlyData.map((entry, i) => (
                    <Cell key={i} fill={entry.isCurrent ? "#FF4D4D" : "#FACC15"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-brutal p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-tight">
                {hi ? "दैनिक औसत बिजली खपत (kWh/दिन)" : "Daily Normalized Consumption (kWh/day)"}
              </h3>
              <p className="font-mono text-[11px] text-[#404040]">
                {hi
                  ? "बिल दिनों से भाग देकर निष्पक्ष तुलना"
                  : "Fair apples-to-apples comparison after dividing by billing days"}
              </p>
            </div>
            {attribution && <ExhibitBadge id={attribution.exhibitIds.usageIncreaseImpact} />}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#0A0A0A" strokeOpacity={0.15} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} />
                <YAxis
                  tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }}
                  stroke="#0A0A0A"
                  strokeWidth={2}
                  domain={[0, (dataMax: number) => Math.ceil((dataMax + 20) / 20) * 20]}
                  tickFormatter={(v) => String(Math.round(Number(v)))}
                />
                <Tooltip content={<BrutalTooltip formatter={(val) => `${val} ${hi ? "kWh/दिन" : "kWh/day"}`} />} />
                {attribution && (
                  <ReferenceLine
                    y={attribution.previousDailyKwh}
                    stroke="#0A0A0A"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                  />
                )}
                <Bar dataKey="dailyKwh" name={hi ? "दैनिक खपत" : "Daily Usage"} stroke="#0A0A0A" strokeWidth={2}>
                  {monthlyData.map((entry, i) => (
                    <Cell key={i} fill={entry.isCurrent ? "#FF4D4D" : "#22C55E"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Rupee Attribution Waterfall & Appliance Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-brutal p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-tight">
                {hi ? "बिल बढ़ोतरी का बंटवारा (₹)" : "Rupee Attribution Waterfall (₹)"}
              </h3>
              <p className="font-mono text-[11px] text-[#404040]">
                {attribution
                  ? hi
                    ? `सटीक ${formatInr(attribution.totalBillDifferenceInr)} के अंतर का विवरण`
                    : `Decomposes exact ${formatInr(attribution.totalBillDifferenceInr)} change`
                  : hi
                    ? "तुलना के लिए ≥2 बिल अवधि अपलोड करें"
                    : "Upload ≥2 billing periods to see attribution"}
              </p>
            </div>
            {attribution && <ExhibitBadge id={attribution.exhibitIds.totalDifference} />}
          </div>
          {waterfallData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterfallData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#0A0A0A" strokeOpacity={0.15} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="step" tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} />
                  <YAxis tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    content={
                      <BrutalTooltip
                        formatter={(_val, _name, raw) =>
                          formatInr(Number(raw?.display ?? 0))
                        }
                      />
                    }
                  />
                  <Bar
                    dataKey="base"
                    stackId="wf"
                    fill="transparent"
                    fillOpacity={0}
                    stroke="none"
                    isAnimationActive={false}
                    legendType="none"
                    tooltipType="none"
                  />
                  <Bar dataKey="amount" name={hi ? "प्रभाव" : "Impact"} stackId="wf" stroke="#0A0A0A" strokeWidth={2}>
                    {waterfallData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.barColor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center border-2 border-dashed border-[#0A0A0A] font-mono text-xs text-[#404040]">
              {hi ? "कम से कम 2 बिल अवधि आवश्यक हैं।" : "Requires at least 2 billing periods."}
            </div>
          )}
        </div>

        <div className="card-brutal p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-tight">
                {hi ? "उपकरणवार दैनिक खपत (kWh/दिन)" : "Appliance Daily Breakdown (kWh/day)"}
              </h3>
              <p className="font-mono text-[11px] text-[#404040]">
                {isHotelDemo
                  ? hi
                    ? "सिंथेटिक अनुमान: पिछला महीना (हरा) बनाम वर्तमान महीना (लाल)"
                    : "Modelled Room-Level Estimates (Synthetic): Prior Month (Green) vs Current Month (Red)"
                  : hi
                    ? "केवल बिल्डिंग स्तर CSV — कमरा/उपकरण डेटा उपलब्ध नहीं"
                    : "Building-level CSV fallback — no room/appliance submeter data included"}
              </p>
            </div>
          </div>
          {applianceBreakdown.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={applianceBreakdown} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#0A0A0A" strokeOpacity={0.15} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} />
                  <YAxis tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} />
                  <Tooltip content={<BrutalTooltip formatter={(val) => `${val} ${hi ? "kWh/दिन" : "kWh/day"}`} />} />
                  <Bar dataKey="prev" name={hi ? "पिछला" : "Previous"} fill="#22C55E" stroke="#0A0A0A" strokeWidth={2} />
                  <Bar dataKey="curr" name={hi ? "मौजूदा" : "Current"} fill="#FF4D4D" stroke="#0A0A0A" strokeWidth={2} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center border-2 border-dashed border-[#0A0A0A] p-4 text-center font-mono text-xs text-[#404040]">
              {hi
                ? "केवल पूरे भवन के बिल CSV से अलग-अलग उपकरणों की खपत नहीं बताई जा सकती।"
                : "Whole-building bill CSV cannot determine appliance-level consumption."}
            </div>
          )}
        </div>
      </div>

      {/* Row 3: 24-Hour × 6-Month Heatmap */}
      <div className="card-brutal p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-tight">
              {hi ? "घंटेवार बिजली खपत हीटमैप (औसत kWh/घंटा)" : "Hourly Consumption Heatmap (Avg kWh/hr)"}
            </h3>
            <p className="font-mono text-[11px] text-[#404040]">
              {hi
                ? "सुबह 00–05 (घेरे हुए बॉक्स) देखें: अगस्त में रात का बेस-लोड सामान्य से तेज़ी से बढ़ा"
                : "Notice hours 00–05 (outlined box): August overnight base-load jumped sharply vs baseline"}
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold">
            <span className="inline-flex items-center gap-1"><span className="inline-block h-3 w-3 border border-[#0A0A0A] bg-[#22C55E]" />{hi ? "कम" : "LOW"}</span>
            <span className="inline-flex items-center gap-1"><span className="inline-block h-3 w-3 border border-[#0A0A0A] bg-[#FACC15]" />{hi ? "मध्यम" : "MED"}</span>
            <span className="inline-flex items-center gap-1"><span className="inline-block h-3 w-3 border border-[#0A0A0A] bg-[#FB923C]" />{hi ? "उच्च" : "HIGH"}</span>
            <span className="inline-flex items-center gap-1"><span className="inline-block h-3 w-3 border border-[#0A0A0A] bg-[#FF4D4D]" />{hi ? "उछाल" : "SPIKE"}</span>
          </div>
        </div>

        {heatmapMonths.length > 0 ? (
          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              <div className="grid grid-cols-[64px_repeat(24,minmax(0,1fr))] gap-1 pb-1 font-mono text-[10px] text-[#404040]">
                <div />
                {Array.from({ length: 24 }, (_, h) => (
                  <div
                    key={h}
                    className={`text-center font-bold ${h < 6 ? "text-[#FF4D4D]" : ""}`}
                  >
                    {String(h).padStart(2, "0")}
                  </div>
                ))}
              </div>
              {heatmapMonths.map((m) => (
                <div
                  key={m.label}
                  className="grid grid-cols-[64px_repeat(24,minmax(0,1fr))] items-center gap-1 py-0.5"
                >
                  <div className="font-mono text-xs font-bold text-[#0A0A0A]">{m.short}</div>
                  {m.avgByHour.map((val, h) => (
                    <div
                      key={h}
                      title={`${m.label} · ${String(h).padStart(2, "0")}:00 — ${val.toFixed(2)} kWh/hr avg`}
                      style={{ backgroundColor: heatColor(val, h < 6) }}
                      className={`h-7 border ${
                        h < 6 && m.label === latestLabel
                          ? "border-2 border-[#0A0A0A]"
                          : "border-[#0A0A0A]/60"
                      } flex items-center justify-center font-mono text-[9px] font-bold text-[#0A0A0A]`}
                    >
                      {val.toFixed(1)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex h-36 items-center justify-center border-2 border-dashed border-[#0A0A0A] px-4 text-center font-mono text-xs text-[#404040]">
            {hi
              ? "घंटेवार हीटमैप के लिए इंटरवल मीटर डेटा आवश्यक है (होटल डेमो में शामिल)।"
              : "Hourly heatmap requires interval meter data (included in Hotel Demo)."}
          </div>
        )}
      </div>
    </div>
  );
}
