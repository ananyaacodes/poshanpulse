import React, { useEffect, useState } from "react";
import { BarChart3, Lock, ShieldCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { apiRequest } from "@/services/api";

interface CommunityInsightsResponse {
  privacy_notice: string;
  statistical_caveat: string;
  total_centres: number;
  total_cohort: number;
  centre_coverage: Array<{
    centre_code: string;
    centre_name: string;
    centre_type: string;
    district: string;
    registered_count: number;
    monthly_coverage_pct: number;
    growth_completion_pct: number;
    nutrition_completion_pct: number;
    followup_completion_pct: number;
    growth_flags_count: number;
    nutrition_flags_count: number;
    anemia_flags_count: number;
  }>;
  age_distribution: Array<{ age_group: string; count: number }>;
  areas_needing_monitoring: Array<{
    centre_name: string;
    district: string;
    indicator: string;
    detail: string;
  }>;
}

export function CommunityInsightsPage() {
  const [data, setData] = useState<CommunityInsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<CommunityInsightsResponse>("/analytics/community")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-96" />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-extrabold text-[#0F2942]">Community Nutrition Insights</h1>
          <StatusBadge tone="mint">
            <Lock className="h-3 w-3" />
            Privacy-Preserving Aggregate Analytics
          </StatusBadge>
        </div>
        <p className="text-sm text-slate-600">
          Centre-level coverage, assessment completion, and operational monitoring priorities without exposing child identities.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/60 p-3.5 text-xs text-[#0F2942]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
        <div>
          <p className="font-semibold">{data.privacy_notice}</p>
          <p className="mt-0.5 text-slate-600">{data.statistical_caveat}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-bold text-[#0F2942]">Centre-wise Coverage &amp; Completion (%)</h2>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.centre_coverage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="centre_code" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="monthly_coverage_pct" name="Monthly Coverage %" fill="#0D9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="nutrition_completion_pct" name="Nutrition Done %" fill="#0284C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="followup_completion_pct" name="Follow-up Done %" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-bold text-[#0F2942]">Aggregate Age-Group Cohort</h2>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.age_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="age_group" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Children (Aggregate)" fill="#0F2942" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Aggregate Centre Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
          <BarChart3 className="h-5 w-5 text-[#0D9488]" />
          <h2 className="text-base font-bold text-[#0F2942]">Centre-Wise Aggregate Indicators</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Centre</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Cohort (n)</th>
                <th className="px-4 py-3">Monthly Coverage</th>
                <th className="px-4 py-3">Growth Flags</th>
                <th className="px-4 py-3">Nutrition Flags</th>
                <th className="px-4 py-3">Anemia Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.centre_coverage.map((row) => (
                <tr key={row.centre_code}>
                  <td className="px-4 py-3 font-bold text-[#0F2942]">
                    {row.centre_name}
                    <div className="font-mono text-[10px] text-slate-400">{row.centre_code}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.district}</td>
                  <td className="px-4 py-3 tabular-nums font-semibold">{row.registered_count}</td>
                  <td className="px-4 py-3 tabular-nums">{row.monthly_coverage_pct}%</td>
                  <td className="px-4 py-3 tabular-nums">{row.growth_flags_count}</td>
                  <td className="px-4 py-3 tabular-nums">{row.nutrition_flags_count}</td>
                  <td className="px-4 py-3 tabular-nums">{row.anemia_flags_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Areas Requiring Additional Monitoring */}
      {data.areas_needing_monitoring.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">Operational Focus Areas (Monitoring Priority)</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {data.areas_needing_monitoring.map((area) => (
              <div key={area.centre_name} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 text-xs">
                <div className="font-bold text-[#0F2942]">
                  {area.centre_name} ({area.district})
                </div>
                <p className="mt-1 text-slate-700">{area.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
