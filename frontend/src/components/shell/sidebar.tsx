"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  Network,
  ShieldAlert,
  ArrowUpRight,
} from "lucide-react";

const navigation = [
  {
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Release intelligence",
    href: "/intelligence",
    icon: Network,
  },
  {
    label: "Incident command",
    href: "/incidents",
    icon: ShieldAlert,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-full flex-col border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
      <Link href="/" className="flex items-center gap-3 py-1">
        <Image
          src="/flagshield.svg"
          alt="FlagShield"
          width={36}
          height={36}
          className="rounded-[6px]"
        />

        <div>
          <div className="font-medium text-[var(--color-ink)] leading-tight">
            FlagShield
          </div>
          <div className="text-xs text-[var(--color-muted)] leading-tight">
            release safety
          </div>
        </div>
      </Link>

      <div className="mt-8 mb-2 text-xs font-medium text-[var(--color-muted)]">
        workspace
      </div>

      <nav className="space-y-1">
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
              className={`flex items-center gap-2.5 rounded-[var(--radius-pill)] px-3 py-2 text-sm transition-colors ${active
                  ? "bg-[var(--color-paper-3)] text-[var(--color-ink)] border border-[var(--color-rule-2)]"
                  : "text-[var(--color-muted)] hover:bg-[var(--color-paper-3)] hover:text-[var(--color-ink)]"
                }`}
            >
              <Icon size={16} className={active ? "text-[var(--color-accent)]" : "text-[var(--color-muted)]"} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-8">
        <div className="mb-2 text-xs font-medium text-[var(--color-muted)]">
          external instruments
        </div>

        <div className="space-y-1 text-sm">
          <a
            href="http://localhost:8010"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-[var(--radius-pill)] px-3 py-2 text-[var(--color-muted)] hover:bg-[var(--color-paper-3)] hover:text-[var(--color-ink)]"
          >
            <span>Flagsmith API</span>
            <ArrowUpRight size={13} className="text-[var(--color-rule-2)]" />
          </a>

          <a
            href="http://localhost:9090"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-[var(--radius-pill)] px-3 py-2 text-[var(--color-muted)] hover:bg-[var(--color-paper-3)] hover:text-[var(--color-ink)]"
          >
            <span>Prometheus metrics</span>
            <ArrowUpRight size={13} className="text-[var(--color-rule-2)]" />
          </a>
        </div>
      </div>

      <div className="mt-auto pt-8">
        <div className="panel p-3 text-xs">
          <div className="text-[var(--color-ink-2)] font-medium">
            Development console
          </div>
          <div className="mt-1 flex items-center justify-between text-[var(--color-muted)]">
            <span>version</span>
            <span className="measured text-[var(--color-cool)]">v0.4.0</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
