'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import axiosInstance from './axios';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  isAdmin: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, fullName: string, password: string, refCode?: string, referredByUserId?: BigInt) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUserData: (userData: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const userJson = localStorage.getItem('authUser');

    if (token && userJson) {
      try {
        const userData = JSON.parse(userJson);
        setUser(userData);
      } catch (error) {
        console.error('Failed to parse user data:', error);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('authUser');
      }
    }

    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await axiosInstance.post('/api/v1/auth/login', {
      email,
      password,
    });

    // Save tokens and user info to localStorage
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('authUser', JSON.stringify(data.user));

    setUser(data.user);
  };

  const register = async (email: string, fullName: string, password: string, refCode?: string, referredByUserId?: BigInt) => {
    const payload: any = {
      email,
      fullName,
      password,
    };

    if (refCode) {
      payload.referredByUserId = parseInt(refCode);
    } else if (referredByUserId) {
      payload.referredByUserId = Number(referredByUserId);
    }

    await axiosInstance.post('/api/v1/auth/register', payload);
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('authUser');
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const { data } = await axiosInstance.get('/api/v1/auth/me');
      setUser(data);
      localStorage.setItem('authUser', JSON.stringify(data));
    } catch {
      // Don't logout on error, just silently fail
      console.error('Failed to refresh user data');
    }
  };

  const updateUserData = (userData: Partial<AuthUser>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('authUser', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
        updateUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
