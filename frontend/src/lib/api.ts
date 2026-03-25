// API client for backend communication

import type {
  ApiResponse,
  LoginRequest,
  LoginResponse,
  User,
  Schedule,
  CreateScheduleRequest,
  UpdateScheduleRequest,
  Event,
  CreateEventRequest,
  UpdateEventRequest,
  OnboardingInstance,
  CreateOnboardingInstanceRequest,
  UpdateOnboardingInstanceRequest,
  DashboardStatsResponse,
  UserProgressResponse,
  TodayEventsResponse,
  CompleteEventRequest,
  Question,
  CreateQuestionRequest,
  UpdateQuestionRequest,
  PaginatedResponse,
} from '@ontheboard/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiClient {
  private token: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('token');
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: 'An error occurred',
      }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await this.request<ApiResponse<LoginResponse>>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    if (response.data) {
      this.setToken(response.data.token);
    }
    return response.data!;
  }

  async devLogin(
    email: string,
    role: 'STAFF' | 'MANAGER' | 'USER' = 'USER'
  ): Promise<LoginResponse> {
    const response = await this.request<ApiResponse<LoginResponse>>(
      '/api/auth/dev-login',
      {
        method: 'POST',
        body: JSON.stringify({ email, role }),
      }
    );
    if (response.data) {
      this.setToken(response.data.token);
    }
    return response.data!;
  }

  async logout(): Promise<void> {
    this.clearToken();
  }

  async getMe(): Promise<User> {
    const response = await this.request<ApiResponse<User>>('/api/auth/me');
    return response.data!;
  }

  // Schedules
  async getSchedules(): Promise<Schedule[]> {
    const response =
      await this.request<ApiResponse<Schedule[]>>('/api/app/schedules');
    return response.data!;
  }

  async getSchedule(id: string): Promise<Schedule> {
    const response = await this.request<ApiResponse<Schedule>>(
      `/api/app/schedules/${id}`
    );
    return response.data!;
  }

  async createSchedule(data: CreateScheduleRequest): Promise<Schedule> {
    const response = await this.request<ApiResponse<Schedule>>(
      '/api/app/schedules',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    return response.data!;
  }

  async updateSchedule(
    id: string,
    data: UpdateScheduleRequest
  ): Promise<Schedule> {
    const response = await this.request<ApiResponse<Schedule>>(
      `/api/app/schedules/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    );
    return response.data!;
  }

  async deleteSchedule(id: string): Promise<void> {
    await this.request(`/api/app/schedules/${id}`, {
      method: 'DELETE',
    });
  }

  // Events
  async getEvents(scheduleId: string): Promise<Event[]> {
    const response = await this.request<ApiResponse<Event[]>>(
      `/api/app/schedules/${scheduleId}/events`
    );
    return response.data!;
  }

  async createEvent(
    scheduleId: string,
    data: CreateEventRequest
  ): Promise<Event> {
    const response = await this.request<ApiResponse<Event>>(
      `/api/app/schedules/${scheduleId}/events`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    return response.data!;
  }

  async updateEvent(eventId: string, data: UpdateEventRequest): Promise<Event> {
    const response = await this.request<ApiResponse<Event>>(
      `/api/app/events/${eventId}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    );
    return response.data!;
  }

  async deleteEvent(eventId: string): Promise<void> {
    await this.request(`/api/app/events/${eventId}`, {
      method: 'DELETE',
    });
  }

  // Onboarding Instances
  async getOnboardingInstances(): Promise<OnboardingInstance[]> {
    const response = await this.request<ApiResponse<OnboardingInstance[]>>(
      '/api/app/onboarding-instances'
    );
    return response.data!;
  }

  async createOnboardingInstance(
    data: CreateOnboardingInstanceRequest
  ): Promise<OnboardingInstance> {
    const response = await this.request<ApiResponse<OnboardingInstance>>(
      '/api/app/onboarding-instances',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    return response.data!;
  }

  async updateOnboardingInstance(
    id: string,
    data: UpdateOnboardingInstanceRequest
  ): Promise<OnboardingInstance> {
    const response = await this.request<ApiResponse<OnboardingInstance>>(
      `/api/app/onboarding-instances/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    );
    return response.data!;
  }

  // Questions
  async getQuestions(params?: {
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResponse<Question>> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.offset) queryParams.append('offset', params.offset.toString());

    const url = `/api/app/questions${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response =
      await this.request<ApiResponse<PaginatedResponse<Question>>>(url);
    return response.data!;
  }

  async getQuestion(id: string): Promise<Question> {
    const response = await this.request<ApiResponse<Question>>(
      `/api/app/questions/${id}`
    );
    return response.data!;
  }

  async createQuestion(data: CreateQuestionRequest): Promise<Question> {
    const response = await this.request<ApiResponse<Question>>(
      '/api/app/questions',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    return response.data!;
  }

  async updateQuestion(
    id: string,
    data: UpdateQuestionRequest
  ): Promise<Question> {
    const response = await this.request<ApiResponse<Question>>(
      `/api/app/questions/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    );
    return response.data!;
  }

  async deleteQuestion(id: string): Promise<void> {
    await this.request(`/api/app/questions/${id}`, {
      method: 'DELETE',
    });
  }

  // Dashboard
  // TODO: Backend에 /api/app/dashboard 엔드포인트 구현 필요
  async getDashboardStats(): Promise<DashboardStatsResponse> {
    const response = await this.request<ApiResponse<DashboardStatsResponse>>(
      '/api/app/dashboard/stats'
    );
    return response.data!;
  }

  async getUserProgress(): Promise<UserProgressResponse[]> {
    const response = await this.request<ApiResponse<UserProgressResponse[]>>(
      '/api/app/dashboard/users/progress'
    );
    return response.data!;
  }

  // Today's Events
  // TODO: Backend에 /api/app/events/today 엔드포인트 구현 필요
  async getTodayEvents(): Promise<TodayEventsResponse> {
    const response = await this.request<ApiResponse<TodayEventsResponse>>(
      '/api/app/events/today'
    );
    return response.data!;
  }

  async completeEvent(data: CompleteEventRequest): Promise<void> {
    await this.request('/api/app/events/complete', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const apiClient = new ApiClient();
