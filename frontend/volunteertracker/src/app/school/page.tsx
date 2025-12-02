'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { VolunteerEntry } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

interface StudentSummary {
  id: string;
  name: string;
  totalHours: number;
  approvedHours: number;
  pendingHours: number;
}

interface User {
  id: number;
  type: 'student' | 'supervisor';
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gradeLevel?: number;
  hasAccount: boolean;
  isActive: boolean;
  createdAt: string | null;
}

export default function SchoolDashboard() {
  const router = useRouter();
  const { logout } = useAuth();
  const [entries, setEntries] = useState<VolunteerEntry[]>([]);
  const [users] = useState<User[]>([]);
  const [view, setView] = useState<'overview' | 'students' | 'entries' | 'users'>('overview');
  const [loading, setLoading] = useState<boolean>(true);
  const [, setError] = useState<string | null>(null);

  // Normalizer to match the shape the UI expects
  const normalizeEntry = (raw: Record<string, unknown>): VolunteerEntry => {
    const getString = (value: unknown, ...fallbacks: unknown[]): string => {
      for (const v of [value, ...fallbacks]) {
        if (typeof v === 'string') return v;
      }
      return '';
    };
    const getStatus = (): 'pending' | 'approved' | 'rejected' => {
      const status = raw.status ?? raw.verification_status;
      if (typeof status === 'string' && ['pending', 'approved', 'rejected'].includes(status)) {
        return status as 'pending' | 'approved' | 'rejected';
      }
      return 'pending';
    };
    return {
      id: String(raw.id ?? raw.log_id ?? raw.pk ?? raw.uuid ?? ''),
      studentId: getString(raw.studentId, raw.student_id, raw.student),
      studentName: getString(raw.studentName, raw.student_name, raw.student_display),
      organization: getString(raw.organization, raw.org),
      description: getString(raw.description, raw.details),
      hours: Number(raw.hours ?? raw.hour_count ?? 0),
      date: getString(raw.date, raw.created_at),
      status: getStatus(),
      notes: getString(raw.notes),
      verifiedBy: getString(raw.verified_by, raw.verifiedBy),
    };
  };

  const fetchEntries = async () => {
    setLoading(true);
    setError(null);

    try {
      const resp = await fetch('/api/teacher/entries', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
      });

      if (!resp.ok) {
        const body = await resp.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(body?.detail ?? body?.error ?? body?.message ?? `Status ${resp.status}`);
      }

      const data = await resp.json();
      if (!Array.isArray(data)) {
        throw new Error('Unexpected response format from server; expected an array');
      }

      setEntries(data.map(normalizeEntry));
    } catch (err: unknown) {
      console.error('Failed to load volunteer entries:', err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  // const fetchUsers = async () => {
  //   try {
  //     const resp = await fetch('/api/admin/users', {
  //       method: 'GET',
  //       credentials: 'same-origin',
  //       headers: { 'Content-Type': 'application/json' },
  //     });

  //     if (!resp.ok) {
  //       throw new Error(`Failed to fetch users: ${resp.status}`);
  //     }

  //     const data = await resp.json();
  //     setUsers(data.users || []);
  //   } catch (err: any) {
  //     console.error('Failed to load users:', err);
  //     setError(err?.message ?? String(err));
  //   }
  // };

  // const deleteUser = async (userId: number, userType: string) => {
  //   if (!confirm(`Are you sure you want to delete this ${userType} account?`)) return;

  //   try {
  //     const resp = await fetch(`/api/admin/users/${userId}/delete/?type=${userType}`, {
  //       method: 'DELETE',
  //       credentials: 'same-origin',
  //     });

  //     if (!resp.ok) {
  //       throw new Error('Failed to delete user');
  //     }

  //     await fetchUsers();
  //   } catch (err: any) {
  //     alert('Error: ' + (err?.message ?? String(err)));
  //   }
  // };

  // const toggleUserStatus = async (user: User) => {
  //   try {
  //     const resp = await fetch(`/api/admin/users/${user.id}/?type=${user.type}`, {
  //       method: 'POST',
  //       credentials: 'same-origin',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({ isActive: !user.isActive }),
  //     });

  //     if (!resp.ok) {
  //       throw new Error('Failed to update user status');
  //     }

  //     await fetchUsers();
  //   } catch (err: any) {
  //     alert('Error: ' + (err?.message ?? String(err)));
  //   }
  // };

  useEffect(() => {
    fetchEntries();
    //fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Utility functions
  const notesContainRejected = (entry: VolunteerEntry) =>
    (entry.notes || '').toString().toLowerCase().includes('rejected');

  const formatHours = (n: number) => {
    const num = Number(n) || 0;
    return Number.isFinite(num) ? num.toFixed(2) : '0.00';
  };

  // Calculate statistics
  const totalStudents = new Set(entries.map(e => e.studentId)).size;
  const totalHours = entries.reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
  const pendingEntries = entries.filter(e => e.status === 'pending' && !notesContainRejected(e)).length;

  // Generate student summaries
  const studentSummaries: StudentSummary[] = Array.from(
    new Set(entries.map(e => e.studentId))
  ).map((studentId: string) => {
    const studentEntries = entries.filter(e => e.studentId === studentId);
    const total = studentEntries.reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
    const approved = studentEntries.filter(e => e.status === 'approved').reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
    const pending = studentEntries.filter(e => e.status === 'pending' && !notesContainRejected(e)).reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
    return {
      id: studentId,
      name: studentEntries[0]?.studentName ?? 'Unknown',
      totalHours: total,
      approvedHours: approved,
      pendingHours: pending,
    };
  }).sort((a, b) => b.approvedHours - a.approvedHours);

  const formatDate = (d: string) => {
    try {
      if (!d) return '';
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return d;
      return dt.toLocaleDateString();
    } catch {
      return d;
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fef0f5', width: '100vw', position: 'absolute', left: 0, top: 0, overflowX: 'hidden' }}>
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold" style={{ color: '#861F41' }}>School Admin Dashboard</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 rounded-md bg-white border-2 font-medium transition-colors hover:bg-gray-50"
              style={{ borderColor: '#861F41', color: '#861F41' }}
            >
              ← Back
            </button>
            <button
              onClick={() => void logout()}
              className="px-4 py-2 rounded-md bg-white border-2 font-medium transition-colors hover:bg-gray-50"
              style={{ borderColor: '#E5751F', color: '#E5751F' }}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Refresh / Loading / Error */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <button
              onClick={() => { fetchEntries(); /*fetchUsers();*/ }}
              className="px-3 py-1 rounded-md bg-gray-600 hover:bg-gray-700"
            >
              Refresh
            </button>
          </div>
          <div>
            {loading && <span className="text-sm text-gray-600">Loading...</span>}
            {/* {error && <span className="text-sm text-red-600 ml-4">Error: {error}</span>} */}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#861F41' }}>
            <div className="text-sm text-white">Total Students</div>
            <div className="text-2xl font-bold text-white">{totalStudents}</div>
          </div>
          <div className="bg-green-600 p-4 rounded-lg shadow-md">
            <div className="text-sm text-white">Total Hours</div>
            <div className="text-2xl font-bold text-white">{formatHours(totalHours)}</div>
          </div>
          <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#E5751F' }}>
            <div className="text-sm text-white">Pending Review</div>
            <div className="text-2xl font-bold text-white">{pendingEntries}</div>
          </div>
          <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#75787b' }}>
            <div className="text-sm text-white">Total Users</div>
            <div className="text-2xl font-bold text-white">{users.length}</div>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex gap-2 mb-6">
          {(['overview', 'students', 'entries', 'users'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setView(tab)}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                view === tab
                  ? 'text-white'
                  : 'bg-gray-600 hover:bg-gray-700'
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
                      {formatHours(student.approvedHours)} hours
                    </span>
                  </div>
                ))}
                {studentSummaries.length === 0 && <div className="text-sm text-gray-600">No volunteers yet.</div>}
              </div>
            </div>

            <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
              <h2 className="text-xl font-semibold mb-4" style={{ color: '#E5751F' }}>Recent Activity</h2>
              <div className="space-y-3">
                {entries.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="border-l-4 pl-3 py-1" style={{ borderColor: '#E5751F' }}>
                    <div className="font-medium" style={{ color: '#000000' }}>{entry.studentName}</div>
                    <div className="text-sm" style={{ color: '#000000' }}>
                      {formatHours(entry.hours)} hours at {entry.organization}
                    </div>
                    <div className="text-xs" style={{ color: '#75787b' }}>
                      {formatDate(entry.date)}
                    </div>
                  </div>
                ))}
                {entries.length === 0 && <div className="text-sm text-gray-600">No recent activity.</div>}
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Student Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Total Hours</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Approved Hours</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Pending Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {studentSummaries.map((student) => (
                  <tr key={student.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap font-medium" style={{ color: '#000000' }}>{student.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#000000' }}>{formatHours(student.totalHours)}</td>
                    <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#22c55e' }}>{formatHours(student.approvedHours)}</td>
                    <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#eab308' }}>{formatHours(student.pendingHours)}</td>
                  </tr>
                ))}
                {studentSummaries.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-600">No students found.</td></tr>
                )}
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Organization</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Hours</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Verified By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {entries.map((entry) => {
                  const effectiveStatus = notesContainRejected(entry) ? 'rejected' : entry.status;
                  return (
                    <tr key={entry.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap font-medium" style={{ color: '#000000' }}>{entry.studentName}</td>
                      <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#000000' }}>{entry.organization}</td>
                      <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#000000' }}>{formatHours(entry.hours)}</td>
                      <td className="px-6 py-4 whitespace-nowrap" style={{ color: '#000000' }}>{formatDate(entry.date)}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          effectiveStatus === 'approved' ? 'bg-green-500 text-white' :
                          effectiveStatus === 'rejected' ? 'bg-red-500 text-white' :
                          'bg-yellow-500 text-white'
                        }`}>
                          {effectiveStatus.charAt(0).toUpperCase() + effectiveStatus.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: '#000000' }}>{entry.verifiedBy || '-'}</td>
                    </tr>
                  );
                })}
                {entries.length === 0 && (
                  <tr><td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-600">No entries found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Users View (Account Management) */}
        {view === 'users' && (
          <div className="rounded-lg shadow-lg overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
            <div className="p-4" style={{ backgroundColor: '#861F41' }}>
              <h2 className="text-xl font-semibold text-white">User Account Management</h2>
            </div>
            <table className="w-full">
              <thead style={{ backgroundColor: '#f3f4f6' }}>
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Grade</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={`${user.type}-${user.id}`} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium" style={{ color: '#000000' }}>
                        {user.firstName} {user.lastName}
                      </div>
                      <div className="text-sm" style={{ color: '#75787b' }}>
                        {user.phone || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: '#000000' }}>{user.email || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        user.type === 'student' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                      }`}>
                        {user.type.charAt(0).toUpperCase() + user.type.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: '#000000' }}>
                      {user.type === 'student' ? (user.gradeLevel || '-') : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user.hasAccount ? (
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          No Account
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      {/* {user.hasAccount && (
                        <>
                          <button
                            onClick={() => toggleUserStatus(user)}
                            className="text-blue-600 hover:text-blue-800 font-medium"
                          >
                            {user.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            onClick={() => deleteUser(user.id, user.type)}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Delete
                          </button>
                        </>
                      )} */}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-600">No users found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
