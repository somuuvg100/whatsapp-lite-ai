import { memo } from "react";
import { cn } from "@/utils/cn";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0]?.charAt(0) ?? "?").toUpperCase();
}

type Props = {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
  online?: boolean;
};

const sizes = {
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
};

export const Avatar = memo(function Avatar({ name, src, size = "md", className, online }: Props) {
  const label = initials(name);

  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden rounded-2xl font-semibold tracking-tight ring-1 ring-black/5 dark:ring-white/10",
          sizes[size],
          src
            ? "bg-slate-100 dark:bg-slate-800"
            : "bg-gradient-to-br from-emerald-500/15 to-emerald-600/10 text-emerald-800 dark:text-emerald-200"
        )}
      >
        {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : label}
      </div>
      {online ? (
        <span
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900"
          aria-hidden
        />
      ) : null}
    </div>
  );
});
