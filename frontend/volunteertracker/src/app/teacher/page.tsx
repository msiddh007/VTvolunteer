'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { VolunteerEntry } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

export default function TeacherDashboard() {
  const router = useRouter();
  const { logout } = useAuth();
  const [entries, setEntries] = useState<VolunteerEntry[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [notes, setNotes] = useState<{ [key: string]: string }>({});
  const [processing, setProcessing] = useState<{ [key: string]: boolean }>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'entries' | 'statistics'>('entries');

  const teacherName = 'Teacher Name'; // or fetch from user context

  // Normalize server entry to the VolunteerEntry shape expected by the UI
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
        credentials: 'same-origin', // include cookies if using session auth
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

  useEffect(() => {
    fetchEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Helper to update a single entry in the entries state
  const updateEntry = (entryId: string, patch: Partial<VolunteerEntry>) => {
    setEntries(prev =>
      prev.map(e => (e.id === entryId ? { ...e, ...patch } : e))
    );
  };

  const handleApprove = async (entryId: string) => {
    if (processing[entryId]) return;
    setProcessing(prev => ({ ...prev, [entryId]: true }));

    try {
      const resp = await fetch('/api/teacher/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ log_id: entryId, status: 'approved' }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ message: 'Unknown error' }));
        console.error('Approve failed:', err);
        // Optionally show UI error / toast
        return;
      }

      // On success, update UI
      updateEntry(entryId, {
        status: 'approved',
        verifiedBy: teacherName,
        notes: notes[entryId] || '', // keep any note that was added locally (optional)
      });
      setNotes(prev => ({ ...prev, [entryId]: '' }));
    } catch (err) {
      console.error('Network error when approving:', err);
      // Optionally show UI error / toast
    } finally {
      setProcessing(prev => ({ ...prev, [entryId]: false }));
    }
  };

  const handleReject = async (entryId: string) => {
    if (processing[entryId]) return;
    setProcessing(prev => ({ ...prev, [entryId]: true }));

    const noteText = notes[entryId] ?? 'Entry rejected';

    try {
      const resp = await fetch('/api/teacher/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ log_id: entryId, status: 'rejected', notes: noteText }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ message: 'Unknown error' }));
        console.error('Reject failed:', err);
        // Optionally show UI error / toast
        return;
      }

      // On success, update UI. The Django side will append "rejected " to notes field in DB.
      updateEntry(entryId, {
        status: 'rejected',
        verifiedBy: teacherName,
        notes: noteText || 'Entry rejected',
      });
      setNotes(prev => ({ ...prev, [entryId]: '' }));
    } catch (err) {
      console.error('Network error when rejecting:', err);
      // Optionally show UI error / toast
    } finally {
      setProcessing(prev => ({ ...prev, [entryId]: false }));
    }
  };

  // Utility to detect "rejected" token inside notes (case-insensitive)
  const notesContainRejected = (entry: VolunteerEntry) =>
    (entry.notes || '').toLowerCase().includes('rejected');

  const filteredEntries = entries.filter(entry => {
    if (filter === 'all') return true;
    if (filter === 'rejected') {
      // Consider an entry rejected either if its status === 'rejected' OR its notes contain "rejected"
      return entry.status === 'rejected' || notesContainRejected(entry);
    }
    // pending/approved filters still follow the explicit status (pending should exclude notes-marked-as-rejected)
    if (filter === 'pending') {
      return entry.status === 'pending' && !notesContainRejected(entry);
    }
    return entry.status === filter;
  });

  const stats = {
    // Align counts with the filtering logic:
    pending: entries.filter(e => e.status === 'pending' && !notesContainRejected(e)).length,
    approved: entries.filter(e => e.status === 'approved').length,
    rejected: entries.filter(e => e.status === 'rejected' || notesContainRejected(e)).length,
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fef5ee', width: '100vw', position: 'absolute', left: 0, top: 0, overflowX: 'hidden' }}>
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold" style={{ color: '#E5751F' }}>Teacher Dashboard</h1>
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
              onClick={fetchEntries}
              className="px-3 py-1 rounded-md bg-gray-200 hover:bg-gray-300"
            >
              Refresh
            </button>
          </div>
          <div>
            {loading && <span className="text-sm text-gray-600">Loading entries...</span>}
            {error && <span className="text-sm text-red-600 ml-4">Error: {error}</span>}
          </div>
        </div>

        {/* Refresh / Loading / Error */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <button
              onClick={fetchEntries}
              className="px-3 py-1 rounded-md bg-gray-200 hover:bg-gray-300"
            >
              Refresh
            </button>
          </div>
          <div>
            {loading && <span className="text-sm text-gray-600">Loading entries...</span>}
            {error && <span className="text-sm text-red-600 ml-4">Error: {error}</span>}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('entries')}
            className={`px-6 py-3 rounded-md font-medium transition-colors ${
              activeTab === 'entries'
                ? 'text-white'
                : 'bg-gray-200 hover:bg-gray-300'
            }`}
            style={activeTab === 'entries' ? { backgroundColor: '#E5751F' } : { color: '#000000' }}
          >
            Manage Entries
          </button>
          <button
            onClick={() => setActiveTab('statistics')}
            className={`px-6 py-3 rounded-md font-medium transition-colors ${
              activeTab === 'statistics'
                ? 'text-white'
                : 'bg-gray-200 hover:bg-gray-300'
            }`}
            style={activeTab === 'statistics' ? { backgroundColor: '#861F41' } : { color: '#000000' }}
          >
            Aggregate Statistics
          </button>
        </div>

        {/* Entries Tab */}
        {activeTab === 'entries' && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#E5751F' }}>
                <div className="text-sm text-white">Pending Review</div>
                <div className="text-2xl font-bold text-white">{stats.pending}</div>
              </div>
              <div className="bg-green-600 p-4 rounded-lg shadow-md">
                <div className="text-sm text-white">Approved</div>
                <div className="text-2xl font-bold text-white">{stats.approved}</div>
              </div>
              <div className="bg-red-600 p-4 rounded-lg shadow-md">
                <div className="text-sm text-white">Rejected</div>
                <div className="text-2xl font-bold text-white">{stats.rejected}</div>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 mb-6">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-md font-medium transition-colors ${
                    filter === status
                      ? 'text-white'
                      : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'
                  }`}
                  style={filter === status ? { backgroundColor: '#E5751F' } : {}}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>

            {/* Entries List */}
            <div className="space-y-4">
              {filteredEntries.length === 0 ? (
                <div className="p-6 rounded-lg shadow-lg text-center" style={{ backgroundColor: '#ffffff', color: '#000000' }}>
                  No {filter !== 'all' && filter} entries to display
                </div>
              ) : (
                filteredEntries.map((entry) => {
                  // compute an effectiveStatus for display and for deciding which controls to show
                  const effectiveStatus = notesContainRejected(entry) ? 'rejected' : entry.status;

                  return (
                    <div key={entry.id} className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-semibold" style={{ color: '#000000' }}>{entry.studentName}</h3>
                          <p className="text-sm" style={{ color: '#000000' }}>
                            {entry.organization} • {entry.hours} hours • {entry.date ? new Date(entry.date).toLocaleDateString() : ''}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          effectiveStatus === 'approved' ? 'bg-green-500 text-white' :
                          effectiveStatus === 'rejected' ? 'bg-red-500 text-white' :
                          'bg-yellow-500 text-white'
                        }`}>
                          {effectiveStatus.charAt(0).toUpperCase() + effectiveStatus.slice(1)}
                        </span>
                      </div>

                      <p className="mb-4" style={{ color: '#000000' }}>{entry.description}</p>

                      {effectiveStatus === 'pending' && (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Add Note (Optional)</label>
                            <textarea
                              value={notes[entry.id] || ''}
                              onChange={(e) => setNotes({ ...notes, [entry.id]: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
                              style={{ color: '#000000' }}
                              rows={2}
                              placeholder="Add any comments or feedback..."
                            />
                          </div>
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleApprove(entry.id)}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium"
                              disabled={!!processing[entry.id]}
                            >
                              {processing[entry.id] ? 'Approving...' : 'Approve'}
                            </button>
                            <button
                              onClick={() => handleReject(entry.id)}
                              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md font-medium"
                              disabled={!!processing[entry.id]}
                            >
                              {processing[entry.id] ? 'Rejecting...' : 'Reject'}
                            </button>
                          </div>
                        </div>
                      )}

                      {effectiveStatus !== 'pending' && entry.notes && (
                        <div className="mt-4 p-3 bg-gray-50 rounded-md">
                          <p className="text-sm" style={{ color: '#000000' }}>
                            <span className="font-medium">Note:</span> {entry.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* Statistics Tab */}
        {activeTab === 'statistics' && (
          <div className="space-y-6">
            {/* School-wide Overview */}
            <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #861F41' }}>
              <h2 className="text-2xl font-bold mb-2" style={{ color: '#861F41' }}>School-Wide Impact Report</h2>
              <p className="text-sm mb-6" style={{ color: '#75787b' }}>
                Aggregate statistics for volunteer hours across all students
              </p>

              {/* Main Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="p-5 rounded-lg shadow-md" style={{ backgroundColor: '#861F41' }}>
                  <div className="text-sm text-white opacity-90">Total Hours Logged</div>
                  <div className="text-3xl font-bold text-white mt-1">8,547</div>
                  <div className="text-xs text-white opacity-75 mt-1">All time</div>
                </div>
                <div className="p-5 rounded-lg shadow-md" style={{ backgroundColor: '#E5751F' }}>
                  <div className="text-sm text-white opacity-90">Active Students</div>
                  <div className="text-3xl font-bold text-white mt-1">342</div>
                  <div className="text-xs text-white opacity-75 mt-1">This semester</div>
                </div>
                <div className="p-5 rounded-lg shadow-md bg-green-600">
                  <div className="text-sm text-white opacity-90">Verified Hours</div>
                  <div className="text-3xl font-bold text-white mt-1">7,215</div>
                  <div className="text-xs text-white opacity-75 mt-1">84.4% approval rate</div>
                </div>
                <div className="p-5 rounded-lg shadow-md" style={{ backgroundColor: '#75787b' }}>
                  <div className="text-sm text-white opacity-90">Organizations</div>
                  <div className="text-3xl font-bold text-white mt-1">67</div>
                  <div className="text-xs text-white opacity-75 mt-1">Partner orgs</div>
                </div>
              </div>

              {/* Average Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="p-4 rounded-lg border-2" style={{ borderColor: '#861F41', backgroundColor: '#fef5f0' }}>
                  <div className="text-sm font-medium" style={{ color: '#75787b' }}>Avg Hours per Student</div>
                  <div className="text-2xl font-bold mt-1" style={{ color: '#861F41' }}>25.0</div>
                </div>
                <div className="p-4 rounded-lg border-2" style={{ borderColor: '#E5751F', backgroundColor: '#fff9f5' }}>
                  <div className="text-sm font-medium" style={{ color: '#75787b' }}>Avg Hours per Entry</div>
                  <div className="text-2xl font-bold mt-1" style={{ color: '#E5751F' }}>4.2</div>
                </div>
                <div className="p-4 rounded-lg border-2" style={{ borderColor: '#75787b', backgroundColor: '#f8f8f8' }}>
                  <div className="text-sm font-medium" style={{ color: '#75787b' }}>Entries per Student</div>
                  <div className="text-2xl font-bold mt-1" style={{ color: '#75787b' }}>6.0</div>
                </div>
              </div>
            </div>

            {/* Top Organizations */}
            <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
              <h2 className="text-xl font-semibold mb-4" style={{ color: '#E5751F' }}>Top Volunteer Organizations</h2>
              <div className="space-y-3">
                {[
                  { name: 'Blacksburg Food Pantry', hours: 1247, students: 89, color: '#861F41' },
                  { name: 'Virginia Tech Campus Clean-Up', hours: 982, students: 124, color: '#E5751F' },
                  { name: 'Montgomery County Animal Shelter', hours: 856, students: 67, color: '#22c55e' },
                  { name: 'Habitat for Humanity - NRV', hours: 743, students: 52, color: '#3b82f6' },
                  { name: 'Big Brothers Big Sisters', hours: 621, students: 43, color: '#a855f7' },
                  { name: 'New River Valley Community Services', hours: 589, students: 38, color: '#f59e0b' },
                  { name: 'Special Olympics Virginia', hours: 512, students: 45, color: '#ef4444' },
                  { name: 'Roanoke Rescue Mission', hours: 456, students: 31, color: '#06b6d4' },
                ].map((org, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold" style={{ backgroundColor: org.color }}>
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold" style={{ color: '#000000' }}>{org.name}</h3>
                      <p className="text-sm" style={{ color: '#75787b' }}>
                        {org.hours} hours • {org.students} students
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full" 
                          style={{ 
                            backgroundColor: org.color,
                            width: `${(org.hours / 1247) * 100}%`
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Monthly Breakdown */}
            <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #861F41' }}>
              <h2 className="text-xl font-semibold mb-4" style={{ color: '#861F41' }}>Monthly Volunteer Hours</h2>
              <p className="text-sm mb-4" style={{ color: '#75787b' }}>
                Volunteer activity over the past 6 months
              </p>
              <div className="space-y-3">
                {[
                  { month: 'January 2025', hours: 1456, entries: 287, trend: '+12%' },
                  { month: 'December 2024', hours: 1298, entries: 256, trend: '+8%' },
                  { month: 'November 2024', hours: 1521, entries: 312, trend: '+15%' },
                  { month: 'October 2024', hours: 1389, entries: 274, trend: '+5%' },
                  { month: 'September 2024', hours: 1621, entries: 334, trend: '+22%' },
                  { month: 'August 2024', hours: 1262, entries: 245, trend: 'baseline' },
                ].map((month, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 rounded-lg" style={{ backgroundColor: idx === 0 ? '#fef5f0' : '#f9fafb' }}>
                    <div className="flex-1">
                      <h3 className="font-semibold" style={{ color: '#000000' }}>{month.month}</h3>
                      <p className="text-sm" style={{ color: '#75787b' }}>
                        {month.entries} entries submitted
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold" style={{ color: '#861F41' }}>{month.hours}</div>
                      <div className="text-xs" style={{ color: month.trend.includes('+') ? '#22c55e' : '#75787b' }}>
                        {month.trend}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Student Participation */}
            <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
              <h2 className="text-xl font-semibold mb-4" style={{ color: '#E5751F' }}>Student Participation by Grade</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { grade: '9th Grade', students: 78, hours: 1842, avgHours: 23.6 },
                  { grade: '10th Grade', students: 92, hours: 2234, avgHours: 24.3 },
                  { grade: '11th Grade', students: 86, hours: 2315, avgHours: 26.9 },
                  { grade: '12th Grade', students: 86, hours: 2156, avgHours: 25.1 },
                ].map((grade, idx) => (
                  <div key={idx} className="p-4 rounded-lg border-2 border-gray-200 hover:border-opacity-75 transition-all" style={{ borderColor: idx === 2 ? '#22c55e' : undefined }}>
                    <h3 className="font-semibold mb-3" style={{ color: '#861F41' }}>{grade.grade}</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm" style={{ color: '#75787b' }}>Students:</span>
                        <span className="font-medium" style={{ color: '#000000' }}>{grade.students}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm" style={{ color: '#75787b' }}>Total Hours:</span>
                        <span className="font-medium" style={{ color: '#000000' }}>{grade.hours}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm" style={{ color: '#75787b' }}>Avg/Student:</span>
                        <span className="font-medium" style={{ color: '#E5751F' }}>{grade.avgHours}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}