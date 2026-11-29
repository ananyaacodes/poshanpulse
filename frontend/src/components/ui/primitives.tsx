import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,41,66,0.04)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary: "bg-[#0D9488] text-white hover:bg-[#0F766E] focus-visible:ring-[#0D9488]",
    secondary: "bg-[#0F2942] text-white hover:bg-[#1B3B5A] focus-visible:ring-[#0F2942]",
    outline: "border border-slate-300 bg-white text-[#0F2942] hover:bg-slate-50",
    ghost: "text-[#0F2942] hover:bg-slate-100",
    danger: "bg-[#E11D48] text-white hover:bg-rose-700 focus-visible:ring-[#E11D48]",
  };
  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-sm",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function StatusBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "mint" | "sky" | "amber" | "coral" | "teal" | "neutral";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    mint: "bg-[#ECFDF5] text-[#059669] border-emerald-200",
    sky: "bg-[#F0F9FF] text-[#0284C7] border-sky-200",
    amber: "bg-[#FFFBEB] text-[#B45309] border-amber-200",
    coral: "bg-[#FFF1F2] text-[#E11D48] border-rose-200",
    teal: "bg-[#F0FDFA] text-[#0F766E] border-teal-200",
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-slate-200/75", className)} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#0F2942]">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#0F2942]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function statusToTone(status: string): "mint" | "sky" | "amber" | "coral" | "teal" | "neutral" {
  const s = status.toLowerCase();
  if (["normal", "low", "within_reference", "completed", "resolved", "active"].includes(s)) return "mint";
  if (["moderate_concern", "moderate", "mild_concern", "medium", "in_progress", "scheduled", "under_follow_up"].includes(s))
    return "amber";
  if (["severe_concern", "high", "attention_needed", "open"].includes(s)) return "coral";
  if (["referred", "acknowledged"].includes(s)) return "sky";
  return "neutral";
}
