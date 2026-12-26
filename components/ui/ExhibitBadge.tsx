"use client";

import { useInvestigationStore } from "@/store/investigationStore";

interface ExhibitBadgeProps {
  id: string;
  label?: string;
}

/**
 * Clickable Neubrutalist [E#] Exhibit badge that opens the Evidence Drawer.
 */
export function ExhibitBadge({ id, label }: ExhibitBadgeProps) {
  const openExhibit = useInvestigationStore((s) => s.openExhibit);
  const exists = useInvestigationStore((s) => Boolean(s.exhibits[id]));

  if (!id || !exists) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openExhibit(id);
      }}
      className="exhibit-badge"
      title={`Inspect evidence ${id}`}
    >
      [{label ?? id}]
    </button>
  );
}
