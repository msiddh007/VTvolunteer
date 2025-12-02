'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { VolunteerEntry, StudentStats } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function StudentDashboard() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuth();

  const [entries, setEntries] = useState<VolunteerEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [readOnlyMode, setReadOnlyMode] = useState(false); // For parent access

  // Helper to normalize incoming raw entry objects into the VolunteerEntry shape
  const normalize = (raw: Record<string, unknown>): VolunteerEntry => {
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
      if (raw.verified === true) return 'approved';
      return 'pending';
    };
    return {
      id: String(raw.id ?? raw.log_id ?? raw.pk ?? ''),
      studentId: String(raw.student_id ?? raw.studentId ?? raw.student ?? ''),
      studentName: getString(raw.studentName, raw.student_name, raw.student_display),
      organization: getString(raw.organization, raw.activity),
      description: getString(raw.description, raw.activity),
      hours: Number(raw.hours ?? raw.hour_count ?? 0),
      date: getString(raw.date, raw.created_at),
      status: getStatus(),
      notes: getString(raw.notes),
      reflection: getString(raw.reflection),
      verifiedBy: getString(raw.verifiedBy, raw.verified_by),
    };
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setEntries([]);
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const resp = await fetch('/api/teacher/entries', {
          method: 'GET',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!resp.ok) {
          if (resp.status === 204) {
            if (mounted) setEntries([]);
            return;
          }
          const body = await resp.text().catch(() => '');
          throw new Error(body || `Status ${resp.status}`);
        }

        const data = await resp.json();
        if (!Array.isArray(data)) throw new Error('Unexpected response format');
        if (mounted) setEntries(data.map(normalize));
      } catch (err: unknown) {
        if (mounted) setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => { mounted = false; };
  }, [isAuthenticated]);

  // Filter entries to only those that belong to the logged-in user
  const studentEntries = useMemo(() => {
    if (!user || !isAuthenticated) return [];
    return entries.filter(e => String(e.studentId) === String(user.id));
  }, [entries, user, isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="max-w-md w-full bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2" style={{ color: '#861F41' }}>Sign in required</h2>
          <p style={{ color: '#75787b' }}>Please sign in to view and log your volunteer hours.</p>
        </div>
      </div>
    );
  }

  // Utility to detect "rejected" token inside notes (case-insensitive)
  const notesContainRejected = (entry: VolunteerEntry) =>
    (entry.notes || '').toString().toLowerCase().includes('rejected');

  const formatHours = (n: number) => {
    const num = Number(n) || 0;
    return Number.isFinite(num) ? num.toFixed(2) : '0.00';
  };

  // Compute stats. Pending should exclude notes-marked-as-rejected entries.
  const stats: StudentStats = {
    totalHours: studentEntries.reduce((s, e) => s + (Number(e.hours) || 0), 0),
    pendingHours: studentEntries.filter(e => e.status === 'pending' && !notesContainRejected(e)).reduce((s, e) => s + (Number(e.hours) || 0), 0),
    approvedHours: studentEntries.filter(e => e.status === 'approved').reduce((s, e) => s + (Number(e.hours) || 0), 0),
    // keep rejectedEntries as count for compatibility with the existing type
    rejectedEntries: studentEntries.filter(e => e.status === 'rejected' || notesContainRejected(e)).length,
  };

  // Also compute rejectedHours so the rejected card shows hours (consistent with other cards)
  const rejectedHours = studentEntries
    .filter(e => e.status === 'rejected' || notesContainRejected(e))
    .reduce((s, e) => s + (Number(e.hours) || 0), 0);

  // Called when EntryForm submits — posts to backend and appends returned entry to state
  const handleAddEntry = async (payload: { organization: string; description: string; hours: number; date: string; reflection?: string }) => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const resp = await fetch('/api/student/entries', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const text = await resp.text().catch(() => '');
      let body: Record<string, unknown> | string | null = null;
      try { body = text ? JSON.parse(text) : null; } catch { body = text; }

      if (!resp.ok) {
        const msg = (typeof body === 'object' && body !== null && ('error' in body || 'detail' in body)) 
          ? (body.error || body.detail || `Status ${resp.status}`)
          : (typeof body === 'string' ? body : `Status ${resp.status}`);
        throw new Error(String(msg));
      }

      const created = typeof body === 'object' && body !== null ? body : {};
      setEntries(prev => [...prev, normalize(created as Record<string, unknown>)]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Export the logged-in student's entries to CSV
  const exportCsv = () => {
    if (!studentEntries || studentEntries.length === 0) {
      // nothing to export
      return;
    }

    const headers = ['id', 'student_id', 'studentName', 'organization', 'description', 'hours', 'date', 'status', 'notes', 'reflection', 'verifiedBy'];
    const rows = studentEntries.map(e => ([
      e.id,
      e.studentId,
      e.studentName,
      e.organization,
      e.description,
      typeof e.hours === 'number' ? e.hours.toString() : `${e.hours}`,
      e.date,
      e.status,
      e.notes ?? '',
      e.reflection ?? '',
      e.verifiedBy ?? ''
    ]));

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => {
        // Escape quotes and wrap cells containing special chars in quotes
        const cellStr = (cell ?? '').toString().replace(/"/g, '""');
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr}"`;
        }
        return cellStr;
      }).join(','))
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const filename = `volunteer-entries-${user?.id ?? 'student'}-${new Date().toISOString().slice(0,10)}.csv`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((navigator as any).msSaveBlob) { // IE10+
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (navigator as any).msSaveBlob(blob, filename);
    } else {
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  // Export the logged-in student's entries to PDF
  const exportPdf = () => {
    if (!studentEntries || studentEntries.length === 0) {
      return;
    }

    const doc = new jsPDF();

    // Add title with VT colors
    doc.setFontSize(20);
    doc.setTextColor(134, 31, 65); // VT maroon
    doc.text('Volunteer Hours Report', 14, 20);

    // Add student info
    doc.setFontSize(12);
    doc.setTextColor(117, 120, 123); // Hokie stone
    doc.text(`Student: ${user?.name ?? 'N/A'}`, 14, 30);
    doc.text(`Email: ${user?.email ?? 'N/A'}`, 14, 37);
    doc.text(`Report Date: ${new Date().toLocaleDateString()}`, 14, 44);

    // Add statistics
    doc.setFontSize(14);
    doc.setTextColor(134, 31, 65);
    doc.text('Summary Statistics', 14, 56);
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text(`Total Hours: ${formatHours(stats.totalHours)}`, 14, 63);
    doc.text(`Approved Hours: ${formatHours(stats.approvedHours)}`, 14, 69);
    doc.text(`Pending Hours: ${formatHours(stats.pendingHours)}`, 14, 75);
    doc.text(`Rejected Entries: ${stats.rejectedEntries}`, 14, 81);

    // Add entries table
    const tableData = studentEntries.map(e => [
      new Date(e.date).toLocaleDateString(),
      e.organization,
      e.description.substring(0, 40) + (e.description.length > 40 ? '...' : ''),
      formatHours(e.hours),
      e.status.charAt(0).toUpperCase() + e.status.slice(1)
    ]);

    autoTable(doc, {
      startY: 90,
      head: [['Date', 'Organization', 'Description', 'Hours', 'Status']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [134, 31, 65], textColor: [255, 255, 255] },
      styles: { fontSize: 9 },
      columnStyles: {
        0: { cellWidth: 25 },
        1: { cellWidth: 35 },
        2: { cellWidth: 70 },
        3: { cellWidth: 20 },
        4: { cellWidth: 25 }
      }
    });

    // Add detailed entries on new pages if there are reflections
    const entriesWithReflections = studentEntries.filter(e => e.reflection && e.reflection.trim().length > 0);
    if (entriesWithReflections.length > 0) {
      doc.addPage();
      doc.setFontSize(16);
      doc.setTextColor(134, 31, 65);
      doc.text('Detailed Reflections', 14, 20);

      let yPos = 30;
      entriesWithReflections.forEach((entry) => {
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }

        doc.setFontSize(12);
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'bold');
        doc.text(`${new Date(entry.date).toLocaleDateString()} - ${entry.organization}`, 14, yPos);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        yPos += 6;
        doc.text(`Hours: ${formatHours(entry.hours)} | Status: ${entry.status}`, 14, yPos);

        yPos += 6;
        doc.setTextColor(117, 120, 123);
        const reflectionLines = doc.splitTextToSize(`Reflection: ${entry.reflection}`, 180);
        doc.text(reflectionLines, 14, yPos);
        yPos += reflectionLines.length * 5 + 10;
      });
    }

    // Save the PDF
    const filename = `volunteer-report-${user?.id ?? 'student'}-${new Date().toISOString().slice(0,10)}.pdf`;
    doc.save(filename);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fef5f0', width: '100vw', position: 'absolute', left: 0, top: 0, overflowX: 'hidden' }}>
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#861F41' }}>
              {user?.name ? `${user.name}'s Dashboard` : 'Student Dashboard'}
              {readOnlyMode && <span className="text-lg ml-2" style={{ color: '#E5751F' }}>(Parent View)</span>}
            </h1>
            <div className="text-sm mt-1" style={{ color: '#75787b' }}>
              {user?.email ?? ''}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setReadOnlyMode(!readOnlyMode)}
              className="px-4 py-2 rounded-md text-white font-medium transition-colors"
              style={{ backgroundColor: readOnlyMode ? '#75787b' : '#861F41' }}
            >
              {readOnlyMode ? 'Switch to Student Mode' : 'Switch to Parent View'}
            </button>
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

        {loading && <div className="mb-4 text-sm" style={{ color: '#75787b' }}>Loading your hours...</div>}
        {error && <div className="mb-4 text-sm text-red-600">Error: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#861F41' }}>
            <div className="text-sm" style={{ color: '#ffffff' }}>Total Hours</div>
            <div className="text-2xl font-bold" style={{ color: '#ffffff' }}>{formatHours(stats.totalHours)}</div>
          </div>
          <div className="p-4 rounded-lg shadow-md" style={{ backgroundColor: '#E5751F' }}>
            <div className="text-sm" style={{ color: '#ffffff' }}>Pending</div>
            <div className="text-2xl font-bold" style={{ color: '#ffffff' }}>{formatHours(stats.pendingHours)}</div>
          </div>
          <div className="bg-green-600 p-4 rounded-lg shadow-md">
            <div className="text-sm text-white">Approved</div>
            <div className="text-2xl font-bold text-white">{formatHours(stats.approvedHours)}</div>
          </div>
          <div className="bg-red-600 p-4 rounded-lg shadow-md">
            <div className="text-sm text-white">Rejected</div>
            <div className="text-2xl font-bold text-white">{formatHours(rejectedHours)}</div>
            <div className="text-xs text-white mt-1">{stats.rejectedEntries} entries</div>
          </div>
        </div>

        {/* Export buttons placed above the add-entry form */}
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={exportCsv}
            disabled={!studentEntries || studentEntries.length === 0}
            className="px-4 py-2 rounded-md text-white font-medium transition-colors"
            style={{ backgroundColor: studentEntries && studentEntries.length > 0 ? '#22c55e' : '#9ca3af' }}
            onMouseEnter={(e) => { if (studentEntries && studentEntries.length > 0) e.currentTarget.style.backgroundColor = '#16a34a'; }}
            onMouseLeave={(e) => { if (studentEntries && studentEntries.length > 0) e.currentTarget.style.backgroundColor = '#22c55e'; }}
          >
            Export CSV
          </button>
          <button
            onClick={exportPdf}
            disabled={!studentEntries || studentEntries.length === 0}
            className="px-4 py-2 rounded-md text-white font-medium transition-colors"
            style={{ backgroundColor: studentEntries && studentEntries.length > 0 ? '#E5751F' : '#9ca3af' }}
            onMouseEnter={(e) => { if (studentEntries && studentEntries.length > 0) e.currentTarget.style.backgroundColor = '#d15c0a'; }}
            onMouseLeave={(e) => { if (studentEntries && studentEntries.length > 0) e.currentTarget.style.backgroundColor = '#E5751F'; }}
          >
            Export PDF
          </button>
          <div className="text-sm" style={{ color: '#75787b' }}>
            Download your volunteer entries report.
          </div>
        </div>

        {/* Scholarship Committee Section */}
        <div className="p-6 rounded-lg shadow-lg mb-8" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #861F41' }}>
          <h2 className="text-xl font-semibold mb-2" style={{ color: '#861F41' }}>Scholarship Committees</h2>
          <p className="text-sm mb-4" style={{ color: '#75787b' }}>
            Send your volunteer hour reports to scholarship committees below.
          </p>
          
          <div className="space-y-3">
            {[
              { name: 'National Merit Scholarship Program', email: 'applications@nationalmerit.org', description: 'Academic excellence and community service' },
              { name: 'Coca-Cola Scholars Foundation', email: 'scholars@coca-cola.com', description: 'Leadership and service-oriented students' },
              { name: 'Gates Scholarship', email: 'scholars@gatesfoundation.org', description: 'Exceptional minority students' },
              { name: 'Dell Scholars Program', email: 'dellscholars@michaelandsusan.org', description: 'Students overcoming significant obstacles' },
              { name: 'Elks National Foundation', email: 'scholars@elks.org', description: 'Leadership, scholarship, and financial need' },
              { name: 'Jack Kent Cooke Foundation', email: 'scholars@jkcf.org', description: 'High-achieving students with financial need' },
              { name: 'Horatio Alger Association', email: 'scholarships@horatioalger.org', description: 'Students who have overcome adversity' },
              { name: 'AXA Achievement Scholarship', email: 'info@axaachievement.com', description: 'Students who demonstrate ambition and drive' },
              { name: 'Davidson Fellows Scholarship', email: 'fellows@davidsongifted.org', description: 'Extraordinary young people' },
              { name: 'Ron Brown Scholar Program', email: 'info@ronbrown.org', description: 'African American students demonstrating leadership' },
              { name: 'QuestBridge National College Match', email: 'questions@questbridge.org', description: 'High-achieving, low-income students' },
              { name: 'The Dream.US Scholarship', email: 'info@thedream.us', description: 'DREAMers with DACA or TPS status' },
            ].map((scholarship, idx) => (
              <div key={idx} className="border border-gray-200 p-4 rounded-md hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-base" style={{ color: '#861F41' }}>{scholarship.name}</h3>
                    <p className="text-sm mt-1" style={{ color: '#75787b' }}>{scholarship.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <svg className="w-4 h-4" style={{ color: '#E5751F' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <a 
                    href={`mailto:${scholarship.email}`}
                    className="text-sm hover:underline"
                    style={{ color: '#E5751F' }}
                  >
                    {scholarship.email}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {!readOnlyMode && <EntryForm onAdd={handleAddEntry} submitting={submitting} />}

        {readOnlyMode && (
          <div className="p-6 rounded-lg shadow-lg mb-8" style={{ backgroundColor: '#fff3cd', borderLeft: '4px solid #E5751F' }}>
            <p className="text-sm" style={{ color: '#856404' }}>
              <strong>Parent View:</strong> You are viewing this dashboard in read-only mode. You cannot add, edit, or delete volunteer entries.
            </p>
          </div>
        )}

        <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #E5751F' }}>
          <h2 className="text-xl font-semibold mb-4" style={{ color: '#E5751F' }}>My Volunteer Entries</h2>

          {studentEntries.length === 0 ? (
            <p style={{ color: '#000000' }}>You have no volunteer entries yet.</p>
          ) : (
            <div className="space-y-3">
              {studentEntries.map((entry) => {
                const effectiveStatus = notesContainRejected(entry) ? 'rejected' : entry.status;
                return (
                  <div key={entry.id} className="border border-gray-200 p-4 rounded-md">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-semibold" style={{ color: '#000000' }}>{entry.organization}</h3>
                        <p className="text-sm" style={{ color: '#000000' }}>{entry.description}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        effectiveStatus === 'approved' ? 'bg-green-500 text-white' :
                        effectiveStatus === 'rejected' ? 'bg-red-500 text-white' :
                        'bg-yellow-500 text-white'
                      }`}>
                        {effectiveStatus.charAt(0).toUpperCase() + effectiveStatus.slice(1)}
                      </span>
                    </div>
                    <div className="flex gap-4 text-sm" style={{ color: '#000000' }}>
                      <span>{formatHours(entry.hours)} hours</span>
                      <span>{new Date(entry.date).toLocaleDateString()}</span>
                    </div>
                    {entry.reflection && (
                      <p className="mt-2 text-sm" style={{ color: '#000000' }}>
                        <span className="font-medium">Reflection:</span> {entry.reflection}
                      </p>
                    )}
                    {entry.notes && (
                      <p className="mt-2 text-sm italic" style={{ color: '#000000' }}>
                        Note: {entry.notes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Small inline component for adding a new entry (keeps the page self-contained).
 * This is client-side only and appends to local state; server-side saving is not included here.
 */
function EntryForm({ onAdd, submitting }: { onAdd: (payload: { organization: string; description: string; hours: number; date: string; reflection?: string }) => Promise<void>, submitting?: boolean }) {
  const [organization, setOrganization] = useState('');
  const [description, setDescription] = useState('');
  const [hours, setHours] = useState('');
  const [date, setDate] = useState('');
  const [reflection, setReflection] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!organization.trim() || !description.trim() || !hours || !date) {
      setLocalError('All fields are required');
      return;
    }

    const hoursNum = Number(hours);
    if (!Number.isFinite(hoursNum) || hoursNum <= 0) {
      setLocalError('Hours must be a positive number');
      return;
    }

    try {
      await onAdd({
        organization: organization.trim(),
        description: description.trim(),
        hours: hoursNum,
        date,
        reflection: reflection.trim() || undefined,
      });
      // clear form on success
      setOrganization('');
      setDescription('');
      setHours('');
      setDate('');
      setReflection('');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to submit entry');
    }
  };

  return (
    <div className="p-6 rounded-lg shadow-lg mb-8" style={{ backgroundColor: '#ffffff', borderLeft: '4px solid #861F41' }}>
      <h2 className="text-xl font-semibold mb-4" style={{ color: '#861F41' }}>Log Volunteer Hours</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Organization</label>
          <input value={organization} onChange={(e) => setOrganization(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black" required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black" rows={3} required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Hours</label>
            <input type="number" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black" required />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1" style={{ color: '#000000' }}>Reflection (Optional)</label>
          <textarea value={reflection} onChange={(e) => setReflection(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black" rows={3} placeholder="Reflect on your volunteer experience..." />
        </div>

        {localError && <div className="text-sm text-red-600">{localError}</div>}

        <div>
          <button type="submit" disabled={submitting} className="flex-1 text-white py-2 px-4 rounded-md font-medium transition-colors" style={{ backgroundColor: submitting ? '#a85972' : '#861F41' }}>
            {submitting ? 'Submitting...' : 'Submit Entry'}
          </button>
        </div>
      </form>
    </div>
  );
}