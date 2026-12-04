import {
  addDaysIso,
  CHILD_VACCINE_SCHEDULE,
  evaluateMaternalBloodTestDemo,
  generateVaccineRecords,
  MOTHER_VACCINE_SCHEDULE,
} from "@/data/vaccines";
import {
  AlertItem,
  AnemiaScreening,
  AnonymousDonationSummary,
  Centre,
  ChildSummary,
  DemoAccount,
  FollowUpItem,
  GrowthMeasurement,
  MaternalBloodTest,
  MCPCard,
  MCPCardPayload,
  NotificationItem,
  NutritionAssessment,
  PreviousChildInfo,
  User,
  VaccinationRecord,
} from "@/types";

const ALL_PERMISSIONS = [
  "children:read",
  "children:write",
  "growth:read",
  "growth:write",
  "nutrition:read",
  "nutrition:write",
  "anemia:read",
  "anemia:write",
  "alerts:read",
  "alerts:write",
  "followups:read",
  "followups:write",
  "reports:export",
  "analytics:read",
  "admin:reset_demo",
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  administrator: ALL_PERMISSIONS,
  anganwadi_worker: [
    "children:read",
    "children:write",
    "growth:read",
    "growth:write",
    "nutrition:read",
    "nutrition:write",
    "alerts:read",
    "followups:read",
    "followups:write",
    "reports:export",
    "analytics:read",
  ],
  school_staff: [
    "children:read",
    "growth:read",
    "growth:write",
    "nutrition:read",
    "alerts:read",
    "followups:read",
    "reports:export",
    "analytics:read",
  ],
  healthcare_professional: [
    "children:read",
    "growth:read",
    "nutrition:read",
    "nutrition:write",
    "anemia:read",
    "anemia:write",
    "alerts:read",
    "alerts:write",
    "followups:read",
    "followups:write",
    "reports:export",
    "analytics:read",
  ],
};

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "administrator",
    role_display: "Administrator",
    email: "admin@poshanpulse.in",
    password: "Admin@Pulse2026",
    full_name: "Subhashree Mohanty",
    scope: "All Centres (District-wide)",
  },
  {
    role: "anganwadi_worker",
    role_display: "Anganwadi Worker",
    email: "ananya.aww@poshanpulse.in",
    password: "Worker@Pulse2026",
    full_name: "Ananya Behera",
    scope: "AWC-BLP-01 (Balipatna)",
  },
  {
    role: "school_staff",
    role_display: "School Staff",
    email: "rakesh.school@poshanpulse.in",
    password: "School@Pulse2026",
    full_name: "Rakesh Swain",
    scope: "SCH-JTN-01 (Jatni High School)",
  },
  {
    role: "healthcare_professional",
    role_display: "Healthcare Professional",
    email: "dr.meera@poshanpulse.in",
    password: "Health@Pulse2026",
    full_name: "Dr. Meera Patra",
    scope: "All Centres (RBSK / PHC)",
  },
];

const DEMO_USERS: Record<string, User> = {
  "admin@poshanpulse.in": {
    id: 1,
    email: "admin@poshanpulse.in",
    full_name: "Subhashree Mohanty",
    role: "administrator",
    role_display_name: "Administrator",
    institution_id: 1,
    institution_name: "Khordha ICDS & School Cluster",
    centre_id: null,
    centre_name: "All Centres",
    preferred_language: "en",
    permissions: ROLE_PERMISSIONS.administrator,
  },
  "ananya.aww@poshanpulse.in": {
    id: 2,
    email: "ananya.aww@poshanpulse.in",
    full_name: "Ananya Behera",
    role: "anganwadi_worker",
    role_display_name: "Anganwadi Worker",
    institution_id: 1,
    institution_name: "Khordha ICDS Cluster",
    centre_id: 1,
    centre_name: "Balipatna AWC-01",
    preferred_language: "en",
    permissions: ROLE_PERMISSIONS.anganwadi_worker,
  },
  "rakesh.school@poshanpulse.in": {
    id: 3,
    email: "rakesh.school@poshanpulse.in",
    full_name: "Rakesh Swain",
    role: "school_staff",
    role_display_name: "School Staff",
    institution_id: 2,
    institution_name: "Jatni Nodal School",
    centre_id: 3,
    centre_name: "Jatni Nodal School",
    preferred_language: "en",
    permissions: ROLE_PERMISSIONS.school_staff,
  },
  "dr.meera@poshanpulse.in": {
    id: 4,
    email: "dr.meera@poshanpulse.in",
    full_name: "Dr. Meera Patra",
    role: "healthcare_professional",
    role_display_name: "Healthcare Professional",
    institution_id: 1,
    institution_name: "Khordha RBSK / PHC",
    centre_id: null,
    centre_name: "All Centres",
    preferred_language: "en",
    permissions: ROLE_PERMISSIONS.healthcare_professional,
  },
};

const DEMO_CENTRES: Centre[] = [
  {
    id: 1,
    institution_id: 1,
    institution_name: "Khordha ICDS Cluster",
    code: "AWC-BLP-01",
    name: "Balipatna AWC-01",
    centre_type: "anganwadi",
    village: "Balipatna",
    block: "Balipatna",
    district: "Khordha",
    altitude_meters: 45,
  },
  {
    id: 2,
    institution_id: 1,
    institution_name: "Cuttack ICDS Cluster",
    code: "AWC-NLI-02",
    name: "Niali AWC-02",
    centre_type: "anganwadi",
    village: "Niali",
    block: "Niali",
    district: "Cuttack",
    altitude_meters: 35,
  },
  {
    id: 3,
    institution_id: 2,
    institution_name: "Jatni Nodal School",
    code: "SCH-JTN-01",
    name: "Jatni Nodal School",
    centre_type: "school",
    village: "Jatni",
    block: "Jatni",
    district: "Khordha",
    altitude_meters: 52,
  },
  {
    id: 4,
    institution_id: 2,
    institution_name: "Pipili Upper Primary School",
    code: "SCH-PPL-02",
    name: "Pipili Upper Primary School",
    centre_type: "school",
    village: "Pipili",
    block: "Pipili",
    district: "Puri",
    altitude_meters: 28,
  },
];

interface DemoDonationRecord {
  id: number;
  donor_name?: string;
  donor_contact?: string;
  payment_method?: string;
  upi_reference?: string;
  amount_inr: number;
  purpose: string;
  created_at: string;
}

interface DemoState {
  children: ChildSummary[];
  measurementsByChild: Record<number, GrowthMeasurement[]>;
  nutritionByChild: Record<number, NutritionAssessment[]>;
  anemiaByChild: Record<number, AnemiaScreening[]>;
  alerts: AlertItem[];
  followUps: FollowUpItem[];
  notifications: NotificationItem[];
  mcpCards: MCPCard[];
  donations: DemoDonationRecord[];
}

function makeInitialMCPCards(children: ChildSummary[]): MCPCard[] {
  const c1 = children[0];
  const c2 = children[1];
  const todayIso = new Date().toISOString().slice(0, 10);

  const buildCard = (opts: {
    id: number;
    uid: string;
    centreId: number;
    centreName: string;
    motherName: string;
    age: number;
    phone: string;
    bloodGroup: string;
    heightCm: number;
    weightKg: number;
    lmpDate: string;
    gravida: number;
    parity: number;
    miscarriages: number;
    previousChildren: PreviousChildInfo[];
    status: "pregnant" | "delivered";
    notes: string;
    hasLowHb: boolean;
    hasBoneProblem: boolean;
    child?: ChildSummary;
    bpSys: number;
    bpDia: number;
    glu: number;
    uAlb?: MaternalBloodTest["urine_albumin"];
    uSug?: MaternalBloodTest["urine_sugar"];
    trimester: number;
    bf1hr: boolean;
    exBfMonths: number;
    compFeeding: boolean;
    vitA: number;
    ifaSyrup: boolean;
    nutNotes: string;
  }): MCPCard => {
    const edd = addDaysIso(opts.lmpDate, 280);
    const motherVax = generateVaccineRecords(
      opts.id,
      opts.lmpDate,
      MOTHER_VACCINE_SCHEDULE.filter((t) => !(t.vaccine_code === "TD-BOOSTER" && opts.gravida === 1)),
      { markPastAsGiven: true, startId: opts.id * 1000 }
    );
    const childVax = opts.child
      ? generateVaccineRecords(opts.id, opts.child.date_of_birth, CHILD_VACCINE_SCHEDULE, {
          gender: opts.child.gender,
          markPastAsGiven: true,
          startId: opts.id * 1000 + 100,
        })
      : [];
    if (opts.id === 2 && childVax.length > 0) {
      const mr = childVax.find((v) => v.vaccine_code === "MR");
      if (mr) {
        mr.status = "overdue";
        mr.given_date = null;
      }
    }
    const uAlb = opts.uAlb || "negative";
    const uSug = opts.uSug || "negative";
    const btEval = evaluateMaternalBloodTestDemo(opts.bpSys, opts.bpDia, "2hr_ogtt_75g", opts.glu, uAlb, uSug);
    const bt: MaternalBloodTest = {
      id: opts.id * 10 + 1,
      test_date: addDaysIso(opts.lmpDate, 84) <= todayIso ? addDaysIso(opts.lmpDate, 84) : todayIso,
      trimester: opts.trimester,
      bp_systolic: opts.bpSys,
      bp_diastolic: opts.bpDia,
      bp_status: btEval.bp_status,
      glucose_test_type: "2hr_ogtt_75g",
      blood_glucose_mg_dl: opts.glu,
      diabetes_status: btEval.diabetes_status,
      urine_albumin: uAlb,
      urine_sugar: uSug,
      urine_test_status: btEval.urine_test_status,
      notes: btEval.summary_note,
    };
    const childSummary = opts.child
      ? {
          id: opts.child.id,
          child_uid: opts.child.child_uid,
          full_name: opts.child.full_name,
          date_of_birth: opts.child.date_of_birth,
          gender: opts.child.gender,
          age_months: opts.child.age_months,
          dietary_preference: opts.child.dietary_preference,
          latest_growth_status: opts.child.latest_growth_status,
          latest_waz: opts.child.latest_waz,
          latest_haz: opts.child.latest_haz,
          latest_whz: opts.child.latest_whz,
          latest_nutrition_risk: opts.child.latest_nutrition_risk,
          latest_dietary_diversity_score: null,
          nutrition_recommendations: [],
        }
      : null;

    return {
      id: opts.id,
      mcp_uid: opts.uid,
      centre_id: opts.centreId,
      centre_name: opts.centreName,
      child_id: opts.child ? opts.child.id : null,
      mother: {
        name: opts.motherName,
        age: opts.age,
        phone: opts.phone,
        blood_group: opts.bloodGroup,
        height_cm: opts.heightCm,
        pre_pregnancy_weight_kg: opts.weightKg,
        lmp_date: opts.lmpDate,
        edd_date: edd,
        gestational_weeks: opts.status === "pregnant" ? 18 : null,
        gravida: opts.gravida,
        parity: opts.parity,
        miscarriages: opts.miscarriages,
        previous_children_count: opts.previousChildren.length,
        previous_children: opts.previousChildren,
        pregnancy_status: opts.status,
        high_risk_notes: opts.notes,
        has_low_hemoglobin: opts.hasLowHb,
        has_bone_problem: opts.hasBoneProblem,
        iron_medication_provided: opts.hasLowHb,
        calcium_medication_provided: opts.hasBoneProblem,
      },
      child: childSummary,
      child_nutrition: {
        breastfed_within_1hr: opts.bf1hr,
        exclusive_breastfeeding_months: opts.exBfMonths,
        complementary_feeding_started: opts.compFeeding,
        vitamin_a_doses_given: opts.vitA,
        ifa_syrup_active: opts.ifaSyrup,
        nutrition_notes: opts.nutNotes,
      },
      latest_blood_test: bt,
      blood_tests: [bt],
      mother_vaccinations: motherVax,
      child_vaccinations: childVax,
      vaccine_summary: {
        mother_given: motherVax.filter((v) => v.status === "given").length,
        mother_total: motherVax.length,
        child_given: childVax.filter((v) => v.status === "given").length,
        child_total: childVax.length,
        child_overdue: childVax.filter((v) => v.status === "overdue").length,
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  };

  const cards: MCPCard[] = [];
  if (c1) {
    c1.mcp_card_id = 1;
    cards.push(
      buildCard({
        id: 1,
        uid: "MCP-2026-0001",
        centreId: c1.centre_id,
        centreName: c1.centre_name,
        motherName: "Mamata Pradhan",
        age: 26,
        phone: c1.guardian_phone,
        bloodGroup: "B+",
        heightCm: 155,
        weightKg: 51,
        lmpDate: addDaysIso(c1.date_of_birth, -275),
        gravida: 2,
        parity: 1,
        miscarriages: 0,
        previousChildren: [
          { name: "Ananya Pradhan", age_or_dob: "5 years", gender: "female", living_status: "living", notes: "Healthy" },
        ],
        status: "delivered",
        notes: "Low hemoglobin managed with iron medication during pregnancy.",
        hasLowHb: true,
        hasBoneProblem: false,
        child: c1,
        bpSys: 118,
        bpDia: 76,
        glu: 112,
        trimester: 2,
        bf1hr: true,
        exBfMonths: 6,
        compFeeding: true,
        vitA: 3,
        ifaSyrup: true,
        nutNotes: "Receiving THR ragi mix + home dal/greens.",
      })
    );
  }
  if (c2) {
    c2.mcp_card_id = 2;
    cards.push(
      buildCard({
        id: 2,
        uid: "MCP-2026-0002",
        centreId: c2.centre_id,
        centreName: c2.centre_name,
        motherName: "Sujata Behera",
        age: 28,
        phone: c2.guardian_phone,
        bloodGroup: "O+",
        heightCm: 152,
        weightKg: 54,
        lmpDate: addDaysIso(c2.date_of_birth, -280),
        gravida: 3,
        parity: 2,
        miscarriages: 1,
        previousChildren: [
          { name: "Rohan Behera", age_or_dob: "6 years", gender: "male", living_status: "living", notes: "" },
          { name: "Riya Behera", age_or_dob: "4 years", gender: "female", living_status: "living", notes: "" },
        ],
        status: "delivered",
        notes: "2hr OGTT elevated (152 mg/dL); calcium medication provided for bone discomfort.",
        hasLowHb: false,
        hasBoneProblem: true,
        child: c2,
        bpSys: 124,
        bpDia: 80,
        glu: 152,
        uAlb: "negative",
        uSug: "1+",
        trimester: 2,
        bf1hr: true,
        exBfMonths: 5,
        compFeeding: true,
        vitA: 2,
        ifaSyrup: false,
        nutNotes: "Counselling given on frequent protein-rich complementary meals.",
      })
    );
  }
  cards.push(
    buildCard({
      id: 3,
      uid: "MCP-2026-0003",
      centreId: 1,
      centreName: "Balipatna AWC-01",
      motherName: "Priyanka Nayak",
      age: 23,
      phone: "+91-9437100303",
      bloodGroup: "A+",
      heightCm: 156.5,
      weightKg: 49.5,
      lmpDate: addDaysIso(todayIso, -95),
      gravida: 1,
      parity: 0,
      miscarriages: 0,
      previousChildren: [],
      status: "pregnant",
      notes: "Registered in 1st trimester; routine ANC follow-up active.",
      hasLowHb: false,
      hasBoneProblem: false,
      bpSys: 114,
      bpDia: 74,
      glu: 108,
      trimester: 1,
      bf1hr: false,
      exBfMonths: 0,
      compFeeding: false,
      vitA: 0,
      ifaSyrup: false,
      nutNotes: "",
    }),
    buildCard({
      id: 4,
      uid: "MCP-2026-0004",
      centreId: 2,
      centreName: "Niali AWC-02",
      motherName: "Rashmita Rout",
      age: 29,
      phone: "+91-9437100404",
      bloodGroup: "AB+",
      heightCm: 151,
      weightKg: 58,
      lmpDate: addDaysIso(todayIso, -175),
      gravida: 3,
      parity: 1,
      miscarriages: 1,
      previousChildren: [
        { name: "Suhana Rout", age_or_dob: "3 years", gender: "female", living_status: "living", notes: "Normal delivery" },
      ],
      status: "pregnant",
      notes: "Low Hb + bone discomfort: Iron & Calcium medications provided; High BP + OGTT follow-up.",
      hasLowHb: true,
      hasBoneProblem: true,
      bpSys: 144,
      bpDia: 92,
      glu: 156,
      uAlb: "1+",
      uSug: "trace",
      trimester: 2,
      bf1hr: false,
      exBfMonths: 0,
      compFeeding: false,
      vitA: 0,
      ifaSyrup: false,
      nutNotes: "",
    })
  );
  return cards;
}

function makeInitialState(): DemoState {
  const children: ChildSummary[] = [
    {
      id: 1,
      child_uid: "PP-2026-0001",
      full_name: "Aarav Pradhan",
      date_of_birth: "2023-08-14",
      age_months: 39,
      age_group: "3-5 years",
      gender: "male",
      guardian_name: "Bikash Pradhan",
      guardian_relationship: "Father",
      guardian_phone: "+91-9437100101",
      centre_id: 1,
      centre_name: "Balipatna AWC-01",
      centre_type: "anganwadi",
      institution_id: 1,
      institution_name: "Khordha ICDS Cluster",
      village: "Balipatna",
      district: "Khordha",
      registration_date: "2025-09-10",
      consent_given: true,
      dietary_preference: "vegetarian",
      food_allergies: "None reported",
      monitoring_status: "attention_needed",
      latest_height_cm: 91.2,
      latest_weight_kg: 11.4,
      latest_measurement_date: "2026-11-15",
      latest_growth_status: "moderate_underweight",
      latest_waz: -2.28,
      latest_haz: -1.72,
      latest_whz: -1.65,
      latest_baz: -1.61,
      latest_nutrition_risk: "high",
      latest_anemia_status: "mild_anemia",
      latest_hb_g_dl: 10.2,
      follow_up_status: "scheduled",
      open_alerts_count: 2,
    },
    {
      id: 2,
      child_uid: "PP-2026-0002",
      full_name: "Diya Mohanty",
      date_of_birth: "2024-03-22",
      age_months: 32,
      age_group: "2-3 years",
      gender: "female",
      guardian_name: "Smita Mohanty",
      guardian_relationship: "Mother",
      guardian_phone: "+91-9437100102",
      centre_id: 1,
      centre_name: "Balipatna AWC-01",
      centre_type: "anganwadi",
      institution_id: 1,
      institution_name: "Khordha ICDS Cluster",
      village: "Balipatna",
      district: "Khordha",
      registration_date: "2025-10-05",
      consent_given: true,
      dietary_preference: "eggetarian",
      food_allergies: "None reported",
      monitoring_status: "active",
      latest_height_cm: 90.5,
      latest_weight_kg: 13.1,
      latest_measurement_date: "2026-11-16",
      latest_growth_status: "normal",
      latest_waz: 0.14,
      latest_haz: -0.21,
      latest_whz: 0.35,
      latest_baz: 0.38,
      latest_nutrition_risk: "low",
      latest_anemia_status: "normal",
      latest_hb_g_dl: 11.8,
      follow_up_status: "none",
      open_alerts_count: 0,
    },
    {
      id: 3,
      child_uid: "PP-2026-0003",
      full_name: "Swayam Jena",
      date_of_birth: "2022-05-11",
      age_months: 54,
      age_group: "3-5 years",
      gender: "male",
      guardian_name: "Pratap Jena",
      guardian_relationship: "Father",
      guardian_phone: "+91-9437100103",
      centre_id: 2,
      centre_name: "Niali AWC-02",
      centre_type: "anganwadi",
      institution_id: 1,
      institution_name: "Cuttack ICDS Cluster",
      village: "Niali",
      district: "Cuttack",
      registration_date: "2025-08-20",
      consent_given: true,
      dietary_preference: "non_vegetarian",
      food_allergies: "None reported",
      monitoring_status: "under_follow_up",
      latest_height_cm: 96.4,
      latest_weight_kg: 13.0,
      latest_measurement_date: "2026-11-12",
      latest_growth_status: "severe_stunting",
      latest_waz: -2.41,
      latest_haz: -3.12,
      latest_whz: -0.95,
      latest_baz: -0.88,
      latest_nutrition_risk: "high",
      latest_anemia_status: "moderate_anemia",
      latest_hb_g_dl: 9.1,
      follow_up_status: "in_progress",
      open_alerts_count: 2,
    },
    {
      id: 4,
      child_uid: "PP-2026-0004",
      full_name: "Anshika Sahoo",
      date_of_birth: "2018-09-03",
      age_months: 98,
      age_group: "6-10 years",
      gender: "female",
      guardian_name: "Mamata Sahoo",
      guardian_relationship: "Mother",
      guardian_phone: "+91-9437100104",
      centre_id: 3,
      centre_name: "Jatni Nodal School",
      centre_type: "school",
      institution_id: 2,
      institution_name: "Jatni Nodal School",
      village: "Jatni",
      district: "Khordha",
      registration_date: "2025-11-01",
      consent_given: true,
      dietary_preference: "vegetarian",
      food_allergies: "Peanut sensitivity",
      monitoring_status: "attention_needed",
      latest_height_cm: 123.5,
      latest_weight_kg: 21.8,
      latest_measurement_date: "2026-11-18",
      latest_growth_status: "moderate_underweight",
      latest_waz: -1.89,
      latest_haz: -0.94,
      latest_whz: null,
      latest_baz: -2.05,
      latest_nutrition_risk: "moderate",
      latest_anemia_status: "mild_anemia",
      latest_hb_g_dl: 10.9,
      follow_up_status: "pending",
      open_alerts_count: 1,
    },
    {
      id: 5,
      child_uid: "PP-2026-0005",
      full_name: "Rohan Das",
      date_of_birth: "2017-04-18",
      age_months: 115,
      age_group: "6-10 years",
      gender: "male",
      guardian_name: "Suresh Das",
      guardian_relationship: "Father",
      guardian_phone: "+91-9437100105",
      centre_id: 3,
      centre_name: "Jatni Nodal School",
      centre_type: "school",
      institution_id: 2,
      institution_name: "Jatni Nodal School",
      village: "Jatni",
      district: "Khordha",
      registration_date: "2025-11-04",
      consent_given: true,
      dietary_preference: "non_vegetarian",
      food_allergies: "None reported",
      monitoring_status: "active",
      latest_height_cm: 136.0,
      latest_weight_kg: 30.2,
      latest_measurement_date: "2026-11-18",
      latest_growth_status: "normal",
      latest_waz: 0.12,
      latest_haz: -0.05,
      latest_whz: null,
      latest_baz: 0.21,
      latest_nutrition_risk: "low",
      latest_anemia_status: "normal",
      latest_hb_g_dl: 12.6,
      follow_up_status: "none",
      open_alerts_count: 0,
    },
    {
      id: 6,
      child_uid: "PP-2026-0006",
      full_name: "Subhalaxmi Panda",
      date_of_birth: "2015-12-09",
      age_months: 131,
      age_group: "10-14 years",
      gender: "female",
      guardian_name: "Niharika Panda",
      guardian_relationship: "Mother",
      guardian_phone: "+91-9437100106",
      centre_id: 4,
      centre_name: "Pipili Upper Primary School",
      centre_type: "school",
      institution_id: 2,
      institution_name: "Pipili Upper Primary School",
      village: "Pipili",
      district: "Puri",
      registration_date: "2025-11-10",
      consent_given: true,
      dietary_preference: "vegetarian",
      food_allergies: "None reported",
      monitoring_status: "under_follow_up",
      latest_height_cm: 141.0,
      latest_weight_kg: 31.5,
      latest_measurement_date: "2026-11-14",
      latest_growth_status: "normal",
      latest_waz: -0.45,
      latest_haz: -0.32,
      latest_whz: null,
      latest_baz: -0.61,
      latest_nutrition_risk: "moderate",
      latest_anemia_status: "moderate_anemia",
      latest_hb_g_dl: 9.6,
      follow_up_status: "scheduled",
      open_alerts_count: 1,
    },
    {
      id: 7,
      child_uid: "PP-2026-0007",
      full_name: "Tanishka Behera",
      date_of_birth: "2026-07-12",
      age_months: 4,
      age_group: "0-6 months",
      gender: "female",
      guardian_name: "Itishree Behera",
      guardian_relationship: "Mother",
      guardian_phone: "+91-9437100107",
      centre_id: 1,
      centre_name: "Balipatna AWC-01",
      centre_type: "anganwadi",
      institution_id: 1,
      institution_name: "Khordha ICDS Cluster",
      village: "Balipatna",
      district: "Khordha",
      registration_date: "2026-08-01",
      consent_given: true,
      dietary_preference: "vegetarian",
      food_allergies: "None reported",
      monitoring_status: "active",
      latest_height_cm: 62.1,
      latest_weight_kg: 6.4,
      latest_measurement_date: "2026-11-19",
      latest_growth_status: "normal",
      latest_waz: 0.08,
      latest_haz: 0.12,
      latest_whz: 0.04,
      latest_baz: 0.06,
      latest_nutrition_risk: "low",
      latest_anemia_status: "not_screened",
      latest_hb_g_dl: null,
      follow_up_status: "none",
      open_alerts_count: 0,
    },
    {
      id: 8,
      child_uid: "PP-2026-0008",
      full_name: "Bibhuti Panigrahi",
      date_of_birth: "2025-03-15",
      age_months: 20,
      age_group: "1-2 years",
      gender: "male",
      guardian_name: "Deepak Panigrahi",
      guardian_relationship: "Father",
      guardian_phone: "+91-9437100108",
      centre_id: 2,
      centre_name: "Niali AWC-02",
      centre_type: "anganwadi",
      institution_id: 1,
      institution_name: "Cuttack ICDS Cluster",
      village: "Niali",
      district: "Cuttack",
      registration_date: "2025-12-01",
      consent_given: true,
      dietary_preference: "eggetarian",
      food_allergies: "None reported",
      monitoring_status: "attention_needed",
      latest_height_cm: 79.5,
      latest_weight_kg: 9.2,
      latest_measurement_date: "2026-11-11",
      latest_growth_status: "moderate_wasting",
      latest_waz: -1.95,
      latest_haz: -1.15,
      latest_whz: -2.18,
      latest_baz: -2.14,
      latest_nutrition_risk: "moderate",
      latest_anemia_status: "mild_anemia",
      latest_hb_g_dl: 10.4,
      follow_up_status: "pending",
      open_alerts_count: 1,
    },
    {
      id: 9,
      child_uid: "PP-2026-0009",
      full_name: "Supriya Rout",
      date_of_birth: "2019-10-20",
      age_months: 85,
      age_group: "6-10 years",
      gender: "female",
      guardian_name: "Kalyani Rout",
      guardian_relationship: "Mother",
      guardian_phone: "+91-9437100109",
      centre_id: 4,
      centre_name: "Pipili Upper Primary School",
      centre_type: "school",
      institution_id: 2,
      institution_name: "Pipili Upper Primary School",
      village: "Pipili",
      district: "Puri",
      registration_date: "2026-01-14",
      consent_given: true,
      dietary_preference: "non_vegetarian",
      food_allergies: "None reported",
      monitoring_status: "active",
      latest_height_cm: 120.2,
      latest_weight_kg: 22.8,
      latest_measurement_date: "2026-11-17",
      latest_growth_status: "normal",
      latest_waz: 0.05,
      latest_haz: -0.18,
      latest_whz: null,
      latest_baz: 0.18,
      latest_nutrition_risk: "low",
      latest_anemia_status: "normal",
      latest_hb_g_dl: 12.1,
      follow_up_status: "none",
      open_alerts_count: 0,
    },
    {
      id: 10,
      child_uid: "PP-2026-0010",
      full_name: "Rudra Barik",
      date_of_birth: "2023-01-25",
      age_months: 46,
      age_group: "3-5 years",
      gender: "male",
      guardian_name: "Manoj Barik",
      guardian_relationship: "Father",
      guardian_phone: "+91-9437100110",
      centre_id: 2,
      centre_name: "Niali AWC-02",
      centre_type: "anganwadi",
      institution_id: 1,
      institution_name: "Cuttack ICDS Cluster",
      village: "Niali",
      district: "Cuttack",
      registration_date: "2025-11-18",
      consent_given: true,
      dietary_preference: "vegetarian",
      food_allergies: "None reported",
      monitoring_status: "active",
      latest_height_cm: 101.4,
      latest_weight_kg: 15.8,
      latest_measurement_date: "2026-11-13",
      latest_growth_status: "normal",
      latest_waz: 0.18,
      latest_haz: 0.09,
      latest_whz: 0.22,
      latest_baz: 0.25,
      latest_nutrition_risk: "low",
      latest_anemia_status: "normal",
      latest_hb_g_dl: 11.9,
      follow_up_status: "none",
      open_alerts_count: 0,
    },
  ];

  const measurementsByChild: Record<number, GrowthMeasurement[]> = {};
  const nutritionByChild: Record<number, NutritionAssessment[]> = {};
  const anemiaByChild: Record<number, AnemiaScreening[]> = {};

  children.forEach((c) => {
    const baseWt = c.latest_weight_kg ?? 12;
    const baseHt = c.latest_height_cm ?? 90;
    const method = c.age_months < 24 ? "recumbent_length" : "standing_height";
    const refStd = c.age_months <= 60 ? "WHO Child Growth Standards (2006)" : "WHO Growth Reference (2007)";
    measurementsByChild[c.id] = [
      {
        id: c.id * 10 + 1,
        child_id: c.id,
        measurement_date: "2026-08-15",
        age_months: Math.max(1, c.age_months - 3),
        height_cm: Number((baseHt - 1.8).toFixed(1)),
        weight_kg: Number((baseWt - 0.6).toFixed(2)),
        measurement_method: method,
        measurement_context: "routine_monthly",
        recorded_by_name: "Ananya Behera",
        assessment: {
          id: c.id * 10 + 1,
          reference_standard: refStd,
          waz: c.latest_waz !== null ? Number((c.latest_waz - 0.15).toFixed(2)) : null,
          haz: c.latest_haz !== null ? Number((c.latest_haz - 0.08).toFixed(2)) : null,
          whz: c.latest_whz,
          baz: c.latest_baz,
          waz_status: c.latest_growth_status,
          haz_status: "normal",
          whz_status: "normal",
          baz_status: "normal",
          overall_status: c.latest_growth_status,
          calculation_notes: "Computed from WHO LMS tables.",
          explanation: `Growth status classified as ${c.latest_growth_status.replace(/_/g, " ")}.`,
          recommended_action: "Continue monthly growth monitoring.",
          disclaimer: "Screening decision support only.",
        },
      },
      {
        id: c.id * 10 + 2,
        child_id: c.id,
        measurement_date: c.latest_measurement_date || "2026-11-15",
        age_months: c.age_months,
        height_cm: baseHt,
        weight_kg: baseWt,
        measurement_method: method,
        measurement_context: "routine_monthly",
        recorded_by_name: "Ananya Behera",
        assessment: {
          id: c.id * 10 + 2,
          reference_standard: refStd,
          waz: c.latest_waz,
          haz: c.latest_haz,
          whz: c.latest_whz,
          baz: c.latest_baz,
          waz_status: c.latest_growth_status,
          haz_status: c.latest_growth_status === "severe_stunting" ? "severe_stunting" : "normal",
          whz_status: c.latest_growth_status === "moderate_wasting" ? "moderate_wasting" : "normal",
          baz_status: "normal",
          overall_status: c.latest_growth_status,
          calculation_notes: "Computed from WHO LMS tables.",
          explanation: `Latest measurement indicates ${c.latest_growth_status.replace(/_/g, " ")} (${refStd}).`,
          recommended_action:
            c.latest_growth_status === "normal"
              ? "Maintain balanced home meals and monthly tracking."
              : "Schedule caregiver counselling and 14-day weight re-check.",
          disclaimer: "Screening decision support only; not a clinical diagnosis.",
        },
      },
    ];

    const isHigh = c.latest_nutrition_risk === "high";
    const isMod = c.latest_nutrition_risk === "moderate";
    nutritionByChild[c.id] = [
      {
        id: c.id * 10 + 1,
        child_id: c.id,
        child_uid: c.child_uid,
        child_name: c.full_name,
        centre_name: c.centre_name,
        assessment_date: "2026-11-15",
        dietary_diversity_score: isHigh ? 2 : isMod ? 4 : 5,
        meals_per_day: isHigh ? 2 : 4,
        consumes_pulses: true,
        consumes_greens: !isHigh,
        consumes_milk_curd: !isHigh,
        consumes_fruits: !isHigh && !isMod,
        consumes_eggs: c.dietary_preference !== "vegetarian" && !isHigh,
        consumes_millets: !isHigh && !isMod,
        risk_level: c.latest_nutrition_risk as "low" | "moderate" | "high",
        triggered_rules: [],
        explanation_items: [
          {
            rule_id: isHigh ? "NUT-R1" : isMod ? "NUT-R2" : "NUT-R0",
            indicator: isHigh
              ? "Low Dietary Diversity & Anthropometric Flag"
              : isMod
              ? "Moderate Micronutrient / Meal Gap"
              : "Adequate Dietary Diversity",
            input_used: `Meals/day: ${isHigh ? 2 : 4}, Growth: ${c.latest_growth_status.replace(/_/g, " ")}, Hb: ${c.latest_hb_g_dl ?? "N/A"} g/dL`,
            reference: "ICMR-NIN Dietary Guidelines for Indians & WHO IYCF",
            reason: isHigh
              ? "Child has low food-group diversity (<3/6 groups) alongside flagged growth/hemoglobin indicators."
              : isMod
              ? "Diet misses seasonal fruits or iron-rich greens, increasing micronutrient gap risk."
              : "Child meets recommended meal frequency and diverse Indian food groups.",
            next_step: isHigh
              ? "Counsel caregiver on adding dal, greens, and ragi/milk daily; verify THR utilization."
              : isMod
              ? "Add 1 seasonal fruit and green leafy vegetable serving daily."
              : "Continue current diverse home-cooked meals.",
            certainty: "Deterministic Rule Match",
          },
        ],
        recommendations: isHigh
          ? [
              "Serve thick dal/moong khichdi enriched with 1 tsp ghee or groundnut oil twice daily.",
              "Introduce mashed palak/moringa leaves and ragi porridge for iron and calcium.",
              "Ensure Take-Home Ration (THR) or hot cooked Anganwadi meal is consumed daily.",
            ]
          : [
              "Include a bowl of curd/milk and seasonal fruit (banana, guava, or papaya) daily.",
              "Continue fortified dal-rice, green leafy vegetables, and weekly millet roti.",
            ],
        education_points: [
          "Feed small, energy-dense meals 4–5 times a day.",
          "Wash hands with soap before meal preparation and feeding.",
        ],
      },
    ];

    if (c.latest_hb_g_dl !== null) {
      anemiaByChild[c.id] = [
        {
          id: c.id * 10 + 1,
          child_id: c.id,
          child_uid: c.child_uid,
          child_name: c.full_name,
          centre_name: c.centre_name,
          screening_date: "2026-11-14",
          hemoglobin_value: c.latest_hb_g_dl,
          unit: "g/dL",
          normalized_hb_g_dl: c.latest_hb_g_dl,
          altitude_meters: 45,
          altitude_adjusted_hb_g_dl: c.latest_hb_g_dl,
          testing_method: "hemocue",
          threshold_used: c.age_months < 60 ? "10.5 g/dL (WHO 2024: 6–59m)" : "11.5 g/dL (WHO 2024: 5–11y)",
          reference_standard: "WHO Guideline on Haemoglobin Cutoffs (2024)",
          screening_status: c.latest_anemia_status,
          verification_status: "verified",
          recommended_follow_up:
            c.latest_anemia_status === "normal"
              ? "Routine annual screening."
              : "Refer to RBSK/PHC Medical Officer for confirmatory evaluation and IFA guidance.",
          recorded_by_name: "Dr. Meera Patra",
        },
      ];
    } else {
      anemiaByChild[c.id] = [];
    }
  });

  const alerts: AlertItem[] = [
    {
      id: 1,
      child_id: 1,
      child_uid: "PP-2026-0001",
      child_name: "Aarav Pradhan",
      centre_name: "Balipatna AWC-01",
      category: "growth",
      priority: "high",
      title: "Moderate Underweight (WAZ -2.28)",
      reason: "Weight-for-age Z-score dropped below -2.0 SD threshold.",
      rule_reference: "WHO Child Growth Standards (2006)",
      recommended_action: "Schedule caregiver nutrition counselling & 14-day re-weighing.",
      status: "open",
      assigned_to_user_id: 2,
      assigned_to_name: "Ananya Behera",
      created_at: "2026-11-15T10:00:00Z",
    },
    {
      id: 2,
      child_id: 3,
      child_uid: "PP-2026-0003",
      child_name: "Swayam Jena",
      centre_name: "Niali AWC-02",
      category: "growth",
      priority: "high",
      title: "Severe Stunting (HAZ -3.12)",
      reason: "Height-for-age Z-score is below -3.0 SD; chronic undernutrition risk.",
      rule_reference: "WHO Child Growth Standards (2006)",
      recommended_action: "Refer to RBSK / PHC Medical Officer and initiate weekly home visit.",
      status: "in_progress",
      assigned_to_user_id: 4,
      assigned_to_name: "Dr. Meera Patra",
      created_at: "2026-11-12T09:30:00Z",
    },
    {
      id: 3,
      child_id: 6,
      child_uid: "PP-2026-0006",
      child_name: "Subhalaxmi Panda",
      centre_name: "Pipili Upper Primary School",
      category: "anemia",
      priority: "high",
      title: "Moderate Anemia Screening (Hb 9.6 g/dL)",
      reason: "Altitude-adjusted Hb below WHO 2024 cutoff for school-age girls.",
      rule_reference: "WHO Haemoglobin Cutoffs (2024)",
      recommended_action: "PHC clinical verification & dietary iron counselling.",
      status: "open",
      assigned_to_user_id: 4,
      assigned_to_name: "Dr. Meera Patra",
      created_at: "2026-11-14T11:15:00Z",
    },
  ];

  const followUps: FollowUpItem[] = [
    {
      id: 1,
      child_id: 1,
      child_uid: "PP-2026-0001",
      child_name: "Aarav Pradhan",
      centre_name: "Balipatna AWC-01",
      alert_id: 1,
      alert_title: "Moderate Underweight (WAZ -2.28)",
      assigned_to_user_id: 2,
      assigned_to_name: "Ananya Behera",
      scheduled_date: "2026-12-03",
      is_overdue: false,
      status: "scheduled",
      priority: "high",
      action_plan: "Home visit to verify Take-Home Ration usage and conduct weight re-check.",
      notes: "Mother agreed to morning visit.",
      outcome: "",
      history: [
        {
          timestamp: "2026-11-15T10:15:00Z",
          actor: "Ananya Behera",
          event: "Follow-up scheduled",
          status: "scheduled",
        },
      ],
    },
    {
      id: 2,
      child_id: 3,
      child_uid: "PP-2026-0003",
      child_name: "Swayam Jena",
      centre_name: "Niali AWC-02",
      alert_id: 2,
      alert_title: "Severe Stunting (HAZ -3.12)",
      assigned_to_user_id: 4,
      assigned_to_name: "Dr. Meera Patra",
      scheduled_date: "2026-11-28",
      is_overdue: true,
      status: "in_progress",
      priority: "high",
      action_plan: "RBSK clinical evaluation at Niali PHC + nutrition rehabilitation plan.",
      notes: "Referral slip issued.",
      outcome: "",
      history: [
        {
          timestamp: "2026-11-12T10:00:00Z",
          actor: "Dr. Meera Patra",
          event: "RBSK referral initiated",
          status: "in_progress",
        },
      ],
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 1,
      child_id: 1,
      title: "High Priority Growth Flag",
      message: "Aarav Pradhan (PP-2026-0001) flagged for Moderate Underweight (WAZ -2.28).",
      notification_type: "alert",
      is_simulated: true,
      is_read: false,
      created_at: "2026-11-15T10:05:00Z",
    },
    {
      id: 2,
      child_id: 6,
      title: "Anemia Follow-up Recommended",
      message: "Subhalaxmi Panda (PP-2026-0006) recorded Hb 9.6 g/dL at Pipili School.",
      notification_type: "anemia",
      is_simulated: true,
      is_read: false,
      created_at: "2026-11-14T11:20:00Z",
    },
  ];

  const mcpCards = makeInitialMCPCards(children);
  const donations: DemoDonationRecord[] = [
    { id: 1, amount_inr: 5000, purpose: "Maternal Iron & Calcium Medications", created_at: "2026-11-10T10:00:00Z" },
    { id: 2, amount_inr: 8500, purpose: "Child Nutrition & Take-Home Rations", created_at: "2026-11-12T12:30:00Z" },
    { id: 3, amount_inr: 3000, purpose: "MCP Card & Immunization Support", created_at: "2026-11-15T09:15:00Z" },
    { id: 4, amount_inr: 12000, purpose: "Anganwadi Health Camp Supplies", created_at: "2026-11-18T14:20:00Z" },
  ];

  return {
    children,
    measurementsByChild,
    nutritionByChild,
    anemiaByChild,
    alerts,
    followUps,
    notifications,
    mcpCards,
    donations,
  };
}

const STORAGE_KEY = "poshanpulse_static_demo_state_v3";

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (!parsed.mcpCards) {
        parsed.mcpCards = makeInitialMCPCards(parsed.children || []);
      }
      if (!parsed.donations) {
        parsed.donations = makeInitialState().donations;
      }
      return parsed;
    }
  } catch {
    // ignore corrupted storage
  }
  const initial = makeInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: DemoState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota error
  }
}

export function shouldUseStaticDemoFallback(): boolean {
  if (import.meta.env.VITE_API_BASE_URL) return false;
  if (typeof window !== "undefined" && window.location.hostname.endsWith("github.io")) {
    return true;
  }
  return localStorage.getItem("poshanpulse_demo_fallback") === "1";
}

export function enableStaticDemoFallback() {
  localStorage.setItem("poshanpulse_demo_fallback", "1");
}

export async function handleDemoApiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const [pathname, queryStr] = path.split("?");
  const params = new URLSearchParams(queryStr || "");
  const body =
    typeof options.body === "string" && options.body.length > 0
      ? (JSON.parse(options.body) as Record<string, unknown>)
      : {};

  const state = loadState();

  // Auth routes
  if (pathname === "/auth/demo-accounts" && method === "GET") {
    return { accounts: DEMO_ACCOUNTS } as T;
  }
  if (pathname === "/auth/login" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const account = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email);
    const user = DEMO_USERS[email];
    if (!account || !user || account.password !== password) {
      throw new Error("Invalid demo credentials. Use one of the 4 demo accounts.");
    }
    return {
      access_token: `demo-jwt-${user.role}-${Date.now()}`,
      user,
    } as T;
  }
  if (pathname === "/auth/me" && method === "GET") {
    const cached = localStorage.getItem("poshanpulse_user");
    if (cached) return JSON.parse(cached) as T;
    return DEMO_USERS["admin@poshanpulse.in"] as T;
  }
  if (pathname === "/auth/logout" && method === "POST") {
    return { status: "ok" } as T;
  }

  if (pathname === "/auth/users" && method === "GET") {
    return { users: Object.values(DEMO_USERS) } as T;
  }

  // Centres & Workers
  if (pathname === "/centres" && method === "GET") {
    return { centres: DEMO_CENTRES } as T;
  }
  if (pathname === "/workers" && method === "GET") {
    return {
      workers: Object.values(DEMO_USERS).map((u) => ({
        id: u.id,
        full_name: u.full_name,
        role_display_name: u.role_display_name,
        centre_name: u.centre_name || "All Centres",
      })),
    } as T;
  }

  if (pathname === "/children/check-duplicate" && method === "GET") {
    const name = (params.get("full_name") || "").trim().toLowerCase();
    const dob = params.get("date_of_birth") || "";
    const matches = state.children
      .filter((c) => c.full_name.toLowerCase() === name && (!dob || c.date_of_birth === dob))
      .map((c) => ({ child_uid: c.child_uid, full_name: c.full_name, centre_name: c.centre_name }));
    return { has_duplicate: matches.length > 0, matches } as T;
  }

  // Children directory & registration
  if (pathname === "/children" && method === "GET") {
    let filtered = [...state.children];
    const search = (params.get("search") || "").toLowerCase();
    const ageGroup = params.get("age_group") || "";
    const centreId = params.get("centre_id") || "";
    const gender = params.get("gender") || "";
    const status = params.get("monitoring_status") || "";
    const nutRisk = params.get("nutrition_risk") || "";

    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.full_name.toLowerCase().includes(search) ||
          c.child_uid.toLowerCase().includes(search) ||
          c.village.toLowerCase().includes(search)
      );
    }
    if (ageGroup) filtered = filtered.filter((c) => c.age_group === ageGroup);
    if (centreId) filtered = filtered.filter((c) => String(c.centre_id) === centreId);
    if (gender) filtered = filtered.filter((c) => c.gender === gender);
    if (status) filtered = filtered.filter((c) => c.monitoring_status === status);
    if (nutRisk) filtered = filtered.filter((c) => c.latest_nutrition_risk === nutRisk);

    const page = Number(params.get("page") || 1);
    const pageSize = Number(params.get("page_size") || 20);
    const start = (page - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize);

    return {
      items: paged,
      total: filtered.length,
      page,
      page_size: pageSize,
      total_pages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    } as T;
  }

  if (pathname === "/children" && method === "POST") {
    const newId = Math.max(0, ...state.children.map((c) => c.id)) + 1;
    const centre = DEMO_CENTRES.find((ct) => ct.id === Number(body.centre_id)) || DEMO_CENTRES[0];
    const dob = String(body.date_of_birth || "2024-01-01");
    const ageMonths = Math.max(
      1,
      Math.round((Date.now() - new Date(dob).getTime()) / (1000 * 60 * 60 * 24 * 30.44))
    );
    const newChild: ChildSummary = {
      id: newId,
      child_uid: `PP-2026-${String(newId).padStart(4, "0")}`,
      full_name: String(body.full_name || "New Child"),
      date_of_birth: dob,
      age_months: ageMonths,
      age_group: ageMonths < 12 ? "0-12 months" : ageMonths < 60 ? "1-5 years" : "6-10 years",
      gender: (body.gender as "male" | "female") || "female",
      guardian_name: String(body.guardian_name || "Guardian"),
      guardian_relationship: String(body.guardian_relationship || "Mother"),
      guardian_phone: String(body.guardian_phone || "+91-9437000000"),
      centre_id: centre.id,
      centre_name: centre.name,
      centre_type: centre.centre_type,
      institution_id: centre.institution_id,
      institution_name: centre.institution_name,
      village: String(body.village || centre.village),
      district: String(body.district || centre.district),
      registration_date: new Date().toISOString().slice(0, 10),
      consent_given: Boolean(body.consent_given ?? true),
      dietary_preference: (body.dietary_preference as ChildSummary["dietary_preference"]) || "vegetarian",
      food_allergies: String(body.food_allergies || "None reported"),
      monitoring_status: "active",
      latest_height_cm: body.initial_height_cm ? Number(body.initial_height_cm) : null,
      latest_weight_kg: body.initial_weight_kg ? Number(body.initial_weight_kg) : null,
      latest_measurement_date: body.initial_height_cm ? new Date().toISOString().slice(0, 10) : null,
      latest_growth_status: body.initial_height_cm ? "normal" : "pending",
      latest_waz: body.initial_height_cm ? 0.0 : null,
      latest_haz: body.initial_height_cm ? 0.0 : null,
      latest_whz: body.initial_height_cm ? 0.0 : null,
      latest_baz: body.initial_height_cm ? 0.0 : null,
      latest_nutrition_risk: "pending",
      latest_anemia_status: "not_screened",
      latest_hb_g_dl: null,
      follow_up_status: "none",
      open_alerts_count: 0,
    };
    state.children.unshift(newChild);
    state.measurementsByChild[newId] = [];
    state.nutritionByChild[newId] = [];
    state.anemiaByChild[newId] = [];
    saveState(state);
    return newChild as T;
  }

  // Child Profile
  const childMatch = pathname.match(/^\/children\/(\d+)$/);
  if (childMatch && method === "GET") {
    const childId = Number(childMatch[1]);
    const child = state.children.find((c) => c.id === childId);
    if (!child) throw new Error("Child not found");
    const linkedCard = state.mcpCards.find((m) => m.child_id === childId);
    return {
      child: {
        ...child,
        mcp_card_id: linkedCard ? linkedCard.id : null,
        consent_recorded_by: "Ananya Behera",
        initial_notes: "Registered in POSHANPULSE Demo Mode.",
      },
      measurements: state.measurementsByChild[childId] || [],
      nutrition_assessments: state.nutritionByChild[childId] || [],
      anemia_screenings: state.anemiaByChild[childId] || [],
      alerts: state.alerts.filter((a) => a.child_id === childId),
      follow_ups: state.followUps.filter((f) => f.child_id === childId),
      timeline: [
        {
          id: 1,
          action: "child_registered",
          entity_type: "child",
          actor_name: "Ananya Behera",
          created_at: `${child.registration_date}T09:00:00Z`,
        },
        ...(child.latest_measurement_date
          ? [
              {
                id: 2,
                action: "growth_measurement_recorded",
                entity_type: "growth",
                actor_name: "Ananya Behera",
                created_at: `${child.latest_measurement_date}T10:30:00Z`,
              },
            ]
          : []),
      ],
    } as T;
  }

  // Growth endpoints
  const growthChildMatch = pathname.match(/^\/growth\/children\/(\d+)(?:\/analysis)?$/);
  if (growthChildMatch && method === "GET") {
    const childId = Number(growthChildMatch[1]);
    const child = state.children.find((c) => c.id === childId) || state.children[0];
    const measurements = state.measurementsByChild[child.id] || [];
    const latest = measurements[measurements.length - 1] || null;
    const prev = measurements.length > 1 ? measurements[measurements.length - 2] : null;
    const baseWt = child.latest_weight_kg ?? 12;
    const baseHt = child.latest_height_cm ?? 90;
    return {
      child_id: child.id,
      child_uid: child.child_uid,
      full_name: child.full_name,
      gender: child.gender,
      measurements,
      latest_assessment: latest?.assessment || null,
      velocity:
        latest && prev
          ? {
              weight_change_kg: Number((latest.weight_kg - prev.weight_kg).toFixed(2)),
              height_change_cm: Number((latest.height_cm - prev.height_cm).toFixed(1)),
              months_between: Math.max(1, latest.age_months - prev.age_months),
            }
          : null,
      weight_reference_curve: [
        { age_months: Math.max(1, child.age_months - 6), sd_neg2: Number((baseWt - 2.4).toFixed(1)), median: Number((baseWt - 0.8).toFixed(1)), sd_pos2: Number((baseWt + 1.4).toFixed(1)) },
        { age_months: Math.max(1, child.age_months - 3), sd_neg2: Number((baseWt - 2.1).toFixed(1)), median: Number((baseWt - 0.4).toFixed(1)), sd_pos2: Number((baseWt + 1.8).toFixed(1)) },
        { age_months: child.age_months, sd_neg2: Number((baseWt - 1.8).toFixed(1)), median: Number(baseWt.toFixed(1)), sd_pos2: Number((baseWt + 2.2).toFixed(1)) },
      ],
      height_reference_curve: [
        { age_months: Math.max(1, child.age_months - 6), sd_neg2: Number((baseHt - 6.5).toFixed(1)), median: Number((baseHt - 2.5).toFixed(1)), sd_pos2: Number((baseHt + 2.5).toFixed(1)) },
        { age_months: Math.max(1, child.age_months - 3), sd_neg2: Number((baseHt - 5.2).toFixed(1)), median: Number((baseHt - 1.2).toFixed(1)), sd_pos2: Number((baseHt + 3.8).toFixed(1)) },
        { age_months: child.age_months, sd_neg2: Number((baseHt - 4.0).toFixed(1)), median: Number(baseHt.toFixed(1)), sd_pos2: Number((baseHt + 4.8).toFixed(1)) },
      ],
    } as T;
  }

  if (pathname === "/growth/measurements" && method === "POST") {
    const childId = Number(body.child_id);
    const child = state.children.find((c) => c.id === childId);
    if (!child) throw new Error("Child not found");
    const wt = Number(body.weight_kg);
    const ht = Number(body.height_cm);
    const measDate = String(body.measurement_date || new Date().toISOString().slice(0, 10));
    const priorMeasBeforeDate = (state.measurementsByChild[childId] || []).filter(
      (m) => m.measurement_date <= measDate
    );
    const prevHeights = priorMeasBeforeDate.map((m) => m.height_cm);
    if (child.latest_height_cm !== null && (!child.latest_measurement_date || child.latest_measurement_date <= measDate)) {
      prevHeights.push(child.latest_height_cm);
    }
    const minHeight = prevHeights.length > 0 ? Math.max(...prevHeights) : null;
    if (minHeight !== null && ht < minHeight) {
      throw new Error(
        `Current height (${ht} cm) must be greater than or equal to previous recorded height (${minHeight} cm). Height cannot decrease.`
      );
    }
    const waz = Number(((wt - (child.age_months * 0.21 + 4.2)) / 1.8).toFixed(2));
    const status = waz < -3 ? "severe_underweight" : waz < -2 ? "moderate_underweight" : "normal";

    const newMeas: GrowthMeasurement = {
      id: Date.now(),
      child_id: childId,
      measurement_date: measDate,
      age_months: child.age_months,
      height_cm: ht,
      weight_kg: wt,
      measurement_method: (body.measurement_method as "recumbent_length" | "standing_height") || "standing_height",
      measurement_context: String(body.measurement_context || "routine_monthly"),
      recorded_by_name: "Demo User",
      assessment: {
        id: Date.now(),
        reference_standard: child.age_months <= 60 ? "WHO Child Growth Standards (2006)" : "WHO Growth Reference (2007)",
        waz,
        haz: child.latest_haz ?? -0.4,
        whz: child.age_months <= 60 ? waz : null,
        baz: waz,
        waz_status: status,
        haz_status: "normal",
        whz_status: status,
        baz_status: status,
        overall_status: status,
        calculation_notes: "Evaluated in Demo Mode.",
        explanation: `Weight ${wt} kg & Height ${ht} cm evaluated against WHO reference.`,
        recommended_action: status === "normal" ? "Continue routine monthly monitoring." : "Schedule caregiver follow-up.",
        disclaimer: "Screening decision support only.",
      },
    };
    const existingMeas = state.measurementsByChild[childId] || [];
    const prevMeas = existingMeas.length > 0 ? existingMeas[existingMeas.length - 1] : null;
    const heightDiff = prevMeas ? Number((ht - prevMeas.height_cm).toFixed(2)) : null;

    state.measurementsByChild[childId] = [...existingMeas, newMeas];
    child.latest_weight_kg = wt;
    child.latest_height_cm = ht;
    child.latest_measurement_date = measDate;
    child.latest_waz = waz;
    child.latest_growth_status = status;
    saveState(state);
    return {
      ...newMeas,
      height_comparison: prevMeas
        ? {
            has_previous: true,
            previous_height_cm: prevMeas.height_cm,
            previous_date: prevMeas.measurement_date,
            new_height_cm: ht,
            current_date: measDate,
            height_growth_cm: heightDiff,
            trend: heightDiff! > 0 ? "increased" : heightDiff === 0 ? "no_change" : "decreased",
            message:
              heightDiff! > 0
                ? `Height increased by +${heightDiff} cm`
                : heightDiff === 0
                  ? "No change in height"
                  : `Height lower by ${heightDiff} cm — please verify`,
          }
        : {
            has_previous: false,
            previous_height_cm: null,
            previous_date: null,
            new_height_cm: ht,
            current_date: measDate,
            height_growth_cm: null,
            trend: "first_measurement",
            message: "No previous record available",
          },
    } as T;
  }

  // Nutrition endpoints
  const nutRecMatch = pathname.match(/^\/nutrition\/children\/(\d+)\/recommendations$/);
  if (nutRecMatch && method === "GET") {
    const childId = Number(nutRecMatch[1]);
    const child = state.children.find((c) => c.id === childId) || state.children[0];
    const lang = params.get("lang") || "en";
    const seedOffset = Number(params.get("seed_offset") || 0);
    const isVeg = child.dietary_preference === "vegetarian";
    const allergies = (child.food_allergies || "").toLowerCase();
    const avoidNuts = allergies.includes("nut");
    const avoidDairy = allergies.includes("milk") || allergies.includes("dairy");
    const lowGrowth = (child.latest_waz !== null && child.latest_waz < -2) || child.latest_nutrition_risk === "high";
    const ironRisk = child.latest_anemia_status !== "normal" && child.latest_anemia_status !== "not_screened";

    const foods = [
      {
        key: "ragi",
        name: lang === "hi" ? "रागी (मंडिया)" : lang === "or" ? "ମାଣ୍ଡିଆ (ରାଗି)" : "Ragi (Mandia)",
        category: "millet",
        benefits: ["Rich in calcium and dietary fibre.", "Locally available & affordable in Odisha."],
        reason: "Suggested for calcium, fibre, and steady energy matched to this child's profile.",
        affordability: "Very Affordable (₹35–50/kg)",
        est_cost_inr: "₹4–7 / serving",
        alternatives: ["Suji / Jowar porridge"],
      },
      {
        key: "dal",
        name: lang === "hi" ? "मूंग / अरहर दाल" : lang === "or" ? "ମୁଗ / ହରଡ଼ ଡାଲି" : "Moong / Arhar Dal (Dali)",
        category: "pulse",
        benefits: ["Plant protein and folate for healthy growth."],
        reason: lowGrowth ? "Prioritized for catch-up weight & height support." : "Core daily protein source.",
        affordability: "Affordable (₹90–120/kg)",
        est_cost_inr: "₹6–9 / serving",
        alternatives: ["Chana sattu", "Masoor dal"],
      },
      {
        key: "greens",
        name: lang === "hi" ? "सहजन / पालक साग" : lang === "or" ? "ସଜନା / ପାଳଙ୍ଗ ଶାଗ" : "Green Leafy Vegetables (Sajana / Palak Saaga)",
        category: "leafy_veg",
        benefits: ["Natural iron, folate, and Vitamin A."],
        reason: ironRisk ? "Selected for iron support; pair with Vitamin C fruits." : "Supports daily micronutrients.",
        affordability: "Very Low Cost / Kitchen Garden",
        est_cost_inr: "₹2–5 / serving",
        alternatives: ["Khada saaga"],
      },
      {
        key: "seasonal_fruits",
        name: lang === "hi" ? "मौसमी फल (अमरूद / केला)" : lang === "or" ? "ଋତୁକାଳୀନ ଫଳ (ପିଜୁଳି / କଦଳୀ)" : "Seasonal Fruits (Guava / Banana / Papaya)",
        category: "fruit",
        benefits: ["Vitamin C aids iron absorption; quick natural energy."],
        reason: "Recommended alongside dal and leafy greens.",
        affordability: "Low Cost (₹20–40/kg)",
        est_cost_inr: "₹4–8 / serving",
        alternatives: ["Lemon on dal-rice"],
      },
      ...(!isVeg && !allergies.includes("egg")
        ? [
            {
              key: "eggs",
              name: lang === "hi" ? "उबला अंडा" : lang === "or" ? "ସିଝା ଅଣ୍ଡା" : "Boiled / Scrambled Egg",
              category: "egg",
              benefits: ["Complete protein, B12, and choline."],
              reason: "High-quality affordable protein.",
              affordability: "Low Cost (₹6–7/egg)",
              est_cost_inr: "₹6–7 / egg",
              alternatives: ["Thick moong dal + paneer"],
            },
          ]
        : []),
      ...(!avoidDairy
        ? [
            {
              key: "milk_curd",
              name: lang === "hi" ? "दूध और दही" : lang === "or" ? "କ୍ଷୀର ଏବଂ ଦହି" : "Milk & Curd (Dahi)",
              category: "dairy",
              benefits: ["Calcium and probiotics for bone & gut health."],
              reason: "Supports skeletal growth.",
              affordability: "Moderate (₹25–35 / 500ml)",
              est_cost_inr: "₹8–12 / serving",
              alternatives: ["Ragi porridge"],
            },
          ]
        : []),
      ...(!avoidNuts
        ? [
            {
              key: "groundnuts",
              name: lang === "hi" ? "भुनी मूंगफली" : lang === "or" ? "ଭଜା ଚିନାବାଦାମ" : "Roasted Groundnuts (Badam)",
              category: "nuts_legumes",
              benefits: ["Energy-dense healthy fats and protein."],
              reason: "Serve powdered/pasted if under 4 years.",
              affordability: "Affordable (₹90–110/kg)",
              est_cost_inr: "₹5–8 / serving",
              alternatives: ["Chana sattu"],
            },
          ]
        : []),
    ];

    const rot = seedOffset % foods.length;
    const rotated = [...foods.slice(rot), ...foods.slice(0, rot)];
    const isInfant = child.age_months < 6;
    const portion = isInfant ? "Exclusive breastmilk only" : child.age_months < 24 ? "1/2–3/4 katori soft food" : "1–1.5 katori / 1–2 rotis";

    return {
      child_profile: {
        child_id: child.id,
        child_uid: child.child_uid,
        full_name: child.full_name,
        age_months: child.age_months,
        gender: child.gender,
        height_cm: child.latest_height_cm,
        weight_kg: child.latest_weight_kg,
        dietary_preference: child.dietary_preference,
        food_allergies: child.food_allergies,
      },
      status_overview: {
        waz: child.latest_waz,
        haz: child.latest_haz,
        whz: child.latest_whz,
        baz: child.latest_baz,
        nutrition_risk: child.latest_nutrition_risk,
        anemia_status: child.latest_anemia_status,
        hb_g_dl: child.latest_hb_g_dl,
      },
      language: lang,
      focus_areas: [
        ...(lowGrowth
          ? [{ key: "low_weight_growth", title: "Low Weight / Growth Support", guidance: "Prioritize energy-dense local meals alongside medical review." }]
          : []),
        ...(ironRisk
          ? [{ key: "iron_deficiency_risk", title: "Iron-Rich Diet & Vitamin C", guidance: "Pair leafy greens and dal with guava/lemon; consult PHC." }]
          : []),
        { key: "general_nutrition", title: "Balanced Daily Diversity", guidance: "Rotate Odisha millets, pulses, greens, and seasonal fruits daily." },
      ],
      safety_notices: isInfant
        ? ["Infant Safety (< 6 months): Exclusive breastfeeding only. Do not give solid foods."]
        : child.age_months < 48
          ? ["Choking Safety (< 4 years): Crush or paste nuts/chana before serving."]
          : [],
      food_recommendations: rotated,
      daily_meal_plan: isInfant
        ? ["Breakfast", "Mid-Morning Snack", "Lunch", "Evening Snack", "Dinner"].map((slot) => ({
            slot,
            items: "Exclusive breastmilk on demand",
            portion,
            benefits: "Complete infant nutrition (WHO IYCF).",
            affordability: "₹0",
            alternatives: ["Maternal nutrition support"],
          }))
        : [
            { slot: "Breakfast", items: "Ragi (Mandia) porridge + jaggery", portion, benefits: "Calcium & steady energy", affordability: "₹5–8", alternatives: ["Chuda upma"] },
            { slot: "Mid-Morning Snack", items: "Guava / Banana", portion: "1/2–1 fruit", benefits: "Vitamin C & potassium", affordability: "₹5–8", alternatives: ["Boiled sweet potato"] },
            { slot: "Lunch", items: "Usuna Rice + Moong Dal + Sajana Saaga + Lemon", portion, benefits: "Protein, iron & Vitamin C", affordability: "₹10–14", alternatives: ["Odisha Dalma + Rice"] },
            { slot: "Evening Snack", items: avoidNuts ? "Chana sattu + jaggery" : "Groundnut-jaggery paste / Chana sattu", portion: "30 g", benefits: "Energy & protein", affordability: "₹5–8", alternatives: ["Sweet potato mash"] },
            { slot: "Dinner", items: "Soft Roti / Rice + Dal + Pumpkin curry", portion, benefits: "Vitamin A & protein", affordability: "₹10–14", alternatives: ["Vegetable dal khichdi"] },
          ],
      weekly_meal_plan: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({
        day,
        breakfast: isInfant ? "Exclusive breastmilk" : "Ragi porridge / Chuda",
        lunch: isInfant ? "Exclusive breastmilk" : "Rice + Dal + Saaga + Lemon",
        snack: isInfant ? "Exclusive breastmilk" : "Seasonal fruit / Chana sattu",
        dinner: isInfant ? "Exclusive breastmilk" : "Roti / Khichdi + Pumpkin",
        est_daily_cost: isInfant ? "₹0" : "₹32–45 / day",
      })),
      medical_disclaimer:
        "Screening & nutrition guidance only (WHO / ICMR-NIN). Not a medical diagnosis; no supplements or dosages are prescribed.",
    } as T;
  }

  const nutChildMatch = pathname.match(/^\/nutrition\/children\/(\d+)$/);
  if (nutChildMatch && method === "GET") {
    const childId = Number(nutChildMatch[1]);
    return { assessments: state.nutritionByChild[childId] || [] } as T;
  }

  if (pathname === "/nutrition/assessments" && method === "POST") {
    const childId = Number(body.child_id);
    const child = state.children.find((c) => c.id === childId);
    if (!child) throw new Error("Child not found");
    const groups = [
      body.consumes_pulses,
      body.consumes_greens,
      body.consumes_milk_curd,
      body.consumes_fruits,
      body.consumes_eggs,
      body.consumes_millets,
    ].filter(Boolean).length;
    const meals = Number(body.meals_per_day || 3);
    const riskLevel: "low" | "moderate" | "high" =
      groups <= 2 || meals <= 2 ? "high" : groups <= 4 ? "moderate" : "low";

    const assessment: NutritionAssessment = {
      id: Date.now(),
      child_id: childId,
      child_uid: child.child_uid,
      child_name: child.full_name,
      centre_name: child.centre_name,
      assessment_date: new Date().toISOString().slice(0, 10),
      dietary_diversity_score: groups,
      meals_per_day: meals,
      consumes_pulses: Boolean(body.consumes_pulses),
      consumes_greens: Boolean(body.consumes_greens),
      consumes_milk_curd: Boolean(body.consumes_milk_curd),
      consumes_fruits: Boolean(body.consumes_fruits),
      consumes_eggs: Boolean(body.consumes_eggs),
      consumes_millets: Boolean(body.consumes_millets),
      dietary_notes: String(body.dietary_notes || ""),
      risk_level: riskLevel,
      triggered_rules: [],
      explanation_items: [
        {
          rule_id: `NUT-${riskLevel.toUpperCase()}`,
          indicator: `Dietary Diversity ${groups}/6 Food Groups (${meals} meals/day)`,
          input_used: `Pulses: ${Boolean(body.consumes_pulses)}, Greens: ${Boolean(body.consumes_greens)}, Milk/Curd: ${Boolean(body.consumes_milk_curd)}, Fruits: ${Boolean(body.consumes_fruits)}, Eggs: ${Boolean(body.consumes_eggs)}, Millets: ${Boolean(body.consumes_millets)}`,
          reference: "ICMR-NIN Dietary Guidelines & WHO IYCF",
          reason:
            riskLevel === "high"
              ? "Low food-group diversity (<3/6) or insufficient meal frequency increases undernutrition risk."
              : riskLevel === "moderate"
              ? "Some micronutrient-rich food groups are missing from regular intake."
              : "Child consumes a balanced mix of energy, protein, and micronutrient food groups.",
          next_step:
            riskLevel === "low"
              ? "Maintain current dietary diversity."
              : "Use the Smart Meal Planner below to add missing food groups.",
          certainty: "Deterministic Rule Match",
        },
      ],
      recommendations: [
        "Include dal/pulses and seasonal green leafy vegetables in daily meals.",
        "Add locally available millets (ragi/jowar) and seasonal fruits 3–4 times weekly.",
      ],
      education_points: [
        "Wash hands before feeding and serve freshly cooked warm meals.",
        "Avoid packaged sugary snacks between meals.",
      ],
    };
    state.nutritionByChild[childId] = [assessment, ...(state.nutritionByChild[childId] || [])];
    child.latest_nutrition_risk = riskLevel;
    saveState(state);
    return assessment as T;
  }

  // Anemia endpoints
  if (pathname === "/anemia/overview" && method === "GET") {
    const items = Object.values(state.anemiaByChild).flat();
    return { items } as T;
  }
  const anemiaChildMatch = pathname.match(/^\/anemia\/children\/(\d+)$/);
  if (anemiaChildMatch && method === "GET") {
    const childId = Number(anemiaChildMatch[1]);
    return { screenings: state.anemiaByChild[childId] || [] } as T;
  }

  if (pathname === "/anemia/screenings" && method === "POST") {
    const childId = Number(body.child_id);
    const child = state.children.find((c) => c.id === childId);
    if (!child) throw new Error("Child not found");
    const hb = Number(body.hemoglobin_value || 11.2);
    const status = hb < 8 ? "severe_anemia" : hb < 10 ? "moderate_anemia" : hb < 11 ? "mild_anemia" : "normal";
    const screening: AnemiaScreening = {
      id: Date.now(),
      child_id: childId,
      child_uid: child.child_uid,
      child_name: child.full_name,
      centre_name: child.centre_name,
      screening_date: String(body.screening_date || new Date().toISOString().slice(0, 10)),
      hemoglobin_value: hb,
      unit: String(body.unit || "g/dL"),
      normalized_hb_g_dl: hb,
      altitude_meters: 45,
      altitude_adjusted_hb_g_dl: hb,
      testing_method: String(body.testing_method || "hemocue"),
      threshold_used: "WHO 2024 Age-Specific Cutoff",
      reference_standard: "WHO Guideline on Haemoglobin Cutoffs (2024)",
      screening_status: status,
      verification_status: "verified",
      recommended_follow_up:
        status === "normal"
          ? "Routine annual screening."
          : "Refer to Medical Officer at PHC for clinical confirmation.",
      recorded_by_name: "Dr. Meera Patra",
    };
    state.anemiaByChild[childId] = [screening, ...(state.anemiaByChild[childId] || [])];
    child.latest_hb_g_dl = hb;
    child.latest_anemia_status = status;
    saveState(state);
    return screening as T;
  }

  // Alerts & Follow-ups & Notifications
  if (pathname === "/alerts" && method === "GET") {
    return { items: state.alerts } as T;
  }
  const alertPatchMatch = pathname.match(/^\/alerts\/(\d+)$/);
  if (alertPatchMatch && method === "PATCH") {
    const alertId = Number(alertPatchMatch[1]);
    const item = state.alerts.find((a) => a.id === alertId);
    if (item && body.status) {
      item.status = body.status as AlertItem["status"];
      saveState(state);
    }
    return item as T;
  }

  if (pathname === "/follow-ups" && method === "GET") {
    return { items: state.followUps } as T;
  }
  if (pathname === "/follow-ups" && method === "POST") {
    const child = state.children.find((c) => c.id === Number(body.child_id)) || state.children[0];
    const newFu: FollowUpItem = {
      id: Date.now(),
      child_id: child.id,
      child_uid: child.child_uid,
      child_name: child.full_name,
      centre_name: child.centre_name,
      alert_id: body.alert_id ? Number(body.alert_id) : null,
      assigned_to_user_id: 2,
      assigned_to_name: "Ananya Behera",
      scheduled_date: String(body.scheduled_date || new Date().toISOString().slice(0, 10)),
      is_overdue: false,
      status: "scheduled",
      priority: (body.priority as FollowUpItem["priority"]) || "medium",
      action_plan: String(body.action_plan || "Caregiver counselling & growth re-check"),
      notes: String(body.notes || ""),
      outcome: "",
      history: [{ timestamp: new Date().toISOString(), actor: "Demo User", event: "Created", status: "scheduled" }],
    };
    state.followUps.unshift(newFu);
    saveState(state);
    return newFu as T;
  }
  const fuPatchMatch = pathname.match(/^\/follow-ups\/(\d+)$/);
  if (fuPatchMatch && (method === "PATCH" || method === "PUT")) {
    const fuId = Number(fuPatchMatch[1]);
    const item = state.followUps.find((f) => f.id === fuId);
    if (item) {
      if (body.status) item.status = body.status as FollowUpItem["status"];
      if (body.outcome !== undefined) item.outcome = String(body.outcome);
      if (body.notes !== undefined) item.notes = String(body.notes);
      saveState(state);
    }
    return item as T;
  }

  if (pathname === "/notifications" && method === "GET") {
    return { items: state.notifications, unread_count: state.notifications.filter((n) => !n.is_read).length } as T;
  }
  const notifReadMatch = pathname.match(/^\/notifications\/(\d+)\/read$/);
  if (notifReadMatch && (method === "PUT" || method === "POST")) {
    const nId = Number(notifReadMatch[1]);
    const item = state.notifications.find((n) => n.id === nId);
    if (item) item.is_read = true;
    saveState(state);
    return { status: "ok" } as T;
  }
  if (pathname === "/notifications/read-all" && method === "POST") {
    state.notifications.forEach((n) => (n.is_read = true));
    saveState(state);
    return { status: "ok" } as T;
  }

  // Dashboard analytics
  if (pathname === "/analytics/dashboard" && method === "GET") {
    const total = state.children.length;
    const monitoredMonth = state.children.filter((c) => Boolean(c.latest_measurement_date)).length;
    const attentionChildren = state.children.filter(
      (c) => c.monitoring_status !== "active" || c.latest_nutrition_risk === "high"
    );
    const lowCount = state.children.filter((c) => c.latest_nutrition_risk === "low").length;
    const modCount = state.children.filter((c) => c.latest_nutrition_risk === "moderate").length;
    const highCount = state.children.filter((c) => c.latest_nutrition_risk === "high").length;
    const pendCount = Math.max(0, total - lowCount - modCount - highCount);

    return {
      kpis: {
        total_registered_children: total,
        children_monitored_this_month: monitoredMonth,
        children_requiring_followup: attentionChildren.length,
        growth_assessments_completed: monitoredMonth * 2,
        nutrition_assessments_completed: lowCount + modCount + highCount,
        pending_assessments: pendCount,
        follow_ups_due: state.followUps.filter((f) => f.status !== "completed").length,
        mcp_cards_count: state.mcpCards.length,
        vaccines_given_count: state.mcpCards.reduce((acc, c) => acc + c.vaccine_summary.child_given, 0),
        vaccines_due_or_overdue_count: state.mcpCards.reduce(
          (acc, c) => acc + (c.vaccine_summary.child_total - c.vaccine_summary.child_given),
          0
        ),
        maternal_blood_flags_count: state.mcpCards.filter(
          (c) =>
            c.latest_blood_test &&
            (c.latest_blood_test.bp_status === "high_bp_risk" ||
              c.latest_blood_test.diabetes_status !== "normal" ||
              ["proteinuria_risk", "glycosuria_risk", "abnormal"].includes(c.latest_blood_test.urine_test_status))
        ).length,
        donations_total_amount_inr: state.donations.reduce((acc, d) => acc + d.amount_inr, 0),
        donations_count: state.donations.length,
      },
      charts: {
        monthly_growth_activity: [
          { month: "Jun", measurements: 18, flagged: 4 },
          { month: "Jul", measurements: 21, flagged: 5 },
          { month: "Aug", measurements: 24, flagged: 4 },
          { month: "Sep", measurements: 27, flagged: 3 },
          { month: "Oct", measurements: 30, flagged: 4 },
          { month: "Nov", measurements: monitoredMonth * 2, flagged: attentionChildren.length },
        ],
        nutrition_risk_distribution: [
          { name: "Low Risk", value: lowCount, key: "low" },
          { name: "Moderate Risk", value: modCount, key: "moderate" },
          { name: "High Risk", value: highCount, key: "high" },
          ...(pendCount > 0 ? [{ name: "Pending", value: pendCount, key: "pending" }] : []),
        ],
        age_group_distribution: [
          { age_group: "0-2 yrs", children: state.children.filter((c) => c.age_months < 24).length },
          { age_group: "2-5 yrs", children: state.children.filter((c) => c.age_months >= 24 && c.age_months < 60).length },
          { age_group: "6-10 yrs", children: state.children.filter((c) => c.age_months >= 60 && c.age_months < 120).length },
          { age_group: "10+ yrs", children: state.children.filter((c) => c.age_months >= 120).length },
        ],
        assessment_completion_rate: [
          { module: "Growth", completed: monitoredMonth, pending: total - monitoredMonth, rate: Math.round((monitoredMonth / Math.max(1, total)) * 100) },
          { module: "Nutrition", completed: lowCount + modCount + highCount, pending: pendCount, rate: Math.round(((lowCount + modCount + highCount) / Math.max(1, total)) * 100) },
          { module: "Anemia", completed: state.children.filter((c) => c.latest_hb_g_dl !== null).length, pending: state.children.filter((c) => c.latest_hb_g_dl === null).length, rate: 90 },
        ],
        followup_status: [
          { status: "Scheduled", count: state.followUps.filter((f) => f.status === "scheduled").length },
          { status: "In Progress", count: state.followUps.filter((f) => f.status === "in_progress").length },
          { status: "Completed", count: state.followUps.filter((f) => f.status === "completed").length },
        ],
        centre_overview: DEMO_CENTRES.map((ct) => {
          const ctKids = state.children.filter((c) => c.centre_id === ct.id);
          return {
            centre: ct.name,
            registered: ctKids.length,
            monitored_month: ctKids.filter((c) => Boolean(c.latest_measurement_date)).length,
            attention: ctKids.filter((c) => c.monitoring_status !== "active").length,
          };
        }),
      },
      children_needing_attention: attentionChildren.map((c) => ({
        child_id: c.id,
        child_uid: c.child_uid,
        child_name: c.full_name,
        centre: c.centre_name,
        flagged_assessment: c.latest_growth_status !== "normal" ? "Growth & Nutrition" : "Anemia Screening",
        reason:
          c.latest_growth_status !== "normal"
            ? `${c.latest_growth_status.replace(/_/g, " ")} (WAZ: ${c.latest_waz ?? "—"})`
            : `Hemoglobin ${c.latest_hb_g_dl} g/dL (${c.latest_anemia_status.replace(/_/g, " ")})`,
        priority: c.latest_nutrition_risk === "high" ? "high" : "medium",
        recommended_next_action: "Review profile & complete scheduled follow-up.",
      })),
      recent_activity: [
        {
          id: 1,
          child_id: 1,
          action: "growth_measurement_recorded",
          entity_type: "growth",
          actor_name: "Ananya Behera",
          details: { child: "Aarav Pradhan" },
          created_at: "2026-11-19T09:15:00Z",
        },
        {
          id: 2,
          child_id: 6,
          action: "anemia_screening_logged",
          entity_type: "anemia",
          actor_name: "Dr. Meera Patra",
          details: { child: "Subhalaxmi Panda" },
          created_at: "2026-11-18T14:20:00Z",
        },
      ],
    } as T;
  }

  // Community insights
  if (pathname === "/analytics/community" && method === "GET") {
    return {
      privacy_notice:
        "All community insights are strictly aggregated at the centre/age-group level with zero child-level PII.",
      statistical_caveat:
        "Figures reflect active POSHANPULSE screening cohort and are for public-health planning only.",
      total_centres: DEMO_CENTRES.length,
      total_cohort: state.children.length,
      centre_coverage: DEMO_CENTRES.map((ct) => {
        const kids = state.children.filter((c) => c.centre_id === ct.id);
        return {
          centre_code: ct.code,
          centre_name: ct.name,
          centre_type: ct.centre_type,
          district: ct.district,
          registered_count: kids.length,
          monthly_coverage_pct: kids.length ? 100 : 0,
          growth_completion_pct: kids.length ? 100 : 0,
          nutrition_completion_pct: kids.length ? 100 : 0,
          followup_completion_pct: 65,
          growth_flags_count: kids.filter((c) => c.latest_growth_status !== "normal").length,
          nutrition_flags_count: kids.filter((c) => c.latest_nutrition_risk !== "low").length,
          anemia_flags_count: kids.filter(
            (c) => c.latest_anemia_status !== "normal" && c.latest_anemia_status !== "not_screened"
          ).length,
        };
      }),
      age_distribution: [
        { age_group: "0-2 yrs", count: state.children.filter((c) => c.age_months < 24).length },
        { age_group: "2-5 yrs", count: state.children.filter((c) => c.age_months >= 24 && c.age_months < 60).length },
        { age_group: "6-10 yrs", count: state.children.filter((c) => c.age_months >= 60 && c.age_months < 120).length },
        { age_group: "10+ yrs", count: state.children.filter((c) => c.age_months >= 120).length },
      ],
      areas_needing_monitoring: [
        {
          centre_name: "Balipatna AWC-01",
          district: "Khordha",
          indicator: "Underweight & Nutrition Risk",
          detail: "1 child flagged for moderate underweight with active home-visit follow-up.",
        },
        {
          centre_name: "Niali AWC-02",
          district: "Cuttack",
          indicator: "Stunting & Wasting",
          detail: "2 children under RBSK/PHC nutrition rehabilitation follow-up.",
        },
      ],
    } as T;
  }

  // MCP Card & Vaccinations endpoints
  const recomputeVaxSummary = (card: MCPCard) => {
    card.vaccine_summary = {
      mother_given: card.mother_vaccinations.filter((v) => v.status === "given").length,
      mother_total: card.mother_vaccinations.length,
      child_given: card.child_vaccinations.filter((v) => v.status === "given").length,
      child_total: card.child_vaccinations.length,
      child_overdue: card.child_vaccinations.filter((v) => v.status === "overdue").length,
    };
  };

  if (pathname === "/mcp-cards" && method === "GET") {
    const search = (params.get("search") || "").trim().toLowerCase();
    const childIdFilter = params.get("child_id");
    let items = [...state.mcpCards];
    if (childIdFilter) {
      items = items.filter((c) => c.child_id === Number(childIdFilter));
    }
    if (search) {
      items = items.filter(
        (c) =>
          c.mother.name.toLowerCase().includes(search) ||
          c.mcp_uid.toLowerCase().includes(search) ||
          (c.child && c.child.full_name.toLowerCase().includes(search))
      );
    }
    return { items } as T;
  }

  const mcpMatch = pathname.match(/^\/mcp-cards\/(\d+)$/);
  if (mcpMatch && method === "GET") {
    const card = state.mcpCards.find((c) => c.id === Number(mcpMatch[1]));
    if (!card) throw new Error("MCP Card not found");
    return card as T;
  }

  if (pathname === "/mcp-cards" && method === "POST") {
    const newId = Math.max(0, ...state.mcpCards.map((c) => c.id)) + 1;
    const centre = DEMO_CENTRES.find((ct) => ct.id === Number(body.centre_id)) || DEMO_CENTRES[0];
    const lmpDate = String(body.lmp_date || new Date().toISOString().slice(0, 10));
    const eddDate = body.edd_date ? String(body.edd_date) : addDaysIso(lmpDate, 280);
    const linkedChild = body.child_id ? state.children.find((c) => c.id === Number(body.child_id)) : undefined;
    const gravida = Number(body.gravida || 1);

    const motherVax = generateVaccineRecords(
      newId,
      lmpDate,
      MOTHER_VACCINE_SCHEDULE.filter((t) => !(t.vaccine_code === "TD-BOOSTER" && gravida === 1)),
      { markPastAsGiven: false, startId: Date.now() }
    );
    const childVax = linkedChild
      ? generateVaccineRecords(newId, linkedChild.date_of_birth, CHILD_VACCINE_SCHEDULE, {
          gender: linkedChild.gender,
          markPastAsGiven: false,
          startId: Date.now() + 200,
        })
      : [];

    const prevChildren = Array.isArray(body.previous_children) ? (body.previous_children as PreviousChildInfo[]) : [];
    const prevCount = Math.max(Number(body.previous_children_count || 0), prevChildren.length);
    const hasLowHb = Boolean(body.has_low_hemoglobin);
    const hasBone = Boolean(body.has_bone_problem);

    const card: MCPCard = {
      id: newId,
      mcp_uid: `MCP-2026-${String(newId).padStart(4, "0")}`,
      centre_id: centre.id,
      centre_name: centre.name,
      child_id: linkedChild ? linkedChild.id : null,
      mother: {
        name: String(body.mother_name || "Mother"),
        age: Number(body.mother_age || 24),
        phone: String(body.mother_phone || "+91-9437000000"),
        blood_group: String(body.blood_group || "O+"),
        height_cm: body.mother_height_cm ? Number(body.mother_height_cm) : null,
        pre_pregnancy_weight_kg: body.pre_pregnancy_weight_kg ? Number(body.pre_pregnancy_weight_kg) : null,
        lmp_date: lmpDate,
        edd_date: eddDate,
        gestational_weeks: Math.max(0, Math.min(42, Math.floor((Date.now() - new Date(lmpDate).getTime()) / (1000 * 60 * 60 * 24 * 7)))),
        gravida,
        parity: Math.max(Number(body.parity || 0), prevCount),
        miscarriages: Number(body.miscarriages || 0),
        previous_children_count: prevCount,
        previous_children: prevChildren,
        pregnancy_status: linkedChild ? "delivered" : ((body.pregnancy_status as "pregnant" | "delivered" | "postnatal") || "pregnant"),
        high_risk_notes: String(body.high_risk_notes || ""),
        has_low_hemoglobin: hasLowHb,
        has_bone_problem: hasBone,
        iron_medication_provided: Boolean(body.iron_medication_provided) || hasLowHb,
        calcium_medication_provided: Boolean(body.calcium_medication_provided) || hasBone,
      },
      child: linkedChild
        ? {
            id: linkedChild.id,
            child_uid: linkedChild.child_uid,
            full_name: linkedChild.full_name,
            date_of_birth: linkedChild.date_of_birth,
            gender: linkedChild.gender,
            age_months: linkedChild.age_months,
            dietary_preference: linkedChild.dietary_preference,
            latest_growth_status: linkedChild.latest_growth_status,
            latest_waz: linkedChild.latest_waz,
            latest_haz: linkedChild.latest_haz,
            latest_whz: linkedChild.latest_whz,
            latest_nutrition_risk: linkedChild.latest_nutrition_risk,
            latest_dietary_diversity_score: null,
            nutrition_recommendations: [],
          }
        : null,
      child_nutrition: {
        breastfed_within_1hr: Boolean(body.breastfed_within_1hr),
        exclusive_breastfeeding_months: Number(body.exclusive_breastfeeding_months || 0),
        complementary_feeding_started: Boolean(body.complementary_feeding_started),
        vitamin_a_doses_given: Number(body.vitamin_a_doses_given || 0),
        ifa_syrup_active: Boolean(body.ifa_syrup_active),
        nutrition_notes: String(body.nutrition_notes || ""),
      },
      latest_blood_test: null,
      blood_tests: [],
      mother_vaccinations: motherVax,
      child_vaccinations: childVax,
      vaccine_summary: { mother_given: 0, mother_total: motherVax.length, child_given: 0, child_total: childVax.length, child_overdue: 0 },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (linkedChild) linkedChild.mcp_card_id = card.id;
    recomputeVaxSummary(card);
    state.mcpCards.unshift(card);
    saveState(state);
    return card as T;
  }

  if (mcpMatch && method === "PATCH") {
    const card = state.mcpCards.find((c) => c.id === Number(mcpMatch[1]));
    if (!card) throw new Error("MCP Card not found");
    if (body.mother_name !== undefined) card.mother.name = String(body.mother_name);
    if (body.pregnancy_status !== undefined) card.mother.pregnancy_status = body.pregnancy_status as "pregnant" | "delivered" | "postnatal";
    if (body.high_risk_notes !== undefined) card.mother.high_risk_notes = String(body.high_risk_notes);
    if (body.miscarriages !== undefined) card.mother.miscarriages = Number(body.miscarriages);
    if (body.previous_children_count !== undefined) card.mother.previous_children_count = Number(body.previous_children_count);
    if (Array.isArray(body.previous_children)) card.mother.previous_children = body.previous_children as PreviousChildInfo[];
    if (body.has_low_hemoglobin !== undefined) {
      card.mother.has_low_hemoglobin = Boolean(body.has_low_hemoglobin);
      if (card.mother.has_low_hemoglobin && body.iron_medication_provided === undefined) {
        card.mother.iron_medication_provided = true;
      }
    }
    if (body.has_bone_problem !== undefined) {
      card.mother.has_bone_problem = Boolean(body.has_bone_problem);
      if (card.mother.has_bone_problem && body.calcium_medication_provided === undefined) {
        card.mother.calcium_medication_provided = true;
      }
    }
    if (body.iron_medication_provided !== undefined) card.mother.iron_medication_provided = Boolean(body.iron_medication_provided);
    if (body.calcium_medication_provided !== undefined) card.mother.calcium_medication_provided = Boolean(body.calcium_medication_provided);
    if (body.breastfed_within_1hr !== undefined) card.child_nutrition.breastfed_within_1hr = Boolean(body.breastfed_within_1hr);
    if (body.exclusive_breastfeeding_months !== undefined) card.child_nutrition.exclusive_breastfeeding_months = Number(body.exclusive_breastfeeding_months);
    if (body.complementary_feeding_started !== undefined) card.child_nutrition.complementary_feeding_started = Boolean(body.complementary_feeding_started);
    if (body.vitamin_a_doses_given !== undefined) card.child_nutrition.vitamin_a_doses_given = Number(body.vitamin_a_doses_given);
    if (body.ifa_syrup_active !== undefined) card.child_nutrition.ifa_syrup_active = Boolean(body.ifa_syrup_active);
    if (body.nutrition_notes !== undefined) card.child_nutrition.nutrition_notes = String(body.nutrition_notes);
    if (body.child_id !== undefined && body.child_id !== null) {
      const linked = state.children.find((c) => c.id === Number(body.child_id));
      if (linked) {
        card.child_id = linked.id;
        linked.mcp_card_id = card.id;
        card.mother.pregnancy_status = "delivered";
        card.child = {
          id: linked.id,
          child_uid: linked.child_uid,
          full_name: linked.full_name,
          date_of_birth: linked.date_of_birth,
          gender: linked.gender,
          age_months: linked.age_months,
          dietary_preference: linked.dietary_preference,
          latest_growth_status: linked.latest_growth_status,
          latest_waz: linked.latest_waz,
          latest_haz: linked.latest_haz,
          latest_whz: linked.latest_whz,
          latest_nutrition_risk: linked.latest_nutrition_risk,
          latest_dietary_diversity_score: null,
          nutrition_recommendations: [],
        };
        if (card.child_vaccinations.length === 0) {
          card.child_vaccinations = generateVaccineRecords(card.id, linked.date_of_birth, CHILD_VACCINE_SCHEDULE, {
            gender: linked.gender,
            markPastAsGiven: false,
            startId: Date.now(),
          });
        }
      }
    }
    recomputeVaxSummary(card);
    card.updated_at = new Date().toISOString();
    saveState(state);
    return card as T;
  }

  const mcpBtMatch = pathname.match(/^\/mcp-cards\/(\d+)\/blood-tests$/);
  if (mcpBtMatch && method === "POST") {
    const card = state.mcpCards.find((c) => c.id === Number(mcpBtMatch[1]));
    if (!card) throw new Error("MCP Card not found");
    const bpSys = Number(body.bp_systolic || 118);
    const bpDia = Number(body.bp_diastolic || 76);
    const gluType = (body.glucose_test_type as MaternalBloodTest["glucose_test_type"]) || "2hr_ogtt_75g";
    const gluVal = Number(body.blood_glucose_mg_dl || 110);
    const uAlb = (body.urine_albumin as MaternalBloodTest["urine_albumin"]) || "negative";
    const uSug = (body.urine_sugar as MaternalBloodTest["urine_sugar"]) || "negative";
    const ev = evaluateMaternalBloodTestDemo(bpSys, bpDia, gluType, gluVal, uAlb, uSug);
    const bt: MaternalBloodTest = {
      id: Date.now(),
      test_date: String(body.test_date || new Date().toISOString().slice(0, 10)),
      trimester: Number(body.trimester || 1),
      bp_systolic: bpSys,
      bp_diastolic: bpDia,
      bp_status: ev.bp_status,
      glucose_test_type: gluType,
      blood_glucose_mg_dl: gluVal,
      diabetes_status: ev.diabetes_status,
      urine_albumin: uAlb,
      urine_sugar: uSug,
      urine_test_status: ev.urine_test_status,
      notes: String(body.notes || "") || ev.summary_note,
    };
    card.blood_tests.unshift(bt);
    card.latest_blood_test = bt;
    card.updated_at = new Date().toISOString();
    saveState(state);
    return card as T;
  }

  const mcpVaxPatchMatch = pathname.match(/^\/mcp-cards\/(\d+)\/vaccinations\/(\d+)$/);
  if (mcpVaxPatchMatch && method === "PATCH") {
    const card = state.mcpCards.find((c) => c.id === Number(mcpVaxPatchMatch[1]));
    if (!card) throw new Error("MCP Card not found");
    const vaxId = Number(mcpVaxPatchMatch[2]);
    const vax = [...card.mother_vaccinations, ...card.child_vaccinations].find((v) => v.id === vaxId);
    if (!vax) throw new Error("Vaccination record not found");
    vax.status = (body.status as VaccinationRecord["status"]) || vax.status;
    vax.given_date = body.given_date ? String(body.given_date) : vax.status === "given" ? new Date().toISOString().slice(0, 10) : null;
    if (body.batch_number !== undefined) vax.batch_number = String(body.batch_number);
    if (body.notes !== undefined) vax.notes = String(body.notes);
    recomputeVaxSummary(card);
    card.updated_at = new Date().toISOString();
    saveState(state);
    return card as T;
  }

  const mcpVaxCreateMatch = pathname.match(/^\/mcp-cards\/(\d+)\/vaccinations$/);
  if (mcpVaxCreateMatch && method === "POST") {
    const card = state.mcpCards.find((c) => c.id === Number(mcpVaxCreateMatch[1]));
    if (!card) throw new Error("MCP Card not found");
    const bType = (body.beneficiary_type as "mother" | "child") || "child";
    const statusVal = (body.status as VaccinationRecord["status"]) || "due";
    const rec: VaccinationRecord = {
      id: Date.now(),
      mcp_card_id: card.id,
      beneficiary_type: bType,
      vaccine_code: String(body.vaccine_code || "CUSTOM").toUpperCase(),
      vaccine_name: String(body.vaccine_name || "Custom Vaccine"),
      protects_against: String(body.protects_against || ""),
      age_milestone: String(body.age_milestone || "At Birth"),
      is_major: Boolean(body.is_major),
      due_date: body.due_date ? String(body.due_date) : null,
      given_date: body.given_date ? String(body.given_date) : statusVal === "given" ? new Date().toISOString().slice(0, 10) : null,
      status: statusVal,
      batch_number: String(body.batch_number || ""),
      notes: String(body.notes || ""),
    };
    if (bType === "mother") card.mother_vaccinations.push(rec);
    else card.child_vaccinations.push(rec);
    recomputeVaxSummary(card);
    saveState(state);
    return card as T;
  }

  const buildDonationSummary = (): AnonymousDonationSummary => {
    const byMap = new Map<string, { purpose: string; count: number; amount_inr: number }>();
    let total = 0;
    for (const d of state.donations) {
      total += d.amount_inr;
      const cur = byMap.get(d.purpose) || { purpose: d.purpose, count: 0, amount_inr: 0 };
      cur.count += 1;
      cur.amount_inr += d.amount_inr;
      byMap.set(d.purpose, cur);
    }
    return {
      total_amount_inr: Math.round(total * 100) / 100,
      donation_count: state.donations.length,
      payment_method: "UPI",
      upi_handle: "9531620677@upi",
      privacy_notice: "Donor name, contact details, and UPI ID are collected privately and are never revealed publicly.",
      by_purpose: Array.from(byMap.values()),
    };
  };

  if (pathname === "/donations/summary" && method === "GET") {
    return buildDonationSummary() as T;
  }
  if (pathname === "/donations" && method === "POST") {
    const amount = Number(body.amount_inr || 0);
    const donorName = String(body.donor_name || "").trim();
    const donorContact = String(body.donor_contact || "").trim();
    if (!donorName || !donorContact) {
      throw new Error("Please enter your name and contact details (kept anonymous).");
    }
    if (amount <= 0) throw new Error("Donation amount must be greater than 0");
    state.donations.push({
      id: Date.now(),
      donor_name: donorName,
      donor_contact: donorContact,
      payment_method: "UPI",
      upi_reference: String(body.upi_reference || ""),
      amount_inr: Math.round(amount * 100) / 100,
      purpose: String(body.purpose || "Mother & Child Nutrition Support"),
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return buildDonationSummary() as T;
  }

  if ((pathname === "/demo/reset" || pathname === "/analytics/reset-demo") && method === "POST") {
    const fresh = makeInitialState();
    saveState(fresh);
    return { status: "ok", message: "Demo data reset to initial state." } as T;
  }

  if (pathname === "/sync/batch" && method === "POST") {
    const mutations = (body.mutations as Array<{ client_mutation_id: string }>) || [];
    return {
      results: mutations.map((m) => ({
        client_mutation_id: m.client_mutation_id,
        status: "synced",
      })),
    } as T;
  }

  // Digital MCP Card endpoints (Static Demo Mode)
  const mcpBaseMatch = pathname.match(/^\/mcp\/children\/(\d+)$/);
  if (mcpBaseMatch) {
    const childId = Number(mcpBaseMatch[1]);
    const child = state.children.find((c) => c.id === childId) || state.children[0];
    const storeKey = `poshanpulse_demo_mcp_${child.id}`;
    const existingRaw = localStorage.getItem(storeKey);
    const buildDefaultMcp = (): MCPCardPayload => ({
      id: child.id,
      child_id: child.id,
      child_uid: child.child_uid,
      child_name: child.full_name,
      date_of_birth: child.date_of_birth,
      gender: child.gender,
      centre_name: child.centre_name,
      centre_code: `AWC-${child.centre_id}`,
      village: child.village,
      district: child.district,
      mcp_card_number: `MCP-${child.child_uid.replace("PP-", "")}`,
      mother_name:
        child.guardian_relationship.toLowerCase() === "mother"
          ? child.guardian_name
          : `Smt. ${child.full_name.split(" ")[0]}'s Mother`,
      mother_age_years: 25,
      mother_blood_group: "O+",
      mother_phone: child.guardian_phone,
      antenatal_visits_count: 4,
      tt_immunization_status: "TT-1 & TT-2 Completed",
      maternal_hb_g_dl: 11.2,
      ifa_tablets_received: 100,
      maternal_risk_notes: "Routine ANC completed (mock demo).",
      birth_weight_kg: 2.85,
      birth_length_cm: 48.5,
      gestational_age_weeks: 39,
      delivery_type: "normal",
      place_of_birth: `${child.village} CHC / PHC, ${child.district}`,
      cry_at_birth: "immediate",
      early_breastfeeding_initiated: true,
      counselling_notes: "Exclusive breastfeeding & complementary diet counselled.",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      connected_summary: {
        latest_measurement_date: child.latest_measurement_date,
        latest_height_cm: child.latest_height_cm,
        latest_weight_kg: child.latest_weight_kg,
        latest_growth_status: child.latest_growth_status,
        latest_waz: child.latest_waz,
        latest_haz: child.latest_haz,
        latest_nutrition_risk: child.latest_nutrition_risk,
        latest_anemia_status: child.latest_anemia_status,
        latest_hb_g_dl: child.latest_hb_g_dl,
      },
      vaccinations: [
        {
          id: 1,
          vaccine_name: "BCG",
          dose_label: "At Birth",
          due_date: child.date_of_birth,
          administered_date: child.date_of_birth,
          status: "completed",
          batch_number: "UIP-26-01",
          administered_by: child.centre_name,
          notes: "",
          updated_at: new Date().toISOString(),
        },
        {
          id: 2,
          vaccine_name: "Pentavalent-1 & OPV-1",
          dose_label: "6 Weeks",
          due_date: child.date_of_birth,
          administered_date: child.date_of_birth,
          status: "completed",
          batch_number: "UIP-26-02",
          administered_by: child.centre_name,
          notes: "",
          updated_at: new Date().toISOString(),
        },
        {
          id: 3,
          vaccine_name: "MR-1 (Measles-Rubella)",
          dose_label: "9 Months",
          due_date: child.date_of_birth,
          administered_date: null,
          status: "due",
          batch_number: "",
          administered_by: "",
          notes: "",
          updated_at: new Date().toISOString(),
        },
      ],
      checkups: [
        {
          id: 1,
          checkup_date: "2026-11-10",
          visit_type: "routine_awc",
          temperature_c: 36.7,
          findings: "Active child; monthly weight & diet reviewed.",
          counselling_given: "Include dal, greens, and seasonal fruits daily.",
          vitamin_a_given: true,
          deworming_given: true,
          recorded_by_name: "Ananya Behera",
          created_at: new Date().toISOString(),
        },
      ],
      documents: [],
    });

    const card: MCPCardPayload = existingRaw ? (JSON.parse(existingRaw) as MCPCardPayload) : buildDefaultMcp();

    if (method === "GET") {
      localStorage.setItem(storeKey, JSON.stringify(card));
      return card as T;
    }
    if (method === "PUT") {
      const updated: MCPCardPayload = {
        ...card,
        ...body,
        updated_at: new Date().toISOString(),
      };
      localStorage.setItem(storeKey, JSON.stringify(updated));
      return updated as T;
    }
  }

  const mcpVaccMatch = pathname.match(/^\/mcp\/children\/(\d+)\/vaccinations(?:\/(\d+))?$/);
  if (mcpVaccMatch) {
    const childId = Number(mcpVaccMatch[1]);
    const vaccId = mcpVaccMatch[2] ? Number(mcpVaccMatch[2]) : null;
    const storeKey = `poshanpulse_demo_mcp_${childId}`;
    const card = JSON.parse(localStorage.getItem(storeKey) || "{}") as MCPCardPayload;
    if (method === "POST" && card.vaccinations) {
      card.vaccinations.push({
        id: Date.now(),
        vaccine_name: String(body.vaccine_name || "Vaccine"),
        dose_label: String(body.dose_label || ""),
        due_date: body.due_date ? String(body.due_date) : null,
        administered_date: body.administered_date ? String(body.administered_date) : null,
        status: (body.status as "completed" | "due" | "missed") || "completed",
        batch_number: String(body.batch_number || ""),
        administered_by: "Demo Worker",
        notes: String(body.notes || ""),
        updated_at: new Date().toISOString(),
      });
      card.updated_at = new Date().toISOString();
      localStorage.setItem(storeKey, JSON.stringify(card));
      return card as T;
    }
    if (method === "PUT" && vaccId && card.vaccinations) {
      const target = card.vaccinations.find((v) => v.id === vaccId);
      if (target) {
        if (body.status) target.status = body.status as "completed" | "due" | "missed";
        if (body.administered_date) target.administered_date = String(body.administered_date);
        target.updated_at = new Date().toISOString();
      }
      card.updated_at = new Date().toISOString();
      localStorage.setItem(storeKey, JSON.stringify(card));
      return card as T;
    }
  }

  const mcpCheckupMatch = pathname.match(/^\/mcp\/children\/(\d+)\/checkups$/);
  if (mcpCheckupMatch && method === "POST") {
    const childId = Number(mcpCheckupMatch[1]);
    const storeKey = `poshanpulse_demo_mcp_${childId}`;
    const card = JSON.parse(localStorage.getItem(storeKey) || "{}") as MCPCardPayload;
    if (card.checkups) {
      card.checkups.unshift({
        id: Date.now(),
        checkup_date: String(body.checkup_date || new Date().toISOString().slice(0, 10)),
        visit_type: (body.visit_type as "postnatal" | "routine_awc" | "rbsk_screening" | "phc_referral") || "routine_awc",
        temperature_c: body.temperature_c ? Number(body.temperature_c) : null,
        findings: String(body.findings || ""),
        counselling_given: String(body.counselling_given || ""),
        vitamin_a_given: Boolean(body.vitamin_a_given),
        deworming_given: Boolean(body.deworming_given),
        recorded_by_name: "Demo Worker",
        created_at: new Date().toISOString(),
      });
      card.updated_at = new Date().toISOString();
      localStorage.setItem(storeKey, JSON.stringify(card));
      return card as T;
    }
  }

  const mcpDocMatch = pathname.match(/^\/mcp\/children\/(\d+)\/documents(?:\/(\d+))?$/);
  if (mcpDocMatch) {
    const childId = Number(mcpDocMatch[1]);
    const docId = mcpDocMatch[2] ? Number(mcpDocMatch[2]) : null;
    const storeKey = `poshanpulse_demo_mcp_${childId}`;
    const card = JSON.parse(localStorage.getItem(storeKey) || "{}") as MCPCardPayload;

    if (method === "POST" && options.body instanceof FormData && card.documents) {
      const file = options.body.get("file") as File | null;
      const caption = String(options.body.get("caption") || "Uploaded MCP Card Image");
      if (file) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        card.documents.unshift({
          id: Date.now(),
          original_filename: file.name,
          content_type: file.type || "image/jpeg",
          file_size_bytes: file.size,
          caption,
          uploaded_at: new Date().toISOString(),
          file_url: "",
          data_url: dataUrl,
        });
        card.updated_at = new Date().toISOString();
        localStorage.setItem(storeKey, JSON.stringify(card));
      }
      return card as T;
    }

    if (method === "DELETE" && docId && card.documents) {
      card.documents = card.documents.filter((d) => d.id !== docId);
      card.updated_at = new Date().toISOString();
      localStorage.setItem(storeKey, JSON.stringify(card));
      return card as T;
    }
  }

  return {} as T;
}

export function generateDemoCsvReport(path: string): string {
  const state = loadState();
  const headers = [
    "Child UID",
    "Full Name",
    "Age (Months)",
    "Gender",
    "Centre",
    "District",
    "Height (cm)",
    "Weight (kg)",
    "Growth Status",
    "Nutrition Risk",
    "Hemoglobin (g/dL)",
    "Follow-up Status",
  ];
  let rows = state.children;
  const childReportMatch = path.match(/^\/reports\/children\/(\d+)/);
  if (childReportMatch) {
    rows = rows.filter((c) => c.id === Number(childReportMatch[1]));
  }
  const lines = [
    headers.join(","),
    ...rows.map((c) =>
      [
        c.child_uid,
        `"${c.full_name}"`,
        c.age_months,
        c.gender,
        `"${c.centre_name}"`,
        c.district,
        c.latest_height_cm ?? "",
        c.latest_weight_kg ?? "",
        c.latest_growth_status,
        c.latest_nutrition_risk,
        c.latest_hb_g_dl ?? "",
        c.follow_up_status,
      ].join(",")
    ),
  ];
  return lines.join("\n");
}
