// QuizModal component for taking quizzes

'use client';

import { useState } from 'react';
import { Button } from './Button';
import type { Question } from '@ontheboard/types';

interface QuizModalProps {
  event: {
    id: string;
    title: string;
    description?: string;
    question?: Question;
  };
  onClose: () => void;
  onComplete: (
    eventId: string,
    answers: { answer: string; questionId?: string }
  ) => Promise<void>;
}

export function QuizModal({ event, onClose, onComplete }: QuizModalProps) {
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const question = event.question;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAnswer) {
      alert('Please select an answer');
      return;
    }

    setIsSubmitting(true);
    try {
      await onComplete(event.id, {
        answer: selectedAnswer,
        questionId: question?.id,
      });
    } catch (error) {
      console.error('Failed to submit quiz:', error);
      alert('Failed to submit quiz. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {event.title}
              </h2>
              {event.description && (
                <p className="text-gray-600 mt-1">{event.description}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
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

          {/* Quiz Question */}
          {question ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {question.question_type}
                  </span>
                  {question.points && (
                    <span className="text-sm font-medium text-blue-700">
                      {question.points} points
                    </span>
                  )}
                </div>
                <p className="text-lg font-medium text-gray-900">
                  {question.question_text}
                </p>
              </div>

              {/* Answer Choices */}
              {question.choices && question.choices.length > 0 ? (
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select your answer:
                  </label>
                  {question.choices.map((choice, index) => (
                    <label
                      key={index}
                      className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        selectedAnswer === choice
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="answer"
                        value={choice}
                        checked={selectedAnswer === choice}
                        onChange={(e) => setSelectedAnswer(e.target.value)}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-3 text-gray-900 font-medium">
                        {String.fromCharCode(65 + index)}. {choice}
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your answer:
                  </label>
                  <textarea
                    value={selectedAnswer}
                    onChange={(e) => setSelectedAnswer(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={4}
                    placeholder="Type your answer here..."
                    required
                  />
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  className="flex-1"
                >
                  Submit Answer
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No quiz question available</p>
              <Button onClick={onClose} className="mt-4">
                Close
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
