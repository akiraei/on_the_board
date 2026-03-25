'use client';

import { Layout } from '@/components/Layout';
import { CalendarView } from '@/components/CalendarView';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useSchedules, useEvents } from '@/lib/hooks';
import { useState } from 'react';

export default function CalendarPage() {
  const { data: schedules, isLoading: schedulesLoading } = useSchedules();
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(
    null
  );
  const { data: events, isLoading: eventsLoading } = useEvents(
    selectedScheduleId || undefined
  );

  if (schedulesLoading) {
    return (
      <Layout>
        <LoadingSpinner size="lg" />
      </Layout>
    );
  }

  const activeSchedules = schedules?.filter((s) => s.is_active) || [];
  const currentSchedule = selectedScheduleId
    ? schedules?.find((s) => s.id === selectedScheduleId)
    : activeSchedules[0];

  // Auto-select first active schedule
  if (!selectedScheduleId && activeSchedules.length > 0) {
    setSelectedScheduleId(activeSchedules[0].id);
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Calendar</h1>
            <p className="text-gray-600 mt-2">
              Visualize your onboarding schedule timeline
            </p>
          </div>
          {activeSchedules.length > 1 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Schedule
              </label>
              <select
                value={selectedScheduleId || ''}
                onChange={(e) => setSelectedScheduleId(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {activeSchedules.map((schedule) => (
                  <option key={schedule.id} value={schedule.id}>
                    {schedule.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {eventsLoading ? (
          <LoadingSpinner size="lg" />
        ) : events && events.length > 0 ? (
          <CalendarView events={events} />
        ) : (
          <div className="text-center py-12">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No events scheduled
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {currentSchedule
                ? `Add events to "${currentSchedule.name}" schedule to see them here.`
                : 'Create a schedule and add events to get started.'}
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
