'use client';

import { Layout } from '@/components/Layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/Card';
import { Button } from '@/components/Button';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useTodayEvents, useCompleteEvent } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { EventType } from '@ontheboard/types';
import { QuizModal } from '@/components/QuizModal';

export default function TodayPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { data: todayData, isLoading } = useTodayEvents();
  const completeEvent = useCompleteEvent();
  const [completingEventId, setCompletingEventId] = useState<string | null>(
    null
  );
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [selectedQuizEvent, setSelectedQuizEvent] = useState<any>(null);

  useEffect(() => {
    if (user && user.role === 'MANAGER') {
      router.push('/dashboard');
    }
  }, [user, router]);

  const handleStartQuiz = (event: any) => {
    setSelectedQuizEvent(event);
    setQuizModalOpen(true);
  };

  const handleCompleteQuiz = async (eventId: string, answers: any) => {
    setCompletingEventId(eventId);
    try {
      await completeEvent.mutateAsync({
        event_id: eventId,
        result: answers,
      });
      setQuizModalOpen(false);
      setSelectedQuizEvent(null);
    } catch (error) {
      console.error('Failed to complete quiz:', error);
    } finally {
      setCompletingEventId(null);
    }
  };

  const handleCompleteEvent = async (eventId: string, eventType: EventType) => {
    if (eventType === 'QUIZ') {
      const event = todayData?.events.find((e: any) => e.id === eventId);
      if (event) {
        handleStartQuiz(event);
      }
      return;
    }

    setCompletingEventId(eventId);
    try {
      await completeEvent.mutateAsync({
        event_id: eventId,
      });
    } catch (error) {
      console.error('Failed to complete event:', error);
    } finally {
      setCompletingEventId(null);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <LoadingSpinner size="lg" />
      </Layout>
    );
  }

  if (!todayData) {
    return (
      <Layout>
        <div>Failed to load today's events</div>
      </Layout>
    );
  }

  const getEventIcon = (type: EventType) => {
    switch (type) {
      case 'QUIZ':
        return (
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
            />
          </svg>
        );
      case 'MEETING':
        return (
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        );
      case 'TASK':
        return (
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
        );
    }
  };

  const getEventColor = (type: EventType) => {
    switch (type) {
      case 'QUIZ':
        return 'bg-purple-100 text-purple-600';
      case 'MEETING':
        return 'bg-blue-100 text-blue-600';
      case 'TASK':
        return 'bg-green-100 text-green-600';
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Today's Events</h1>
          <p className="text-gray-600 mt-2">
            {new Date(todayData.date).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>

        {todayData.events.length === 0 ? (
          <Card>
            <CardContent>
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
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No events today
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  You're all caught up! Enjoy your day.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {todayData.events.map(({ event, result }) => (
              <Card key={event.id}>
                <CardContent>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      <div
                        className={`p-3 rounded-lg ${getEventColor(
                          event.type
                        )}`}
                      >
                        {getEventIcon(event.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {event.title}
                          </h3>
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                              result.status === 'COMPLETED'
                                ? 'bg-green-100 text-green-800'
                                : result.status === 'PENDING'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {result.status}
                          </span>
                        </div>
                        {event.description && (
                          <p className="text-gray-600 mt-1">
                            {event.description}
                          </p>
                        )}
                        <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                          {event.time_of_day && (
                            <span>⏰ {event.time_of_day}</span>
                          )}
                          {event.duration_minutes && (
                            <span>⏱️ {event.duration_minutes} min</span>
                          )}
                          <span className="uppercase text-xs font-medium">
                            {event.type}
                          </span>
                        </div>
                      </div>
                    </div>
                    {result.status === 'PENDING' && (
                      <Button
                        onClick={() =>
                          handleCompleteEvent(event.id, event.type)
                        }
                        isLoading={completingEventId === event.id}
                        size="sm"
                      >
                        {event.type === 'QUIZ' ? 'Start Quiz' : 'Complete'}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {quizModalOpen && selectedQuizEvent && (
        <QuizModal
          event={selectedQuizEvent}
          onClose={() => {
            setQuizModalOpen(false);
            setSelectedQuizEvent(null);
          }}
          onComplete={handleCompleteQuiz}
        />
      )}
    </Layout>
  );
}
