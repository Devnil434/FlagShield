
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import DependencyGraph from "@/components/DependencyGraph";

import RiskSimulator, {
    type SimulationResult,
} from "@/components/RiskSimulator";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL;

const PROJECT_ID =
    process.env.NEXT_PUBLIC_FLAGSMITH_PROJECT_ID ?? "1";

type GraphData = {
    nodes: {
        id: number;
        name: string;
        criticality: string;
        status: string;
    }[];
    edges: {
        source: number;
        target: number;
    }[];
};

type Monitoring = {
    metrics: {
        error_rate: number | null;
        p95_latency_seconds: number | null;
        request_count: number | null;
    };
    analysis: {
        status: string;
        anomalies: {
            type: string;
            severity: string;
            message: string;
        }[];
    };
};

type Point = {
    time: string;
    errors: number | null;
    latency: number | null;
};

export default function IntelligencePage() {
    const [graph, setGraph] = useState<GraphData>({
        nodes: [],
        edges: [],
    });

    const [flags, setFlags] = useState<string[]>([]);
    const [result, setResult] =
        useState<SimulationResult | null>(null);

    const [monitoring, setMonitoring] =
        useState<Monitoring | null>(null);

    const [history, setHistory] = useState<Point[]>([]);
    const [error, setError] = useState("");
    const [monitorError, setMonitorError] = useState("");

    useEffect(() => {
        async function initialize() {
            try {
                const [graphResponse, mappingResponse] =
                    await Promise.all([
                        fetch(`${API}/api/intelligence/graph`),
                        fetch(`${API}/api/mappings/`),
                    ]);

                if (!graphResponse.ok || !mappingResponse.ok) {
                    throw new Error("Unable to load infrastructure");
                }

                setGraph(await graphResponse.json());

                const mappings: {
                    flag_key: string;
                    project_id: string;
                }[] = await mappingResponse.json();

                setFlags([
                    ...new Set(
                        mappings
                            .filter(
                                (mapping) =>
                                    String(mapping.project_id) === PROJECT_ID
                            )
                            .map((mapping) => mapping.flag_key)
                    ),
                ]);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Initialization failed"
                );
            }
        }

        initialize();
    }, []);

    useEffect(() => {
        let active = true;
        let busy = false;

        async function poll() {
            if (busy) return;
            busy = true;

            try {
                const response = await fetch(
                    `${API}/api/monitoring/anomalies/Payment%20Service`,
                    { cache: "no-store" }
                );

                if (!response.ok) {
                    throw new Error("Monitoring unavailable");
                }

                const data: Monitoring = await response.json();

                if (!active) return;

                setMonitoring(data);
                setMonitorError("");

                setHistory((previous) =>
                    [
                        ...previous,
                        {
                            time: new Date().toLocaleTimeString(),
                            errors:
                                data.metrics.error_rate === null
                                    ? null
                                    : data.metrics.error_rate * 100,
                            latency:
                                data.metrics.p95_latency_seconds === null
                                    ? null
                                    : data.metrics.p95_latency_seconds * 1000,
                        },
                    ].slice(-60)
                );
            } catch {
                if (active) {
                    setMonitoring(null);
                    setMonitorError("Live telemetry unavailable");
                }
            } finally {
                busy = false;
            }
        }

        poll();

        const interval = setInterval(poll, 5000);

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, []);

    const directIds =
        result?.blast_radius.direct_services.map(
            (service: { id: number; name: string }) => service.id
        ) ?? [];

    const indirectIds =
        result?.blast_radius.indirect_services.map(
            (service: { id: number; name: string }) => service.id
        ) ?? [];

    const score = result?.risk.risk_score;

    return (
        <main className="min-h-screen bg-[#090d16] p-6 text-white">
            <div className="mx-auto max-w-7xl space-y-6">
                <nav className="flex gap-5 text-sm text-blue-400">
                    <Link href="/">← Dashboard</Link>
                    <Link href="/intelligence" className="text-white font-medium">Intelligence</Link>
                    <Link href="/incidents">Incident Command Center →</Link>
                </nav>

                <header>
                    <p className="text-sm text-blue-400">
                        FLAGSHIELD INTELLIGENCE
                    </p>
                    <h1 className="mt-2 text-3xl font-bold">
                        Release safety control center
                    </h1>
                    <p className="mt-2 text-slate-400">
                        Analyze dependencies, rollout exposure,
                        and runtime health.
                    </p>
                </header>

                {error && (
                    <p className="text-red-400">{error}</p>
                )}

                <div className="grid gap-6 lg:grid-cols-3">
                    <RiskSimulator
                        flags={flags}
                        projectId={PROJECT_ID}
                        onResult={setResult}
                    />

                    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/50 p-6 lg:col-span-2">
                        <h2 className="text-lg font-semibold">
                            Risk assessment
                        </h2>

                        {result ? (
                            <>
                                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                                    <Metric
                                        label="Risk score"
                                        value={
                                            score == null
                                                ? "Unknown"
                                                : `${score}/100`
                                        }
                                    />

                                    <Metric
                                        label="Risk level"
                                        value={result.risk.risk_level}
                                    />

                                    <Metric
                                        label="Blast radius"
                                        value={`${result.blast_radius.blast_radius_percentage}%`}
                                    />
                                </div>

                                <p className="text-sm text-slate-400">
                                    Telemetry coverage:{" "}
                                    {result.risk.telemetry_coverage_percentage}%
                                </p>

                                {result.risk.provisional && (
                                    <p className="text-sm text-amber-400">
                                        Provisional assessment: incomplete telemetry.
                                    </p>
                                )}

                                {Object.entries(
                                    result.risk.contributions ?? {}
                                ).map(([name, val]) => {
                                    const value = Number(val) || 0;
                                    return (
                                        <div key={name}>
                                            <div className="flex justify-between text-sm">
                                                <span>{name.replaceAll("_", " ")}</span>
                                                <span>{value}</span>
                                            </div>
                                            <div className="mt-2 h-2 rounded bg-slate-800">
                                                <div
                                                    className="h-2 rounded bg-blue-500"
                                                    style={{
                                                        width: `${(value / 35) * 100}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}

                                {result.risk.recommendations?.map(
                                    (recommendation: string) => (
                                        <p
                                            key={recommendation}
                                            className="text-sm text-amber-300"
                                        >
                                            • {recommendation}
                                        </p>
                                    )
                                )}
                            </>
                        ) : (
                            <p className="text-slate-400">
                                Select a flag and analyze a proposed release.
                            </p>
                        )}
                    </section>
                </div>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold">
                        Infrastructure dependency graph
                    </h2>

                    <DependencyGraph
                        services={graph.nodes}
                        dependencies={graph.edges}
                        directIds={directIds}
                        indirectIds={indirectIds}
                    />

                    <p className="text-sm text-slate-400">
                        Red: direct impact · Amber: indirect impact
                        · Gray: outside estimated blast radius
                    </p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-semibold">
                        Live Payment Service monitoring
                    </h2>

                    {monitorError && (
                        <p className="text-amber-400">{monitorError}</p>
                    )}

                    <div className="grid gap-4 md:grid-cols-3">
                        <Metric
                            label="Service health"
                            value={monitoring?.analysis.status ?? "Unknown"}
                        />

                        <Metric
                            label="HTTP error rate"
                            value={
                                monitoring?.metrics.error_rate == null
                                    ? "N/A"
                                    : `${(
                                        monitoring.metrics.error_rate * 100
                                    ).toFixed(1)}%`
                            }
                        />

                        <Metric
                            label="P95 latency"
                            value={
                                monitoring?.metrics.p95_latency_seconds == null
                                    ? "N/A"
                                    : `${(
                                        monitoring.metrics.p95_latency_seconds *
                                        1000
                                    ).toFixed(0)} ms`
                            }
                        />
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                        <MetricChart
                            title="HTTP error rate (%)"
                            history={history}
                            dataKey="errors"
                            color="#ef4444"
                        />

                        <MetricChart
                            title="P95 latency (ms)"
                            history={history}
                            dataKey="latency"
                            color="#f59e0b"
                        />
                    </div>

                    {monitoring?.analysis.anomalies.map((anomaly) => (
                        <div
                            key={anomaly.type}
                            className="rounded-lg border border-red-900 bg-red-950/30 p-4 text-red-300"
                        >
                            {anomaly.severity.toUpperCase()} —{" "}
                            {anomaly.message}
                        </div>
                    ))}
                </section>
            </div>
        </main>
    );
}

function Metric({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
            <p className="text-sm text-slate-400">{label}</p>
            <p className="mt-2 text-2xl font-semibold capitalize">
                {value}
            </p>
        </div>
    );
}

function MetricChart({
    title,
    history,
    dataKey,
    color,
}: {
    title: string;
    history: Point[];
    dataKey: "errors" | "latency";
    color: string;
}) {
    return (
        <div className="rounded-xl border border-slate-800 p-5">
            <h3 className="mb-4 font-medium">{title}</h3>
            <ResponsiveContainer width="100%" height={220}>
                <LineChart data={history}>
                    <XAxis
                        dataKey="time"
                        stroke="#64748b"
                        minTickGap={35}
                        fontSize={10}
                    />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip />
                    <Line
                        type="monotone"
                        dataKey={dataKey}
                        stroke={color}
                        strokeWidth={2}
                        dot={false}
                        connectNulls={false}
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
