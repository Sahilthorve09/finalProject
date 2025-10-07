import React, { useEffect, useState } from 'react';
import { authUtils } from '../../utils/auth';
import { API_ENDPOINTS, api } from '../../utils/api.js';

// My Profile Content Component (real-time)
const MyProfile = ({ setProfilePic, profilePic }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Subject preference (for faculty/HOD only)
  const [subjects, setSubjects] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [savingPref, setSavingPref] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await authUtils.getProfile();
        if (mounted) {
          setProfile(data);
          // Load faculty subjects if eligible
          if (data.userType === 'faculty' && data.facultyRole !== 'principal') {
            try {
              const resp = await api.get(API_ENDPOINTS.ATTENDANCE.FACULTY_SUBJECTS);
              const list = resp.success ? resp.data : [];
              setSubjects(list);
              // Initialize selected from permissions if available
              const pref = data.permissions && data.permissions.preferredCourseId;
              if (pref) setSelectedCourseId(String(pref));
            } catch (err) {
              console.error('Failed to load faculty subjects:', err);
            }
          }
        }
      } catch (e) {
        if (mounted) setError(e.message || 'Failed to load profile');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return <div className="p-3 lg:p-6">Loading profile…</div>;
  }
  if (error) {
    return <div className="p-3 lg:p-6 text-red-600">{error}</div>;
  }

  return (
    <div className="p-3 lg:p-6">
      <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-4 lg:mb-6">My Profile</h2>
      <div className="bg-white p-4 lg:p-6 rounded-xl lg:rounded-2xl shadow-md border border-gray-200 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* Profile Picture */}
        <div className="flex flex-col items-center col-span-1 lg:col-span-2">
          <img src={profilePic} alt="Profile" className="w-20 h-20 lg:w-24 lg:h-24 rounded-full mb-3 lg:mb-4 object-cover" />
          {/* Optional: implement upload later */}
        </div>

        {/* Basic Info */}
        <div>
          <label className="block text-sm font-medium text-gray-700">First Name</label>
          <input className="mt-1 block w-full rounded-md shadow-sm border-none bg-gray-100 p-2" value={profile?.firstName || ''} readOnly />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Last Name</label>
          <input className="mt-1 block w-full rounded-md shadow-sm border-none bg-gray-100 p-2" value={profile?.lastName || ''} readOnly />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Email</label>
          <input className="mt-1 block w-full rounded-md shadow-sm border-none bg-gray-100 p-2" value={profile?.email || ''} readOnly />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Employee ID</label>
          <input className="mt-1 block w-full rounded-md shadow-sm border-none bg-gray-100 p-2" value={profile?.employeeId || ''} readOnly />
        </div>

        {/* Role & Department */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Role</label>
          <input className="mt-1 block w-full rounded-md shadow-sm border-none bg-gray-100 p-2" value={profile?.facultyRole || ''} readOnly />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Department</label>
          <input className="mt-1 block w-full rounded-md shadow-sm border-none bg-gray-100 p-2" value={profile?.department || ''} readOnly />
        </div>

        {/* Subject preference (only for faculty/HOD) */}
        {profile?.userType === 'faculty' && profile?.facultyRole !== 'principal' && (
          <div className="col-span-1 lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Subject (affects default in Attendance)</label>
            {subjects.length === 0 ? (
              <div className="mt-1 text-sm text-gray-500 border border-dashed border-gray-300 rounded-md p-2">
                No subjects assigned to you yet. Please contact admin/HOD.
              </div>
            ) : (
              <select
                className="mt-1 block w-full rounded-md border border-gray-300 p-2 bg-white text-gray-900"
                value={selectedCourseId}
                onChange={async (e) => {
                const val = e.target.value;
                setSelectedCourseId(val);
                setSaveMsg('');
                if (!val) return;
                try {
                  setSavingPref(true);
                  await api.put(API_ENDPOINTS.AUTH.PROFILE, { preferredCourseId: Number(val) });
                  setSaveMsg('Saved');
                } catch (err) {
                  setSaveMsg(err.message || 'Failed to save');
                } finally {
                  setSavingPref(false);
                  // refresh profile to reflect permissions
                  try {
                    const refreshed = await authUtils.getProfile();
                    setProfile(refreshed);
                  } catch {}
                }
              }}
            >
              <option value="">Select a subject...</option>
              {subjects.flatMap((sub) => (sub.assignments || []).map((a) => ({
                value: String(a.courseId),
                label: `${sub.name} (${sub.code}) - Year ${a.year}, Semester ${a.semester}`,
              }))).map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            )}
            <div className="text-xs text-gray-500 mt-1">{savingPref ? 'Saving...' : saveMsg}</div>
          </div>
        )}

        {/* Contact */}
        <div className="col-span-1 lg:col-span-2">
          <label className="block text-sm font-medium text-gray-700">Contact Number</label>
          <input className="mt-1 block w-full rounded-md shadow-sm border-none bg-gray-100 p-2" value={profile?.personalNumber || ''} readOnly />
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
