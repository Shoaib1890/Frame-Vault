"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { PublicShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertBanner } from "@/components/ui/states";
import { apiFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { SafeUser } from "@/types";

const fields = [
  {
    key: "name",
    label: "Full name",
    type: "text",
    placeholder: "Elena Vance",
    autoComplete: "name",
  },
  {
    key: "email",
    label: "Work email",
    type: "email",
    placeholder: "elena@studio.com",
    autoComplete: "email",
  },
  {
    key: "password",
    label: "Password",
    type: "password",
    placeholder: "At least 8 characters",
    autoComplete: "new-password",
  },
  {
    key: "confirmPassword",
    label: "Confirm password",
    type: "password",
    placeholder: "Re-enter your password",
    autoComplete: "new-password",
  },
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<"ADMIN" | "TEAM_MEMBER">("ADMIN");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await apiFetch<{ user: SafeUser }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ ...form, role }),
      });
      router.replace(data.user.role === "ADMIN" ? "/admin" : "/team");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicShell showFooter={false}>
      <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-md flex-col justify-center px-4 py-12">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6e3d]">
            Get Started
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-stone-950">
            {role === "ADMIN" ? "Create your studio" : "Join as a photographer"}
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            {role === "ADMIN"
              ? "Organize events, invite photographers, and publish client galleries."
              : "Create your photographer account to upload photos to assigned events."}
          </p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <div className="grid grid-cols-2 rounded-xl border border-stone-200/90 bg-stone-100/70 p-1">
              {(
                [
                  { id: "ADMIN", label: "Studio Admin" },
                  { id: "TEAM_MEMBER", label: "Photographer" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setRole(option.id)}
                  className={cn(
                    "rounded-lg py-2 text-xs font-medium transition-all cursor-pointer",
                    role === option.id
                      ? "bg-white text-stone-950 shadow-2xs"
                      : "text-stone-600 hover:text-stone-900",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <CardTitle className="pt-3 text-base">
              {role === "ADMIN" ? "Studio admin details" : "Photographer details"}
            </CardTitle>
            <CardDescription>
              {role === "ADMIN"
                ? "You can add photographers directly by email inside any event."
                : "Share this email with a studio admin to receive event assignments."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              {fields.map((field) => (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={field.key}>{field.label}</Label>
                  <Input
                    id={field.key}
                    type={field.type}
                    placeholder={field.placeholder}
                    autoComplete={field.autoComplete}
                    value={form[field.key]}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    required
                  />
                </div>
              ))}

              {error ? <AlertBanner variant="error" message={error} /> : null}

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading
                  ? "Creating account..."
                  : role === "ADMIN"
                    ? "Create studio account"
                    : "Create photographer account"}
              </Button>
            </form>

            <p className="mt-6 border-t border-stone-100 pt-5 text-center text-sm text-stone-500">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-[#8b6133] underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </PublicShell>
  );
}
