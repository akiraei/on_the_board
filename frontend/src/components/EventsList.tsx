'use client';

import { useState } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Card, CardHeader, CardTitle, CardContent } from './Card';
import {
  useEvents,
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
} from '@/lib/hooks';
import type { Event, EventType } from '@ontheboard/types';

interface EventsListProps {
  scheduleId: string;
  onClose: () => void;
}

export function EventsList({ scheduleId, onClose }: EventsListProps) {
  const { data: events, isLoading } = useEvents(scheduleId);
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'TASK' as EventType,
    days_offset: 0,
    time_of_day: '',
    duration_minutes: 30,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createEvent.mutateAsync({
        schedule_id: scheduleId,
        title: formData.title,
        description: formData.description || undefined,
        type: formData.type,
        days_offset: formData.days_offset,
        time_of_day: formData.time_of_day || undefined,
        duration_minutes: formData.duration_minutes,
      });
      setIsCreating(false);
      resetForm();
    } catch (error) {
      console.error('Failed to create event:', error);
    }
  };

  const handleUpdate = async (id: string, e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateEvent.mutateAsync({
        id,
        data: {
          title: formData.title,
          description: formData.description || undefined,
          type: formData.type,
          days_offset: formData.days_offset,
          time_of_day: formData.time_of_day || undefined,
          duration_minutes: formData.duration_minutes,
        },
      });
      setEditingId(null);
      resetForm();
    } catch (error) {
      console.error('Failed to update event:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this event?')) {
      return;
    }
    try {
      await deleteEvent.mutateAsync(id);
    } catch (error) {
      console.error('Failed to delete event:', error);
    }
  };

  const handleEdit = (event: Event) => {
    setEditingId(event.id);
    setFormData({
      title: event.title,
      description: event.description || '',
      type: event.type,
      days_offset: event.days_offset,
      time_of_day: event.time_of_day || '',
      duration_minutes: event.duration_minutes || 30,
    });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'TASK',
      days_offset: 0,
      time_of_day: '',
      duration_minutes: 30,
    });
  };

  const getEventIcon = (type: EventType) => {
    switch (type) {
      case 'QUIZ':
        return '📝';
      case 'MEETING':
        return '👥';
      case 'TASK':
        return '✓';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white">
          <h2 className="text-2xl font-bold text-gray-900">Manage Events</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          <Button onClick={() => setIsCreating(true)} disabled={isCreating}>
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            Add Event
          </Button>

          {isCreating && (
            <Card>
              <CardHeader>
                <CardTitle>Create New Event</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreate} className="space-y-4">
                  <Input
                    label="Title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    required
                    placeholder="e.g., Complete security training"
                  />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                      placeholder="Event details..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Type
                      </label>
                      <select
                        value={formData.type}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            type: e.target.value as EventType,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="TASK">Task</option>
                        <option value="QUIZ">Quiz</option>
                        <option value="MEETING">Meeting</option>
                      </select>
                    </div>
                    <Input
                      label="Days Offset"
                      type="number"
                      value={formData.days_offset}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          days_offset: parseInt(e.target.value),
                        })
                      }
                      required
                      placeholder="0"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Time of Day (HH:MM)"
                      type="time"
                      value={formData.time_of_day}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          time_of_day: e.target.value,
                        })
                      }
                      placeholder="09:00"
                    />
                    <Input
                      label="Duration (minutes)"
                      type="number"
                      value={formData.duration_minutes}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          duration_minutes: parseInt(e.target.value),
                        })
                      }
                      placeholder="30"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button type="submit" isLoading={createEvent.isLoading}>
                      Create
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsCreating(false);
                        resetForm();
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {isLoading ? (
            <div className="text-center py-8">Loading events...</div>
          ) : events && events.length > 0 ? (
            <div className="space-y-4">
              {events
                .sort((a, b) => a.days_offset - b.days_offset)
                .map((event) => (
                  <Card key={event.id}>
                    <CardContent>
                      {editingId === event.id ? (
                        <form
                          onSubmit={(e) => handleUpdate(event.id, e)}
                          className="space-y-4"
                        >
                          <Input
                            label="Title"
                            value={formData.title}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                title: e.target.value,
                              })
                            }
                            required
                          />
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Type
                              </label>
                              <select
                                value={formData.type}
                                onChange={(e) =>
                                  setFormData({
                                    ...formData,
                                    type: e.target.value as EventType,
                                  })
                                }
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="TASK">Task</option>
                                <option value="QUIZ">Quiz</option>
                                <option value="MEETING">Meeting</option>
                              </select>
                            </div>
                            <Input
                              label="Days Offset"
                              type="number"
                              value={formData.days_offset}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  days_offset: parseInt(e.target.value),
                                })
                              }
                              required
                            />
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              type="submit"
                              isLoading={updateEvent.isLoading}
                            >
                              Save
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setEditingId(null);
                                resetForm();
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-4">
                            <div className="text-2xl">
                              {getEventIcon(event.type)}
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">
                                {event.title}
                              </h3>
                              {event.description && (
                                <p className="text-gray-600 mt-1">
                                  {event.description}
                                </p>
                              )}
                              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                <span>Day {event.days_offset}</span>
                                {event.time_of_day && (
                                  <span>⏰ {event.time_of_day}</span>
                                )}
                                {event.duration_minutes && (
                                  <span>⏱️ {event.duration_minutes}min</span>
                                )}
                                <span className="uppercase text-xs font-medium">
                                  {event.type}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(event)}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDelete(event.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
            </div>
          ) : (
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
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    No events yet
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Add events to build your onboarding schedule.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
