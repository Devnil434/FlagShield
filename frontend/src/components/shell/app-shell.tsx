import Sidebar from "./sidebar";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)] lg:flex">
      <Sidebar />

      <div className="min-w-0 flex-1 flex flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-6">
          <div className="flex items-center gap-3 text-xs text-[var(--color-muted)]">
            <span className="text-[var(--color-ink-2)] font-medium">FlagShield</span>
            <span className="text-[var(--color-rule-2)]">/</span>
            <span>release telemetry & incident response</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="chip chip-cool measured">
              local environment
            </span>
          </div>
        </header>

        <div className="flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}
