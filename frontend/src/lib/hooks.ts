// Custom React Query hooks

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './api';
import type {
  CreateScheduleRequest,
  UpdateScheduleRequest,
  CreateEventRequest,
  UpdateEventRequest,
  CreateOnboardingInstanceRequest,
  UpdateOnboardingInstanceRequest,
  CompleteEventRequest,
  CreateQuestionRequest,
  UpdateQuestionRequest,
} from '@ontheboard/types';

// Auth
export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => apiClient.getMe(),
    retry: false,
  });
}

// Schedules
export function useSchedules() {
  return useQuery({
    queryKey: ['schedules'],
    queryFn: () => apiClient.getSchedules(),
  });
}

export function useSchedule(id: string) {
  return useQuery({
    queryKey: ['schedules', id],
    queryFn: () => apiClient.getSchedule(id),
    enabled: !!id,
  });
}

export function useCreateSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateScheduleRequest) => apiClient.createSchedule(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });
}

export function useUpdateSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateScheduleRequest }) =>
      apiClient.updateSchedule(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
      queryClient.invalidateQueries({ queryKey: ['schedules', id] });
    },
  });
}

export function useDeleteSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.deleteSchedule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });
}

// Events
export function useEvents(scheduleId: string) {
  return useQuery({
    queryKey: ['events', scheduleId],
    queryFn: () => apiClient.getEvents(scheduleId),
    enabled: !!scheduleId,
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      scheduleId,
      data,
    }: {
      scheduleId: string;
      data: CreateEventRequest;
    }) => apiClient.createEvent(scheduleId, data),
    onSuccess: (_, { scheduleId }) => {
      queryClient.invalidateQueries({ queryKey: ['events', scheduleId] });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateEventRequest }) =>
      apiClient.updateEvent(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.deleteEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

// Onboarding Instances
export function useOnboardingInstances() {
  return useQuery({
    queryKey: ['onboarding'],
    queryFn: () => apiClient.getOnboardingInstances(),
  });
}

export function useCreateOnboardingInstance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateOnboardingInstanceRequest) =>
      apiClient.createOnboardingInstance(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboarding'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateOnboardingInstance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateOnboardingInstanceRequest;
    }) => apiClient.updateOnboardingInstance(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboarding'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

// Questions
export function useQuestions(params?: { limit?: number; offset?: number }) {
  return useQuery({
    queryKey: ['questions', params],
    queryFn: () => apiClient.getQuestions(params),
  });
}

export function useQuestion(id: string) {
  return useQuery({
    queryKey: ['questions', id],
    queryFn: () => apiClient.getQuestion(id),
    enabled: !!id,
  });
}

export function useCreateQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateQuestionRequest) => apiClient.createQuestion(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
    },
  });
}

export function useUpdateQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateQuestionRequest }) =>
      apiClient.updateQuestion(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      queryClient.invalidateQueries({ queryKey: ['questions', id] });
    },
  });
}

export function useDeleteQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.deleteQuestion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
    },
  });
}

// Dashboard
export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => apiClient.getDashboardStats(),
  });
}

export function useUserProgress() {
  return useQuery({
    queryKey: ['dashboard', 'progress'],
    queryFn: () => apiClient.getUserProgress(),
  });
}

// Today's Events
export function useTodayEvents() {
  return useQuery({
    queryKey: ['events', 'today'],
    queryFn: () => apiClient.getTodayEvents(),
  });
}

export function useCompleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CompleteEventRequest) => apiClient.completeEvent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events', 'today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
