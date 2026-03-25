// Auth utilities and context

import { createContext, useContext } from 'react';
import type { User } from '@ontheboard/types';

export interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (googleToken: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
