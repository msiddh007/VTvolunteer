'use client';

import { useState } from 'react';
import Link from 'next/link';
import { VolunteerEntry } from '@/types';

interface StudentSummary {
  id: string;
  name: string;
  totalHours: number;
  approvedHours: number;
  pendingHours: number;
}

export default function SchoolDashboard() {
  const [entries] = useState<VolunteerEntry[]>([
    {
      id: '1',
      studentId: 's1',
      studentName: 'Alice Johnson',
      organization: 'Food Bank',
      description: 'Helped sort and distribute food to families',
      hours: 4,
      date: '2025-09-15',
      status: 'approved',
      verifiedBy: 'Ms. Smith',
    },
    {
      id: '2',
      studentId: 's2',
      studentName: 'Bob Smith',
      organization: 'Animal Shelter',
      description: 'Walked dogs and cleaned kennels',
      hours: 3,
      date: '2025-09-20',
      status: 'approved',
      verifiedBy: 'Mr. Jones',
    },
    {
      id: '3',
      studentId: 's1',
      studentName: 'Alice Johnson',
      organization: 'Library',
      description: 'Organized books and helped with events',
      hours: 6,
      date: '2025-09-22',
      status: 'approved',
      verifiedBy: 'Ms. Smith',
    },
    {
      id: '4',
      studentId: 's3',
      studentName: 'Carol Davis',
      organization: 'Community Garden',
      description: 'Planted vegetables and maintained garden beds',
      hours: 5,
      date: '2025-09-22',
      status: 'pending',
    },
  ]);

  const [view, setView] = useState<'overview' | 'students' | 'entries'>('overview');

  // Calculate statistics
  const totalStudents = new Set(entries.map(e => e.studentId)).size;
  const totalHours = entries.filter(e => e.status === 'approved').reduce((sum, e) => sum + e.hours, 0);
  const pendingEntries = entries.filter(e => e.status === 'pending').length;
  const approvedEntries = entries.filter(e => e.status === 'approved').length;

  // Generate student summaries
  const studentSummaries: StudentSummary[] = Array.from(
    new Set(entries.map(e => e.studentId))
  ).map((studentId: string) => {
    const studentEntries = entries.filter(e => e.studentId === studentId);
    return {
      id: studentId,
      name: studentEntries[0].studentName,
      totalHours: studentEntries.reduce((sum, e) => sum + e.hours, 0),
      approvedHours: studentEntries.filter(e => e.status === 'approved').reduce((sum, e) => sum + e.hours, 0),
      pendingHours: studentEntries.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.hours, 0),
    };
  }).sort((a, b) => b.approvedHours - a.approvedHours);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fef0f5', width: '100vw', position: 'absolute', left: 0, top: 0, overflowX: 'hidden' }}>
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold" style={{ color: '#861F41' }}>School Admin Dashboard</h1>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg font-medium transition-colors text-white"
            style={{ backgroundColor: '#75787b' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#5a5d5f'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#75787b'}
          >
            ← Back to Home
          </Link>
        </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#861F41' }}>
          <div className="text-sm text-white">Total Students</div>
          <div className="text-2xl font-bold text-white">{totalStudents}</div>
        </div>
        <div className="bg-green-600 p-4 rounded-lg shadow-md">
          <div className="text-sm text-white">Total Hours</div>
          <div className="text-2xl font-bold text-white">{totalHours}</div>
        </div>
        <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#E5751F' }}>
          <div className="text-sm text-white">Pending Review</div>
          <div className="text-2xl font-bold text-white">{pendingEntries}</div>
        </div>
        <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#75787b' }}>
          <div className="text-sm text-white">Approved Entries</div>
          <div className="text-2xl font-bold text-white">{approvedEntries}</div>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex gap-2 mb-6">
        {(['overview', 'students', 'entries'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setView(tab)}
            className={`px-4 py-2 rounded-md font-medium transition-colors ${
              view === tab
                ? 'text-white'
                : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
            style={view === tab ? { backgroundColor: '#861F41' } : {}}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview */}
      {view === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #861F41' }}>
            <h2 className="text-xl font-semibold mb-4" style={{ color: '#861F41' }}>Top Volunteers</h2>
            <div className="space-y-3">
              {studentSummaries.slice(0, 5).map((student, index) => (
                <div key={student.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold" style={{ color: '#75787b' }}>#{index + 1}</span>
                    <span className="font-medium" style={{ color: '#000000' }}>{student.name}</span>
                  </div>
                  <span className="font-semibold" style={{ color: '#861F41' }}>
                    {student.approvedHours} hours
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
            <h2 className="text-xl font-semibold mb-4" style={{ color: '#E5751F' }}>Recent Activity</h2>
            <div className="space-y-3">
              {entries.slice(0, 5).map((entry) => (
                <div key={entry.id} className="border-l-4 pl-3 py-1" style={{ borderColor: '#E5751F' }}>
                  <div className="font-medium" style={{ color: '#000000' }}>{entry.studentName}</div>
                  <div className="text-sm" style={{ color: '#000000' }}>
                    {entry.hours} hours at {entry.organization}
                  </div>
                  <div className="text-xs" style={{ color: '#75787b' }}>
                    {new Date(entry.date).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Students View */}
      {view === 'students' && (
        <div className="rounded-lg shadow-lg overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
          <table className="w-full">
            <thead style={{ backgroundColor: '#861F41' }}>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Student Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Total Hours
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Approved Hours
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Pending Hours
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {studentSummaries.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium" style={{ color: '#000000' }}>{student.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#000000' }}>{student.totalHours}</td>
                  <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#22c55e' }}>
                    {student.approvedHours}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#eab308' }}>
                    {student.pendingHours}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Entries View */}
      {view === 'entries' && (
        <div className="rounded-lg shadow-lg overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
          <table className="w-full">
            <thead style={{ backgroundColor: '#E5751F' }}>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Organization
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Hours
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                  Verified By
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium" style={{ color: '#000000' }}>{entry.studentName}</td>
                  <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#000000' }}>{entry.organization}</td>
                  <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#000000' }}>{entry.hours}</td>
                  <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#000000' }}>
                    {new Date(entry.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      entry.status === 'approved' ? 'bg-green-500 text-white' :
                      entry.status === 'rejected' ? 'bg-red-500 text-white' :
                      'bg-yellow-500 text-white'
                    }`}>
                      {entry.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: '#000000' }}>
                    {entry.verifiedBy || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
    </div>
  );
}