"use client";

import { useMemo } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useInvestigationStore } from "@/store/investigationStore";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { formatInr } from "@/lib/calculations/format";
import type { AttributionResult, DetectedAnomaly } from "@/types";

interface CausalNodeData extends Record<string, unknown> {
  title: string;
  subtitle: string;
  impact?: string;
  accentColor: string;
  badgeText?: string;
  exhibitIds: string[];
}

function CausalCardNode({ data }: NodeProps<Node<CausalNodeData>>) {
  const openExhibit = useInvestigationStore((s) => s.openExhibit);
  const firstEx = data.exhibitIds[0];

  return (
    <div
      onClick={() => {
        if (firstEx) openExhibit(firstEx);
      }}
      style={{ borderLeftColor: data.accentColor }}
      className="w-60 cursor-pointer border-2 border-l-[6px] border-[#0A0A0A] bg-white p-3 text-left shadow-[4px_4px_0px_#0A0A0A] transition-transform hover:translate-x-[1px] hover:translate-y-[1px]"
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !rounded-none !border !border-[#0A0A0A] !bg-[#0A0A0A]" />
      <div className="flex items-start justify-between gap-1">
        <p className="font-display text-xs font-bold uppercase leading-tight text-[#0A0A0A]">
          {data.title}
        </p>
        {data.badgeText && (
          <span className="shrink-0 border border-[#0A0A0A] bg-[#F4F1EA] px-1 py-0 font-mono text-[9px] font-bold uppercase">
            {data.badgeText}
          </span>
        )}
      </div>
      {data.impact && (
        <p className="mt-1 tabular-nums-mono text-base font-bold text-[#0A0A0A]">{data.impact}</p>
      )}
      <p className="mt-0.5 font-mono text-[10px] text-[#404040]">{data.subtitle}</p>
      {data.exhibitIds.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {data.exhibitIds.slice(0, 3).map((eid) => (
            <ExhibitBadge key={eid} id={eid} />
          ))}
        </div>
      )}
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !rounded-none !border !border-[#0A0A0A] !bg-[#0A0A0A]" />
    </div>
  );
}

const nodeTypes = {
  causalCard: CausalCardNode,
};

interface CausalEvidenceGraphProps {
  attribution: AttributionResult;
  anomalies: DetectedAnomaly[];
}

export function CausalEvidenceGraph({ attribution, anomalies }: CausalEvidenceGraphProps) {
  const { nodes, edges } = useMemo(() => {
    const ext = anomalies.find((a) => a.type === "extended_billing_period");
    const overnight = anomalies.find((a) => a.type === "overnight_baseload_jump");
    const unocc = anomalies.find((a) => a.type === "unoccupied_ac_operation");

    const builtNodes: Node<CausalNodeData>[] = [
      {
        id: "root-bill",
        type: "causalCard",
        position: { x: 260, y: 0 },
        data: {
          title: `${attribution.currentBillLabel} Bill Delta`,
          impact: `${attribution.totalBillDifferenceInr >= 0 ? "+" : ""}${formatInr(attribution.totalBillDifferenceInr)} (${attribution.totalBillPctChange > 0 ? "+" : ""}${attribution.totalBillPctChange}%)`,
          subtitle: `${formatInr(attribution.previousBillInr)} → ${formatInr(attribution.currentBillInr)}`,
          accentColor: "#FF4D4D",
          badgeText: "ROOT",
          exhibitIds: [attribution.exhibitIds.totalDifference, attribution.exhibitIds.currentBill],
        },
      },
      {
        id: "driver-days",
        type: "causalCard",
        position: { x: 60, y: 155 },
        data: {
          title: "Extended Billing Period",
          impact: `+${formatInr(attribution.billingPeriodImpactInr)}`,
          subtitle: `${attribution.previousBillDays}d → ${attribution.currentBillDays}d (+${attribution.extraBillingDays} days)`,
          accentColor: "#3B82F6",
          badgeText: "EXPLAINED",
          exhibitIds: [
            attribution.exhibitIds.billingPeriodImpact,
            ...(ext?.evidenceIds ?? []),
          ].filter((v, i, a) => a.indexOf(v) === i),
        },
      },
      {
        id: "driver-usage",
        type: "causalCard",
        position: { x: 460, y: 155 },
        data: {
          title: "Higher Daily Usage",
          impact: `+${formatInr(attribution.usageIncreaseImpactInr)}`,
          subtitle: `${attribution.previousDailyKwh} → ${attribution.currentDailyKwh} kWh/day (+${attribution.dailyKwhPctChange}%)`,
          accentColor: "#FF4D4D",
          badgeText: "INVESTIGATE",
          exhibitIds: [attribution.exhibitIds.usageIncreaseImpact],
        },
      },
    ];

    const builtEdges: Edge[] = [
      {
        id: "e-root-days",
        source: "root-bill",
        target: "driver-days",
        type: "step",
        style: { stroke: "#0A0A0A", strokeWidth: 2 },
      },
      {
        id: "e-root-usage",
        source: "root-bill",
        target: "driver-usage",
        type: "step",
        style: { stroke: "#0A0A0A", strokeWidth: 2 },
      },
    ];

    if (overnight) {
      builtNodes.push({
        id: "sub-overnight",
        type: "causalCard",
        position: { x: 320, y: 325 },
        data: {
          title: "Overnight Base-Load Jump",
          impact: `${overnight.measuredValue} kWh/night`,
          subtitle: `00:00–05:00 (+${overnight.pctChange}% vs baseline)`,
          accentColor: "#FB923C",
          badgeText: "SUB-FINDING",
          exhibitIds: overnight.evidenceIds,
        },
      });
      builtEdges.push({
        id: "e-usage-overnight",
        source: "driver-usage",
        target: "sub-overnight",
        type: "step",
        style: { stroke: "#0A0A0A", strokeWidth: 2 },
      });
    }

    if (unocc) {
      builtNodes.push({
        id: "sub-unocc-ac",
        type: "causalCard",
        position: { x: 600, y: 325 },
        data: {
          title: "Unoccupied Room ACs",
          impact: `${unocc.measuredValue} kWh/day`,
          subtitle: `Rooms ${(unocc.affectedRoomNumbers ?? []).join(", ")} (Synthetic)`,
          accentColor: "#FB923C",
          badgeText: "SUB-FINDING",
          exhibitIds: unocc.evidenceIds,
        },
      });
      builtEdges.push({
        id: "e-usage-unocc",
        source: "driver-usage",
        target: "sub-unocc-ac",
        type: "step",
        style: { stroke: "#0A0A0A", strokeWidth: 2 },
      });
    }

    const verdictY = overnight || unocc ? 495 : 325;
    builtNodes.push({
      id: "verdict",
      type: "causalCard",
      position: { x: 260, y: verdictY },
      data: {
        title: "Final Audit Verdict",
        subtitle: "Zero-cost schedule checks first; physical inspection required before fault claims.",
        accentColor: "#A855F7",
        badgeText: "VERDICT",
        exhibitIds: [attribution.exhibitIds.totalDifference],
      },
    });

    builtEdges.push({
      id: "e-days-verdict",
      source: "driver-days",
      target: "verdict",
      type: "step",
      style: { stroke: "#0A0A0A", strokeWidth: 2 },
    });
    if (overnight) {
      builtEdges.push({
        id: "e-overnight-verdict",
        source: "sub-overnight",
        target: "verdict",
        type: "step",
        style: { stroke: "#0A0A0A", strokeWidth: 2 },
      });
    }
    if (unocc) {
      builtEdges.push({
        id: "e-unocc-verdict",
        source: "sub-unocc-ac",
        target: "verdict",
        type: "step",
        style: { stroke: "#0A0A0A", strokeWidth: 2 },
      });
    }
    if (!overnight && !unocc) {
      builtEdges.push({
        id: "e-usage-verdict",
        source: "driver-usage",
        target: "verdict",
        type: "step",
        style: { stroke: "#0A0A0A", strokeWidth: 2 },
      });
    }

    return { nodes: builtNodes, edges: builtEdges };
  }, [attribution, anomalies]);

  return (
    <section className="card-brutal overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0A0A] bg-white px-5 py-3">
        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-tight">
            Interactive Causal Evidence Graph
          </h3>
          <p className="font-mono text-[11px] text-[#404040]">
            Click any node or [E#] badge to open the Evidence Drawer. Sub-findings explain the daily-usage slice only.
          </p>
        </div>
        <span className="border-2 border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
          Drag / Zoom Enabled
        </span>
      </div>

      <div className="h-[520px] w-full bg-[#F4F1EA]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1.5} color="#0A0A0A" />
          <Controls className="!rounded-none !border-2 !border-[#0A0A0A] !shadow-[3px_3px_0px_#0A0A0A]" />
        </ReactFlow>
      </div>
    </section>
  );
}
