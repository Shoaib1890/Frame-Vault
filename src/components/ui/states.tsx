import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "h-5 w-5 animate-spin rounded-full border-2 border-stone-200 border-t-stone-800",
        className,
      )}
      role="status"
      aria-label="Loading"
    />
  );
}

export function PageLoader({
  message = "Loading...",
  dark = false,
}: {
  message?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[45vh] flex-col items-center justify-center gap-3.5",
        dark ? "text-stone-300" : "text-stone-600",
      )}
    >
      <Spinner
        className={cn(
          "h-7 w-7",
          dark ? "border-stone-700 border-t-[#d4af7a]" : "border-stone-200 border-t-[#9a6e3d]",
        )}
      />
      <p className="text-sm tracking-tight">{message}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  dark = false,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center",
        dark
          ? "border-white/15 bg-white/[0.02]"
          : "border-stone-300/80 bg-stone-50/70",
      )}
    >
      {icon ? (
        <div
          className={cn(
            "mb-4 flex h-12 w-12 items-center justify-center rounded-full border",
            dark
              ? "border-white/10 bg-white/5 text-[#d4af7a]"
              : "border-stone-200 bg-white text-stone-500 shadow-2xs",
          )}
        >
          {icon}
        </div>
      ) : null}
      <h3
        className={cn(
          "font-serif text-xl font-medium tracking-tight",
          dark ? "text-stone-100" : "text-stone-900",
        )}
      >
        {title}
      </h3>
      {description ? (
        <p
          className={cn(
            "mt-2 max-w-md text-sm leading-relaxed",
            dark ? "text-stone-400" : "text-stone-500",
          )}
        >
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  dark = false,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "mx-auto max-w-md rounded-2xl border p-8 text-center",
        dark
          ? "border-red-500/20 bg-red-950/30 text-red-100"
          : "border-red-200/80 bg-red-50/70 text-red-950",
      )}
    >
      <div
        className={cn(
          "mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full",
          dark ? "bg-red-500/15 text-red-300" : "bg-red-100 text-red-700",
        )}
      >
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="font-serif text-xl font-medium">{title}</h3>
      {message ? (
        <p
          className={cn(
            "mt-2 text-sm leading-relaxed",
            dark ? "text-red-200/80" : "text-red-700",
          )}
        >
          {message}
        </p>
      ) : null}
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className={cn(
            "mt-5 inline-flex items-center rounded-lg border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
            dark
              ? "border-white/15 bg-white/10 text-white hover:bg-white/15"
              : "border-red-200 bg-white text-red-800 hover:bg-red-50",
          )}
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function AlertBanner({
  variant,
  message,
  className,
}: {
  variant: "success" | "error";
  message: string;
  className?: string;
}) {
  const isSuccess = variant === "success";
  return (
    <div
      role={isSuccess ? "status" : "alert"}
      className={cn(
        "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm",
        isSuccess
          ? "border-emerald-200/80 bg-emerald-50/80 text-emerald-900"
          : "border-red-200/80 bg-red-50/80 text-red-800",
        className,
      )}
    >
      {isSuccess ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
      )}
      <span>{message}</span>
    </div>
  );
}
