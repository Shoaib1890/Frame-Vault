import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "success" | "warning" | "muted" | "dark";
}) {
  const variants = {
    default: "border-[#e6d5bf] bg-[#f7efe4] text-[#7c562c]",
    success: "border-emerald-200/80 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200/80 bg-amber-50 text-amber-800",
    muted: "border-stone-200/80 bg-stone-100/90 text-stone-600",
    dark: "border-stone-800 bg-stone-900 text-stone-100",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-[-0.01em]",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
