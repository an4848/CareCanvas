export interface ImageCandidate { title: string; image_url: string; source_url: string; status: 'unverified_candidate' }
export interface MedicineCandidate {
  medicine_id: string; medicine_name: string | null; strength: string | null; form: string | null;
  interval?: string|null; timing?: string|null; start_date?: string|null; start_time?: string|null; instructions?: string|null; raw_source_text?: string;
  dosage: string | null; frequency: string | null; food_instruction: string | null; duration: string | null;
  requires_verification: true; lookup_status: string; online_summary: string;
  sources: { title: string; url: string }[]; images: ImageCandidate[];
  search_suggestions?: string; search_url?: string; warnings?: string[];
}
export interface LookupResult { prescription_id: string; status: 'pending_human_review'; medicines: MedicineCandidate[] }
