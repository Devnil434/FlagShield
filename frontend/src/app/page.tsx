"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  Flag,
  Network,
  ShieldAlert,
  CheckCircle2,
  ArrowUpRight,
  Activity,
} from "lucide-react";

import { apiGet } from "@/lib/api";

type Overview = {
  services: number;
  dependencies: number;
  mapped_flags: number;
  active_incidents: number;
  pending_approvals: number;
  resolved_incidents: number;

  recent_incidents: {
    id: number;
    title: string;
    severity: string;
    status: string;
    created_at: string;
  }[];

  recent_changes: {
    id: number;
    flag_key: string;
    previous_enabled: boolean;
    new_enabled: boolean;
    observed_at: string;
  }[];
};

export default function OverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;

    async function refresh() {
      if (pending) return;

      pending = true;

      try {
        const result = await apiGet<Overview>(
          "/api/overview/",
          controller.signal
        );

        if (!controller.signal.aborted) {
          setData(result);
          setError("");
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Unable to refresh overview data.");
        }
      } finally {
        pending = false;
      }
    }

    refresh();

    const timer = setInterval(refresh, 5000);

    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  const metrics = [
    {
      label: "Mapped feature flags",
      value: data?.mapped_flags,
      icon: Flag,
      color: "text-indigo-400",
    },
    {
      label: "Registered services",
      value: data?.services,
      icon: Network,
      color: "text-blue-400",
    },
    {
      label: "Active incidents",
      value: data?.active_incidents,
      icon: ShieldAlert,
      color: "text-amber-400",
    },
    {
      label: "Resolved incidents",
      value: data?.resolved_incidents,
      icon: CheckCircle2,
      color: "text-emerald-400",
    },
  ];

  return (
    <main className="space-y-7 p-5 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-indigo-400">
            RELEASE INTELLIGENCE
          </p>

          <h1 className="mt-2 text-3xl font-bold text-white">
            Release Command Center
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Understand the impact of every feature release.
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <Activity
            size={16}
            className={
              error
                ? "text-amber-400"
                : data
                  ? "text-emerald-400"
                  : "text-slate-500"
            }
          />

          {error
            ? "Data refresh failed"
            : data
              ? "Overview API connected"
              : "Connecting"}
        </div>
      </header>

      {error && (
        <div className="rounded-lg border border-amber-900 bg-amber-950/30 p-4 text-sm text-amber-300">
          {error} Previously loaded values may be stale.
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="rounded-xl border border-slate-800 bg-[#111827] p-5"
            >
              <div className="flex justify-between">
                <p className="text-sm text-slate-400">
                  {metric.label}
                </p>

                <Icon
                  size={20}
                  className={metric.color}
                />
              </div>

              <p className="mt-4 text-3xl font-semibold">
                {metric.value ?? "—"}
              </p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Link
          href="/intelligence"
          className="rounded-xl border border-slate-800 bg-[#111827] p-6 hover:border-indigo-500"
        >
          <Network className="text-indigo-400" size={28} />

          <div className="mt-4 flex justify-between">
            <h2 className="text-xl font-semibold">
              Release Intelligence
            </h2>
            <ArrowUpRight size={18} />
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Explore service dependencies, simulate release
            risk and understand potential blast radius.
          </p>

          <p className="mt-5 text-sm text-indigo-300">
            {data?.dependencies ?? "—"} dependency relationships
          </p>
        </Link>

        <Link
          href="/incidents"
          className="rounded-xl border border-slate-800 bg-[#111827] p-6 hover:border-amber-500"
        >
          <ShieldAlert
            className="text-amber-400"
            size={28}
          />

          <div className="mt-4 flex justify-between">
            <h2 className="text-xl font-semibold">
              Incident Command Center
            </h2>
            <ArrowUpRight size={18} />
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Investigate runtime anomalies, inspect flag
            correlations and approve safe remediation.
          </p>

          <p className="mt-5 text-sm text-amber-300">
            {data?.pending_approvals ?? "—"} pending approvals
          </p>
        </Link>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <h2 className="mb-5 text-lg font-semibold">
            Recent incidents
          </h2>

          {!data && <p className="text-slate-500">Loading...</p>}

          {data?.recent_incidents.length === 0 && (
            <p className="text-sm text-slate-400">
              No incidents recorded.
            </p>
          )}

          <div className="divide-y divide-slate-800">
            {data?.recent_incidents.map((incident) => (
              <Link
                key={incident.id}
                href="/incidents"
                className="block py-4"
              >
                <div className="flex justify-between gap-3">
                  <p className="text-sm font-medium">
                    {incident.title}
                  </p>

                  <span
                    className={
                      incident.status === "resolved"
                        ? "text-xs text-emerald-400"
                        : "text-xs text-amber-400"
                    }
                  >
                    {incident.status.replaceAll("_", " ")}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {new Date(incident.created_at).toLocaleString()}
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <h2 className="mb-5 text-lg font-semibold">
            Recent flag activity
          </h2>

          {!data && <p className="text-slate-500">Loading...</p>}

          {data?.recent_changes.length === 0 && (
            <p className="text-sm text-slate-400">
              No flag changes observed yet.
            </p>
          )}

          <div className="divide-y divide-slate-800">
            {data?.recent_changes.map((change) => (
              <div key={change.id} className="py-4">
                <div className="flex justify-between gap-3">
                  <p className="break-all text-sm font-medium">
                    {change.flag_key}
                  </p>

                  <span className="whitespace-nowrap text-xs text-indigo-300">
                    {change.previous_enabled ? "ON" : "OFF"}
                    {" → "}
                    {change.new_enabled ? "ON" : "OFF"}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {new Date(change.observed_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
