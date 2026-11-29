import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound, ShieldCheck, UserCheck } from "lucide-react";
import { PoshanLogo } from "@/components/Logo";
import { Button, Card, StatusBadge } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export function LoginPage() {
  const { login, demoAccounts } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("admin@poshanpulse.in");
  const [password, setPassword] = useState("Admin@Pulse2026");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      addToast("Signed in to POSHANPULSE", "Demo environment loaded.", "success");
      navigate("/app/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoEmail: string, demoPassword: string, roleLabel: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
      addToast(`Demo Login: ${roleLabel}`, "Role-based access controls active.", "success");
      navigate("/app/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F2942]">
            <ArrowLeft className="h-4 w-4" />
            Back to Presentation Overview
          </Link>
          <StatusBadge tone="amber">DEMO MODE • Fictional Credentials</StatusBadge>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Login Form */}
          <Card className="p-6 lg:col-span-5">
            <PoshanLogo />
            <h1 className="mt-5 text-xl font-bold text-[#0F2942]">Sign In to POSHANPULSE</h1>
            <p className="mt-1 text-xs text-slate-500">
              Backend-enforced JWT authentication with role-based centre scoping.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F2942]">Work Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#0D9488] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F2942]">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#0D9488] focus:outline-none"
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                <KeyRound className="h-4 w-4" />
                {submitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <p className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
              Hackathon prototype using bcrypt-hashed fictional accounts. Not a clinical medical device.
            </p>
          </Card>

          {/* Judge One-Click Demo Role Switcher */}
          <Card className="p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0F2942]">One-Click Judge Demo Login</h2>
                <p className="text-xs text-slate-500">
                  Test backend-enforced permissions across all 4 healthcare &amp; frontline roles.
                </p>
              </div>
              <StatusBadge tone="teal">4 Roles Ready</StatusBadge>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {demoAccounts.map((acc) => (
                <div
                  key={acc.email}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition hover:border-[#0D9488]/60 hover:bg-white"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0F2942]">{acc.role_display}</span>
                      <UserCheck className="h-4 w-4 text-[#0D9488]" />
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-700">{acc.full_name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{acc.scope}</p>
                    <div className="mt-2 rounded bg-white px-2 py-1 font-mono text-[10px] text-slate-600">
                      {acc.email} / {acc.password}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full"
                    disabled={submitting}
                    onClick={() => quickDemoLogin(acc.email, acc.password, acc.role_display)}
                  >
                    Launch as {acc.role_display}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
