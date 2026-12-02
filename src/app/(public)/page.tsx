import Link from "next/link";
import {
  ArrowRight,
  Check,
  CloudUpload,
  Eye,
  KeyRound,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PublicShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";

const workflowSteps = [
  {
    step: "01",
    title: "Assign your photography team",
    description:
      "Create an event workspace and assign photographers by email. Each photographer uploads directly to their own scoped queue.",
  },
  {
    step: "02",
    title: "Curate the final selection",
    description:
      "Review every uploaded frame in one contact sheet. Toggle individual selections or bulk-approve the gallery cut in seconds.",
  },
  {
    step: "03",
    title: "Deliver behind a 6-digit PIN",
    description:
      "Publish a private client link protected by a bcrypt-hashed PIN. Clients browse and inspect full-resolution photos with zero account friction.",
  },
];

const features = [
  {
    icon: CloudUpload,
    title: "Signed Direct Uploads",
    description:
      "Photographers upload straight to Cloudinary via server-signed parameters, keeping your app fast and binaries off the database.",
  },
  {
    icon: Users,
    title: "Role-Scoped Access",
    description:
      "Strict server-side RBAC keeps photographers scoped to their assigned events and own uploads, while studio admins oversee everything.",
  },
  {
    icon: KeyRound,
    title: "Isolated PIN Galleries",
    description:
      "Each published event receives a unique shareable slug, rate-limited PIN verification, and a gallery-scoped client session cookie.",
  },
  {
    icon: Eye,
    title: "Editorial Lightbox Viewing",
    description:
      "A distraction-free dark studio viewer with responsive grids, full-resolution inspection, and keyboard navigation for every client.",
  },
];

export default function HomePage() {
  return (
    <PublicShell>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-stone-200/75">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,_rgba(154,110,61,0.09),_transparent_65%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="grid items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e5d4be] bg-[#f7efe4] px-3.5 py-1 text-xs font-medium text-[#7c562c]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#9a6e3d]" />
                Event Photography Workflow &amp; Client Proofing
              </div>

              <h1 className="mt-6 font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-stone-950 sm:text-5xl lg:text-[3.4rem]">
                Curate &amp; deliver event photography,{" "}
                <span className="italic font-normal text-[#8b6133]">
                  effortlessly.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
                FrameVault brings studio admins, event photographers, and clients into
                one calm workflow — from signed team uploads and photo curation to
                PIN-protected gallery delivery.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/register">
                    Start your studio
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/login">Sign in to workspace</Link>
                </Button>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-stone-200/80 pt-6 text-xs text-stone-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#9a6e3d]" />
                  No client account needed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#9a6e3d]" />
                  6-digit hashed PIN access
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CloudUpload className="h-3.5 w-3.5 text-[#9a6e3d]" />
                  Cloudinary CDN delivery
                </span>
              </div>
            </div>

            {/* Editorial Studio Workspace Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-[0_20px_60px_-20px_rgba(24,22,21,0.12)] sm:p-6">
                <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#9a6e3d]">
                      Published Collection
                    </p>
                    <p className="mt-0.5 font-serif text-xl font-semibold text-stone-900">
                      Sophia &amp; Daniel — Autumn Estate
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                    Live
                  </span>
                </div>

                {/* Stylized contact sheet preview */}
                <div className="mt-5 grid grid-cols-3 gap-3">
                  {[
                    {
                      label: "Ceremony 01",
                      tone: "from-[#e6dcd0] via-[#d3c2ae] to-[#b59c80]",
                      selected: true,
                    },
                    {
                      label: "Golden Hour",
                      tone: "from-[#d8c4ad] via-[#be9d78] to-[#8f6c47]",
                      selected: true,
                    },
                    {
                      label: "Reception",
                      tone: "from-[#39342f] via-[#544a40] to-[#7c6955]",
                      selected: true,
                    },
                    {
                      label: "Portraits 04",
                      tone: "from-[#cfc8be] via-[#a79c8e] to-[#756b5f]",
                      selected: true,
                    },
                    {
                      label: "Details 05",
                      tone: "from-[#eadfd2] via-[#ccb59a] to-[#a68663]",
                      selected: false,
                    },
                    {
                      label: "First Dance",
                      tone: "from-[#23201e] via-[#3f3730] to-[#6b5a49]",
                      selected: true,
                    },
                  ].map((frame) => (
                    <div
                      key={frame.label}
                      className="group relative overflow-hidden rounded-xl border border-stone-200/70"
                    >
                      <div
                        className={`aspect-[4/3] w-full bg-gradient-to-br ${frame.tone}`}
                      />
                      <div
                        className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full border text-white ${
                          frame.selected
                            ? "border-stone-900 bg-stone-900"
                            : "border-white/70 bg-black/25"
                        }`}
                      >
                        {frame.selected ? <Check className="h-3 w-3" /> : null}
                      </div>
                      <div className="bg-white px-2.5 py-1.5">
                        <p className="truncate text-[11px] font-medium text-stone-700">
                          {frame.label}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Delivery footer strip */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#131211] px-4 py-3.5 text-stone-100">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#d4af7a]">
                      <Lock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-stone-400">
                        Client Gallery PIN
                      </p>
                      <p className="font-mono text-sm tracking-[0.22em] text-stone-50">
                        482917
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-[#d4af7a]">
                      5 of 6 curated
                    </p>
                    <p className="font-mono text-[11px] text-stone-400">
                      /gallery/autumn-estate
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6e3d]">
            The Studio Workflow
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
            From camera card to client delivery in three calm steps.
          </h2>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {workflowSteps.map((item) => (
            <div
              key={item.step}
              className="relative flex flex-col border-t border-stone-300/80 pt-6"
            >
              <span className="font-mono text-xs font-semibold tracking-widest text-[#9a6e3d]">
                {item.step}
              </span>
              <h3 className="mt-3 font-serif text-2xl font-medium text-stone-900">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-stone-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-y border-stone-200/80 bg-white py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6e3d]">
              Built For Real Teams
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
              Security, speed, and presentation without the clutter.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-stone-200/85 bg-[#faf8f5]/70 p-7 transition-colors hover:border-stone-300"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e5d4be] bg-[#f7efe4] text-[#8b6133]">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif text-xl font-semibold text-stone-900">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-stone-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-[#131211] px-8 py-14 text-center text-stone-100 sm:px-14 sm:py-16">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(212,175,122,0.16),_transparent_55%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d4af7a]">
              FrameVault Studio
            </p>
            <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Ready to deliver your next event gallery?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-stone-400 sm:text-base">
              Create your studio admin account, organize events with your team, and
              publish PIN-protected galleries in minutes.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#faf8f5] px-6 text-sm font-medium text-stone-950 transition-colors hover:bg-white"
              >
                Create studio account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-white/15 bg-white/5 px-6 text-sm font-medium text-stone-100 transition-colors hover:bg-white/10"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
