'use client';

import { useState } from 'react';
import { VolunteerEntry, StudentStats } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

export default function StudentDashboard() {
  const { student, logout } = useAuth();
  const [entries, setEntries] = useState<VolunteerEntry[]>([]);
  const [formData, setFormData] = useState({
    organization: '',
    description: '',
    hours: '',
    date: '',
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  const stats: StudentStats = {
    totalHours: entries.reduce((sum, entry) => sum + entry.hours, 0),
    pendingHours: entries.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.hours, 0),
    approvedHours: entries.filter(e => e.status === 'approved').reduce((sum, e) => sum + e.hours, 0),
    rejectedHours: entries.filter(e => e.status === 'rejected').reduce((sum, e) => sum + e.hours, 0),
    rejectedEntries: entries.filter(e => e.status === 'rejected').length,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingId) {
      // Update existing entry
      setEntries(entries.map(entry =>
        entry.id === editingId
          ? { ...entry, organization: formData.organization, description: formData.description, hours: parseFloat(formData.hours), date: formData.date }
          : entry
      ));
      setEditingId(null);
    } else {
      // Create new entry
      const newEntry: VolunteerEntry = {
        id: Date.now().toString(),
        studentId: student?.id || 'unknown',
        studentName: student?.name || 'Unknown Student',
        organization: formData.organization,
        description: formData.description,
        hours: parseFloat(formData.hours),
        date: formData.date,
        status: 'pending',
      };
      setEntries([...entries, newEntry]);
    }
    
    setFormData({ organization: '', description: '', hours: '', date: '' });
  };

  const handleEdit = (entry: VolunteerEntry) => {
    setFormData({
      organization: entry.organization,
      description: entry.description,
      hours: entry.hours.toString(),
      date: entry.date,
    });
    setEditingId(entry.id);
  };

  const handleDelete = (entryId: string) => {
    setEntries(entries.filter(entry => entry.id !== entryId));
  };

  const handleCancelEdit = () => {
    setFormData({ organization: '', description: '', hours: '', date: '' });
    setEditingId(null);
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Student Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Welcome, {student?.name || 'Student'}!
          </p>
        </div>
        <button
          onClick={() => {
            logout();
            window.location.reload(); // Refresh to return to role selection
          }}
          className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors duration-200"
        >
          Logout
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
          <div className="text-sm text-gray-600 dark:text-gray-400">Total Hours</div>
          <div className="text-2xl font-bold">{stats.totalHours}</div>
        </div>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
          <div className="text-sm text-gray-600 dark:text-gray-400">Pending</div>
          <div className="text-2xl font-bold">{stats.pendingHours}</div>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
          <div className="text-sm text-gray-600 dark:text-gray-400">Approved</div>
          <div className="text-2xl font-bold">{stats.approvedHours}</div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
          <div className="text-sm text-gray-600 dark:text-gray-400">Rejected</div>
          <div className="text-2xl font-bold">{stats.rejectedEntries}</div>
        </div>
      </div>

      {/* Add Entry Form */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow mb-8">
        <h2 className="text-xl font-semibold mb-4">
          {editingId ? 'Edit Volunteer Hours' : 'Log Volunteer Hours'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Organization</label>
            <input
              type="text"
              value={formData.organization}
              onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
              rows={3}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Hours</label>
              <input
                type="number"
                step="0.5"
                value={formData.hours}
                onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                required
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md font-medium"
            >
              {editingId ? 'Update Entry' : 'Submit Entry'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-6 bg-gray-500 hover:bg-gray-600 text-white py-2 rounded-md font-medium"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Entries List */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">My Volunteer Entries</h2>
        {entries.length === 0 ? (
          <p className="text-gray-500">No entries yet. Add your first volunteer hours above!</p>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <div key={entry.id} className="border border-gray-200 dark:border-gray-700 p-4 rounded-md">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold">{entry.organization}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{entry.description}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    entry.status === 'approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                    entry.status === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                  }`}>
                    {entry.status.charAt(0).toUpperCase() + entry.status.slice(1)}
                  </span>
                </div>
                <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                  <span>{entry.hours} hours</span>
                  <span>{new Date(entry.date).toLocaleDateString()}</span>
                </div>
                {entry.notes && (
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 italic">
                    Note: {entry.notes}
                  </p>
                )}
                
                {/* Edit and Delete Buttons */}
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => handleEdit(entry)}
                    className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-md"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white text-sm rounded-md"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
