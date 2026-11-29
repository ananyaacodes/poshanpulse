import React, { useEffect, useState } from "react";
import { Download, FileBarChart2, FileSpreadsheet } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useI18n } from "@/context/I18nContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest, downloadFileFromApi } from "@/services/api";
import { Centre, ChildSummary } from "@/types";

export function ReportsPage() {
  const { t } = useI18n();
  const { addToast } = useToast();

  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number>(0);
  const [selectedCentreId, setSelectedCentreId] = useState<string>("");

  useEffect(() => {
    Promise.all([
      apiRequest<{ items: ChildSummary[] }>("/children?page=1&page_size=100"),
      apiRequest<{ centres: Centre[] }>("/centres"),
    ])
      .then(([cRes, ctrRes]) => {
        setChildren(cRes.items);
        if (cRes.items.length > 0) setSelectedChildId(cRes.items[0].id);
        setCentres(ctrRes.centres);
      })
      .catch(() => undefined);
  }, []);

  const exportIndividual = async (format: "pdf" | "csv") => {
    if (!selectedChildId) return;
    const child = children.find((c) => c.id === selectedChildId);
    try {
      await downloadFileFromApi(
        `/reports/children/${selectedChildId}?format=${format}`,
        `${child?.child_uid || "child"}_monitoring_report.${format}`
      );
      addToast("Report Ready", `Individual child ${format.toUpperCase()} downloaded.`, "success");
    } catch (err) {
      addToast("Export Failed", err instanceof Error ? err.message : "Could not export.", "error");
    }
  };

  const exportProgramme = async (reportType: string, format: "pdf" | "csv") => {
    try {
      const q = new URLSearchParams({ report_type: reportType, format });
      if (selectedCentreId) q.set("centre_id", selectedCentreId);
      await downloadFileFromApi(`/reports/centre?${q}`, `poshanpulse_${reportType}_report.${format}`);
      addToast("Report Ready", `${reportType.toUpperCase()} ${format.toUpperCase()} downloaded.`, "success");
    } catch (err) {
      addToast("Export Failed", err instanceof Error ? err.message : "Could not export.", "error");
    }
  };

  const reportCards = [
    {
      key: "nutrition",
      title: "2. Nutrition Monitoring Report",
      desc: "Dietary diversity scores, explainable risk levels, and localized Indian food-group recommendations.",
    },
    {
      key: "anemia",
      title: "3. Anemia Screening Summary",
      desc: "WHO 2024 age-specific & altitude-adjusted hemoglobin screenings and verification statuses.",
    },
    {
      key: "centre",
      title: "4. Centre-Level Monitoring Report",
      desc: "Registered children, latest anthropometric measurements, WHO growth status, and monitoring coverage.",
    },
    {
      key: "followup",
      title: "5. Follow-up Completion Report",
      desc: "Scheduled, overdue, referred, and completed follow-up actions across authorized centres.",
    },
    {
      key: "monthly",
      title: "6. Monthly Activity Report",
      desc: "Current-month measurement velocity, flagged cases, and operational activity overview.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2942]">{t("nav.reports")}</h1>
          <p className="text-sm text-slate-600">
            Generate verifiable PDF &amp; CSV reports with generation timestamps, centre filters, and WHO standard notes.
          </p>
        </div>
        <select
          value={selectedCentreId}
          onChange={(e) => setSelectedCentreId(e.target.value)}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium"
        >
          <option value="">Scope: All Authorized Centres</option>
          {centres.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.district})
            </option>
          ))}
        </select>
      </div>

      {/* 1. Individual Child Growth Report */}
      <Card className="border-teal-200 bg-teal-50/30 p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <FileBarChart2 className="h-5 w-5 text-[#0D9488]" />
              <h2 className="text-base font-bold text-[#0F2942]">1. Individual Child Growth &amp; Health Report</h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Complete child profile, WHO LMS growth Z-scores, nutrition intelligence, anemia screenings, and follow-ups.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
            >
              {children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.child_uid} — {c.full_name}
                </option>
              ))}
            </select>
            <Button size="sm" variant="outline" onClick={() => exportIndividual("csv")}>
              <FileSpreadsheet className="h-4 w-4" />
              CSV
            </Button>
            <Button size="sm" onClick={() => exportIndividual("pdf")}>
              <Download className="h-4 w-4" />
              PDF Report
            </Button>
          </div>
        </div>
      </Card>

      {/* Programme & Centre Reports */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reportCards.map((rc) => (
          <Card key={rc.key} className="flex flex-col justify-between p-5">
            <div>
              <h3 className="text-sm font-bold text-[#0F2942]">{rc.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{rc.desc}</p>
            </div>
            <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => exportProgramme(rc.key, "csv")}>
                <FileSpreadsheet className="h-3.5 w-3.5" />
                CSV
              </Button>
              <Button size="sm" className="flex-1" onClick={() => exportProgramme(rc.key, "pdf")}>
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
