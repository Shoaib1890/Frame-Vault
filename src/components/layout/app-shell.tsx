"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Calendar, LayoutGrid, FolderKanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { apiFetch } from "@/lib/api/client";

const adminLinks = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/admin/events", label: "Events", icon: Calendar, exact: false },
];

const teamLinks = [
  { href: "/team", label: "Assigned Events", icon: FolderKanban, exact: false },
];

export function BrandMark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
          dark
            ? "border-white/15 bg-white/10 text-[#d4af7a]"
            : "border-stone-800 bg-stone-900 text-[#e4c392] shadow-xs",
        )}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="12" cy="12" r="4" />
          <path d="M16.5 7.5h.01" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif text-lg font-semibold tracking-tight",
            dark ? "text-stone-50" : "text-stone-900",
          )}
        >
          FrameVault
        </span>
        <span
          className={cn(
            "mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em]",
            dark ? "text-stone-400" : "text-stone-500",
          )}
        >
          Studio
        </span>
      </span>
    </span>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell({
  children,
  role,
  userName,
}: {
  children: React.ReactNode;
  role: "ADMIN" | "TEAM_MEMBER";
  userName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const links = role === "ADMIN" ? adminLinks : teamLinks;
  const roleLabel = role === "ADMIN" ? "Studio Admin" : "Photographer";

  async function handleLogout() {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-[#faf8f5]">
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#faf8f5]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link
              href={role === "ADMIN" ? "/admin" : "/team"}
              className="transition-opacity hover:opacity-85"
            >
              <BrandMark />
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
              {links.map((link) => {
                const active = link.exact
                  ? pathname === link.href
                  : pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-stone-900 text-stone-50 shadow-2xs"
                        : "text-stone-600 hover:bg-stone-200/60 hover:text-stone-900",
                    )}
                  >
                    <link.icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 rounded-full border border-stone-200/80 bg-white py-1 pl-1.5 pr-3.5 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f5ede2] text-xs font-semibold text-[#7c562c]">
                {getInitials(userName)}
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-stone-900">{userName}</p>
                <p className="text-[11px] text-stone-500">{roleLabel}</p>
              </div>
            </div>

            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </Button>
          </div>
        </div>

        {/* Mobile navigation strip */}
        <div className="flex items-center gap-1 border-t border-stone-200/60 px-4 py-2 md:hidden">
          {links.map((link) => {
            const active = link.exact
              ? pathname === link.href
              : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-stone-900 text-stone-50"
                    : "text-stone-600 hover:bg-stone-200/60",
                )}
              >
                <link.icon className="h-3.5 w-3.5" />
                {link.label}
              </Link>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}

export function PublicShell({
  children,
  showFooter = true,
}: {
  children: React.ReactNode;
  showFooter?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f5] text-stone-900">
      <header className="sticky top-0 z-40 border-b border-stone-200/75 bg-[#faf8f5]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="transition-opacity hover:opacity-85">
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-stone-600 md:flex">
            <Link href="/#workflow" className="transition-colors hover:text-stone-900">
              Workflow
            </Link>
            <Link href="/#features" className="transition-colors hover:text-stone-900">
              Features
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">Create studio</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      {showFooter ? (
        <footer className="border-t border-stone-200/80 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="font-serif text-base font-semibold text-stone-900">
                FrameVault
              </span>
              <span className="text-stone-300">·</span>
              <span>Event photography &amp; client delivery</span>
            </div>
            <div className="flex items-center gap-5 text-xs">
              <Link href="/login" className="hover:text-stone-900 transition-colors">
                Studio Sign In
              </Link>
              <Link href="/register" className="hover:text-stone-900 transition-colors">
                Create Account
              </Link>
            </div>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
