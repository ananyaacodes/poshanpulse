import React from "react";

export function PoshanLogo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] shadow-sm">
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M4 19h6.5l3-7.5 4.5 14 4-9.5 2.5 3H32"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="10" r="3" fill="#A7F3D0" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={`text-base font-extrabold tracking-tight ${light ? "text-white" : "text-[#0F2942]"}`}>
            POSHAN<span className="text-[#0D9488]">PULSE</span>
          </div>
          <div className={`text-[10px] font-medium ${light ? "text-slate-300" : "text-slate-500"}`}>
            Child Health Intelligence
          </div>
        </div>
      )}
    </div>
  );
}
