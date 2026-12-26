export type AgentId = "forensics" | "efficiency" | "skeptic" | "auditor";

export type AgentExecutionStatus = "waiting" | "investigating" | "completed" | "failed";

export type ClaimType =
  | "confirmed_from_data"
  | "possible_explanation"
  | "requires_inspection"
  | "user_reported";

export type ExecutionMode = "live_ai" | "demo_fallback" | "calculation_fallback";

export interface QuestionnaireAnswers {
  didAnythingChange:
    | "increased_occupancy"
    | "longer_operating_hours"
    | "increased_appliance_usage"
    | "new_appliances"
    | "nothing_changed"
    | "not_sure"
    | "skipped";
  selectedApplianceType?: "ac" | "fan" | "led" | "tv" | "water_heater" | "refrigerator";
  previousDailyHours?: number;
  currentDailyHours?: number;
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
