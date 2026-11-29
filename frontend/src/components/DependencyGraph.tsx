"use client";

import { useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  type Node,
  type Edge,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

type ServiceNode = {
  id: number;
  name: string;
  criticality: string;
  status: string;
};

type Dependency = {
  source: number;
  target: number;
};

type Props = {
  services: ServiceNode[];
  dependencies: Dependency[];
  directIds: number[];
  indirectIds: number[];
};

export default function DependencyGraph({
  services,
  dependencies,
  directIds,
  indirectIds,
}: Props) {
  const [selectedService, setSelectedService] = useState<ServiceNode | null>(null);

  const nodes: Node[] = services.map((service, index) => {
    const direct = directIds.includes(service.id);
    const indirect = indirectIds.includes(service.id);

    const borderColor = direct
      ? "var(--color-bad)"
      : indirect
      ? "var(--color-accent)"
      : "var(--color-rule-2)";

    const backgroundColor = direct
      ? "var(--color-bad-soft)"
      : indirect
      ? "var(--color-accent-soft)"
      : "var(--color-paper-3)";

    return {
      id: String(service.id),
      position: {
        x: (index % 3) * 230 + 30,
        y: Math.floor(index / 3) * 140 + 30,
      },
      data: {
        label: `${service.name} · ${service.criticality}`,
      },
      style: {
        width: 190,
        padding: "10px 14px",
        border: `1px solid ${borderColor}`,
        borderRadius: "var(--radius-pill)",
        background: backgroundColor,
        color: "var(--color-ink)",
        fontSize: "12px",
        fontFamily: "var(--font-outlier)",
        fontWeight: 500,
        cursor: "pointer",
      },
    };
  });

  const edges: Edge[] = dependencies.map((dependency) => ({
    id: `${dependency.source}-${dependency.target}`,
    source: String(dependency.source),
    target: String(dependency.target),
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "var(--color-muted)",
    },
    style: {
      stroke: "var(--color-rule-2)",
      strokeWidth: 1.5,
    },
  }));

  return (
    <div className="panel h-[400px] overflow-hidden relative">
      {selectedService && (
        <div className="absolute top-4 right-4 z-10 p-3.5 rounded-lg border border-[var(--color-rule-2)] bg-[var(--color-paper-2)]/95 backdrop-blur shadow-xl text-xs space-y-2 min-w-[220px]">
          <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-1.5">
            <span className="font-semibold text-[var(--color-ink)]">{selectedService.name}</span>
            <button
              onClick={() => setSelectedService(null)}
              className="text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer text-base leading-none font-bold ml-3"
            >
              ×
            </button>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[var(--color-muted)]">Criticality:</span>
            <span className="capitalize font-mono text-[var(--color-ink)]">{selectedService.criticality}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[var(--color-muted)]">Status:</span>
            <span className="chip chip-ok py-0.5 text-[10px]">{selectedService.status}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[var(--color-muted)]">Blast Radius:</span>
            <span className={`font-semibold text-[11px] ${
              directIds.includes(selectedService.id)
                ? "text-[var(--color-bad)]"
                : indirectIds.includes(selectedService.id)
                ? "text-[var(--color-accent)]"
                : "text-[var(--color-muted)]"
            }`}>
              {directIds.includes(selectedService.id)
                ? "Direct Blast Radius"
                : indirectIds.includes(selectedService.id)
                ? "Indirect Dependency"
                : "Unaffected"}
            </span>
          </div>
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodesDraggable={false}
        nodesConnectable={false}
        fitView
        forceColorMode="dark"
        onNodeClick={(_, node) => {
          const svc = services.find((s) => String(s.id) === node.id);
          setSelectedService(svc || null);
        }}
      >
        <Background color="var(--color-rule)" gap={20} />
        <Controls className="!bg-[var(--color-paper-3)] !border-[var(--color-rule)] [&>button]:!border-[var(--color-rule)] [&>button]:!fill-[var(--color-ink)]" />
      </ReactFlow>
    </div>
  );
}
