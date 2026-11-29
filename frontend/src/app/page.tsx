
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Activity,
  Layers,
  Server,
  RefreshCw,
  AlertCircle
} from "lucide-react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001").replace(/\/$/, "");

type Service = {
  id: number;
  name: string;
  description?: string;
  criticality: string;
  status: string;
};

type Flag = {
  id?: number;
  name?: string;
  feature?: string;
  description?: string;
  enabled?: boolean;
};

export default function Dashboard() {
  const [services, setServices] = useState<Service[]>([]);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const [serviceRes, connectionRes] = await Promise.allSettled([
        fetch(`${API}/api/services/`),
        fetch(`${API}/api/flagsmith/connection`)
      ]);

      if (serviceRes.status === "fulfilled" && serviceRes.value.ok) {
        const contentType = serviceRes.value.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error(
            `Backend endpoint (${API}) returned non-JSON content. Is another service (like Docker/Flagsmith) running on this port?`
          );
        }
        const serviceData = await serviceRes.value.json();
        setServices(serviceData);
      } else {
        const errorText = serviceRes.status === "rejected"
          ? serviceRes.reason?.message
          : `HTTP ${serviceRes.value.status}`;
        throw new Error(`Unable to reach backend at ${API}: ${errorText}`);
      }

      if (connectionRes.status === "fulfilled" && connectionRes.value.ok) {
        const ct = connectionRes.value.headers.get("content-type") || "";
        if (ct.includes("application/json")) {
          const connectionData = await connectionRes.value.json();
          setConnected(Boolean(connectionData.connected));
        } else {
          setConnected(false);
        }
      } else {
        setConnected(false);
      }

        // Project features are loaded separately after selecting
        // the project and environment in the next UI iteration.
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unknown error"
        );
      } finally {
        setLoading(false);
      }
    }

  useEffect(() => {
      loadDashboard();
    }, []);

    const criticalServices = services.filter(
      service => service.criticality === "critical"
    ).length;

    return (
      <main className="min-h-screen bg-[#090d16] text-white">
        <header className="border-b border-white/10 px-8 py-5">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-500/15 p-2">
                <ShieldCheck className="text-blue-400" />
              </div>

              <div>
                <h1 className="text-xl font-bold">FlagShield</h1>
                <p className="text-xs text-gray-400">
                  Release Safety Intelligence
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/intelligence"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm"
              >
                Open Intelligence Center
              </Link>
              <Link
                href="/incidents"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm hover:bg-indigo-500"
              >
                Incident Command Center
              </Link>

              <button
                onClick={loadDashboard}
                className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>
          </div>
        </header>

        <section className="mx-auto max-w-7xl space-y-8 px-8 py-10">
          <div>
            <p className="text-sm text-blue-400">
              INFRASTRUCTURE OVERVIEW
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              Release control center
            </h2>

            <p className="mt-2 text-gray-400">
              Monitor your Flagsmith integration and
              application infrastructure.
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-300">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            <Metric
              title="Flagsmith"
              value={loading ? "..." : connected ? "Connected" : "Offline"}
              icon={<Activity />}
              detail="Management API connection"
            />

            <Metric
              title="Registered services"
              value={loading ? "..." : String(services.length)}
              icon={<Server />}
              detail="Infrastructure inventory"
            />

            <Metric
              title="Critical services"
              value={loading ? "..." : String(criticalServices)}
              icon={<Layers />}
              detail="High-priority components"
            />
          </div>

          <section className="rounded-xl border border-white/10 bg-white/[0.03]">
            <div className="border-b border-white/10 p-5">
              <h3 className="font-semibold">Infrastructure services</h3>
              <p className="mt-1 text-sm text-gray-400">
                Registered services and their criticality.
              </p>
            </div>

            {loading ? (
              <p className="p-6 text-gray-400">Loading...</p>
            ) : (
              <div className="divide-y divide-white/10">
                {services.map(service => (
                  <div
                    key={service.id}
                    className="flex items-center justify-between p-5"
                  >
                    <div>
                      <p className="font-medium">{service.name}</p>
                      <p className="mt-1 text-sm text-gray-400">
                        {service.description}
                      </p>
                    </div>

                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs">
                      {service.criticality}
                    </span>
                  </div>
                ))}

                {services.length === 0 && (
                  <p className="p-6 text-gray-400">
                    No services registered yet.
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <h3 className="font-semibold">Release safety engine</h3>
            <p className="mt-2 text-sm text-gray-400">
              The dependency-aware risk engine and runtime
              monitoring capabilities will be initialized
              in the next development phase.
            </p>
            <div className="mt-4 inline-flex rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
              Foundation initialized
            </div>
          </section>
        </section>
      </main>
    );
  }

  function Metric({
    title,
    value,
    icon,
    detail
  }: {
    title: string;
    value: string;
    icon: React.ReactNode;
    detail: string;
  }) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-400">{title}</p>
          <span className="text-blue-400">{icon}</span>
        </div>

        <p className="mt-5 text-2xl font-bold">{value}</p>
        <p className="mt-1 text-xs text-gray-500">{detail}</p>
      </div>
    );
  }
