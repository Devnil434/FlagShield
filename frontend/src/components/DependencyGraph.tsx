"use client";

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
    <div className="panel h-[400px] overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodesDraggable={false}
        nodesConnectable={false}
        fitView
        forceColorMode="dark"
      >
        <Background color="var(--color-rule)" gap={20} />
        <Controls className="!bg-[var(--color-paper-3)] !border-[var(--color-rule)] [&>button]:!border-[var(--color-rule)] [&>button]:!fill-[var(--color-ink)]" />
      </ReactFlow>
    </div>
  );
}
