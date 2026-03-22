export function PageLoader() {
  return (
    <div className="flex h-full min-h-[50vh] items-center justify-center bg-chat-bg">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-pulse rounded-2xl bg-emerald-500/20 ring-1 ring-emerald-500/30" />
        <div className="h-3 w-40 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200/80 dark:bg-slate-700/80" />
      </div>
    </div>
  );
}
