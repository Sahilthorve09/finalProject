import React, { useState, useEffect } from 'react';

const API_BASE_URL = 'http://localhost:5000/api';

// Alard University department fees structure (in INR per year)
const DEPARTMENT_FEES = {
  'Computer Science and Engineering': 180000,
  'Cyber Security and Forensics': 185000,
  'Artificial Intelligence and Data Science': 190000,
  'Artificial Intelligence and Machine Learning': 190000,
  'Civil Engineering': 160000,
  'Electrical Engineering': 165000,
  'Electronics & Telecommunication Engineering': 170000,
  'Mechanical Engineering': 158000
};

const AdmissionDashboard = () => {
  const [newStudent, setNewStudent] = useState({
    firstName: '',
    lastName: '',
    universityId: '',
    departmentId: '',
    year: '',
    personalEmail: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    scholarship: '0'
  });
  const [generatedCredentials, setGeneratedCredentials] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [admissionOptions, setAdmissionOptions] = useState({ universities: [], years: [] });
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(null);

  // Fetch admission options on component mount
  useEffect(() => {
    fetchAdmissionOptions();
    fetchStats();
    fetchRecentStudents();
  }, []);

  const getAuthHeader = () => {
    const token = localStorage.getItem('authToken');
    return { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
  };

  const getDepartmentFees = (departmentId, scholarship) => {
    if (!departmentId || !admissionOptions.universities) return 0;
    
    // Find the department in the universities data
    let selectedDepartment = null;
    for (const university of admissionOptions.universities) {
      selectedDepartment = university.departments?.find(dept => dept.id === parseInt(departmentId));
      if (selectedDepartment) break;
    }
    
    if (!selectedDepartment) return 0;
    
    const totalFees = selectedDepartment.fees || 100000;
    const scholarshipPercentage = parseInt(scholarship) || 0;
    const payableFees = totalFees - (totalFees * scholarshipPercentage / 100);
    return payableFees;
  };

  const fetchAdmissionOptions = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admission/options`, {
        headers: getAuthHeader()
      });
      const data = await response.json();
      if (response.ok) {
        setAdmissionOptions(data);
      }
    } catch (error) {
      console.error('Failed to fetch admission options:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admission/stats`, {
        headers: getAuthHeader()
      });
      const data = await response.json();
      if (response.ok) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const fetchRecentStudents = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admission/students?limit=5`, {
        headers: getAuthHeader()
      });
      const data = await response.json();
      if (response.ok) {
        setStudents(data.students);
      }
    } catch (error) {
      console.error('Failed to fetch students:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewStudent(prev => ({ ...prev, [name]: value }));
    setError('');
    setSuccess('');
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_BASE_URL}/admission/admit`, {
        method: 'POST',
        headers: getAuthHeader(),
        body: JSON.stringify(newStudent)
      });

      const data = await response.json();

      if (response.ok) {
        setGeneratedCredentials({
          email: data.student.loginEmail,
          password: data.student.defaultPassword,
          studentId: data.student.studentId,
          rollNumber: data.student.rollNumber,
          feesDetails: data.feesDetails || null
        });
        setSuccess(`Student admitted successfully! Login Email: ${data.student.loginEmail}`);
        setNewStudent({
          firstName: '',
          lastName: '',
          universityId: '',
          departmentId: '',
          year: '',
          personalEmail: '',
          phone: '',
          dateOfBirth: '',
          gender: '',
          address: '',
          scholarship: '0'
        });
        // Refresh data
        fetchStats();
        fetchRecentStudents();
      } else {
        setError(data.error || 'Failed to admit student');
      }
    } catch (error) {
      setError('Network error. Please try again.');
      console.error('Admission error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-gray-800">Student Admission</h2>
        <div className="text-sm text-gray-500">
          Total Students: {stats?.totalStudents || 0} | Active: {stats?.activeStudents || 0}
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="text-sm font-medium text-blue-800">Total Students</h3>
            <p className="text-2xl font-bold text-blue-900">{stats.totalStudents}</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <h3 className="text-sm font-medium text-green-800">Active Students</h3>
            <p className="text-2xl font-bold text-green-900">{stats.activeStudents}</p>
          </div>
          <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
            <h3 className="text-sm font-medium text-yellow-800">Recent Admissions</h3>
            <p className="text-2xl font-bold text-yellow-900">{stats.recentAdmissions}</p>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
            <h3 className="text-sm font-medium text-purple-800">Departments</h3>
            <p className="text-2xl font-bold text-purple-900">{stats.departmentStats?.length || 0}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Admission Form */}
        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200">
            <h3 className="text-xl font-semibold mb-4">Admit New Student</h3>
            
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}
            
            {success && (
              <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
                {success}
              </div>
            )}
            
            <form onSubmit={handleAddStudent} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={newStudent.firstName}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={newStudent.lastName}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="universityId" className="block text-sm font-medium text-gray-700 mb-1">
                    University *
                  </label>
                  <select
                    id="universityId"
                    name="universityId"
                    value={newStudent.universityId}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select University</option>
                    {admissionOptions.universities?.map(university => (
                      <option key={university.id} value={university.id}>
                        {university.name} ({university.location})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label htmlFor="departmentId" className="block text-sm font-medium text-gray-700 mb-1">
                    Department *
                  </label>
                  <select
                    id="departmentId"
                    name="departmentId"
                    value={newStudent.departmentId}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    disabled={!newStudent.universityId}
                  >
                    <option value="">Select Department</option>
                    {newStudent.universityId && admissionOptions.universities
                      ?.find(uni => uni.id === parseInt(newStudent.universityId))
                      ?.departments?.map(dept => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name} - ₹{dept.fees?.toLocaleString()}/year
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="year" className="block text-sm font-medium text-gray-700 mb-1">
                    Academic Year *
                  </label>
                  <select
                    id="year"
                    name="year"
                    value={newStudent.year}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Year</option>
                    {admissionOptions.years?.map(year => (
                      <option key={year} value={year}>Year {year}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="scholarship" className="block text-sm font-medium text-gray-700 mb-1">
                    Scholarship *
                  </label>
                  <select
                    id="scholarship"
                    name="scholarship"
                    value={newStudent.scholarship}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="0">No Scholarship (0%)</option>
                    <option value="25">Merit Scholarship (25%)</option>
                    <option value="50">Partial Scholarship (50%)</option>
                    <option value="75">Full Scholarship (75%)</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Estimated Annual Fees
                  </label>
                  <div className="w-full rounded-md border border-gray-300 px-3 py-2 bg-gray-50 text-gray-600">
                    {newStudent.departmentId ? (
                      <span>
                        ₹{getDepartmentFees(newStudent.departmentId, newStudent.scholarship).toLocaleString()}
                        {newStudent.scholarship !== '0' && (
                          <span className="text-green-600 text-sm ml-2">
                            ({newStudent.scholarship}% scholarship applied)
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-gray-400">Select department first</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="personalEmail" className="block text-sm font-medium text-gray-700 mb-1">
                    Personal Email
                  </label>
                  <input
                    type="email"
                    id="personalEmail"
                    name="personalEmail"
                    value={newStudent.personalEmail}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="student@gmail.com"
                  />
                </div>
                
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={newStudent.phone}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="+1234567890"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700 mb-1">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    id="dateOfBirth"
                    name="dateOfBirth"
                    value={newStudent.dateOfBirth}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label htmlFor="gender" className="block text-sm font-medium text-gray-700 mb-1">
                    Gender
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    value={newStudent.gender}
                    onChange={handleInputChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
                  Address
                </label>
                <textarea
                  id="address"
                  name="address"
                  value={newStudent.address}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Student's complete address"
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full md:w-auto px-6 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Admitting Student...' : 'Admit Student'}
                </button>
              </div>
            </form>
            
            {generatedCredentials && (
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <h4 className="font-semibold text-green-800 mb-2">Student Credentials Generated Successfully!</h4>
                <div className="space-y-2 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <strong className="text-green-700">Login Email:</strong>
                      <p className="font-mono bg-white p-2 rounded border">{generatedCredentials.email}</p>
                    </div>
                    <div>
                      <strong className="text-green-700">Default Password:</strong>
                      <p className="font-mono bg-white p-2 rounded border">{generatedCredentials.password}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <strong className="text-green-700">Student ID:</strong>
                      <p className="font-mono bg-white p-2 rounded border">{generatedCredentials.studentId}</p>
                    </div>
                    <div>
                      <strong className="text-green-700">Roll Number:</strong>
                      <p className="font-mono bg-white p-2 rounded border">{generatedCredentials.rollNumber}</p>
                    </div>
                  </div>
                  {generatedCredentials.feesDetails && (
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
                      <strong className="text-blue-800">Fees Details:</strong>
                      <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
                        <div>
                          <span className="text-blue-700">Total Fees:</span>
                          <p className="font-mono">₹{generatedCredentials.feesDetails.totalFees.toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-blue-700">Scholarship:</span>
                          <p className="font-mono">{generatedCredentials.feesDetails.scholarshipPercentage}</p>
                        </div>
                        <div>
                          <span className="text-blue-700">Scholarship Amount:</span>
                          <p className="font-mono text-green-600">-₹{generatedCredentials.feesDetails.scholarshipAmount.toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-blue-700">Payable Fees:</span>
                          <p className="font-mono font-bold text-blue-900">₹{generatedCredentials.feesDetails.payableFees.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-yellow-800">
                    <strong>Note:</strong> Student can now login with the generated email and password 'student'
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Students */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200">
            <h3 className="text-lg font-semibold mb-4">Recent Admissions</h3>
            {students.length > 0 ? (
              <div className="space-y-3">
                {students.map((student, index) => (
                  <div key={student.id || index} className="p-3 bg-gray-50 rounded-lg border">
                    <div className="font-medium text-sm">
                      {student.firstName} {student.lastName}
                    </div>
                    <div className="text-xs text-gray-600">
                      {student.department} - Year {student.year}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      ID: {student.studentId}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No recent admissions</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdmissionDashboard;