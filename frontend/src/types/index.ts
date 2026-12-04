export type UserRole =
  | "administrator"
  | "anganwadi_worker"
  | "school_staff"
  | "healthcare_professional";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  role_display_name: string;
  institution_id?: number | null;
  institution_name?: string | null;
  centre_id?: number | null;
  centre_name?: string | null;
  preferred_language: string;
  permissions: string[];
}

export interface DemoAccount {
  role: UserRole;
  role_display: string;
  email: string;
  password: string;
  full_name: string;
  scope: string;
}

export interface Centre {
  id: number;
  institution_id: number;
  institution_name: string;
  code: string;
  name: string;
  centre_type: "anganwadi" | "school";
  village: string;
  block: string;
  district: string;
  altitude_meters: number;
}

export interface ChildSummary {
  id: number;
  child_uid: string;
  full_name: string;
  date_of_birth: string;
  age_months: number;
  age_group: string;
  gender: "male" | "female";
  guardian_name: string;
  guardian_relationship: string;
  guardian_phone: string;
  centre_id: number;
  centre_name: string;
  centre_type: string;
  institution_id: number;
  institution_name: string;
  village: string;
  district: string;
  registration_date: string;
  consent_given: boolean;
  dietary_preference: "vegetarian" | "eggetarian" | "non_vegetarian";
  food_allergies: string;
  monitoring_status: "active" | "attention_needed" | "under_follow_up";
  latest_height_cm: number | null;
  latest_weight_kg: number | null;
  latest_measurement_date: string | null;
  latest_growth_status: string;
  latest_waz: number | null;
  latest_haz: number | null;
  latest_whz: number | null;
  latest_baz: number | null;
  latest_nutrition_risk: string;
  latest_anemia_status: string;
  latest_hb_g_dl: number | null;
  follow_up_status: string;
  open_alerts_count: number;
  mcp_card_id?: number | null;
  updated_at?: string;
}

export interface GrowthAssessment {
  id: number;
  reference_standard: string;
  waz: number | null;
  haz: number | null;
  whz: number | null;
  baz: number | null;
  waz_status: string;
  haz_status: string;
  whz_status: string;
  baz_status: string;
  overall_status: string;
  calculation_notes: string;
  explanation: string;
  recommended_action: string;
  disclaimer: string;
}

export interface GrowthMeasurement {
  id: number;
  child_id: number;
  measurement_date: string;
  age_months: number;
  height_cm: number;
  weight_kg: number;
  measurement_method: "recumbent_length" | "standing_height";
  measurement_context: string;
  recorded_by_name?: string;
  assessment: GrowthAssessment | null;
}

export interface ExplanationItem {
  rule_id: string;
  indicator: string;
  input_used: string;
  reference: string;
  reason: string;
  next_step: string;
  certainty: string;
}

export interface NutritionAssessment {
  id: number;
  child_id?: number;
  child_uid?: string;
  child_name?: string;
  centre_name?: string;
  assessment_date: string;
  dietary_diversity_score: number;
  meals_per_day: number;
  consumes_pulses?: boolean;
  consumes_greens?: boolean;
  consumes_milk_curd?: boolean;
  consumes_fruits?: boolean;
  consumes_eggs?: boolean;
  consumes_millets?: boolean;
  dietary_notes?: string;
  risk_level: "low" | "moderate" | "high";
  triggered_rules: ExplanationItem[];
  explanation_items: ExplanationItem[];
  recommendations: string[];
  education_points: string[];
  reference_sources?: string[];
}

export interface AnemiaScreening {
  id: number;
  child_id?: number;
  child_uid?: string;
  child_name?: string;
  centre_name?: string;
  screening_date: string;
  hemoglobin_value?: number;
  unit?: string;
  normalized_hb_g_dl: number;
  altitude_meters?: number;
  altitude_adjusted_hb_g_dl: number;
  testing_method: string;
  threshold_used: string;
  reference_standard?: string;
  screening_status: string;
  verification_status: string;
  recommended_follow_up: string;
  notes?: string;
  recorded_by_name?: string;
}

export interface AlertItem {
  id: number;
  child_id: number;
  child_uid: string;
  child_name: string;
  centre_name: string;
  category: string;
  priority: "high" | "medium" | "routine";
  title: string;
  reason: string;
  rule_reference: string;
  recommended_action: string;
  status: "open" | "acknowledged" | "in_progress" | "resolved";
  assigned_to_user_id: number | null;
  assigned_to_name: string;
  created_at: string;
}

export interface FollowUpItem {
  id: number;
  child_id: number;
  child_uid: string;
  child_name: string;
  centre_name: string;
  alert_id: number | null;
  alert_title?: string | null;
  assigned_to_user_id: number | null;
  assigned_to_name: string;
  scheduled_date: string;
  is_overdue: boolean;
  status: "pending" | "scheduled" | "in_progress" | "completed" | "referred";
  priority: "high" | "medium" | "routine";
  action_plan: string;
  notes: string;
  outcome: string;
  history: Array<{ timestamp: string; actor: string; event: string; status: string }>;
  completed_at?: string | null;
  updated_at?: string;
}

export interface NotificationItem {
  id: number;
  child_id: number | null;
  title: string;
  message: string;
  notification_type: string;
  is_simulated: boolean;
  is_read: boolean;
  created_at: string;
}

export type SyncState = "online" | "offline" | "sync_pending" | "sync_completed" | "sync_failed";

export interface OfflineMutationRecord {
  client_mutation_id: string;
  entity_type: "child" | "growth_measurement" | "follow_up_update";
  label: string;
  payload: Record<string, unknown>;
  client_updated_at: string;
  status: "pending" | "synced" | "conflict" | "failed";
  error_message?: string;
  created_at: string;
}

export interface PreviousChildInfo {
  name: string;
  age_or_dob: string;
  gender: "male" | "female";
  living_status: "living" | "deceased";
  notes: string;
}

export interface MotherPregnancyInfo {
  name: string;
  age: number;
  phone: string;
  blood_group: string;
  height_cm: number | null;
  pre_pregnancy_weight_kg: number | null;
  lmp_date: string;
  edd_date: string;
  gestational_weeks: number | null;
  gravida: number;
  parity: number;
  miscarriages: number;
  previous_children_count: number;
  previous_children: PreviousChildInfo[];
  pregnancy_status: "pregnant" | "delivered" | "postnatal";
  high_risk_notes: string;
  has_low_hemoglobin: boolean;
  has_bone_problem: boolean;
  iron_medication_provided: boolean;
  calcium_medication_provided: boolean;
}

export interface MaternalBloodTest {
  id: number;
  test_date: string;
  trimester: number;
  bp_systolic: number;
  bp_diastolic: number;
  bp_status: "normal" | "elevated" | "high_bp_risk" | "low_bp";
  glucose_test_type: "2hr_ogtt_75g" | "fasting" | "random";
  blood_glucose_mg_dl: number;
  diabetes_status: "normal" | "gestational_diabetes_risk";
  urine_albumin: "negative" | "trace" | "1+" | "2+" | "3+" | "4+";
  urine_sugar: "negative" | "trace" | "1+" | "2+" | "3+";
  urine_test_status: "normal" | "trace" | "proteinuria_risk" | "glycosuria_risk" | "abnormal";
  notes: string;
}

export interface AnonymousDonationSummary {
  total_amount_inr: number;
  donation_count: number;
  payment_method?: string;
  upi_handle?: string;
  privacy_notice: string;
  by_purpose: Array<{
    purpose: string;
    count: number;
    amount_inr: number;
  }>;
}

export interface VaccinationRecord {
  id: number;
  mcp_card_id: number;
  beneficiary_type: "mother" | "child";
  vaccine_code: string;
  vaccine_name: string;
  protects_against: string;
  age_milestone: string;
  is_major: boolean;
  due_date: string | null;
  given_date: string | null;
  status: "due" | "given" | "overdue" | "missed";
  batch_number: string;
  notes: string;
}

export interface ChildNutritionMilestones {
  breastfed_within_1hr: boolean;
  exclusive_breastfeeding_months: number;
  complementary_feeding_started: boolean;
  vitamin_a_doses_given: number;
  ifa_syrup_active: boolean;
  nutrition_notes: string;
}

export interface MCPChildSummary {
  id: number;
  child_uid: string;
  full_name: string;
  date_of_birth: string;
  gender: string;
  age_months: number;
  dietary_preference: string;
  latest_growth_status: string;
  latest_waz: number | null;
  latest_haz: number | null;
  latest_whz: number | null;
  latest_nutrition_risk: string;
  latest_dietary_diversity_score: number | null;
  nutrition_recommendations: string[];
}

export interface MCPCard {
  id: number;
  mcp_uid: string;
  centre_id: number;
  centre_name: string;
  child_id: number | null;
  mother: MotherPregnancyInfo;
  child: MCPChildSummary | null;
  child_nutrition: ChildNutritionMilestones;
  latest_blood_test: MaternalBloodTest | null;
  blood_tests: MaternalBloodTest[];
  mother_vaccinations: VaccinationRecord[];
  child_vaccinations: VaccinationRecord[];
  vaccine_summary: {
    mother_given: number;
    mother_total: number;
    child_given: number;
    child_total: number;
    child_overdue: number;
  };
  created_at: string;
  updated_at: string;
}

export interface MCPVaccinationItem {
  id: number;
  vaccine_name: string;
  dose_label: string;
  due_date: string | null;
  administered_date: string | null;
  status: "completed" | "due" | "missed";
  batch_number: string;
  administered_by: string;
  notes: string;
  updated_at: string;
}

export interface MCPCheckupItem {
  id: number;
  checkup_date: string;
  visit_type: "postnatal" | "routine_awc" | "rbsk_screening" | "phc_referral";
  temperature_c: number | null;
  findings: string;
  counselling_given: string;
  vitamin_a_given: boolean;
  deworming_given: boolean;
  recorded_by_name: string;
  created_at: string;
}

export interface MCPDocumentItem {
  id: number;
  original_filename: string;
  content_type: string;
  file_size_bytes: number;
  caption: string;
  uploaded_at: string;
  file_url: string;
  /** Used in static GitHub Pages demo fallback */
  data_url?: string;
}

export interface MCPCardPayload {
  id: number;
  child_id: number;
  child_uid: string;
  child_name: string;
  date_of_birth: string;
  gender: string;
  centre_name: string;
  centre_code: string;
  village: string;
  district: string;
  mcp_card_number: string;
  mother_name: string;
  mother_age_years: number | null;
  mother_blood_group: string;
  mother_phone: string;
  antenatal_visits_count: number;
  tt_immunization_status: string;
  maternal_hb_g_dl: number | null;
  ifa_tablets_received: number;
  maternal_risk_notes: string;
  birth_weight_kg: number | null;
  birth_length_cm: number | null;
  gestational_age_weeks: number | null;
  delivery_type: "normal" | "cesarean" | "assisted";
  place_of_birth: string;
  cry_at_birth: "immediate" | "delayed" | "resuscitation_needed";
  early_breastfeeding_initiated: boolean;
  counselling_notes: string;
  created_at: string;
  updated_at: string;
  connected_summary: {
    latest_measurement_date: string | null;
    latest_height_cm: number | null;
    latest_weight_kg: number | null;
    latest_growth_status: string;
    latest_waz: number | null;
    latest_haz: number | null;
    latest_nutrition_risk: string;
    latest_anemia_status: string;
    latest_hb_g_dl: number | null;
  };
  vaccinations: MCPVaccinationItem[];
  checkups: MCPCheckupItem[];
  documents: MCPDocumentItem[];
}
