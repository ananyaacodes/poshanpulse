import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AlertCircle, ChevronLeft, ChevronRight, Plus, Search, UserPlus, Users } from "lucide-react";
import { VoiceInputButton } from "@/components/VoiceInputButton";
import { Button, Card, EmptyState, Modal, Skeleton, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/context/I18nContext";
import { useSync } from "@/context/SyncContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";
import { cacheChildrenList, cacheMeta, getCachedChildren, getCachedMeta } from "@/services/offlineDb";
import { Centre, ChildSummary } from "@/types";

const childSchema = z.object({
  full_name: z.string().min(2, "Child name must be at least 2 characters"),
  date_of_birth: z.string().min(8, "Date of birth is required"),
  gender: z.enum(["male", "female"]),
  guardian_name: z.string().min(2, "Parent/guardian name is required"),
  guardian_relationship: z.string().min(2, "Relationship is required"),
  guardian_phone: z.string().min(8, "Valid contact number is required"),
  village: z.string().min(2, "Village is required"),
  district: z.string().min(2, "District is required"),
  centre_id: z.coerce.number().min(1, "Select an Anganwadi centre or school"),
  dietary_preference: z.enum(["vegetarian", "eggetarian", "non_vegetarian"]),
  food_allergies: z.string().default("None reported"),
  initial_notes: z.string().default(""),
  consent_given: z.boolean().refine((v) => v === true, "Guardian consent confirmation is required"),
  initial_height_cm: z.union([z.coerce.number().min(35).max(200), z.literal("")]).optional(),
  initial_weight_kg: z.union([z.coerce.number().min(1.2).max(120), z.literal("")]).optional(),
});

type ChildFormValues = z.infer<typeof childSchema>;

export function ChildrenDirectoryPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const { isOnline, queueMutation } = useSync();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState<ChildSummary[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [ageGroup, setAgeGroup] = useState("");
  const [centreFilter, setCentreFilter] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [nutritionFilter, setNutritionFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");

  const [modalOpen, setModalOpen] = useState(searchParams.get("register") === "1");
  const [duplicateMatches, setDuplicateMatches] = useState<Array<{ child_uid: string; full_name: string; centre_name: string }>>([]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChildFormValues>({
    resolver: zodResolver(childSchema),
    defaultValues: {
      gender: "female",
      guardian_relationship: "Mother",
      district: "Khordha",
      centre_id: user?.centre_id || 1,
      dietary_preference: "vegetarian",
      food_allergies: "None reported",
      consent_given: true,
    },
  });

  const watchedName = watch("full_name");
  const watchedDob = watch("date_of_birth");
  const watchedPhone = watch("guardian_phone");

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      if (isOnline) {
        const params = new URLSearchParams({
          page: String(page),
          page_size: "10",
          sort_by: sortBy,
          sort_dir: sortBy === "full_name" ? "asc" : "desc",
        });
        if (search.trim()) params.set("search", search.trim());
        if (ageGroup) params.set("age_group", ageGroup);
        if (centreFilter) params.set("centre_id", centreFilter);
        if (genderFilter) params.set("gender", genderFilter);
        if (statusFilter) params.set("monitoring_status", statusFilter);
        if (nutritionFilter) params.set("nutrition_status", nutritionFilter);

        const [dirRes, centreRes] = await Promise.all([
          apiRequest<{ items: ChildSummary[]; total: number; total_pages: number }>(`/children?${params}`),
          apiRequest<{ centres: Centre[] }>("/centres"),
        ]);
        setItems(dirRes.items);
        setTotal(dirRes.total);
        setTotalPages(dirRes.total_pages);
        setCentres(centreRes.centres);
        await cacheChildrenList(dirRes.items);
        await cacheMeta("centres", centreRes.centres);
      } else {
        const cached = await getCachedChildren();
        const cachedCentres = (await getCachedMeta<Centre[]>("centres")) || [];
        setCentres(cachedCentres);
        const filtered = cached.filter((c) => {
          const s = search.trim().toLowerCase();
          if (s && !c.full_name.toLowerCase().includes(s) && !c.child_uid.toLowerCase().includes(s)) return false;
          if (ageGroup && c.age_group !== ageGroup) return false;
          if (genderFilter && c.gender !== genderFilter) return false;
          if (statusFilter && c.monitoring_status !== statusFilter) return false;
          return true;
        });
        setItems(filtered);
        setTotal(filtered.length);
        setTotalPages(1);
      }
    } catch {
      const cached = await getCachedChildren();
      setItems(cached);
      setTotal(cached.length);
    } finally {
      setLoading(false);
    }
  }, [isOnline, page, search, ageGroup, centreFilter, genderFilter, statusFilter, nutritionFilter, sortBy]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    if (searchParams.get("register") === "1") {
      setModalOpen(true);
    }
  }, [searchParams]);

  // Real-time duplicate check
  useEffect(() => {
    if (!modalOpen || !isOnline || !watchedName || watchedName.length < 3 || !watchedDob) {
      setDuplicateMatches([]);
      return;
    }
    const timer = setTimeout(() => {
      const q = new URLSearchParams({ full_name: watchedName, date_of_birth: watchedDob });
      if (watchedPhone) q.set("guardian_phone", watchedPhone);
      apiRequest<{ has_duplicate: boolean; matches: Array<{ child_uid: string; full_name: string; centre_name: string }> }>(
        `/children/check-duplicate?${q}`
      )
        .then((res) => setDuplicateMatches(res.matches))
        .catch(() => setDuplicateMatches([]));
    }, 350);
    return () => clearTimeout(timer);
  }, [watchedName, watchedDob, watchedPhone, modalOpen, isOnline]);

  const calcAgeDisplay = (dobStr?: string) => {
    if (!dobStr) return "Auto-calculated";
    const dob = new Date(dobStr);
    if (Number.isNaN(dob.getTime())) return "Invalid date";
    const days = Math.max(0, Math.floor((Date.now() - dob.getTime()) / (1000 * 60 * 60 * 24)));
    const months = (days / 30.4375).toFixed(1);
    return `${months} months (${Math.floor(days / 365.25)} yrs)`;
  };

  const onSubmit = async (values: ChildFormValues) => {
    const payload = {
      ...values,
      initial_height_cm: values.initial_height_cm ? Number(values.initial_height_cm) : undefined,
      initial_weight_kg: values.initial_weight_kg ? Number(values.initial_weight_kg) : undefined,
      consent_recorded_by: user?.full_name || "Frontline Worker",
    };

    if (!isOnline) {
      await queueMutation("child", `Register Child: ${values.full_name}`, payload);
      addToast("Saved Offline", t("err.offlineSaved"), "warning");
      setModalOpen(false);
      reset();
      return;
    }

    try {
      const created = await apiRequest<ChildSummary>("/children", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      addToast("Child Registered", `${created.child_uid} (${created.full_name}) added to digital records.`, "success");
      setModalOpen(false);
      setSearchParams({});
      reset();
      loadDirectory();
    } catch (err) {
      addToast("Registration Failed", err instanceof Error ? err.message : "Could not save record.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2942]">{t("nav.children")}</h1>
          <p className="text-sm text-slate-600">
            Search, filter, and open digital child health profiles ({total} matching records).
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <UserPlus className="h-4 w-4" />
          {t("btn.registerChild")}
        </Button>
      </div>

      {/* Filters Bar */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name, Child ID, village, guardian..."
              className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs focus:border-[#0D9488] focus:outline-none"
            />
          </div>

          <select
            value={ageGroup}
            onChange={(e) => {
              setPage(1);
              setAgeGroup(e.target.value);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
          >
            <option value="">All Age Groups</option>
            <option value="0-2y">0–2 Years</option>
            <option value="2-5y">2–5 Years</option>
            <option value="5-12y">5–12 Years</option>
            <option value="12-18y">12–18 Years</option>
          </select>

          <select
            value={centreFilter}
            onChange={(e) => {
              setPage(1);
              setCentreFilter(e.target.value);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
          >
            <option value="">All Centres</option>
            {centres.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
          >
            <option value="">All Monitoring Statuses</option>
            <option value="active">Active</option>
            <option value="attention_needed">Attention Needed</option>
            <option value="under_follow_up">Under Follow-up</option>
          </select>

          <select
            value={nutritionFilter}
            onChange={(e) => {
              setPage(1);
              setNutritionFilter(e.target.value);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
          >
            <option value="">All Nutrition Statuses</option>
            <option value="low">Low Risk</option>
            <option value="moderate">Moderate Risk</option>
            <option value="high">High Risk</option>
            <option value="pending">Pending</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>Gender:</span>
            {["", "female", "male"].map((g) => (
              <button
                key={g || "all"}
                onClick={() => {
                  setPage(1);
                  setGenderFilter(g);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  genderFilter === g ? "bg-[#0F2942] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {g === "" ? "All" : g === "female" ? "Female" : "Male"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"
            >
              <option value="created_at">Recently Added</option>
              <option value="full_name">Name (A–Z)</option>
              <option value="date_of_birth">Age / DOB</option>
              <option value="monitoring_status">Monitoring Status</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Directory Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No matching children found"
              description="Try clearing search filters or register a new child into the digital directory."
              action={
                <Button size="sm" onClick={() => setModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  {t("btn.registerChild")}
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Child ID &amp; Name</th>
                  <th className="px-4 py-3">Age / Gender</th>
                  <th className="px-4 py-3">Centre &amp; Village</th>
                  <th className="px-4 py-3">Latest Ht / Wt</th>
                  <th className="px-4 py-3">Growth (WHO)</th>
                  <th className="px-4 py-3">Nutrition Risk</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((child) => (
                  <tr
                    key={child.id}
                    onClick={() => navigate(`/app/children/${child.id}`)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#0F2942]">{child.full_name}</div>
                      <div className="font-mono text-[11px] text-[#0D9488]">{child.child_uid}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{child.age_months} mo ({child.age_group})</div>
                      <div className="capitalize text-[11px] text-slate-400">{child.gender}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div className="font-medium text-[#0F2942]">{child.centre_name}</div>
                      <div className="text-[11px] text-slate-400">{child.village}, {child.district}</div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-700">
                      {child.latest_height_cm ? (
                        <>
                          <div>{child.latest_height_cm} cm / {child.latest_weight_kg} kg</div>
                          <div className="text-[10px] text-slate-400">{child.latest_measurement_date}</div>
                        </>
                      ) : (
                        <span className="text-slate-400">Not measured</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(child.latest_growth_status)}>
                        {child.latest_growth_status.replace(/_/g, " ")}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(child.latest_nutrition_risk)}>
                        {child.latest_nutrition_risk}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(child.monitoring_status)}>
                        {child.monitoring_status.replace(/_/g, " ")}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/app/children/${child.id}`);
                        }}
                      >
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {page} of {totalPages} ({total} children)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Multi-Section Child Registration Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSearchParams({});
        }}
        title="Register New Child"
        subtitle="Sectioned intake with automatic ID generation, duplicate checks, and optional offline saving."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <VoiceInputButton
            hint="Speak child's full name to populate the form (verify before saving)."
            onApplyTranscript={(txt) => setValue("full_name", txt, { shouldValidate: true })}
          />

          {duplicateMatches.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Potential duplicate child record detected:</p>
                {duplicateMatches.map((m) => (
                  <p key={m.child_uid}>
                    {m.child_uid} — {m.full_name} ({m.centre_name})
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Section 1: Personal Information */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
              Section 1: Personal Information
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Child&apos;s Full Name *</label>
                <input
                  {...register("full_name")}
                  placeholder="e.g. Aarav Sahoo"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
                />
                {errors.full_name && <p className="mt-1 text-[11px] text-rose-600">{errors.full_name.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Date of Birth *</label>
                <input
                  type="date"
                  {...register("date_of_birth")}
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
                />
                <p className="mt-1 text-[10px] text-slate-500">Calculated Age: {calcAgeDisplay(watchedDob)}</p>
                {errors.date_of_birth && <p className="mt-1 text-[11px] text-rose-600">{errors.date_of_birth.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Gender *</label>
                <select {...register("gender")} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs">
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Parent and Guardian Details */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
              Section 2: Parent and Guardian Details
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Guardian Name *</label>
                <input {...register("guardian_name")} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs" />
                {errors.guardian_name && <p className="mt-1 text-[11px] text-rose-600">{errors.guardian_name.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Relationship *</label>
                <input {...register("guardian_relationship")} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Contact Phone *</label>
                <input
                  {...register("guardian_phone")}
                  placeholder="+91-9000000000"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
                />
                {errors.guardian_phone && <p className="mt-1 text-[11px] text-rose-600">{errors.guardian_phone.message}</p>}
              </div>
            </div>
          </div>

          {/* Section 3: Centre and Location */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
              Section 3: Centre and Location
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold">Anganwadi Centre / School *</label>
                <select {...register("centre_id")} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs">
                  {centres
                    .filter((c) => !user?.centre_id || c.id === user.centre_id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.district})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Village / Ward *</label>
                <input {...register("village")} placeholder="e.g. Balipatna" className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs" />
                {errors.village && <p className="mt-1 text-[11px] text-rose-600">{errors.village.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">District *</label>
                <input {...register("district")} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs" />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input type="checkbox" {...register("consent_given")} className="h-4 w-4 accent-[#0D9488]" />
                  Guardian Consent Recorded *
                </label>
              </div>
            </div>
            {errors.consent_given && <p className="text-[11px] text-rose-600">{errors.consent_given.message}</p>}
          </div>

          {/* Section 4: Initial Health Information */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
              Section 4: Initial Health &amp; Dietary Information
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Dietary Preference</label>
                <select {...register("dietary_preference")} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs">
                  <option value="vegetarian">Vegetarian</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="non_vegetarian">Non-Vegetarian</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Known Food Allergies</label>
                <input {...register("food_allergies")} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Initial Height (cm, optional)</label>
                <input type="number" step="0.1" {...register("initial_height_cm")} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Initial Weight (kg, optional)</label>
                <input type="number" step="0.1" {...register("initial_weight_kg")} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Initial Notes</label>
                <textarea {...register("initial_notes")} rows={2} className="w-full rounded-lg border border-slate-300 p-2 text-xs" />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              {t("btn.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : t("btn.save")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
