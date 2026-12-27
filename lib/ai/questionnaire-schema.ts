import { z } from "zod";
import type {
  AcSetpointRange,
  MaintenanceStatus,
  PeriodChangeOption,
  PropertyType,
  QuestionnaireAnswers,
} from "@/types";

export const PROPERTY_TYPE_OPTIONS: ReadonlyArray<{
  value: PropertyType;
  label: string;
}> = [
  { value: "hotel", label: "Hotel" },
  { value: "hostel", label: "Hostel" },
  { value: "pg", label: "PG" },
  { value: "office", label: "Office" },
  { value: "retail", label: "Retail" },
  { value: "restaurant", label: "Restaurant" },
  { value: "other", label: "Other" },
];

export const PERIOD_CHANGE_OPTIONS: ReadonlyArray<{
  value: PeriodChangeOption;
  label: string;
}> = [
  { value: "increased_occupancy", label: "Increased occupancy" },
  { value: "longer_operating_hours", label: "Longer operating hours" },
  { value: "seasonal_heat_ac", label: "Seasonal heat/AC use" },
  { value: "new_appliances_added", label: "New appliances added" },
  { value: "tariff_rate_revision", label: "Tariff rate revision" },
  { value: "event_maintenance_activity", label: "Event/maintenance activity" },
  { value: "nothing_changed", label: "Nothing changed" },
  { value: "not_sure", label: "Not sure" },
];

export const AC_SETPOINT_OPTIONS: ReadonlyArray<{
  value: AcSetpointRange;
  label: string;
}> = [
  { value: "18_20", label: "18–20°C" },
  { value: "21_22", label: "21–22°C" },
  { value: "23_24", label: "23–24°C" },
  { value: "25_26", label: "25–26°C" },
  { value: "no_ac", label: "No AC" },
];

export const MAINTENANCE_STATUS_OPTIONS: ReadonlyArray<{
  value: MaintenanceStatus;
  label: string;
}> = [
  { value: "serviced_recently", label: "Serviced recently" },
  { value: "not_serviced_6m_plus", label: "Not serviced in >6 months" },
  { value: "unknown", label: "Unknown" },
];

export const PropertyTypeSchema = z.enum([
  "hotel",
  "hostel",
  "pg",
  "office",
  "retail",
  "restaurant",
  "other",
]);

export const PeriodChangeOptionSchema = z.enum([
  "increased_occupancy",
  "longer_operating_hours",
  "seasonal_heat_ac",
  "new_appliances_added",
  "tariff_rate_revision",
  "event_maintenance_activity",
  "nothing_changed",
  "not_sure",
]);

export const PrimaryHeavyApplianceSchema = z.enum([
  "ac",
  "fan",
  "led",
  "tv",
  "water_heater",
  "refrigerator",
  "none",
]);

export const AcSetpointRangeSchema = z.enum([
  "18_20",
  "21_22",
  "23_24",
  "25_26",
  "no_ac",
]);

export const MaintenanceStatusSchema = z.enum([
  "serviced_recently",
  "not_serviced_6m_plus",
  "unknown",
]);

export const EquipmentUsageEntrySchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    count: z.number().int().min(1).max(1000).optional(),
    previousDailyHours: z.number().min(0).max(24),
    currentDailyHours: z.number().min(0).max(24),
  })
  .strict();

export const UserEnteredApplianceSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().trim().min(1).max(80),
    quantity: z.number().int().min(1).max(1000),
    watts: z.number().nonnegative().optional(),
    dailyHours: z.number().min(0).max(24).optional(),
  })
  .strict();

export const QuestionnaireAnswersSchema = z
  .object({
    skipped: z.boolean().optional(),
    propertyType: PropertyTypeSchema.default("other"),
    businessTypeLabel: z.string().trim().max(100).optional(),
    roomCount: z.number().int().min(0).max(500).optional(),
    acCount: z.number().int().min(0).max(500).optional(),
    periodChanges: z
      .array(PeriodChangeOptionSchema)
      .min(1, "Select at least one change option")
      .max(8)
      .refine(
        (arr) => new Set(arr).size === arr.length,
        "Duplicate periodChanges values are not allowed"
      )
      .refine(
        (arr) =>
          !(
            (arr.includes("nothing_changed") || arr.includes("not_sure")) &&
            arr.length > 1
          ),
        '"Nothing changed" or "Not sure" cannot be combined with other change options'
      )
      .default(["not_sure"]),
    situationDescription: z.string().trim().max(1000).optional(),
    equipmentItems: z.array(EquipmentUsageEntrySchema).max(15).optional(),
    enteredAppliances: z.array(UserEnteredApplianceSchema).max(40).optional(),
    primaryHeavyAppliance: PrimaryHeavyApplianceSchema.default("none"),
    previousDailyHours: z.number().min(0).max(24).optional(),
    currentDailyHours: z.number().min(0).max(24).optional(),
    acSetpointRange: AcSetpointRangeSchema.default("no_ac"),
    maintenanceStatus: MaintenanceStatusSchema.default("unknown"),
    submittedAt: z.string().optional(),
  })
  .strict();

export function buildSkippedQuestionnaireAnswers(
  propertyType: PropertyType = "other"
): QuestionnaireAnswers {
  return {
    skipped: true,
    propertyType,
    periodChanges: ["not_sure"],
    primaryHeavyAppliance: "none",
    acSetpointRange: "no_ac",
    maintenanceStatus: "unknown",
  };
}

export function formatQuestionnaireSummary(answers: QuestionnaireAnswers): string {
  if (answers.skipped) {
    return "Skipped by user";
  }
  const propLabel =
    answers.businessTypeLabel?.trim() ||
    PROPERTY_TYPE_OPTIONS.find((o) => o.value === answers.propertyType)?.label ||
    answers.propertyType;
  const scaleParts: string[] = [];
  if (answers.roomCount !== undefined && answers.roomCount > 0) {
    scaleParts.push(`${answers.roomCount} units/flats`);
  }
  if (answers.enteredAppliances && answers.enteredAppliances.length > 0) {
    const totalUnits = answers.enteredAppliances.reduce((s, a) => s + a.quantity, 0);
    scaleParts.push(`${totalUnits} appliances`);
  } else if (answers.acCount !== undefined) {
    scaleParts.push(`${answers.acCount} ACs`);
  }
  const scaleLabel = scaleParts.length > 0 ? ` (${scaleParts.join(", ")})` : "";
  const changesLabel = answers.periodChanges
    .map(
      (c) => PERIOD_CHANGE_OPTIONS.find((o) => o.value === c)?.label ?? c
    )
    .join(", ");
  const setpointPart =
    answers.acSetpointRange !== "no_ac"
      ? ` · AC ${
          AC_SETPOINT_OPTIONS.find((o) => o.value === answers.acSetpointRange)
            ?.label ?? answers.acSetpointRange
        }`
      : "";
  const notes = answers.situationDescription?.trim()
    ? ` · "${answers.situationDescription.trim()}"`
    : "";
  const equip =
    answers.equipmentItems && answers.equipmentItems.length > 0
      ? ` · Equipment: ${answers.equipmentItems
          .map((e) => `${e.name} (${e.previousDailyHours}→${e.currentDailyHours}h)`)
          .join(", ")}`
      : "";
  return `${propLabel}${scaleLabel} · ${changesLabel}${setpointPart}${equip}${notes}`;
}
