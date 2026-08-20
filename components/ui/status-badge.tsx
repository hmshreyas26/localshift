import { cn } from "@/lib/utils";

const variants = {
  green: "bg-brand-50 text-brand-700 ring-brand-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/15",
  gray: "bg-slate-100 text-slate-600 ring-slate-500/15",
  blue: "bg-blue-50 text-blue-700 ring-blue-600/15",
};

export function StatusBadge({
  children,
  variant = "gray",
}: {
  children: React.ReactNode;
  variant?: keyof typeof variants;
}) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", variants[variant])}>
      {children}
    </span>
  );
}
