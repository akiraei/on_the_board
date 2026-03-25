'use client';

import { useState } from 'react';
import { Layout } from '@/components/Layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { EventsList } from '@/components/EventsList';
import {
  useSchedules,
  useCreateSchedule,
  useUpdateSchedule,
  useDeleteSchedule,
} from '@/lib/hooks';
import type { Schedule } from '@ontheboard/types';

export default function SchedulesPage() {
  const { data: schedules, isLoading } = useSchedules();
  const createSchedule = useCreateSchedule();
  const updateSchedule = useUpdateSchedule();
  const deleteSchedule = useDeleteSchedule();

  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(
    null
  );
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createSchedule.mutateAsync({
        name: formData.name,
        description: formData.description || undefined,
      });
      setIsCreating(false);
      setFormData({ name: '', description: '' });
    } catch (error) {
      console.error('Failed to create schedule:', error);
    }
  };

  const handleEdit = (schedule: Schedule) => {
    setEditingId(schedule.id);
    setFormData({
      name: schedule.name,
      description: schedule.description || '',
    });
  };

  const handleUpdate = async (id: string, e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSchedule.mutateAsync({
        id,
        data: {
          name: formData.name,
          description: formData.description || undefined,
        },
      });
      setEditingId(null);
      setFormData({ name: '', description: '' });
    } catch (error) {
      console.error('Failed to update schedule:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) {
      return;
    }
    try {
      await deleteSchedule.mutateAsync(id);
    } catch (error) {
      console.error('Failed to delete schedule:', error);
    }
  };

  const handleToggleActive = async (schedule: Schedule) => {
    try {
      await updateSchedule.mutateAsync({
        id: schedule.id,
        data: {
          is_active: !schedule.is_active,
        },
      });
    } catch (error) {
      console.error('Failed to toggle schedule:', error);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <LoadingSpinner size="lg" />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Schedules</h1>
          <Button onClick={() => setIsCreating(true)}>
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
            New Schedule
          </Button>
        </div>

        {/* Create Form */}
        {isCreating && (
          <Card>
            <CardHeader>
              <CardTitle>Create New Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <Input
                  label="Name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                  placeholder="e.g., Engineering Onboarding"
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="Describe this onboarding schedule..."
                  />
                </div>
                <div className="flex space-x-2">
                  <Button type="submit" isLoading={createSchedule.isPending}>
                    Create
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setIsCreating(false);
                      setFormData({ name: '', description: '' });
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Schedules List */}
        <div className="space-y-4">
          {schedules?.map((schedule) => (
            <Card key={schedule.id}>
              <CardContent>
                {editingId === schedule.id ? (
                  <form
                    onSubmit={(e) => handleUpdate(schedule.id, e)}
                    className="space-y-4"
                  >
                    <Input
                      label="Name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      required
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                      />
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        type="submit"
                        size="sm"
                        isLoading={updateSchedule.isPending}
                      >
                        Save
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingId(null);
                          setFormData({ name: '', description: '' });
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {schedule.name}
                        </h3>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            schedule.is_active
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {schedule.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      {schedule.description && (
                        <p className="text-gray-600 mt-2">
                          {schedule.description}
                        </p>
                      )}
                      <div className="text-sm text-gray-500 mt-2">
                        Created:{' '}
                        {new Date(schedule.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleActive(schedule)}
                      >
                        {schedule.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(schedule)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedScheduleId(schedule.id)}
                      >
                        Manage Events
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(schedule.id)}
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

        {schedules?.length === 0 && !isCreating && (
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
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No schedules
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Get started by creating a new onboarding schedule.
                </p>
                <div className="mt-6">
                  <Button onClick={() => setIsCreating(true)}>
                    Create Schedule
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {selectedScheduleId && (
        <EventsList
          scheduleId={selectedScheduleId}
          onClose={() => setSelectedScheduleId(null)}
        />
      )}
    </Layout>
  );
}
