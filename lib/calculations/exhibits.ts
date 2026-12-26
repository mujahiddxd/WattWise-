import type {
  BillIngestionSource,
  Exhibit,
  ExhibitMap,
  ExhibitSourceType,
} from "@/types";

export interface RegisterExhibitInput {
  /** Deterministic key for this evidence item inside its investigationId scope. */
  stableKey?: string;
  title: string;
  sourceType: ExhibitSourceType;
  value: string | number;
  unit?: string;
  formula?: string;
  rawReference: Record<string, unknown>;
  billLabel?: string;
  syntheticData?: boolean;
  ingestionSource?: BillIngestionSource;
}

function slugifyKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Deterministic Exhibit ID registry ([E1], [E2], ...) scoped to a unique
 * `investigationId`. Derives IDs from `stableKey` so repeated lookups or
 * simulation runs never duplicate or shift historical exhibit IDs.
 */
export class ExhibitRegistry {
  readonly investigationId: string;
  private counter = 0;
  private readonly store: ExhibitMap = {};
  private readonly keyToId = new Map<string, string>();

  constructor(investigationId = "inv-default") {
    this.investigationId = investigationId;
  }

  register(input: RegisterExhibitInput): Exhibit {
    const stableKey =
      input.stableKey ??
      `${input.sourceType}:${slugifyKey(input.billLabel ?? "global")}:${slugifyKey(input.title)}`;

    const existingId = this.keyToId.get(stableKey);
    if (existingId) {
      return this.store[existingId];
    }

    this.counter += 1;
    const id = `E${this.counter}`;
    const exhibit: Exhibit = {
      id,
      investigationId: this.investigationId,
      stableKey,
      title: input.title,
      sourceType: input.sourceType,
      value: input.value,
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
      ...(input.formula !== undefined ? { formula: input.formula } : {}),
      rawReference: input.rawReference,
      ...(input.billLabel !== undefined ? { billLabel: input.billLabel } : {}),
      syntheticData: input.syntheticData ?? true,
      ...(input.ingestionSource !== undefined
        ? { ingestionSource: input.ingestionSource }
        : {}),
    };

    this.keyToId.set(stableKey, id);
    this.store[id] = exhibit;
    return exhibit;
  }

  get(id: string): Exhibit | undefined {
    return this.store[id];
  }

  getByStableKey(stableKey: string): Exhibit | undefined {
    const id = this.keyToId.get(stableKey);
    return id ? this.store[id] : undefined;
  }

  has(id: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.store, id);
  }

  all(): Exhibit[] {
    return Object.values(this.store);
  }

  /** Returns a shallow-cloned immutable map so downstream mutations cannot alter stored exhibits. */
  toMap(): ExhibitMap {
    const copy: ExhibitMap = {};
    for (const [k, v] of Object.entries(this.store)) {
      copy[k] = Object.freeze({
        ...v,
        rawReference: Object.freeze({ ...v.rawReference }),
      }) as Exhibit;
    }
    return copy;
  }

  size(): number {
    return this.counter;
  }
}

export interface ExhibitValidationResult {
  validIds: string[];
  invalidIds: string[];
  isValid: boolean;
}

/**
 * Server-side / engine citation guardrail: ensures every referenced [E#] ID
 * actually exists in the ExhibitMap. Never allows hallucinated evidence IDs.
 */
export function validateExhibitIds(
  ids: string[],
  exhibits: ExhibitMap
): ExhibitValidationResult {
  const validIds: string[] = [];
  const invalidIds: string[] = [];
  const seen = new Set<string>();

  for (const rawId of ids) {
    const normalized = rawId.trim().replace(/^\[|\]$/g, "");
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    if (Object.prototype.hasOwnProperty.call(exhibits, normalized)) {
      validIds.push(normalized);
    } else {
      invalidIds.push(normalized);
    }
  }

  return {
    validIds,
    invalidIds,
    isValid: invalidIds.length === 0,
  };
}
