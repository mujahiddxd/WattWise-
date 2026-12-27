export type AgentId = "forensics" | "efficiency" | "skeptic" | "auditor";

export type AgentExecutionStatus = "waiting" | "investigating" | "completed" | "failed";

export type ClaimType =
  | "confirmed_from_data"
  | "possible_explanation"
  | "requires_inspection"
  | "user_reported";

export type ExecutionMode = "live_ai" | "demo_fallback" | "calculation_fallback";

export type PropertyType =
  | "hotel"
  | "hostel"
  | "pg"
  | "office"
  | "retail"
  | "restaurant"
  | "other";

export type PeriodChangeOption =
  | "increased_occupancy"
  | "longer_operating_hours"
  | "seasonal_heat_ac"
  | "new_appliances_added"
  | "tariff_rate_revision"
  | "event_maintenance_activity"
  | "nothing_changed"
  | "not_sure";

export type AcSetpointRange =
  | "18_20"
  | "21_22"
  | "23_24"
  | "25_26"
  | "no_ac";

export type MaintenanceStatus =
  | "serviced_recently"
  | "not_serviced_6m_plus"
  | "unknown";

export interface EquipmentUsageEntry {
  name: string;
  count?: number;
  previousDailyHours: number;
  currentDailyHours: number;
}

export interface UserEnteredAppliance {
  id: string;
  name: string;
  quantity: number;
  watts?: number;
  dailyHours?: number;
}

export interface QuestionnaireAnswers {
  skipped?: boolean;
  propertyType: PropertyType;
  businessTypeLabel?: string;
  roomCount?: number;
  acCount?: number;
  periodChanges: PeriodChangeOption[];
  situationDescription?: string;
  equipmentItems?: EquipmentUsageEntry[];
  enteredAppliances?: UserEnteredAppliance[];
  primaryHeavyAppliance:
    | "ac"
    | "fan"
    | "led"
    | "tv"
    | "water_heater"
    | "refrigerator"
    | "none";
  previousDailyHours?: number;
  currentDailyHours?: number;
  acSetpointRange: AcSetpointRange;
  maintenanceStatus: MaintenanceStatus;
  submittedAt?: string;
}

export interface AgentBullet {
  text: string;
  evidenceIds: string[];
  claimType: ClaimType;
}

export interface AgentFinding {
  agentId: AgentId;
  agentName: string;
  roleTitle: string;
  status: "completed" | "failed";
  summary: string;
  bullets: AgentBullet[];
  limitations: string[];
  strippedIds?: string[];
}

export interface VerdictRow {
  finding: string;
  statusLabel: string;
  statusTone: "confirmed" | "supported" | "insufficient";
  subFindingNote?: string;
  evidenceIds: string[];
}

export interface ConservationAction {
  id: string;
  title: string;
  category: "schedule_shutdown" | "schedule_optimization" | "appliance_replacement";
  affectedApplianceIds: string[];
  affectedRooms: string[];
  explanation: string;
  estimatedDailyKwhReduction: number;
  estimatedMonthlyKwhReduction: number;
  investmentInr: number;
  projectedMonthlySavingsInr: number;
  projectedAnnualSavingsInr: number;
  paybackMonths: number | null;
  recoversInvestment: boolean;
  evidenceIds: string[];
  assumptionNote: string;
  /** Short explanation of which bill signal or entered appliance triggered this card. */
  triggerReason?: string;
  /** Practical effort tier shown on Savings Plan action cards. */
  effortLevel?: "five_min" | "routine" | "technician" | "upgrade";
}

export interface InvestigationResult {
  investigationId: string;
  runId: string;
  executionMode: ExecutionMode;
  providerLabel: string;
  fallbackReason?: string;
  generatedAt: string;
  agents: Record<AgentId, AgentFinding>;
  verdictTable: VerdictRow[];
  recommendedActions: ConservationAction[];
  strippedCitationCount: number;
}
