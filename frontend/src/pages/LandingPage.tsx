import React from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BellRing,
  BookHeart,
  CheckCircle2,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { PoshanLogo } from "@/components/Logo";
import { Button, Card, StatusBadge } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";

export function LandingPage() {
  const { user } = useAuth();
  const workflowSteps = [
    { step: "01", title: "REGISTER", desc: "Capture child & guardian records with duplicate checks" },
    { step: "02", title: "MONITOR", desc: "Log height, weight & hemoglobin even offline" },
    { step: "03", title: "ANALYZE", desc: "Compute WHO Z-scores & explainable nutrition rules" },
    { step: "04", title: "ALERT", desc: "Auto-flag moderate & severe screening concerns" },
    { step: "05", title: "FOLLOW UP", desc: "Assign workers, schedule visits & export reports" },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F2942]">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <PoshanLogo />
          <div className="flex items-center gap-3">
            <StatusBadge tone="teal">TECHXPRESS Hackathon 2026 • TX-HLT-01</StatusBadge>
            <Link to={user ? "/app/dashboard" : "/login"}>
              <Button size="sm">
                {user ? "Open Dashboard" : "Launch Demo"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0F766E]">
              <ShieldCheck className="h-4 w-4" />
              From Manual Monitoring to Intelligent Child Health Management
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F2942] sm:text-5xl sm:leading-[1.12]">
              Empowering Every Child&apos;s Growth Through Intelligent Health Monitoring.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Bringing child growth monitoring, nutrition intelligence, and proactive follow-up into one connected platform for Anganwadi centres, schools, and frontline healthcare teams.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to={user ? "/app/dashboard" : "/login"}>
                <Button size="lg" className="px-6 shadow-sm">
                  Launch Demo
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#workflow">
                <Button variant="outline" size="lg">
                  Explore Platform Workflow
                </Button>
              </a>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                WHO 2006 &amp; 2007 LMS Standards
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                WHO 2024 Hemoglobin Cutoffs
              </span>
              <span className="flex items-center gap-1.5">
                <WifiOff className="h-4 w-4 text-[#0284C7]" />
                Offline-First PWA + EN / HI / OR
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                    Live Prototype Snapshot
                  </p>
                  <h2 className="text-base font-bold text-[#0F2942]">
                    Clinical Decision-Support Architecture
                  </h2>
                </div>
                <StatusBadge tone="amber">DEMO MODE</StatusBadge>
              </div>
              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
                  <div className="font-bold text-emerald-900">1. Evidence-Based WHO Growth LMS</div>
                  <p className="mt-1 text-emerald-800">
                    Exact WAZ, HAZ, WHZ, and BAZ calculation via <code className="font-mono">pygrowthstandards</code> without arbitrary approximations.
                  </p>
                </div>
                <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3">
                  <div className="font-bold text-sky-900">2. Transparent Rules-Based Explainability</div>
                  <p className="mt-1 text-sky-800">
                    Every flag answers &ldquo;Why was this child flagged?&rdquo; with exact inputs, reference standards, and local Indian dietary guidance.
                  </p>
                </div>
                <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3">
                  <div className="font-bold text-rose-900">3. Strict Clinical Safety Boundaries</div>
                  <p className="mt-1 text-rose-800">
                    Screening flags never replace medical diagnosis and never prescribe iron supplements or medication dosages.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Three Feature Highlights */}
      <section className="border-y border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488]">
                <Activity className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold">1. Smart Growth Monitoring</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Tracks WAZ, HAZ, WHZ (0–5 yrs), and BAZ (5–19 yrs) using official WHO LMS datasets with recumbent/standing conventions and interactive trajectory charts.
              </p>
            </Card>
            <Card className="p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#0284C7]">
                <BookHeart className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold">2. Explainable Nutrition Intelligence</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Combines anthropometry, dietary diversity, and hemoglobin status into transparent rules with Indian food-group guidance respecting allergies and preferences.
              </p>
            </Card>
            <Card className="p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                <BellRing className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold">3. Proactive Health Follow-ups</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Automatically prioritizes flagged children, assigns Anganwadi/school workers or medical officers, tracks visit outcomes, and exports PDF/CSV reports.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Workflow Strip */}
      <section id="workflow" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">End-to-End Care Loop</p>
          <h2 className="mt-1 text-2xl font-bold">REGISTER → MONITOR → ANALYZE → ALERT → FOLLOW UP</h2>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {workflowSteps.map((w) => (
            <Card key={w.step} className="p-4">
              <div className="text-xs font-extrabold text-[#0D9488]">STEP {w.step}</div>
              <div className="mt-1 text-sm font-bold text-[#0F2942]">{w.title}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{w.desc}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
