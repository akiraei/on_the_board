'use client';

import { useState } from 'react';
import { Layout } from '@/components/Layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import {
  useQuestions,
  useCreateQuestion,
  useUpdateQuestion,
  useDeleteQuestion,
} from '@/lib/hooks';
import type { Question } from '@ontheboard/types';

export default function QuestionsPage() {
  const { data: questionsData, isLoading } = useQuestions({ limit: 100 });
  const createQuestion = useCreateQuestion();
  const updateQuestion = useUpdateQuestion();
  const deleteQuestion = useDeleteQuestion();

  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    question_type: 'quiz',
    question_text: '',
    choices: ['', '', '', ''],
    correct_answer: '',
    points: 10,
  });

  const questions = questionsData?.data || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const filteredChoices = formData.choices.filter((c) => c.trim() !== '');

      await createQuestion.mutateAsync({
        question_type: formData.question_type,
        question_text: formData.question_text,
        choices: filteredChoices,
        correct_answer: formData.correct_answer,
        points: formData.points,
      });

      setIsCreating(false);
      setFormData({
        question_type: 'quiz',
        question_text: '',
        choices: ['', '', '', ''],
        correct_answer: '',
        points: 10,
      });
    } catch (error) {
      console.error('Failed to create question:', error);
    }
  };

  const handleEdit = (question: Question) => {
    setEditingId(question.id);
    setFormData({
      question_type: question.question_type,
      question_text: question.question_text,
      choices: question.choices || ['', '', '', ''],
      correct_answer: question.correct_answer,
      points: question.points || 10,
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;

    try {
      const filteredChoices = formData.choices.filter((c) => c.trim() !== '');

      await updateQuestion.mutateAsync({
        id: editingId,
        data: {
          question_type: formData.question_type,
          question_text: formData.question_text,
          choices: filteredChoices,
          correct_answer: formData.correct_answer,
          points: formData.points,
        },
      });

      setEditingId(null);
      setFormData({
        question_type: 'quiz',
        question_text: '',
        choices: ['', '', '', ''],
        correct_answer: '',
        points: 10,
      });
    } catch (error) {
      console.error('Failed to update question:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      await deleteQuestion.mutateAsync(id);
    } catch (error) {
      console.error('Failed to delete question:', error);
    }
  };

  const handleCancel = () => {
    setIsCreating(false);
    setEditingId(null);
    setFormData({
      question_type: 'quiz',
      question_text: '',
      choices: ['', '', '', ''],
      correct_answer: '',
      points: 10,
    });
  };

  const updateChoice = (index: number, value: string) => {
    const newChoices = [...formData.choices];
    newChoices[index] = value;
    setFormData({ ...formData, choices: newChoices });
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
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Questions Bank</h1>
          {!isCreating && !editingId && (
            <Button onClick={() => setIsCreating(true)}>+ New Question</Button>
          )}
        </div>

        {/* Create/Edit Form */}
        {(isCreating || editingId) && (
          <Card>
            <CardHeader>
              <CardTitle>
                {isCreating ? 'Create New Question' : 'Edit Question'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={isCreating ? handleCreate : handleUpdate}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type
                  </label>
                  <select
                    value={formData.question_type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        question_type: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="quiz">Quiz</option>
                    <option value="meeting">Meeting</option>
                    <option value="checkin">Check-in</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Question Text *
                  </label>
                  <textarea
                    value={formData.question_text}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        question_text: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    required
                  />
                </div>

                {formData.question_type === 'quiz' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Answer Choices
                      </label>
                      <div className="space-y-2">
                        {formData.choices.map((choice, index) => (
                          <Input
                            key={index}
                            value={choice}
                            onChange={(e) =>
                              updateChoice(index, e.target.value)
                            }
                            placeholder={`Choice ${index + 1}`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Correct Answer *
                      </label>
                      <Input
                        value={formData.correct_answer}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            correct_answer: e.target.value,
                          })
                        }
                        placeholder="Enter the correct answer"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Points
                      </label>
                      <Input
                        type="number"
                        value={formData.points}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            points: parseInt(e.target.value) || 0,
                          })
                        }
                        min="1"
                      />
                    </div>
                  </>
                )}

                <div className="flex gap-2">
                  <Button
                    type="submit"
                    isLoading={
                      createQuestion.isPending || updateQuestion.isPending
                    }
                  >
                    {isCreating ? 'Create' : 'Update'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCancel}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Questions List */}
        <div className="space-y-4">
          {questions.length === 0 ? (
            <Card>
              <CardContent>
                <p className="text-center text-gray-500 py-8">
                  No questions yet. Create your first question!
                </p>
              </CardContent>
            </Card>
          ) : (
            questions.map((question) => (
              <Card key={question.id}>
                <CardContent>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {question.question_type}
                        </span>
                        {question.points && (
                          <span className="text-sm text-gray-500">
                            {question.points} points
                          </span>
                        )}
                      </div>
                      <p className="text-lg font-medium text-gray-900 mb-2">
                        {question.question_text}
                      </p>
                      {question.choices && question.choices.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {question.choices.map((choice, idx) => (
                            <div
                              key={idx}
                              className={`text-sm px-3 py-1 rounded ${
                                choice === question.correct_answer
                                  ? 'bg-green-50 text-green-700 font-medium'
                                  : 'text-gray-600'
                              }`}
                            >
                              {String.fromCharCode(65 + idx)}. {choice}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEdit(question)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleDelete(question.id)}
                        isLoading={deleteQuestion.isPending}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {questionsData && questionsData.total > questions.length && (
          <div className="text-center text-sm text-gray-500">
            Showing {questions.length} of {questionsData.total} questions
          </div>
        )}
      </div>
    </Layout>
  );
}
