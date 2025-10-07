import React, { useEffect, useMemo, useState } from 'react';
import API_ENDPOINTS, { api } from '@/utils/api';
import { useAuthStore } from '@/store';

const FacultyList = () => {
  const { user } = useAuthStore();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [allDepartments, setAllDepartments] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'hod'

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.get(API_ENDPOINTS.USERS.FACULTY_OVERVIEW);
        setList(data.faculty || []);

        if (user?.facultyRole === 'principal') {
          // Load complete department list
          const unis = await api.get(API_ENDPOINTS.UNIVERSITIES.BASE);
          const uniList = Array.isArray(unis) ? unis : (unis.universities || []);
          const depPromises = (uniList || []).map(u => api.get(API_ENDPOINTS.UNIVERSITIES.DEPARTMENTS(u.id)));
          const depResults = await Promise.allSettled(depPromises);
          const deps = depResults.flatMap(r => r.status === 'fulfilled' ? (Array.isArray(r.value) ? r.value : (r.value.departments || [])) : []);
          const map = new Map();
          deps.forEach(d => { if (d?.id) map.set(d.id, d); });
          setAllDepartments(Array.from(map.values()));
        }
      } catch (e) {
        setError(e.message || 'Failed to load faculty');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.facultyRole]);

  const departmentOptions = useMemo(() => {
    if (allDepartments.length > 0) return allDepartments.map(d => ({ id: d.id, name: d.name }));
    const set = new Map();
    (list || []).forEach(f => { if (f.department?.id) set.set(f.department.id, f.department.name); });
    return Array.from(set, ([id, name]) => ({ id, name }));
  }, [allDepartments, list]);

  const filtered = useMemo(() => {
    return (list || [])
      .filter(f => (deptFilter ? String(f.department?.id || '') === String(deptFilter) : true))
      .filter(f => (roleFilter === 'hod' ? f.facultyRole === 'hod' : true));
  }, [list, deptFilter, roleFilter]);

  const showDeptFilter = user?.facultyRole === 'principal';
  const showRoleFilter = user?.facultyRole === 'principal';

  return (
    <div className="p-3 lg:p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 gap-3">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">Faculty</h2>
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center w-full lg:w-auto">
          {showDeptFilter && (
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">All Departments</option>
              {departmentOptions.map(opt => (
                <option key={opt.id} value={opt.id}>{opt.name}</option>
              ))}
            </select>
          )}
          {showRoleFilter && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="all">Everyone</option>
              <option value="hod">HOD</option>
            </select>
          )}
        </div>
      </div>

      {error && <div className="mb-4 p-3 rounded bg-red-50 text-red-700 border border-red-200">{error}</div>}
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow-md border border-gray-200">
          <table className="min-w-full text-left">
            <thead>
              <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                <th className="py-3 px-6">Name</th>
                <th className="py-3 px-6">Email</th>
                <th className="py-3 px-6">Phone</th>
                <th className="py-3 px-6">Role</th>
                <th className="py-3 px-6">Department</th>
                <th className="py-3 px-6">Employee ID</th>
              </tr>
            </thead>
            <tbody className="text-gray-600 text-sm font-light">
              {filtered.map((f) => (
                <tr key={f.id} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="py-3 px-6">{f.name}</td>
                  <td className="py-3 px-6">{f.email}</td>
                  <td className="py-3 px-6">{f.personalNumber || '—'}</td>
                  <td className="py-3 px-6 capitalize">{f.facultyRole || 'faculty'}</td>
                  <td className="py-3 px-6">{f.department?.name || '—'}</td>
                  <td className="py-3 px-6">{f.employeeId || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default FacultyList;
