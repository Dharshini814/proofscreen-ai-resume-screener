export type RequirementImportance = 'must_have' | 'nice_to_have';
export type RequirementStatus = 'met' | 'partial' | 'missing';
export type QuestionDifficulty = 'foundational' | 'intermediate' | 'deep_dive';

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
  detail?: string;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
  model: string;
  environment: string;
}

export interface RequirementResult {
  id: string;
  requirement_text: string;
  importance: RequirementImportance;
  status: RequirementStatus;
  weight: number;
  credit: number;
  weighted_points: number;
  evidence_quote: string | null;
  quote_verified: boolean;
  reasoning: string;
  sort_order: number;
}

export interface ScoreBreakdown {
  must_have_weight: number;
  nice_to_have_weight: number;
  met_credit: number;
  partial_credit: number;
  missing_credit: number;
  total_requirements: number;
  must_have_count: number;
  nice_to_have_count: number;
  met_count: number;
  partial_count: number;
  missing_count: number;
  earned_points: number;
  max_points: number;
  score: number;
  unverified_quote_count: number;
}

export interface InterviewQuestion {
  target_gap: string;
  question: string;
  what_to_listen_for: string;
  difficulty: QuestionDifficulty;
}

export interface ScreeningJobSummary {
  id: string;
  title: string;
  description_text: string;
}

export interface ScreeningResumeSummary {
  id: string;
  filename: string;
  file_size_bytes: number;
  redaction_summary: Record<string, number>;
}

export interface ScreeningDetail {
  id: string;
  job: ScreeningJobSummary;
  resume: ScreeningResumeSummary;
  score: number;
  earned_points: number;
  max_points: number;
  verdict: string;
  summary_reasoning: string;
  strengths: string[];
  gaps: string[];
  interview_questions: InterviewQuestion[];
  model_name: string;
  unverified_quote_count: number;
  breakdown: ScoreBreakdown;
  requirements: RequirementResult[];
  created_at: string;
}

export interface ScreeningListItem {
  id: string;
  job_id: string;
  job_title: string;
  resume_filename: string;
  score: number;
  verdict: string;
  unverified_quote_count: number;
  created_at: string;
}

export interface PaginatedScreenings {
  items: ScreeningListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface RankedCandidate {
  rank: number;
  screening_id: string;
  job_id: string;
  job_title: string;
  resume_filename: string;
  score: number;
  earned_points: number;
  max_points: number;
  verdict: string;
  met_count: number;
  partial_count: number;
  missing_count: number;
  unverified_quote_count: number;
  created_at: string;
}

export interface RoleFilterOption {
  role_key: string;
  role_label: string;
  candidate_count: number;
  top_score: number;
}

export interface OverallRanking {
  selected_role: string | null;
  available_roles: RoleFilterOption[];
  total_candidates: number;
  candidates: RankedCandidate[];
}

export interface JobListItem {
  id: string;
  title: string;
  candidate_count: number;
  top_score: number;
  latest_screened_at: string;
}

export interface JobRanking {
  job_id: string;
  job_title: string;
  description_text: string;
  total_candidates: number;
  candidates: RankedCandidate[];
}

export interface CreateScreeningInput {
  file: File;
  jobDescription: string;
  jobTitle?: string;
}
