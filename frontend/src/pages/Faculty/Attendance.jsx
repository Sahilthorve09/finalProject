import React, { useEffect, useMemo, useState, useRef } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';
import { authUtils } from '../../utils/auth';
import QRCode from 'react-qr-code';

const FacultyAttendance = () => {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedAssignment, setSelectedAssignment] = useState({ year: '', semester: '' });
  const [duration, setDuration] = useState(10);
  const [useGeo, setUseGeo] = useState(false);
  const [radius, setRadius] = useState(100);
  const [latlng, setLatlng] = useState({ lat: null, lng: null });

  const [session, setSession] = useState(null);
  const [starting, setStarting] = useState(false);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState('');

  // Attendance list state
  const [filterDate, setFilterDate] = useState(() => new Date().toISOString().slice(0,10));
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [attendanceList, setAttendanceList] = useState([]);
  const refreshTimerRef = useRef(null);

  useEffect(() => {
    // Load faculty subjects for attendance
    (async () => {
      try {
        const [profileResp, result] = await Promise.all([
          authUtils.getProfile(),
          api.get(API_ENDPOINTS.ATTENDANCE.FACULTY_SUBJECTS)
        ]);
        const list = result.success ? result.data : [];
        setSubjects(list);

        // Use preferred course if set; else default to first
        const preferredCourseId = profileResp?.permissions?.preferredCourseId;
        if (preferredCourseId) {
          let matched = null;
          let matchedSubId = null;
          for (const s of list) {
            const hit = (s.assignments || []).find(a => String(a.courseId) === String(preferredCourseId));
            if (hit) { matched = hit; matchedSubId = s.id; break; }
          }
          if (matched && matchedSubId) {
            setSelectedSubject(String(matchedSubId));
            setSelectedAssignment({ year: matched.year, semester: matched.semester });
            return;
          }
        }

        if (list.length > 0) {
          setSelectedSubject(String(list[0].id));
          if (list[0].assignments && list[0].assignments.length > 0) {
            const firstAssignment = list[0].assignments[0];
            setSelectedAssignment({ 
              year: firstAssignment.year, 
              semester: firstAssignment.semester 
            });
          }
        }
      } catch (e) {
        console.error('Failed to load subjects:', e);
      }
    })();
  }, []);

  const fetchGeo = () => {
    if (!useGeo) return;
    if (!navigator.geolocation) return setError('Geolocation not supported');
    navigator.geolocation.getCurrentPosition(
      (pos) => setLatlng({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => setError(err.message || 'Geo error'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const startSession = async () => {
    try {
      setError('');
      setStarting(true);
      const body = {
        subjectId: Number(selectedSubject),
        year: Number(selectedAssignment.year),
        semester: Number(selectedAssignment.semester),
        durationMinutes: Number(duration),
      };
      if (useGeo && latlng.lat && latlng.lng) {
        body.lat = latlng.lat;
        body.lng = latlng.lng;
        body.radiusMeters = Number(radius);
      }
      const res = await api.post(API_ENDPOINTS.ATTENDANCE.SESSIONS_START, body);
      const newSession = res.data || res;
      setSession(newSession);
      // Sync filters with started session
      if (newSession?.subject?.id) {
        setSelectedSubject(String(newSession.subject.id));
      }
      if (newSession?.year && newSession?.semester) {
        setSelectedAssignment({ year: Number(newSession.year), semester: Number(newSession.semester) });
      }
      // Trigger an immediate fetch
      setTimeout(() => fetchAttendance(), 0);
    } catch (e) {
      setError(e.message || 'Failed to start session');
    } finally {
      setStarting(false);
    }
  };


  const closeSession = async () => {
    if (!session?.sessionId) return;
    try {
      setClosing(true);
      await api.post(API_ENDPOINTS.ATTENDANCE.SESSIONS_CLOSE, { sessionId: session.sessionId });
      alert('Session closed and absentees marked.');
      setSession(null);
    } catch (e) {
      setError(e.message || 'Failed to close session');
    } finally {
      setClosing(false);
    }
  };

  // Fetch attendance with filters
  const fetchAttendance = async () => {
    if (!selectedSubject || !selectedAssignment.year || !selectedAssignment.semester || !filterDate) return;
    try {
      setListLoading(true);
      const qs = new URLSearchParams({
        subjectId: String(selectedSubject),
        year: String(selectedAssignment.year),
        semester: String(selectedAssignment.semester),
        date: filterDate,
        limit: '200',
      });
      const res = await api.get(`${API_ENDPOINTS.ATTENDANCE.BASE}?${qs.toString()}`);
      const rows = res.data || res;
      setAttendanceList(rows);
    } catch (e) {
      console.error('Fetch attendance failed:', e);
    } finally {
      setListLoading(false);
    }
  };

  // Auto-refresh while session is active
  useEffect(() => {
    if (session?.sessionId && autoRefresh) {
      fetchAttendance();
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
      refreshTimerRef.current = setInterval(fetchAttendance, 5000);
      return () => {
        if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
        refreshTimerRef.current = null;
      };
    } else {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    }
  }, [session?.sessionId, autoRefresh, selectedSubject, selectedAssignment.year, selectedAssignment.semester, filterDate]);

  // Manual refresh when filters change (without active session)
  useEffect(() => {
    if (!session?.sessionId) fetchAttendance();
  }, [selectedSubject, selectedAssignment.year, selectedAssignment.semester, filterDate]);

  const qrValue = useMemo(() => {
    if (!session?.qrPayload) return '';
    return JSON.stringify(session.qrPayload);
  }, [session]);

  return (
    <div className="p-3 lg:p-6 anim-fade-in">
      <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-4">Attendance (QR)</h2>

      {error && <div className="mb-3 p-3 rounded bg-red-50 text-red-700 border border-red-200">{error}</div>}

      <div className="bg-white p-4 lg:p-6 rounded-xl shadow-md border border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
          {subjects.length === 0 ? (
            <div className="text-sm text-gray-500 border border-dashed border-gray-300 rounded-md px-3 py-2">
              No subjects found for your profile. Please ask admin/HOD to assign courses.
            </div>
          ) : (
            <select 
              value={selectedSubject} 
              onChange={e => {
                setSelectedSubject(e.target.value);
                setSelectedAssignment({ year: '', semester: '' });
              }} 
              className="border border-gray-300 rounded-md px-3 py-2 w-full bg-white text-gray-900"
            >
              <option value="">Choose a subject...</option>
              {subjects.map(subject => (
                <option key={subject.id} value={subject.id}>
                  {subject.name} ({subject.code})
                </option>
              ))}
            </select>
          )}
        </div>
        {selectedSubject && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Year & Semester</label>
            <select 
              value={selectedAssignment.year && selectedAssignment.semester ? `${selectedAssignment.year}-${selectedAssignment.semester}` : ''}
              onChange={e => {
                if (e.target.value) {
                  const [year, semester] = e.target.value.split('-');
                  setSelectedAssignment({ year: parseInt(year), semester: parseInt(semester) });
                }
              }}
              className="border border-gray-300 rounded-md px-3 py-2 w-full"
            >
              <option value="">Choose assignment...</option>
              {subjects.find(s => s.id === parseInt(selectedSubject))?.assignments?.map(assignment => (
                <option key={`${assignment.year}-${assignment.semester}`} value={`${assignment.year}-${assignment.semester}`}>
                  Year {assignment.year}, Semester {assignment.semester}
                </option>
              )) || []}
            </select>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
          <input type="number" min="1" max="60" value={duration} onChange={e=>setDuration(e.target.value)} className="border border-gray-300 rounded-md px-3 py-2 w-full" />
        </div>
        <div className="md:col-span-2">
          <label className="inline-flex items-center space-x-2 text-sm text-gray-700">
            <input type="checkbox" checked={useGeo} onChange={e=>setUseGeo(e.target.checked)} />
            <span>Restrict to my location (geofence)</span>
          </label>
          {useGeo && (
            <div className="grid grid-cols-3 gap-3 mt-2">
              <input type="number" placeholder="Latitude" value={latlng.lat ?? ''} onChange={e=>setLatlng(p=>({...p, lat: e.target.value}))} className="border border-gray-300 rounded-md px-3 py-2" />
              <input type="number" placeholder="Longitude" value={latlng.lng ?? ''} onChange={e=>setLatlng(p=>({...p, lng: e.target.value}))} className="border border-gray-300 rounded-md px-3 py-2" />
              <input type="number" placeholder="Radius (m)" value={radius} onChange={e=>setRadius(e.target.value)} className="border border-gray-300 rounded-md px-3 py-2" />
              <button onClick={fetchGeo} className="col-span-3 px-3 py-2 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 text-sm">Use my current location</button>
            </div>
          )}
        </div>
        <div className="md:col-span-2 flex items-center gap-3 flex-wrap">
          <button disabled={!selectedSubject || !selectedAssignment.year || !selectedAssignment.semester || starting} onClick={startSession} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
            {starting ? 'Starting...' : 'Start Session'}
          </button>
          {session?.sessionId && (
            <button disabled={closing} onClick={closeSession} className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-md hover:bg-rose-700 disabled:opacity-50">
              {closing ? 'Closing...' : 'Close Session'}
            </button>
          )}
        </div>
      </div>

      {/* Attendance Filter and List */}
      <div className="bg-white p-4 lg:p-6 rounded-xl shadow-md border border-gray-200 anim-slide-up mb-6">
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input type="date" value={filterDate} onChange={e=>setFilterDate(e.target.value)} className="border border-gray-300 rounded-md px-3 py-2" />
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center text-sm text-gray-700 mt-6">
              <input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)} className="mr-2" />
              Auto-refresh (5s)
            </label>
            <button onClick={fetchAttendance} className="mt-6 px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50" disabled={listLoading}>
              {listLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-700">
                <th className="text-left p-2 border">Student</th>
                <th className="text-left p-2 border">Roll No</th>
                <th className="text-left p-2 border">Status</th>
                <th className="text-left p-2 border">Time In</th>
                <th className="text-left p-2 border">Marked By</th>
              </tr>
            </thead>
            <tbody>
              {attendanceList.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-3 text-center text-gray-500">No records found for selected filters.</td>
                </tr>
              ) : (
                attendanceList.map((rec) => (
                  <tr key={rec.id} className="border-b hover:bg-gray-50">
                    <td className="p-2 border">{rec.student?.firstName} {rec.student?.lastName}</td>
                    <td className="p-2 border">{rec.student?.rollNumber || '-'}</td>
                    <td className="p-2 border">{rec.status}</td>
                    <td className="p-2 border">{rec.timeIn || '-'}</td>
                    <td className="p-2 border">{rec.markedByFaculty ? `${rec.markedByFaculty.firstName} ${rec.markedByFaculty.lastName}` : '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {session?.sessionId && (
        <div className="bg-white p-4 lg:p-6 rounded-xl shadow-md border border-gray-200 anim-slide-up">
          <h3 className="text-lg font-medium text-gray-700 mb-3">Share this QR / Code with students</h3>
          <div className="flex items-center gap-6 flex-wrap">
            {qrValue && (
              <div className="p-2 bg-white border rounded-md">
                <QRCode value={qrValue} size={220} level="M" />
              </div>
            )}
            <div className="space-y-2 text-sm">
              <div><strong>Session ID:</strong> {session.sessionId}</div>
              <div><strong>Code:</strong> {session.code}</div>
              <div><strong>Expires at:</strong> {new Date(session.expiresAt).toLocaleString()}</div>
              <div className="text-gray-500">Payload: {JSON.stringify(session.qrPayload)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyAttendance;
