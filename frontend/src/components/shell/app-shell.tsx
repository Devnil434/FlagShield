import Sidebar from "./sidebar";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#090d16] text-slate-200 lg:flex">
      <Sidebar />

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <span className="text-sm text-slate-400">
            Workspace / Development
          </span>

          <span className="rounded-md border border-indigo-900 bg-indigo-950/40 px-3 py-1 text-xs text-indigo-300">
            Local environment
          </span>
        </header>

        {children}
      </div>
    </div>
  );
}
