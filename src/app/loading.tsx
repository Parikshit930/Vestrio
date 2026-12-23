export default function Loading() {
  return (
    <div className="min-h-dvh flex flex-col">
      <div className="h-[2px] w-full overflow-hidden bg-transparent">
        <div className="animate-progress-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-lime to-transparent" />
      </div>
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-6">
          <div className="h-8 w-52 animate-pulse rounded-xl bg-[var(--surface-2)]" />
          <div className="h-4 w-80 animate-pulse rounded-lg bg-[var(--surface-2)]" />
          <div className="grid gap-5 pt-4 md:grid-cols-3">
            <div className="h-44 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
            <div className="h-44 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
            <div className="h-44 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
