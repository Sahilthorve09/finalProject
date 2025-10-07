import YearDropdown from "../../components/FacultyComponent/Dropdown/YearDropdown";
import React, { useEffect, useMemo, useState } from 'react';
import API_ENDPOINTS, { api } from '@/utils/api';
import { useAuthStore } from '@/store';

// Map UI dropdown label to numeric year used in backend (if provided)
const yearLabelToNumber = (label) => {
  if (!label) return null;
  const l = label.toLowerCase();
  if (l.includes('first')) return 1;
  if (l.includes('second')) return 2;
  if (l.includes('third')) return 3;
  if (l.includes('fourth')) return 4;
  return null;
};

// Students Content Component (now uses real backend data and HOD scoping)
const Students = ({ selectedYear, setSelectedYear }) => {
  const { user } = useAuthStore();
  const [expandedId, setExpandedId] = useState(null);
  const [students, setStudents] = useState([]);
  const [totals, setTotals] = useState({ count: 0, totalPayable: 0, totalPaid: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [search, setSearch] = useState('');
  const isPrincipal = user?.facultyRole === 'principal';
  const isHod = user?.facultyRole === 'hod';
  const canViewFees = isPrincipal || isHod;

  const [allDepartments, setAllDepartments] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        // Load students overview
        const data = await api.get(API_ENDPOINTS.USERS.STUDENTS_OVERVIEW);
        setStudents(Array.isArray(data.students) ? data.students : []);
        setTotals(data.totals || { count: 0, totalPayable: 0, totalPaid: 0 });

        // Load departments for principal filter (complete list)
        if (user?.facultyRole === 'principal') {
          const unis = await api.get(API_ENDPOINTS.UNIVERSITIES.BASE);
          const uniList = Array.isArray(unis) ? unis : (unis.universities || []);
          const depPromises = (uniList || []).map(u => api.get(API_ENDPOINTS.UNIVERSITIES.DEPARTMENTS(u.id)));
          const depResults = await Promise.allSettled(depPromises);
          const deps = depResults.flatMap(r => r.status === 'fulfilled' ? (Array.isArray(r.value) ? r.value : (r.value.departments || [])) : []);
          // unique by id
          const map = new Map();
          deps.forEach(d => { if (d?.id) map.set(d.id, d); });
          setAllDepartments(Array.from(map.values()));
        }
      } catch (e) {
        setError(e.message || 'Failed to load students');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.facultyRole]);

  const departmentOptions = useMemo(() => {
    if (allDepartments.length > 0) {
      return allDepartments.map(d => ({ id: d.id, name: d.name }));
    }
    // Fallback from current students list
    const set = new Map();
    (students || []).forEach(s => {
      if (s.department?.id) set.set(s.department.id, s.department.name);
    });
    return Array.from(set, ([id, name]) => ({ id, name }));
  }, [allDepartments, students]);

  const currentStudents = useMemo(() => {
    const y = yearLabelToNumber(selectedYear);
    return (students || [])
      .filter(s => (y ? Number(s.year) === y : true))
      .filter(s => (deptFilter ? String(s.department?.id || '') === String(deptFilter) : true))
      .filter(s => {
        if (!search) return true;
        const q = search.toLowerCase();
        return (
          (s.name || '').toLowerCase().includes(q) ||
          (s.email || '').toLowerCase().includes(q) ||
          (s.personalNumber || '').toString().includes(q) ||
          (s.studentId || '').toLowerCase().includes(q) ||
          (s.rollNumber || '').toLowerCase().includes(q)
        );
      });
  }, [students, selectedYear, deptFilter, search]);

  const toggleRow = (id) => setExpandedId(expandedId === id ? null : id);

  return (
    <div className="p-3 lg:p-6 anim-fade-in">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 space-y-4 lg:space-y-0">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">My Students :</h2>
        <div className="w-full lg:w-auto flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
          {/* Search */}
          <input
            type="text"
            placeholder="Search name, email, phone, ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          />
          {/* Department filter (principal only) */}
          {user?.facultyRole === 'principal' && (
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
          <YearDropdown selectedYear={selectedYear} setSelectedYear={setSelectedYear} />
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded bg-red-50 text-red-700 border border-red-200">{error}</div>
      )}

      {loading ? (
        <div className="text-gray-600">Loading...</div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {currentStudents.map((s) => (
              <div key={s.id} className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-800">{s.name}</h3>
                    <p className="text-sm text-gray-600">Student ID: {s.studentId || '—'}</p>
                    <p className="text-sm text-gray-600">Personal: {s.personalNumber || '—'}</p>
                    {canViewFees && (
                      <p className="text-sm text-gray-600">Paid / Payable: ₹{(s.fees?.paid ?? 0).toLocaleString()} / ₹{(s.fees?.payable ?? 0).toLocaleString()}</p>
                    )}
                  </div>
                  <button 
                    onClick={() => toggleRow(s.id)}
                    className="p-2 text-gray-500 hover:text-gray-700"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${expandedId === s.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </div>
                {expandedId === s.id && (
                  <div className="border-t border-gray-200 pt-3 space-y-2 text-sm text-gray-700">
                    <p><strong>Department:</strong> {s.department?.name || '—'}</p>
                    <p><strong>Parent Number:</strong> {s.parentNumber || '—'}</p>
                    <p><strong>Address:</strong> {s.address || '—'}</p>
                    <p><strong>Year of Passing:</strong> {s.expectedYearOfPassing || '—'}</p>
                    <p><strong>Email:</strong> {s.email || '—'}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block overflow-x-auto bg-white rounded-lg shadow-md border border-gray-200">
            {canViewFees && (
              <div className="p-4 text-sm text-gray-700">
                <strong>Total:</strong> {totals.count} &nbsp;|
                &nbsp;<strong>Payable:</strong> ₹{totals.totalPayable.toLocaleString()} &nbsp;|
                &nbsp;<strong>Paid:</strong> ₹{totals.totalPaid.toLocaleString()} &nbsp;|
                &nbsp;<strong>Due:</strong> ₹{(totals.totalPayable - totals.totalPaid).toLocaleString()}
              </div>
            )}
            <table className="min-w-full text-left">
              <thead>
                <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                  <th className="py-3 px-6">Student Name</th>
                  <th className="py-3 px-6">Personal Number</th>
                  {canViewFees && (
                    <th className="py-3 px-6">Paid / Payable / Due</th>
                  )}
                  <th className="py-3 px-6">More</th>
                </tr>
              </thead>
              <tbody className="text-gray-600 text-sm font-light">
                {currentStudents.map((s) => (
                  <React.Fragment key={s.id}>
                    <tr className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="py-3 px-6">{s.name}</td>
                      <td className="py-3 px-6">{s.personalNumber || '—'}</td>
                      {canViewFees && (
                        <td className="py-3 px-6">
                          ₹{(s.fees?.paid ?? 0).toLocaleString()} / ₹{(s.fees?.payable ?? 0).toLocaleString()} / ₹{(s.fees ? Math.max(0, (s.fees.payable ?? 0) - (s.fees.paid ?? 0)) : 0).toLocaleString()}
                        </td>
                      )}
                      <td className="py-3 px-6 text-right">
                        <button onClick={() => toggleRow(s.id)}>
                          <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 mx-auto transition-transform duration-200 ${expandedId === s.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                    {expandedId === s.id && (
                      <tr className="bg-gray-50">
                        <td colSpan={canViewFees ? 4 : 3} className="p-4 border-t border-gray-200">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-700">
                            <div>
                              <p><strong>Department:</strong> {s.department?.name || '—'}</p>
                              <p><strong>Email:</strong> {s.email || '—'}</p>
                            </div>
                            <div>
                              <p><strong>Parent Number:</strong> {s.parentNumber || '—'}</p>
                              <p><strong>Address:</strong> {s.address || '—'}</p>
                            </div>
                            <div>
                              <p><strong>Year of Passing:</strong> {s.expectedYearOfPassing || '—'}</p>
                              {canViewFees && (
                                <p><strong>Last Payment:</strong> {s.fees?.lastPaymentDate ? new Date(s.fees.lastPaymentDate).toLocaleDateString() : '—'}</p>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
export default Students;
