"use client";

import { useEffect, useState } from "react";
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

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001";
const PROJECT_ID = process.env.NEXT_PUBLIC_FLAGSMITH_PROJECT_ID ?? "1";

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
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [monitoring, setMonitoring] = useState<Monitoring | null>(null);
  const [history, setHistory] = useState<Point[]>([]);
  const [error, setError] = useState("");
  const [monitorError, setMonitorError] = useState("");

  useEffect(() => {
    async function initialize() {
      try {
        const [graphResponse, mappingResponse] = await Promise.all([
          fetch(`${API}/api/intelligence/graph`),
          fetch(`${API}/api/mappings/`),
        ]);

        if (!graphResponse.ok || !mappingResponse.ok) {
          throw new Error("Unable to load infrastructure graph");
        }

        setGraph(await graphResponse.json());

        const mappings: {
          flag_key: string;
          project_id: string;
        }[] = await mappingResponse.json();

        const filtered = mappings
          .filter((mapping) => !PROJECT_ID || String(mapping.project_id) === String(PROJECT_ID))
          .map((mapping) => mapping.flag_key);

        const uniqueFlags = [
          ...new Set(
            filtered.length > 0 ? filtered : mappings.map((m) => m.flag_key)
          ),
        ];

        setFlags(uniqueFlags);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Initialization failed"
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
          throw new Error("Monitoring telemetry unavailable");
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
                  : Number((data.metrics.error_rate * 100).toFixed(1)),
              latency:
                data.metrics.p95_latency_seconds === null
                  ? null
                  : Math.round(data.metrics.p95_latency_seconds * 1000),
            },
          ].slice(-40)
        );
      } catch {
        if (active) {
          setMonitoring(null);
          setMonitorError("Live telemetry stream disconnected");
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
    <main className="container py-8 space-y-8">
      {/* Header */}
      <header className="border-b border-[var(--color-rule)] pb-5">
        <h1 className="text-2xl font-medium tracking-tight text-[var(--color-ink)]">
          Release safety & blast radius intelligence
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          Analyze downstream dependencies, compute rollout exposure, and inspect runtime telemetry.
        </p>
      </header>

      {error && (
        <div className="chip chip-bad measured w-full justify-center py-2.5">
          {error}
        </div>
      )}

      {/* Simulation & Risk Assessment Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <RiskSimulator
          flags={flags}
          projectId={PROJECT_ID}
          onResult={setResult}
        />

        <section className="panel p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-3">
            <h2 className="text-sm font-medium text-[var(--color-ink)]">
              Simulation assessment
            </h2>
            {result && (
              <span className="chip chip-cool measured">
                {result.flag_key} @ {result.rollout_percentage}%
              </span>
            )}
          </div>

          {result ? (
            <div className="space-y-4">
              <div className="panels-grid grid-cols-3">
                <div className="p-3">
                  <div className="text-xs text-[var(--color-muted)]">risk score</div>
                  <div className="measured mt-1 text-xl text-[var(--color-ink)]">
                    {score == null ? "Unknown" : `${score}/100`}
                  </div>
                </div>

                <div className="p-3">
                  <div className="text-xs text-[var(--color-muted)]">risk level</div>
                  <div className="measured mt-1 text-xl capitalize text-[var(--color-ink)]">
                    {result.risk.risk_level}
                  </div>
                </div>

                <div className="p-3">
                  <div className="text-xs text-[var(--color-muted)]">blast radius</div>
                  <div className="measured mt-1 text-xl text-[var(--color-accent)]">
                    {result.blast_radius.blast_radius_percentage}%
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--color-muted)] pt-1">
                <span>
                  Telemetry coverage: <span className="measured text-[var(--color-ink)]">{result.risk.telemetry_coverage_percentage}%</span>
                </span>
                {result.risk.provisional && (
                  <span className="chip chip-amber measured">
                    Provisional: incomplete metrics
                  </span>
                )}
              </div>

              {/* Risk Contributions breakdown */}
              {result.risk.contributions && (
                <div className="space-y-2 pt-2 border-t border-[var(--color-rule)]">
                  <div className="text-xs text-[var(--color-muted)] font-medium">risk score factors</div>
                  {Object.entries(result.risk.contributions).map(([name, val]) => {
                    const value = Number(val) || 0;
                    return (
                      <div key={name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--color-muted)]">{name.replace(/_/g, " ")}</span>
                          <span className="measured text-[var(--color-ink)]">{value}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--color-paper-3)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--color-accent)] transition-all"
                            style={{ width: `${Math.min(100, (value / 35) * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Recommendations */}
              {result.risk.recommendations && result.risk.recommendations.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[var(--color-rule)]">
                  <div className="text-xs text-[var(--color-muted)] font-medium">recommendations</div>
                  {result.risk.recommendations.map((rec) => (
                    <div key={rec} className="text-xs text-[var(--color-ink-2)] flex items-start gap-1.5">
                      <span className="text-[var(--color-accent)]">•</span>
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-[var(--color-muted)]">
              Select a flag and proposed rollout percentage to run safety analysis.
            </div>
          )}
        </section>
      </div>

      {/* Infrastructure Dependency Graph */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-medium text-[var(--color-ink)]">
              Infrastructure dependency topology
            </h2>
            <p className="text-xs text-[var(--color-muted)]">
              Red: direct blast radius · Amber: indirect dependency · Hairline: unaffected
            </p>
          </div>
          <span className="chip chip-cool measured">{graph.nodes.length} nodes · {graph.edges.length} edges</span>
        </div>

        <DependencyGraph
          services={graph.nodes}
          dependencies={graph.edges}
          directIds={directIds}
          indirectIds={indirectIds}
        />
      </section>

      {/* Live Payment Service Monitoring & Telemetry */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-3">
          <div>
            <h2 className="text-base font-medium text-[var(--color-ink)]">
              Payment Service live telemetry
            </h2>
            <p className="text-xs text-[var(--color-muted)]">
              Real-time Prometheus scraping of error rates and P95 latency distributions.
            </p>
          </div>

          {monitorError ? (
            <span className="chip chip-bad measured">{monitorError}</span>
          ) : (
            <span className="chip chip-ok measured">scrape job UP</span>
          )}
        </div>

        {/* Live Metrics Header Grid */}
        <div className="panels-grid grid-cols-3">
          <div className="p-4">
            <div className="text-xs text-[var(--color-muted)]">service health</div>
            <div className="measured mt-1 text-2xl capitalize text-[var(--color-ink)]">
              {monitoring?.analysis.status ?? "connecting..."}
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[var(--color-muted)]">HTTP error rate</div>
            <div className="measured mt-1 text-2xl text-[var(--color-bad)]">
              {monitoring?.metrics.error_rate == null
                ? "N/A"
                : `${(monitoring.metrics.error_rate * 100).toFixed(1)}%`}
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[var(--color-muted)]">P95 latency</div>
            <div className="measured mt-1 text-2xl text-[var(--color-cool)]">
              {monitoring?.metrics.p95_latency_seconds == null
                ? "N/A"
                : `${(monitoring.metrics.p95_latency_seconds * 1000).toFixed(0)} ms`}
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="panel p-4">
            <div className="text-xs font-medium text-[var(--color-muted)] mb-3">
              HTTP error rate (%)
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={history}>
                <XAxis dataKey="time" stroke="var(--color-muted)" minTickGap={35} fontSize={10} />
                <YAxis stroke="var(--color-muted)" fontSize={10} domain={[0, "auto"]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--color-paper-2)",
                    borderColor: "var(--color-rule)",
                    fontSize: "12px",
                    fontFamily: "var(--font-outlier)",
                    borderRadius: "6px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="errors"
                  stroke="var(--color-bad)"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="panel p-4">
            <div className="text-xs font-medium text-[var(--color-muted)] mb-3">
              P95 latency (ms)
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={history}>
                <XAxis dataKey="time" stroke="var(--color-muted)" minTickGap={35} fontSize={10} />
                <YAxis stroke="var(--color-muted)" fontSize={10} domain={[0, "auto"]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--color-paper-2)",
                    borderColor: "var(--color-rule)",
                    fontSize: "12px",
                    fontFamily: "var(--font-outlier)",
                    borderRadius: "6px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="var(--color-cool)"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Anomalies List */}
        {monitoring?.analysis.anomalies && monitoring.analysis.anomalies.length > 0 && (
          <div className="space-y-2">
            {monitoring.analysis.anomalies.map((anomaly) => (
              <div
                key={anomaly.type}
                className="panel p-3 border-[var(--color-bad)] text-xs text-[var(--color-bad)] flex items-center justify-between"
              >
                <span>{anomaly.message}</span>
                <span className="chip chip-bad measured">{anomaly.severity}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
