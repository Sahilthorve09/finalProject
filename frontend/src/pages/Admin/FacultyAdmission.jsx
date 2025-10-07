import React, { useEffect, useMemo, useState } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const FacultyAdmission = () => {
  const [universities, setUniversities] = useState([]);
  const [filteredDepartments, setFilteredDepartments] = useState([]);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    gender: '',
    universityId: '',
    departmentId: '',
    facultyRole: 'faculty',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [principalAvailable, setPrincipalAvailable] = useState(true);
  const [hodAvailable, setHodAvailable] = useState(true);

  // Fetch initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [uniRes, statsRes] = await Promise.all([
          api.get(`${API_ENDPOINTS.UNIVERSITIES.BASE}?isActive=true`),
          api.get(API_ENDPOINTS.FACULTY.STATS),
        ]);
        setUniversities((uniRes && uniRes.universities) || []);
        setFilteredDepartments([]);

        // If there is at least one principal, disable the option globally
        if (statsRes && typeof statsRes.principals === 'number') {
          setPrincipalAvailable(statsRes.principals === 0);
        }
      } catch (e) {
        console.error('Failed to load initial data', e);
      }
    };
    loadData();
  }, []);

  // Load departments when university changes
  useEffect(() => {
    const loadDepartments = async () => {
      if (form.universityId) {
        try {
          const res = await api.get(`${API_ENDPOINTS.UNIVERSITIES.DEPARTMENTS(form.universityId)}?isActive=true`);
          const list = (res && res.departments) || [];
          setFilteredDepartments(list);
          if (!list.some(d => String(d.id) === String(form.departmentId))) {
            setForm(prev => ({ ...prev, departmentId: '' }));
          }
        } catch (e) {
          console.error('Failed to load departments', e);
          setFilteredDepartments([]);
          setForm(prev => ({ ...prev, departmentId: '' }));
        }
      } else {
        setFilteredDepartments([]);
        setForm(prev => ({ ...prev, departmentId: '' }));
      }
    };
    loadDepartments();
  }, [form.universityId]);

  // Check HOD availability when department changes
  useEffect(() => {
    const checkAvailability = async () => {
      try {
        if (form.departmentId) {
          const res = await api.get(API_ENDPOINTS.FACULTY.AVAILABILITY(form.departmentId));
          if (res && typeof res.hodAvailable === 'boolean') {
            setHodAvailable(res.hodAvailable);
          }
        } else {
          setHodAvailable(true);
        }
      } catch {
        setHodAvailable(true);
      }
    };
    checkAvailability();
  }, [form.departmentId]);

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = 'First name is required';
    if (!form.lastName.trim()) e.lastName = 'Last name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = 'Invalid email';
    if (!form.universityId) e.universityId = 'University is required';
    if (form.facultyRole !== 'principal' && !form.departmentId) e.departmentId = 'Department is required';
    if (form.password && form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (form.facultyRole === 'principal' && !principalAvailable) e.facultyRole = 'Principal already assigned';
    if (form.facultyRole === 'hod' && !hodAvailable) e.facultyRole = 'HOD already assigned for this department';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setResult(null);
    try {
      const payload = {
        email: form.email.trim(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        facultyRole: form.facultyRole,
        universityId: form.universityId ? Number(form.universityId) : null,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        phone: form.phone?.trim() || null,
        gender: form.gender || null,
      };
      if (form.password) payload.password = form.password;

      const res = await api.post(API_ENDPOINTS.FACULTY.CREATE, payload);
      setResult(res);
      alert('Faculty admitted successfully');
      // Reset form except university selection for convenience
      setForm(prev => ({
        ...prev,
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        gender: '',
        departmentId: '',
        facultyRole: 'faculty',
        password: '',
        confirmPassword: ''
      }));
    } catch (err) {
      alert(err.message || 'Failed to admit faculty');
    } finally {
      setSubmitting(false);
    }
  };

  const principalDisabled = useMemo(() => !principalAvailable, [principalAvailable]);
  const hodDisabled = useMemo(() => !hodAvailable || !form.departmentId, [hodAvailable, form.departmentId]);

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border max-w-4xl mx-auto">
        <h2 className="text-xl font-semibold mb-4">Admit Faculty</h2>
        <p className="text-sm text-gray-600 mb-6">Create a new faculty account. Principal is limited to one system-wide; HOD is limited to one per department.</p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">First Name</label>
            <input name="firstName" value={form.firstName} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2" />
            {errors.firstName && <p className="text-red-600 text-xs mt-1">{errors.firstName}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Last Name</label>
            <input name="lastName" value={form.lastName} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2" />
            {errors.lastName && <p className="text-red-600 text-xs mt-1">{errors.lastName}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium">Email</label>
            <input name="email" type="email" value={form.email} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2" />
            {errors.email && <p className="text-red-600 text-xs mt-1">{errors.email}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Phone</label>
            <input name="phone" value={form.phone} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2" />
          </div>

          <div>
            <label className="block text-sm font-medium">Gender</label>
            <select name="gender" value={form.gender} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2">
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium">University</label>
            <select name="universityId" value={form.universityId} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2">
              <option value="">Select university</option>
              {universities.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
            {errors.universityId && <p className="text-red-600 text-xs mt-1">{errors.universityId}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium">Department</label>
            <select name="departmentId" value={form.departmentId} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2" disabled={!form.universityId}>
              <option value="">{form.universityId ? 'Select department' : 'Select university first'}</option>
              {filteredDepartments.map(d => (
                <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
              ))}
            </select>
            {errors.departmentId && <p className="text-red-600 text-xs mt-1">{errors.departmentId}</p>}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium">Role</label>
            <div className="mt-1 flex gap-6 items-center">
              <label className={`flex items-center gap-2 ${principalDisabled ? 'opacity-50' : ''}`}>
                <input type="radio" name="facultyRole" value="principal" checked={form.facultyRole === 'principal'} onChange={handleChange} disabled={principalDisabled} />
                Principal
              </label>
              <label className={`flex items-center gap-2 ${hodDisabled ? 'opacity-50' : ''}`}>
                <input type="radio" name="facultyRole" value="hod" checked={form.facultyRole === 'hod'} onChange={handleChange} disabled={hodDisabled} />
                HOD
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="facultyRole" value="faculty" checked={form.facultyRole === 'faculty'} onChange={handleChange} />
                Faculty
              </label>
            </div>
            {errors.facultyRole && <p className="text-red-600 text-xs mt-1">{errors.facultyRole}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium">Set Password (optional)</label>
            <input name="password" type="password" value={form.password} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2" placeholder="Leave empty to auto-generate" />
            {errors.password && <p className="text-red-600 text-xs mt-1">{errors.password}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Confirm Password</label>
            <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} className="mt-1 w-full border rounded px-3 py-2" />
            {errors.confirmPassword && <p className="text-red-600 text-xs mt-1">{errors.confirmPassword}</p>}
          </div>

          <div className="md:col-span-2 flex items-center justify-between mt-2">
            <div className="text-sm text-gray-600">
              {principalDisabled && <span className="mr-4">Principal already assigned system-wide.</span>}
              {!hodAvailable && form.departmentId && <span>HOD already assigned for selected department.</span>}
            </div>
            <button type="submit" disabled={submitting} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400">
              {submitting ? 'Submitting…' : 'Admit Faculty'}
            </button>
          </div>
        </form>

        {result?.faculty && (
          <div className="mt-6 p-4 border rounded bg-gray-50">
            <h4 className="font-semibold mb-2">Account Created</h4>
            <ul className="text-sm text-gray-800 list-disc list-inside space-y-1">
              <li>Name: {result.faculty.firstName} {result.faculty.lastName}</li>
              <li>Email: {result.faculty.email}</li>
              <li>Employee ID: {result.faculty.employeeId}</li>
              {result.faculty.tempPassword && <li>Temporary Password: {result.faculty.tempPassword}</li>}
              <li>Role: {result.faculty.facultyRole}</li>
              <li>Must Change Password: {result.faculty.mustChangePassword ? 'Yes' : 'No'}</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default FacultyAdmission;
