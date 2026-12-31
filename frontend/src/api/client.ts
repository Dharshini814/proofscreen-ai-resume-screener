import type {
  ApiErrorBody,
  CreateScreeningInput,
  HealthResponse,
  JobListItem,
  JobRanking,
  OverallRanking,
  PaginatedScreenings,
  ScreeningDetail,
} from '../types/api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = 'api_error') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function parseError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ApiErrorBody;
    const message =
      body.error?.message ??
      (typeof body.detail === 'string' ? body.detail : null) ??
      `Request failed (${response.status}).`;
    return new ApiError(message, response.status, body.error?.code ?? 'api_error');
  } catch {
    return new ApiError(
      `Request failed with status ${response.status}. Please try again.`,
      response.status,
    );
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(
      'Unable to reach the server. Check that the backend is running and try again.',
      0,
      'network_error',
    );
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  return (await response.json()) as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health');
}

export async function createScreening(input: CreateScreeningInput): Promise<ScreeningDetail> {
  const formData = new FormData();
  formData.append('file', input.file);
  formData.append('job_description', input.jobDescription);
  if (input.jobTitle && input.jobTitle.trim().length > 0) {
    formData.append('job_title', input.jobTitle.trim());
  }

  return requestJson<ScreeningDetail>('/screenings', {
    method: 'POST',
    body: formData,
  });
}

export async function fetchScreenings(page: number, pageSize = 10): Promise<PaginatedScreenings> {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  return requestJson<PaginatedScreenings>(`/screenings?${params.toString()}`);
}

export async function fetchScreeningById(id: string): Promise<ScreeningDetail> {
  return requestJson<ScreeningDetail>(`/screenings/${encodeURIComponent(id)}`);
}

export function getScreeningResumeUrl(id: string): string {
  return `${API_BASE_URL}/screenings/${encodeURIComponent(id)}/resume`;
}

export async function deleteScreening(id: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/screenings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please check your connection and try again.',
      0,
      'network_error',
    );
  }

  if (!response.ok) {
    throw await parseError(response);
  }
}

export async function fetchOverallRanking(role?: string | null): Promise<OverallRanking> {
  const query = role && role.trim().length > 0 ? `?role=${encodeURIComponent(role.trim())}` : '';
  return requestJson<OverallRanking>(`/rankings${query}`);
}

export async function fetchJobs(): Promise<JobListItem[]> {
  return requestJson<JobListItem[]>('/jobs');
}

export async function fetchJobRanking(jobId: string): Promise<JobRanking> {
  return requestJson<JobRanking>(`/jobs/${encodeURIComponent(jobId)}/ranking`);
}
