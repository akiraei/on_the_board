'use client';

import { useMemo } from 'react';
import { Card, CardContent } from './Card';
import type { Event } from '@ontheboard/types';

interface CalendarViewProps {
  events: Event[];
  startDate?: Date;
}

export function CalendarView({
  events,
  startDate = new Date(),
}: CalendarViewProps) {
  // Group events by days_offset
  const eventsByDay = useMemo(() => {
    const grouped: { [key: number]: Event[] } = {};
    events.forEach((event) => {
      if (!grouped[event.days_offset]) {
        grouped[event.days_offset] = [];
      }
      grouped[event.days_offset].push(event);
    });
    return grouped;
  }, [events]);

  const maxDay = Math.max(...Object.keys(eventsByDay).map(Number), 30);
  const weeks = Math.ceil((maxDay + 1) / 7);

  const getEventColor = (type: string) => {
    switch (type) {
      case 'QUIZ':
        return 'bg-purple-100 border-purple-300 text-purple-800';
      case 'MEETING':
        return 'bg-blue-100 border-blue-300 text-blue-800';
      case 'TASK':
        return 'bg-green-100 border-green-300 text-green-800';
      default:
        return 'bg-gray-100 border-gray-300 text-gray-800';
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'QUIZ':
        return '📝';
      case 'MEETING':
        return '👥';
      case 'TASK':
        return '✓';
      default:
        return '📌';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Onboarding Timeline
        </h3>
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center">
            <div className="w-3 h-3 rounded-full bg-purple-300 mr-1"></div>
            <span>Quiz</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 rounded-full bg-blue-300 mr-1"></div>
            <span>Meeting</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 rounded-full bg-green-300 mr-1"></div>
            <span>Task</span>
          </div>
        </div>
      </div>

      {/* Week by week view */}
      {Array.from({ length: weeks }).map((_, weekIndex) => {
        const weekStart = weekIndex * 7;
        const weekEnd = Math.min(weekStart + 6, maxDay);

        return (
          <Card key={weekIndex}>
            <CardContent>
              <div className="mb-4">
                <h4 className="text-md font-semibold text-gray-800">
                  Week {weekIndex + 1} (Day {weekStart} - Day {weekEnd})
                </h4>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 7 }).map((_, dayIndex) => {
                  const dayOffset = weekStart + dayIndex;
                  const dayEvents = eventsByDay[dayOffset] || [];
                  const date = new Date(startDate);
                  date.setDate(date.getDate() + dayOffset);

                  if (dayOffset > maxDay) {
                    return (
                      <div
                        key={dayIndex}
                        className="min-h-[120px] bg-gray-50 rounded-lg p-2"
                      >
                        <div className="text-xs text-gray-400 font-medium mb-1">
                          Day {dayOffset}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={dayIndex}
                      className={`min-h-[120px] border-2 rounded-lg p-2 ${
                        dayEvents.length > 0
                          ? 'border-blue-200 bg-blue-50'
                          : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="text-xs font-medium text-gray-700 mb-1">
                        Day {dayOffset}
                      </div>
                      <div className="text-xs text-gray-500 mb-2">
                        {date.toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                      <div className="space-y-1">
                        {dayEvents
                          .sort((a, b) => {
                            const timeA = a.time_of_day || '00:00';
                            const timeB = b.time_of_day || '00:00';
                            return timeA.localeCompare(timeB);
                          })
                          .map((event) => (
                            <div
                              key={event.id}
                              className={`text-xs p-1 rounded border ${getEventColor(
                                event.type
                              )}`}
                              title={`${event.title}${
                                event.time_of_day
                                  ? ` at ${event.time_of_day}`
                                  : ''
                              }`}
                            >
                              <div className="flex items-center space-x-1">
                                <span>{getEventIcon(event.type)}</span>
                                <span className="truncate font-medium">
                                  {event.title}
                                </span>
                              </div>
                              {event.time_of_day && (
                                <div className="text-xs opacity-75 mt-0.5">
                                  {event.time_of_day}
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Timeline view */}
      <Card>
        <CardContent>
          <h4 className="text-md font-semibold text-gray-800 mb-4">
            Event Timeline
          </h4>
          <div className="space-y-2">
            {events
              .sort((a, b) => {
                if (a.days_offset !== b.days_offset) {
                  return a.days_offset - b.days_offset;
                }
                const timeA = a.time_of_day || '00:00';
                const timeB = b.time_of_day || '00:00';
                return timeA.localeCompare(timeB);
              })
              .map((event, index) => {
                const date = new Date(startDate);
                date.setDate(date.getDate() + event.days_offset);

                return (
                  <div key={event.id} className="flex items-start">
                    <div className="flex-shrink-0 w-16 text-sm text-gray-600 font-medium">
                      Day {event.days_offset}
                    </div>
                    <div className="flex-shrink-0">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            event.type === 'QUIZ'
                              ? 'bg-purple-400'
                              : event.type === 'MEETING'
                                ? 'bg-blue-400'
                                : 'bg-green-400'
                          }`}
                        ></div>
                        {index < events.length - 1 && (
                          <div className="w-0.5 h-12 bg-gray-300"></div>
                        )}
                      </div>
                    </div>
                    <div className="flex-1 ml-4 pb-8">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-lg">
                              {getEventIcon(event.type)}
                            </span>
                            <h5 className="text-sm font-semibold text-gray-900">
                              {event.title}
                            </h5>
                            <span
                              className={`px-2 py-0.5 text-xs font-medium rounded ${getEventColor(
                                event.type
                              )}`}
                            >
                              {event.type}
                            </span>
                          </div>
                          {event.description && (
                            <p className="text-sm text-gray-600 mt-1">
                              {event.description}
                            </p>
                          )}
                          <div className="flex items-center space-x-3 mt-2 text-xs text-gray-500">
                            <span>
                              📅{' '}
                              {date.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                            {event.time_of_day && (
                              <span>⏰ {event.time_of_day}</span>
                            )}
                            {event.duration_minutes && (
                              <span>⏱️ {event.duration_minutes} min</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
