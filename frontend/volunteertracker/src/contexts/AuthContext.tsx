'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

interface Student {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  student: Student | null;
  login: (studentData: Student) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);

  // Load student data from localStorage on mount
  useEffect(() => {
    const savedStudent = localStorage.getItem('student');
    if (savedStudent) {
      try {
        setStudent(JSON.parse(savedStudent));
      } catch (error) {
        console.error('Failed to parse saved student data:', error);
        localStorage.removeItem('student');
      }
    }
  }, []);

  const login = (studentData: Student) => {
    setStudent(studentData);
    localStorage.setItem('student', JSON.stringify(studentData));
  };

  const logout = () => {
    setStudent(null);
    localStorage.removeItem('student');
  };

  return (
    <AuthContext.Provider
      value={{
        student,
        login,
        logout,
        isAuthenticated: !!student,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
