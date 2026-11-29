"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  Network,
  ShieldAlert,
  ExternalLink,
} from "lucide-react";

const navigation = [
  {
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Release Intelligence",
    href: "/intelligence",
    icon: Network,
  },
  {
    label: "Incident Command",
    href: "/incidents",
    icon: ShieldAlert,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-full flex-col border-b border-slate-800 bg-[#0c111d] p-4 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
      <Link href="/" className="flex items-center gap-3">
        <Image
          src="/flagshield.svg"
          alt="FlagShield"
          width={42}
          height={42}
        />

        <div>
          <h1 className="text-lg font-bold text-white">
            FlagShield
          </h1>

          <p className="text-xs text-slate-500">
            Release Intelligence
          </p>
        </div>
      </Link>

      <p className="mb-3 mt-10 text-xs font-semibold tracking-widest text-slate-500">
        WORKSPACE
      </p>

      <nav className="space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;

          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
                active
                  ? "bg-indigo-500/15 text-indigo-300"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-10">
        <p className="mb-3 text-xs font-semibold tracking-widest text-slate-500">
          INTEGRATIONS
        </p>

        <a
          href="http://localhost:8010"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-lg p-3 text-sm text-slate-400 hover:bg-slate-800"
        >
          Flagsmith
          <ExternalLink size={14} />
        </a>

        <a
          href="http://localhost:9090"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-lg p-3 text-sm text-slate-400 hover:bg-slate-800"
        >
          Prometheus
          <ExternalLink size={14} />
        </a>
      </div>

      <div className="mt-auto pt-10">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <p className="text-sm text-slate-300">
            Development Workspace
          </p>

          <p className="mt-1 text-xs text-slate-500">
            FlagShield v0.4.0
          </p>
        </div>
      </div>
    </aside>
  );
}
