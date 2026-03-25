'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleCallback = async () => {
      const token = searchParams.get('token');
      const error = searchParams.get('error');
      const message = searchParams.get('message');

      // Handle errors
      if (error) {
        let errorMessage = 'Authentication failed';

        if (error === 'not_invited') {
          errorMessage =
            message ||
            'This email has not been invited. Please contact an administrator.';
        } else if (error === 'invitation_expired') {
          errorMessage =
            message ||
            'Your invitation has expired. Please request a new invitation.';
        } else if (error === 'auth_failed') {
          errorMessage = 'Google authentication failed. Please try again.';
        } else if (error === 'no_user') {
          errorMessage = 'Failed to retrieve user information.';
        } else if (error === 'server_error') {
          errorMessage = 'Server error occurred. Please try again later.';
        }

        router.push(`/login?error=${encodeURIComponent(errorMessage)}`);
        return;
      }

      // Handle successful authentication
      if (token) {
        try {
          // Store token
          apiClient.setToken(token);

          // Get user info to determine redirect
          const user = await apiClient.getMe();

          // Redirect based on role
          if (user.role === 'STAFF') {
            router.push('/backoffice');
          } else if (user.role === 'MANAGER') {
            router.push('/dashboard');
          } else {
            router.push('/today');
          }
        } catch (err) {
          console.error('Failed to get user info:', err);
          router.push('/login?error=Failed to retrieve user information');
        }
      } else {
        // No token and no error - something went wrong
        router.push('/login?error=Invalid authentication response');
      }
    };

    handleCallback();
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="text-center">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-gray-600">Completing sign in...</p>
      </div>
    </div>
  );
}
