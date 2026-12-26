import type { BillIngestionSource } from "./billing";

export type ExhibitSourceType =
  | "csv_row"
  | "calculation"
  | "hourly_pattern"
  | "user_input"
  | "bee_guideline";

export interface Exhibit {
  id: string;
  /** Unique investigation scope so simulation updates never mutate historical exhibits. */
  investigationId: string;
  /** Deterministic key used to derive stable [E#] IDs across reruns. */
  stableKey: string;
  title: string;
  sourceType: ExhibitSourceType;
  value: string | number;
  unit?: string;
  formula?: string;
  rawReference: Record<string, unknown>;
  billLabel?: string;
  syntheticData: boolean;
  ingestionSource?: BillIngestionSource;
}

export type ExhibitMap = Record<string, Exhibit>;
