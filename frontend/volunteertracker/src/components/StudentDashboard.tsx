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
    <div style={{ minHeight: '100vh', backgroundColor: '#fef5f0', width: '100vw', position: 'absolute', left: 0, top: 0, overflowX: 'hidden' }}>
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#861F41' }}>Student Dashboard</h1>
            <p className="mt-1" style={{ color: '#000000' }}>
              Welcome, {student?.name || 'Student'}!
            </p>
          </div>
          <button
            onClick={() => {
              logout();
              window.location.reload(); // Refresh to return to role selection
            }}
            className="px-4 py-2 text-white rounded-lg font-medium transition-colors duration-200"
            style={{ backgroundColor: '#E5751F' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#c96418'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#E5751F'}
          >
            Logout
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#861F41' }}>
          <div className="text-sm" style={{ color: '#ffffff' }}>Total Hours</div>
          <div className="text-2xl font-bold" style={{ color: '#ffffff' }}>{stats.totalHours}</div>
        </div>
        <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#E5751F' }}>
          <div className="text-sm" style={{ color: '#ffffff' }}>Pending</div>
          <div className="text-2xl font-bold" style={{ color: '#ffffff' }}>{stats.pendingHours}</div>
        </div>
        <div className="bg-green-600 p-4 rounded-lg shadow-md">
          <div className="text-sm text-white">Approved</div>
          <div className="text-2xl font-bold text-white">{stats.approvedHours}</div>
        </div>
        <div className="bg-red-600 p-4 rounded-lg shadow-md">
          <div className="text-sm text-white">Rejected</div>
          <div className="text-2xl font-bold text-white">{stats.rejectedEntries}</div>
        </div>
      </div>

        {/* Add Entry Form */}
        <div className="p-6 rounded-lg shadow-lg mb-8" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #861F41' }}>
        <h2 className="text-xl font-semibold mb-4" style={{ color: '#861F41' }}>
          {editingId ? 'Edit Volunteer Hours' : 'Log Volunteer Hours'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Organization</label>
            <input
              type="text"
              value={formData.organization}
              onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
              style={{ color: '#000000' }}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
              style={{ color: '#000000' }}
              rows={3}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Hours</label>
              <input
                type="number"
                step="0.5"
                value={formData.hours}
                onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
                style={{ color: '#000000' }}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
                style={{ color: '#000000' }}
                required
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              className="flex-1 text-white py-2 px-4 rounded-md font-medium transition-colors"
              style={{ backgroundColor: '#861F41' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b1834'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#861F41'}
            >
              {editingId ? 'Update Entry' : 'Submit Entry'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-6 text-white py-2 rounded-md font-medium transition-colors"
                style={{ backgroundColor: '#75787b' }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#5a5c5e'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#75787b'}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

        {/* Entries List */}
        <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
        <h2 className="text-xl font-semibold mb-4" style={{ color: '#E5751F' }}>My Volunteer Entries</h2>
        {entries.length === 0 ? (
          <p style={{ color: '#000000' }}>No entries yet. Add your first volunteer hours above!</p>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <div key={entry.id} className="border border-gray-200 p-4 rounded-md">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold" style={{ color: '#000000' }}>{entry.organization}</h3>
                    <p className="text-sm" style={{ color: '#000000' }}>{entry.description}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    entry.status === 'approved' ? 'bg-green-500 text-white' :
                    entry.status === 'rejected' ? 'bg-red-500 text-white' :
                    'bg-yellow-500 text-white'
                  }`}>
                    {entry.status.charAt(0).toUpperCase() + entry.status.slice(1)}
                  </span>
                </div>
                <div className="flex gap-4 text-sm" style={{ color: '#000000' }}>
                  <span>{entry.hours} hours</span>
                  <span>{new Date(entry.date).toLocaleDateString()}</span>
                </div>
                {entry.notes && (
                  <p className="mt-2 text-sm italic" style={{ color: '#000000' }}>
                    Note: {entry.notes}
                  </p>
                )}
                
                {/* Edit and Delete Buttons */}
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => handleEdit(entry)}
                    className="px-3 py-1 text-white text-sm rounded-md transition-colors"
                    style={{ backgroundColor: '#861F41' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b1834'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#861F41'}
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
    </div>
  );
}
