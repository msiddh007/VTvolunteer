'use client';

import { useState } from 'react';
import StudentDashboard from '@/components/StudentDashboard';
import TeacherDashboard from '@/components/TeacherDashboard';
import SchoolDashboard from '@/components/SchoolDashboard';
import { UserRole } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import LoginForm from '@/components/LoginForm';

export default function HomeRoleSelection() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const { isAuthenticated, user, logout } = useAuth();

  // If user not authenticated show shared LoginForm
  if (!isAuthenticated) {
    return <LoginForm />;
  }

  // If a role was selected show the appropriate dashboard
  if (selectedRole === 'student') return <StudentDashboard />;
  if (selectedRole === 'teacher') return <TeacherDashboard />;
  if (selectedRole === 'school') return <SchoolDashboard />;

  // Determine which role-selection buttons to render based on logged-in user's role
  // Map legacy 'supervisor' to teacher for UI purposes
  const roleHint = (user?.role ?? '').toString().toLowerCase();
  const isStudent = roleHint === 'student';
  const isSupervisor = roleHint === 'supervisor';
  const showAll = !isStudent && !isSupervisor;

  return (
    <div className="min-h-screen flex items-center justify-center p-8" style={{ background: 'linear-gradient(135deg, #861F41 0%, #E5751F 50%, #861F41 100%)' }}>
      <div className="max-w-5xl w-full px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-1 text-white drop-shadow-lg">Volunteer Hour Tracker</h1>
            <p className="text-sm text-white drop-shadow">Signed in as {user?.email ?? user?.name ?? 'Unknown'}</p>
          </div>
          <div>
            <button
              onClick={logout}
              className="px-3 py-1 rounded-md bg-white hover:bg-gray-100"
            >
              Sign out
            </button>
          </div>
        </div>

        <div className="text-center mb-6">
          <p className="text-xl text-white drop-shadow">Select a role to continue</p>
        </div>

        {/* Centered role selection cards (flex-wrap ensures correct centering for 1/2/3 cards) */}
        <div className="flex flex-wrap justify-center gap-6">
          {(isStudent || showAll) && (
            <button
              onClick={() => setSelectedRole('student')}
              className="group bg-white p-8 rounded-xl shadow-2xl transition-all border-4 border-white hover:border-[#E5751F] w-72 text-center"
            >
              <div className="text-4xl mb-4">🎓</div>
              <h2 className="text-2xl font-bold mb-2" style={{ color: '#861F41' }}>Student</h2>
              <p style={{ color: '#75787b' }}>Log your volunteer hours and track your progress</p>
              <div className="mt-4 font-medium inline-block" style={{ color: '#E5751F' }}>Enter →</div>
            </button>
          )}

          {(isSupervisor || showAll) && (
            <>
              <button
                onClick={() => setSelectedRole('teacher')}
                className="group bg-white p-8 rounded-xl shadow-2xl transition-all border-4 border-white hover:border-[#861F41] w-72 text-center"
              >
                <div className="text-4xl mb-4">👨🏫</div>
                <h2 className="text-2xl font-bold mb-2" style={{ color: '#E5751F' }}>Teacher</h2>
                <p style={{ color: '#75787b' }}>Review and approve student volunteer entries</p>
                <div className="mt-4 font-medium inline-block" style={{ color: '#861F41' }}>Enter →</div>
              </button>

              <button
                onClick={() => setSelectedRole('school')}
                className="group bg-white p-8 rounded-xl shadow-2xl transition-all border-4 border-white hover:border-[#E5751F] w-72 text-center"
              >
                <div className="text-4xl mb-4">🏫</div>
                <h2 className="text-2xl font-bold mb-2" style={{ color: '#75787b' }}>School Admin</h2>
                <p style={{ color: '#75787b' }}>View analytics and manage school-wide volunteer data</p>
                <div className="mt-4 font-medium inline-block" style={{ color: '#861F41' }}>Enter →</div>
              </button>
            </>
          )}
        </div>

        <div className="mt-8 text-center text-sm text-white">
          <p>You are authenticated as <strong style={{ textTransform: 'capitalize' }}>{roleHint || 'user'}</strong>. Choose a role to continue.</p>
        </div>
      </div>
    </div>
  );
}