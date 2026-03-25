import { pool } from '../db/index.js';
import { EventType } from '@ontheboard/types/constants';

export interface UserProgress {
  userId: string;
  userName: string;
  totalEvents: number;
  completedEvents: number;
  pendingEvents: number;
  completionRate: number;
  instanceId: string;
  scheduleName: string;
}

export interface TeamOverview {
  totalUsers: number;
  activeOnboardings: number;
  averageCompletionRate: number;
}

export interface QuestionStats {
  questionId: string;
  questionText: string;
  totalAttempts: number;
  correctCount: number;
  incorrectCount: number;
  incorrectRate: number;
}

export interface QuizStats {
  totalQuizzes: number;
  totalAttempts: number;
  averageScore: number;
  questionStats: QuestionStats[];
}

export interface ScheduleProgress {
  scheduleId: string;
  scheduleName: string;
  totalEvents: number;
  userProgress: Array<{
    userId: string;
    userName: string;
    completedEvents: number;
    completionRate: number;
    startDate: string;
  }>;
}

export interface DelayedUser {
  userId: string;
  userName: string;
  overdueEvents: number;
  instanceId: string;
  scheduleName: string;
}

export interface TodaysTask {
  eventId: string;
  eventTitle: string;
  eventType: EventType;
  eventDescription: string | null;
  scheduledDate: string;
  status: string;
  instanceId: string;
  scheduleName: string;
  durationMinutes: number | null;
  timeOfDay: string | null;
}

export interface InstanceProgress {
  instanceId: string;
  userId: string;
  userName: string;
  scheduleName: string;
  startDate: string;
  totalEvents: number;
  completedEvents: number;
  pendingEvents: number;
  completionRate: number;
  overdueEvents: number;
}

/**
 * Get user's onboarding progress
 */
export async function getUserProgress(
  userId: string,
  organizationId: string
): Promise<UserProgress | null> {
  const result = await pool.query(
    `
    SELECT 
      u.id as user_id,
      u.name as user_name,
      oi.id as instance_id,
      s.name as schedule_name,
      COUNT(DISTINCT e.id) as total_events,
      COUNT(DISTINCT CASE WHEN er.status = 'COMPLETED' THEN er.id END) as completed_events
    FROM users u
    JOIN onboarding_instances oi ON oi.user_id = u.id AND oi.status = 'ACTIVE' AND oi.organization_id = $2
    JOIN schedules s ON s.id = oi.schedule_id AND s.organization_id = $2
    LEFT JOIN events e ON e.schedule_id = s.id AND e.deleted_at IS NULL AND e.organization_id = $2
    LEFT JOIN event_results er ON er.onboarding_instance_id = oi.id AND er.event_id = e.id
    WHERE u.id = $1 AND u.organization_id = $2 AND u.deleted_at IS NULL
    GROUP BY u.id, u.name, oi.id, s.name
    `,
    [userId, organizationId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const row = result.rows[0];
  const totalEvents = parseInt(row.total_events);
  const completedEvents = parseInt(row.completed_events);
  const completionRate =
    totalEvents > 0 ? (completedEvents / totalEvents) * 100 : 0;

  return {
    userId: row.user_id,
    userName: row.user_name,
    totalEvents,
    completedEvents,
    pendingEvents: totalEvents - completedEvents,
    completionRate: Math.round(completionRate * 100) / 100,
    instanceId: row.instance_id,
    scheduleName: row.schedule_name,
  };
}

/**
 * Get team-wide overview statistics
 */
export async function getTeamOverview(
  organizationId: string
): Promise<TeamOverview> {
  const result = await pool.query(
    `
    SELECT 
      COUNT(DISTINCT u.id) as total_users,
      COUNT(DISTINCT oi.id) as active_onboardings,
      AVG(
        CASE 
          WHEN event_counts.total > 0 
          THEN (event_counts.completed::float / event_counts.total * 100)
          ELSE 0
        END
      ) as avg_completion_rate
    FROM users u
    LEFT JOIN onboarding_instances oi ON oi.user_id = u.id AND oi.status = 'ACTIVE' AND oi.organization_id = $1
    LEFT JOIN LATERAL (
      SELECT 
        COUNT(DISTINCT e.id) as total,
        COUNT(DISTINCT CASE WHEN er.status = 'COMPLETED' THEN er.id END) as completed
      FROM events e
      LEFT JOIN event_results er ON er.onboarding_instance_id = oi.id AND er.event_id = e.id
      WHERE e.schedule_id = oi.schedule_id AND e.deleted_at IS NULL AND e.organization_id = $1
    ) event_counts ON true
    WHERE u.role = 'USER' AND u.organization_id = $1 AND u.deleted_at IS NULL
    `,
    [organizationId]
  );

  const row = result.rows[0];

  return {
    totalUsers: parseInt(row.total_users) || 0,
    activeOnboardings: parseInt(row.active_onboardings) || 0,
    averageCompletionRate:
      Math.round((parseFloat(row.avg_completion_rate) || 0) * 100) / 100,
  };
}

/**
 * Get quiz statistics including question-level analysis
 */
export async function getQuizStats(organizationId: string): Promise<QuizStats> {
  // Get total quiz events and attempts
  const overviewResult = await pool.query(
    `
    SELECT 
      COUNT(DISTINCT e.id) as total_quizzes,
      COUNT(DISTINCT er.id) as total_attempts,
      AVG(
        CASE 
          WHEN (er.result_data->>'total')::int > 0
          THEN ((er.result_data->>'score')::float / (er.result_data->>'total')::int * 100)
          ELSE 0
        END
      ) as avg_score
    FROM events e
    LEFT JOIN event_results er ON er.event_id = e.id AND er.status = 'COMPLETED' AND er.result_data IS NOT NULL
    WHERE e.type = $1 AND e.organization_id = $2 AND e.deleted_at IS NULL
    `,
    [EventType.QUIZ, organizationId]
  );

  const overview = overviewResult.rows[0];

  // Get question-level statistics
  // Since questions are not directly linked to events, we analyze from result_data
  const questionStatsResult = await pool.query(
    `
    SELECT 
      q.id as question_id,
      q.question_text,
      COUNT(er.id) as total_attempts,
      COUNT(
        CASE 
          WHEN er.result_data->'responses'->q.id::text = to_jsonb(q.correct_answer::text)
          THEN 1 
        END
      ) as correct_count
    FROM questions q
    CROSS JOIN event_results er
    JOIN onboarding_instances oi ON er.onboarding_instance_id = oi.id
    WHERE q.organization_id = $1
      AND q.deleted_at IS NULL
      AND oi.organization_id = $1
      AND er.status = 'COMPLETED' 
      AND er.result_data IS NOT NULL
      AND er.result_data->'responses' ? q.id::text
    GROUP BY q.id, q.question_text
    HAVING COUNT(er.id) > 0
    `,
    [organizationId]
  );

  const questionStats: QuestionStats[] = questionStatsResult.rows.map((row) => {
    const totalAttempts = parseInt(row.total_attempts);
    const correctCount = parseInt(row.correct_count);
    const incorrectCount = totalAttempts - correctCount;
    const incorrectRate =
      totalAttempts > 0 ? (incorrectCount / totalAttempts) * 100 : 0;

    return {
      questionId: row.question_id,
      questionText: row.question_text,
      totalAttempts,
      correctCount,
      incorrectCount,
      incorrectRate: Math.round(incorrectRate * 100) / 100,
    };
  });

  return {
    totalQuizzes: parseInt(overview.total_quizzes) || 0,
    totalAttempts: parseInt(overview.total_attempts) || 0,
    averageScore: Math.round((parseFloat(overview.avg_score) || 0) * 100) / 100,
    questionStats,
  };
}

/**
 * Get progress for a specific schedule
 */
export async function getScheduleProgress(
  scheduleId: string,
  organizationId: string
): Promise<ScheduleProgress | null> {
  // Check if schedule exists
  const scheduleResult = await pool.query(
    `SELECT id, name FROM schedules WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL`,
    [scheduleId, organizationId]
  );

  if (scheduleResult.rows.length === 0) {
    return null;
  }

  const schedule = scheduleResult.rows[0];

  // Get total events in schedule
  const eventsResult = await pool.query(
    `SELECT COUNT(*) as total FROM events WHERE schedule_id = $1 AND organization_id = $2 AND deleted_at IS NULL`,
    [scheduleId, organizationId]
  );

  const totalEvents = parseInt(eventsResult.rows[0].total);

  // Get user progress for this schedule
  const userProgressResult = await pool.query(
    `
    SELECT 
      u.id as user_id,
      u.name as user_name,
      oi.start_date,
      COUNT(DISTINCT CASE WHEN er.status = 'COMPLETED' THEN er.id END) as completed_events
    FROM onboarding_instances oi
    JOIN users u ON u.id = oi.user_id AND u.organization_id = $2 AND u.deleted_at IS NULL
    LEFT JOIN event_results er ON er.onboarding_instance_id = oi.id
    WHERE oi.schedule_id = $1 AND oi.organization_id = $2 AND oi.status = 'ACTIVE'
    GROUP BY u.id, u.name, oi.start_date
    ORDER BY u.name
    `,
    [scheduleId, organizationId]
  );

  const userProgress = userProgressResult.rows.map((row) => {
    const completedEvents = parseInt(row.completed_events);
    const completionRate =
      totalEvents > 0 ? (completedEvents / totalEvents) * 100 : 0;

    return {
      userId: row.user_id,
      userName: row.user_name,
      completedEvents,
      completionRate: Math.round(completionRate * 100) / 100,
      startDate: row.start_date,
    };
  });

  return {
    scheduleId: schedule.id,
    scheduleName: schedule.name,
    totalEvents,
    userProgress,
  };
}

/**
 * Get users with delayed/overdue events
 */
export async function getDelayedUsers(
  organizationId: string
): Promise<DelayedUser[]> {
  const result = await pool.query(
    `
    SELECT 
      u.id as user_id,
      u.name as user_name,
      oi.id as instance_id,
      s.name as schedule_name,
      COUNT(DISTINCT e.id) as overdue_events
    FROM onboarding_instances oi
    JOIN users u ON u.id = oi.user_id AND u.organization_id = $1 AND u.deleted_at IS NULL
    JOIN schedules s ON s.id = oi.schedule_id AND s.organization_id = $1
    JOIN events e ON e.schedule_id = s.id AND e.organization_id = $1 AND e.deleted_at IS NULL
    LEFT JOIN event_results er ON er.onboarding_instance_id = oi.id AND er.event_id = e.id
    WHERE 
      oi.organization_id = $1
      AND oi.status = 'ACTIVE'
      AND (oi.start_date::date + e.days_offset) < CURRENT_DATE
      AND (er.id IS NULL OR er.status != 'COMPLETED')
    GROUP BY u.id, u.name, oi.id, s.name
    HAVING COUNT(DISTINCT e.id) > 0
    ORDER BY COUNT(DISTINCT e.id) DESC
    `,
    [organizationId]
  );

  return result.rows.map((row) => ({
    userId: row.user_id,
    userName: row.user_name,
    overdueEvents: parseInt(row.overdue_events),
    instanceId: row.instance_id,
    scheduleName: row.schedule_name,
  }));
}

/**
 * Get today's tasks for a user
 * MVP Core: "What should I do today?"
 */
export async function getTodaysTasks(
  userId: string,
  organizationId: string
): Promise<TodaysTask[]> {
  const result = await pool.query(
    `
    SELECT 
      e.id as event_id,
      e.title as event_title,
      e.type as event_type,
      e.description as event_description,
      e.duration_minutes,
      e.time_of_day,
      er.status,
      er.scheduled_date,
      oi.id as instance_id,
      s.name as schedule_name
    FROM onboarding_instances oi
    JOIN schedules s ON s.id = oi.schedule_id AND s.organization_id = $2
    JOIN events e ON e.schedule_id = s.id AND e.organization_id = $2 AND e.deleted_at IS NULL
    LEFT JOIN event_results er ON er.onboarding_instance_id = oi.id AND er.event_id = e.id
    WHERE 
      oi.user_id = $1
      AND oi.organization_id = $2
      AND oi.status = 'ACTIVE'
      AND er.scheduled_date::date = CURRENT_DATE
      AND (er.status = 'PENDING' OR er.status IS NULL)
    ORDER BY e.time_of_day NULLS LAST, e.days_offset ASC
    `,
    [userId, organizationId]
  );

  return result.rows.map((row) => ({
    eventId: row.event_id,
    eventTitle: row.event_title,
    eventType: row.event_type as EventType,
    eventDescription: row.event_description,
    scheduledDate: row.scheduled_date,
    status: row.status || 'PENDING',
    instanceId: row.instance_id,
    scheduleName: row.schedule_name,
    durationMinutes: row.duration_minutes,
    timeOfDay: row.time_of_day,
  }));
}

/**
 * Get progress for a specific onboarding instance
 * MVP Core: Progress tracking
 */
export async function getInstanceProgress(
  instanceId: string,
  userId: string,
  userRole: string,
  organizationId: string
): Promise<InstanceProgress | null> {
  // First verify access: user owns instance OR user is MANAGER
  const instanceCheck = await pool.query(
    `
    SELECT oi.id, oi.user_id, oi.start_date, u.name as user_name, s.name as schedule_name
    FROM onboarding_instances oi
    JOIN users u ON u.id = oi.user_id
    JOIN schedules s ON s.id = oi.schedule_id
    WHERE oi.id = $1 AND oi.organization_id = $2
    `,
    [instanceId, organizationId]
  );

  if (instanceCheck.rows.length === 0) {
    return null;
  }

  const instance = instanceCheck.rows[0];

  // Check authorization
  if (userRole !== 'MANAGER' && instance.user_id !== userId) {
    return null;
  }

  // Get completion stats
  const statsResult = await pool.query(
    `
    SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN er.status = 'COMPLETED' THEN 1 END) as completed,
      COUNT(CASE WHEN er.status = 'PENDING' THEN 1 END) as pending,
      COUNT(CASE 
        WHEN er.status = 'PENDING' 
        AND er.scheduled_date < CURRENT_DATE 
        THEN 1 
      END) as overdue
    FROM event_results er
    WHERE er.onboarding_instance_id = $1
    `,
    [instanceId]
  );

  const stats = statsResult.rows[0];
  const total = parseInt(stats.total) || 0;
  const completed = parseInt(stats.completed) || 0;
  const pending = parseInt(stats.pending) || 0;
  const overdue = parseInt(stats.overdue) || 0;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    instanceId,
    userId: instance.user_id,
    userName: instance.user_name,
    scheduleName: instance.schedule_name,
    startDate: instance.start_date,
    totalEvents: total,
    completedEvents: completed,
    pendingEvents: pending,
    completionRate,
    overdueEvents: overdue,
  };
}
