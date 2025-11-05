'use client';

import { useState } from 'react';
import Link from 'next/link';
import { VolunteerEntry } from '@/types';

export default function TeacherDashboard() {
  const [entries, setEntries] = useState<VolunteerEntry[]>([
    {
      id: '1',
      studentId: 's1',
      studentName: 'Alice Johnson',
      organization: 'Food Bank',
      description: 'Helped sort and distribute food to families',
      hours: 4,
      date: '2025-09-15',
      status: 'pending',
    },
    {
      id: '2',
      studentId: 's2',
      studentName: 'Bob Smith',
      organization: 'Animal Shelter',
      description: 'Walked dogs and cleaned kennels',
      hours: 3,
      date: '2025-09-20',
      status: 'pending',
    },
    {
      id: '3',
      studentId: 's3',
      studentName: 'Carol Davis',
      organization: 'Community Garden',
      description: 'Planted vegetables and maintained garden beds',
      hours: 5,
      date: '2025-09-22',
      status: 'approved',
    },
  ]);

  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [notes, setNotes] = useState<{ [key: string]: string }>({});

  const handleApprove = (entryId: string) => {
    setEntries(entries.map(entry =>
      entry.id === entryId
        ? { ...entry, status: 'approved', verifiedBy: 'Teacher Name', notes: notes[entryId] || '' }
        : entry
    ));
    setNotes({ ...notes, [entryId]: '' });
  };

  const handleReject = (entryId: string) => {
    setEntries(entries.map(entry =>
      entry.id === entryId
        ? { ...entry, status: 'rejected', verifiedBy: 'Teacher Name', notes: notes[entryId] || 'Entry rejected' }
        : entry
    ));
    setNotes({ ...notes, [entryId]: '' });
  };

  const filteredEntries = entries.filter(entry =>
    filter === 'all' ? true : entry.status === filter
  );

  const stats = {
    pending: entries.filter(e => e.status === 'pending').length,
    approved: entries.filter(e => e.status === 'approved').length,
    rejected: entries.filter(e => e.status === 'rejected').length,
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fef5ee', width: '100vw', position: 'absolute', left: 0, top: 0, overflowX: 'hidden' }}>
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold" style={{ color: '#E5751F' }}>Teacher Dashboard</h1>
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
          filteredEntries.map((entry) => (
            <div key={entry.id} className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold" style={{ color: '#000000' }}>{entry.studentName}</h3>
                  <p className="text-sm" style={{ color: '#000000' }}>
                    {entry.organization} • {entry.hours} hours • {new Date(entry.date).toLocaleDateString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  entry.status === 'approved' ? 'bg-green-500 text-white' :
                  entry.status === 'rejected' ? 'bg-red-500 text-white' :
                  'bg-yellow-500 text-white'
                }`}>
                  {entry.status.charAt(0).toUpperCase() + entry.status.slice(1)}
                </span>
              </div>

              <p className="mb-4" style={{ color: '#000000' }}>{entry.description}</p>

              {entry.status === 'pending' && (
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
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(entry.id)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md font-medium"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}

              {entry.status !== 'pending' && entry.notes && (
                <div className="mt-4 p-3 bg-gray-50 rounded-md">
                  <p className="text-sm" style={{ color: '#000000' }}>
                    <span className="font-medium">Note:</span> {entry.notes}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
      </div>
    </div>
  );
}