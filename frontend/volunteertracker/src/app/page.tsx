'use client';

import { useState } from 'react';
import StudentDashboard from '@/components/StudentDashboard';
import StudentLogin from '@/components/StudentLogin';
import TeacherDashboard from '@/components/TeacherDashboard';
import SchoolDashboard from '@/components/SchoolDashboard';
import { UserRole } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

export default function Home() {
  // Track which user role is selected (student, teacher, or school)
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const { isAuthenticated, login } = useAuth();

  // Show student login if student role selected but not authenticated
  if (selectedRole === 'student' && !isAuthenticated) {
    return (
      <StudentLogin
        onLoginSuccess={(studentData) => {
          login(studentData);
        }}
        onBack={() => setSelectedRole(null)}
      />
    );
  }

  // Show student dashboard if authenticated
  if (selectedRole === 'student' && isAuthenticated) {
    return <StudentDashboard />;
  }

  if (selectedRole === 'teacher') {
    return <TeacherDashboard />;
  }

  if (selectedRole === 'school') {
    return <SchoolDashboard />;
  }

  // Default landing page with role selection buttons
  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-orange-50 to-red-50 dark:from-gray-900 dark:to-gray-800" style={{ background: 'linear-gradient(to bottom right, #fef5f0, #fef0f0)' }}>
      <div className="max-w-4xl w-full">
        {/* Page header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 dark:text-white" style={{ color: '#861F41' }}>
            Volunteer Hour Tracker
          </h1>
          <p className="text-xl" style={{ color: '#75787b' }}>
            Track and manage volunteer hours for students, teachers, and schools
          </p>
        </div>

        {/* Role selection cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Student option */}
          <button
            onClick={() => setSelectedRole('student')}
            className="group bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border-2 border-transparent hover:border-[#861F41]"
          >
            <div className="text-4xl mb-4">🎓</div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Student</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Log your volunteer hours and track your progress
            </p>
            <div className="mt-4 font-medium group-hover:translate-x-1 transition-transform inline-block" style={{ color: '#861F41' }}>
              Enter →
            </div>
          </button>

          {/* Teacher option */}
          <button
            onClick={() => setSelectedRole('teacher')}
            className="group bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border-2 border-transparent hover:border-[#E5751F]"
          >
            <div className="text-4xl mb-4">👨🏫</div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Teacher</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Review and approve student volunteer entries
            </p>
            <div className="mt-4 font-medium group-hover:translate-x-1 transition-transform inline-block" style={{ color: '#E5751F' }}>
              Enter →
            </div>
          </button>

          {/* School Admin option */}
          <button
            onClick={() => setSelectedRole('school')}
            className="group bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border-2 border-transparent hover:border-[#861F41]"
          >
            <div className="text-4xl mb-4">🏫</div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">School Admin</h2>
            <p className="text-gray-600 dark:text-gray-400">
              View analytics and manage school-wide volunteer data
            </p>
            <div className="mt-4 font-medium group-hover:translate-x-1 transition-transform inline-block" style={{ color: '#861F41' }}>
              Enter →
            </div>
          </button>
        </div>

        {/* Footer note */}
        <div className="mt-12 text-center text-sm" style={{ color: '#75787b' }}>
          <p>Demo Application - Select a role to get started</p>
        </div>
      </div>
    </div>
  );
}
