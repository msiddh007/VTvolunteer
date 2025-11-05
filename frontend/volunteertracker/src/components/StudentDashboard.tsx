'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { VolunteerEntry, StudentStats } from '@/types';

const STORAGE_KEY = 'volunteerTrackerData';
const MOCK_DATA: VolunteerEntry[] = [
    {
      id: '1',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Red Cross',
      description: 'Blood drive volunteer coordination',
      hours: 4,
      date: '2024-01-15',
      status: 'approved',
      verifiedBy: 'Admin'
    },
    {
      id: '2',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Habitat for Humanity',
      description: 'Home construction assistance',
      hours: 8,
      date: '2024-02-20',
      status: 'approved',
      verifiedBy: 'Admin'
    },
    {
      id: '3',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Local Food Bank',
      description: 'Food sorting and distribution',
      hours: 5,
      date: '2024-03-10',
      status: 'pending'
    },
    {
      id: '4',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Red Cross',
      description: 'Emergency preparedness training',
      hours: 3,
      date: '2024-03-22',
      status: 'approved',
      verifiedBy: 'Admin'
    },
    {
      id: '5',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Animal Shelter',
      description: 'Dog walking and kennel maintenance',
      hours: 6,
      date: '2024-04-05',
      status: 'pending'
    },
    {
      id: '6',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Local Food Bank',
      description: 'Holiday food drive coordination',
      hours: 7,
      date: '2024-04-18',
      status: 'approved',
      verifiedBy: 'Admin'
    },
    {
      id: '7',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Habitat for Humanity',
      description: 'Painting and landscaping',
      hours: 6,
      date: '2024-05-12',
      status: 'pending'
    },
    {
      id: '8',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Library Tutoring',
      description: 'Math tutoring for elementary students',
      hours: 4,
      date: '2024-06-03',
      status: 'approved',
      verifiedBy: 'Admin'
    },
    {
      id: '9',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Animal Shelter',
      description: 'Adoption event organization',
      hours: 5,
      date: '2024-07-08',
      status: 'rejected',
      notes: 'Insufficient documentation provided'
    },
    {
      id: '10',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Red Cross',
      description: 'Community CPR training sessions',
      hours: 8,
      date: '2024-08-14',
      status: 'pending'
    },
    {
      id: '11',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Library Tutoring',
      description: 'Reading program for kids',
      hours: 3,
      date: '2024-09-20',
      status: 'approved',
      verifiedBy: 'Admin'
    },
    {
      id: '12',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Local Food Bank',
      description: 'Weekend food distribution',
      hours: 4,
      date: '2024-10-05',
      status: 'pending'
    },
    {
      id: '13',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Environmental Cleanup',
      description: 'River cleanup initiative',
      hours: 6,
      date: '2024-10-15',
      status: 'approved',
      verifiedBy: 'Admin'
    },
    {
      id: '14',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Environmental Cleanup',
      description: 'Park trail maintenance',
      hours: 5,
      date: '2024-10-28',
      status: 'pending'
    },
    {
      id: '15',
      studentId: 'student-1',
      studentName: 'Current Student',
      organization: 'Animal Shelter',
      description: 'Cat socialization program',
      hours: 4,
      date: '2024-11-02',
      status: 'approved',
      verifiedBy: 'Admin'
    }
];

export default function StudentDashboard() {
  // Load data from localStorage or use mock data
  const [entries, setEntries] = useState<VolunteerEntry[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error('Failed to parse saved data:', e);
        }
      }
    }
    return MOCK_DATA;
  });
  
  const [formData, setFormData] = useState({
    organization: '',
    description: '',
    hours: '',
    date: '',
  });
  
  const [lastBackup, setLastBackup] = useState<Date | null>(null);
  const [showBackupNotification, setShowBackupNotification] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Filter state
  const [filters, setFilters] = useState({
    organization: '',
    dateFrom: '',
    dateTo: '',
  });

  // Auto-save to localStorage whenever entries change
  useEffect(() => {
    if (typeof window !== 'undefined' && entries.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      setLastBackup(new Date());
      setShowBackupNotification(true);
      
      // Hide notification after 3 seconds
      const timer = setTimeout(() => {
        setShowBackupNotification(false);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [entries]);

  // Manual backup - export data to JSON file
  const exportData = () => {
    const dataStr = JSON.stringify(entries, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `volunteer-data-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Import data from JSON file
  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const imported = JSON.parse(e.target?.result as string);
          if (Array.isArray(imported)) {
            setEntries(imported);
            alert(`Successfully imported ${imported.length} entries!`);
          } else {
            alert('Invalid data format');
          }
        } catch (error) {
          alert('Failed to import data. Please check the file format.');
          console.error('Import error:', error);
        }
      };
      reader.readAsText(file);
    }
  };

  // Clear all data (with confirmation)
  const clearAllData = () => {
    if (confirm('Are you sure you want to clear all data? This action cannot be undone. Consider exporting your data first.')) {
      setEntries([]);
      localStorage.removeItem(STORAGE_KEY);
      alert('All data has been cleared.');
    }
  };

  // Get unique organizations for filter dropdown
  const organizations = useMemo(() => {
    const orgs = new Set(entries.map(entry => entry.organization));
    return Array.from(orgs).sort();
  }, [entries]);

  // Apply filters to entries
  const filteredEntries = useMemo(() => {
    return entries.filter(entry => {
      // Filter by organization
      if (filters.organization && entry.organization !== filters.organization) {
        return false;
      }
      
      // Filter by date range
      if (filters.dateFrom && entry.date < filters.dateFrom) {
        return false;
      }
      if (filters.dateTo && entry.date > filters.dateTo) {
        return false;
      }
      
      return true;
    });
  }, [entries, filters]);

  // Calculate stats based on filtered entries
  const stats: StudentStats = {
    totalHours: filteredEntries.reduce((sum, entry) => sum + entry.hours, 0),
    pendingHours: filteredEntries.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.hours, 0),
    approvedHours: filteredEntries.filter(e => e.status === 'approved').reduce((sum, e) => sum + e.hours, 0),
    rejectedEntries: filteredEntries.filter(e => e.status === 'rejected').length,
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
        studentId: 'student-1',
        studentName: 'Current Student',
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

  const clearFilters = () => {
    setFilters({
      organization: '',
      dateFrom: '',
      dateTo: '',
    });
  };

  const handleEdit = (entry: VolunteerEntry) => {
    setEditingId(entry.id);
    setFormData({
      organization: entry.organization,
      description: entry.description,
      hours: entry.hours.toString(),
      date: entry.date,
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({ organization: '', description: '', hours: '', date: '' });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this entry?')) {
      setEntries(entries.filter(entry => entry.id !== id));
    }
  };

  const hasActiveFilters = filters.organization || filters.dateFrom || filters.dateTo;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fef5f0', width: '100vw', position: 'absolute', left: 0, top: 0, overflowX: 'hidden' }}>
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#861F41' }}>Student Dashboard</h1>
            {lastBackup && (
              <div className="text-sm mt-1" style={{ color: '#75787b' }}>
                Last backup: {lastBackup.toLocaleTimeString()}
              </div>
            )}
          </div>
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

        {/* Backup Notification */}
        {showBackupNotification && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Data automatically backed up</span>
            </div>
          </div>
        )}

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

        {/* Backup & Data Management */}
        <div className="p-6 rounded-lg shadow-lg mb-8" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #861F41' }}>
        <h2 className="text-xl font-semibold mb-4" style={{ color: '#861F41' }}>Data Management</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={exportData}
            className="flex items-center gap-2 px-4 py-2 text-white rounded-md font-medium transition-colors"
            style={{ backgroundColor: '#861F41' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b1834'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#861F41'}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export Backup
          </button>
          
          <label className="flex items-center gap-2 px-4 py-2 text-white rounded-md font-medium cursor-pointer transition-colors" style={{ backgroundColor: '#22c55e' }}
            onMouseEnter={(e: React.MouseEvent<HTMLLabelElement>) => (e.currentTarget.style.backgroundColor = '#16a34a')}
            onMouseLeave={(e: React.MouseEvent<HTMLLabelElement>) => (e.currentTarget.style.backgroundColor = '#22c55e')}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Import Backup
            <input
              type="file"
              accept=".json"
              onChange={importData}
              className="hidden"
            />
          </label>

          <button
            onClick={clearAllData}
            className="flex items-center gap-2 px-4 py-2 text-white rounded-md font-medium transition-colors"
            style={{ backgroundColor: '#ef4444' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#dc2626'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear All Data
          </button>
        </div>
        <p className="mt-4 text-sm" style={{ color: '#000000' }}>
          <strong>Note:</strong> Your data is automatically backed up to your browser&apos;s local storage.
          Use &quot;Export Backup&quot; to download a JSON file for additional safety.
        </p>
      </div>

        {/* Filter Section */}
        <div className="p-6 rounded-lg shadow-lg mb-8" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold" style={{ color: '#E5751F' }}>Filter Hours</h2>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-sm font-medium"
              style={{ color: '#861F41' }}
            >
              Clear Filters
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Organization</label>
            <select
              value={filters.organization}
              onChange={(e) => setFilters({ ...filters, organization: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
              style={{ color: '#000000' }}
            >
              <option value="">All Organizations</option>
              {organizations.map((org) => (
                <option key={org} value={org}>
                  {org}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>From Date</label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
              style={{ color: '#000000' }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>To Date</label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
              style={{ color: '#000000' }}
            />
          </div>
        </div>
        {hasActiveFilters && (
          <div className="mt-4 text-sm" style={{ color: '#000000' }}>
            Showing {filteredEntries.length} of {entries.length} entries
          </div>
        )}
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
        ) : filteredEntries.length === 0 ? (
          <p style={{ color: '#000000' }}>No entries match the selected filters.</p>
        ) : (
          <div className="space-y-3">
            {filteredEntries.map((entry) => (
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
