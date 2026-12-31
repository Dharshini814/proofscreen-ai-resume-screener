import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createScreening,
  deleteScreening,
  fetchHealth,
  fetchJobRanking,
  fetchJobs,
  fetchOverallRanking,
  fetchScreeningById,
  fetchScreenings,
} from './client';
import type { CreateScreeningInput } from '../types/api';

export const queryKeys = {
  health: ['health'] as const,
  screenings: (page: number, pageSize: number) => ['screenings', page, pageSize] as const,
  screening: (id: string) => ['screening', id] as const,
  jobs: ['jobs'] as const,
  rankings: (role: string | null) => ['rankings', role ?? 'all'] as const,
  jobRanking: (jobId: string) => ['job-ranking', jobId] as const,
};

export function useOverallRankingQuery(role: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.rankings(role),
    queryFn: () => fetchOverallRanking(role),
    enabled,
  });
}

export function useJobsQuery() {
  return useQuery({
    queryKey: queryKeys.jobs,
    queryFn: fetchJobs,
  });
}

export function useHealthQuery() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: fetchHealth,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useScreeningsQuery(page: number, pageSize = 10) {
  return useQuery({
    queryKey: queryKeys.screenings(page, pageSize),
    queryFn: () => fetchScreenings(page, pageSize),
    placeholderData: (previous) => previous,
  });
}

export function useScreeningQuery(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.screening(id ?? ''),
    queryFn: () => fetchScreeningById(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useJobRankingQuery(jobId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.jobRanking(jobId ?? ''),
    queryFn: () => fetchJobRanking(jobId ?? ''),
    enabled: Boolean(jobId),
  });
}

export function useCreateScreeningMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateScreeningInput) => createScreening(input),
    onSuccess: (created) => {
      queryClient.setQueryData(queryKeys.screening(created.id), created);
      void queryClient.invalidateQueries({ queryKey: ['screenings'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs });
      void queryClient.invalidateQueries({ queryKey: ['rankings'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobRanking(created.job.id) });
    },
  });
}

export function useDeleteScreeningMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteScreening(id),
    onSuccess: (_data, deletedId) => {
      queryClient.removeQueries({ queryKey: queryKeys.screening(deletedId) });
      void queryClient.invalidateQueries({ queryKey: ['screenings'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs });
      void queryClient.invalidateQueries({ queryKey: ['rankings'] });
      void queryClient.invalidateQueries({ queryKey: ['job-ranking'] });
    },
  });
}
