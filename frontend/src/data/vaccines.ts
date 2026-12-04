import { MaternalBloodTest, VaccinationRecord } from "@/types";

export interface VaccineTemplate {
  beneficiary_type: "mother" | "child";
  vaccine_code: string;
  vaccine_name: string;
  protects_against: string;
  age_milestone: string;
  offset_days: number;
  is_major: boolean;
  female_only?: boolean;
}

export const MOTHER_VACCINE_SCHEDULE: VaccineTemplate[] = [
  {
    beneficiary_type: "mother",
    vaccine_code: "TD-1",
    vaccine_name: "Td-1 (Tetanus & Diphtheria)",
    protects_against: "Maternal & Neonatal Tetanus, Diphtheria",
    age_milestone: "Early Pregnancy (First ANC)",
    offset_days: 84,
    is_major: true,
  },
  {
    beneficiary_type: "mother",
    vaccine_code: "TD-2",
    vaccine_name: "Td-2 (Tetanus & Diphtheria)",
    protects_against: "Maternal & Neonatal Tetanus, Diphtheria",
    age_milestone: "4 Weeks After Td-1",
    offset_days: 112,
    is_major: true,
  },
  {
    beneficiary_type: "mother",
    vaccine_code: "TD-BOOSTER",
    vaccine_name: "Td-Booster",
    protects_against: "Tetanus & Diphtheria (if 2 Td doses given within 3 yrs)",
    age_milestone: "Early Pregnancy (Repeat Pregnancy)",
    offset_days: 84,
    is_major: false,
  },
];

// Focused 4-vaccine childhood schedule (starting at birth)
export const CHILD_VACCINE_SCHEDULE: VaccineTemplate[] = [
  {
    beneficiary_type: "child",
    vaccine_code: "BCG",
    vaccine_name: "BCG",
    protects_against: "Childhood Tuberculosis (TB)",
    age_milestone: "At Birth",
    offset_days: 0,
    is_major: true,
  },
  {
    beneficiary_type: "child",
    vaccine_code: "OPV",
    vaccine_name: "OPV (Oral Polio Vaccine)",
    protects_against: "Poliomyelitis (Polio) — Birth, 6, 10, 14 Weeks & Booster",
    age_milestone: "At Birth onwards",
    offset_days: 0,
    is_major: true,
  },
  {
    beneficiary_type: "child",
    vaccine_code: "PENTAVALENT",
    vaccine_name: "Pentavalent",
    protects_against: "Diphtheria, Pertussis, Tetanus, Hepatitis B, Hib",
    age_milestone: "6, 10 & 14 Weeks",
    offset_days: 42,
    is_major: true,
  },
  {
    beneficiary_type: "child",
    vaccine_code: "MR",
    vaccine_name: "MR (Measles-Rubella)",
    protects_against: "Measles and Rubella",
    age_milestone: "9–12 Months & 16–24 Months",
    offset_days: 274,
    is_major: true,
  },
];

export function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function generateVaccineRecords(
  mcpCardId: number,
  baseDateIso: string,
  template: VaccineTemplate[],
  options: { gender?: string; markPastAsGiven?: boolean; startId?: number } = {}
): VaccinationRecord[] {
  const todayIso = new Date().toISOString().slice(0, 10);
  let nextId = options.startId ?? Date.now();
  return template
    .filter((t) => !t.female_only || options.gender === "female")
    .map((t) => {
      const dueDate = addDaysIso(baseDateIso, t.offset_days);
      const isPast = dueDate <= todayIso;
      const status: VaccinationRecord["status"] =
        options.markPastAsGiven && isPast ? "given" : isPast ? "overdue" : "due";
      return {
        id: nextId++,
        mcp_card_id: mcpCardId,
        beneficiary_type: t.beneficiary_type,
        vaccine_code: t.vaccine_code,
        vaccine_name: t.vaccine_name,
        protects_against: t.protects_against,
        age_milestone: t.age_milestone,
        is_major: t.is_major,
        due_date: dueDate,
        given_date: status === "given" ? dueDate : null,
        status,
        batch_number: "",
        notes: "",
      };
    });
}

export function evaluateMaternalBloodTestDemo(
  bpSystolic: number,
  bpDiastolic: number,
  glucoseType: MaternalBloodTest["glucose_test_type"],
  glucoseMgDl: number,
  urineAlbumin: MaternalBloodTest["urine_albumin"] = "negative",
  urineSugar: MaternalBloodTest["urine_sugar"] = "negative"
): {
  bp_status: MaternalBloodTest["bp_status"];
  diabetes_status: MaternalBloodTest["diabetes_status"];
  urine_test_status: MaternalBloodTest["urine_test_status"];
  summary_note: string;
} {
  const bp_status: MaternalBloodTest["bp_status"] =
    bpSystolic >= 140 || bpDiastolic >= 90
      ? "high_bp_risk"
      : bpSystolic >= 120 || bpDiastolic >= 80
      ? "elevated"
      : bpSystolic < 90 || bpDiastolic < 60
      ? "low_bp"
      : "normal";

  const gdmFlag =
    glucoseType === "fasting"
      ? glucoseMgDl >= 92
      : glucoseType === "random"
      ? glucoseMgDl >= 200
      : glucoseMgDl >= 140;

  const diabetes_status = gdmFlag ? "gestational_diabetes_risk" : "normal";

  const albAbn = ["1+", "2+", "3+", "4+"].includes(urineAlbumin);
  const sugAbn = ["1+", "2+", "3+"].includes(urineSugar);
  const urine_test_status: MaternalBloodTest["urine_test_status"] =
    albAbn && sugAbn
      ? "abnormal"
      : albAbn
      ? "proteinuria_risk"
      : sugAbn
      ? "glycosuria_risk"
      : urineAlbumin === "trace" || urineSugar === "trace"
      ? "trace"
      : "normal";

  const notes: string[] = [];
  if (bp_status === "high_bp_risk") {
    notes.push(`High BP (${bpSystolic}/${bpDiastolic} mmHg >= 140/90) requires Government Doctor review`);
  } else if (bp_status === "elevated") {
    notes.push(`Borderline BP (${bpSystolic}/${bpDiastolic} mmHg) — monitor weekly`);
  } else if (bp_status === "low_bp") {
    notes.push(`Low BP (${bpSystolic}/${bpDiastolic} mmHg) — hydration & doctor check advised`);
  }
  if (gdmFlag) {
    notes.push(`Elevated blood glucose (${glucoseMgDl} mg/dL on ${glucoseType}) — GDM review recommended`);
  }
  if (albAbn) {
    notes.push(`Urine Albumin ${urineAlbumin} — evaluate for preeclampsia`);
  }
  if (sugAbn) {
    notes.push(`Urine Sugar ${urineSugar} — evaluate for gestational diabetes`);
  }
  if (notes.length === 0) {
    notes.push("BP, blood glucose, and urine test within normal antenatal limits.");
  }
  return { bp_status, diabetes_status, urine_test_status, summary_note: notes.join("; ") };
}
