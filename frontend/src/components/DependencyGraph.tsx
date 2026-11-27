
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

        const border = direct
            ? "#ef4444"
            : indirect
                ? "#f59e0b"
                : "#475569";

        return {
            id: String(service.id),
            position: {
                x: (index % 3) * 230,
                y: Math.floor(index / 3) * 150,
            },
            data: {
                label: `${service.name} · ${service.criticality}`,
            },
            style: {
                width: 200,
                padding: 16,
                border: `2px solid ${border}`,
                borderRadius: 12,
                background: direct
                    ? "#450a0a"
                    : indirect
                        ? "#451a03"
                        : "#111827",
                color: "#f8fafc",
                fontSize: 12,
            },
        };
    });

    const edges: Edge[] = dependencies.map((dependency) => ({
        id: `${dependency.source}-${dependency.target}`,
        source: String(dependency.source),
        target: String(dependency.target),
        markerEnd: {
            type: MarkerType.ArrowClosed,
            color: "#64748b",
        },
        style: {
            stroke: "#64748b",
            strokeWidth: 2,
        },
    }));

    return (
        <div className="h-[420px] overflow-hidden rounded-xl border border-slate-800">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodesDraggable={false}
                nodesConnectable={false}
                fitView
                forceColorMode="dark"
            >
                <Background color="#334155" gap={24} />
                <Controls />
            </ReactFlow>
        </div>
    );
}
