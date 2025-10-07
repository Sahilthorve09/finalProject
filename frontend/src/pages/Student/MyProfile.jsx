import React, { useState, useEffect } from 'react';
import API_ENDPOINTS, { api } from '@/utils/api';
import { authUtils } from '@/utils/auth';

// My Profile Content Component
const MyProfile = ({ setProfilePic, profilePic, setProfileName, user }) => {
  // Use admission data as initial values where available
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [studentId, setStudentId] = useState(user?.studentId || '');
  const [rollNumber, setRollNumber] = useState(user?.rollNumber || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [year, setYear] = useState(user?.year || '');
  const [admissionDate, setAdmissionDate] = useState(
    user?.admissionDate ? new Date(user.admissionDate).toISOString().split('T')[0] : ''
  );
  
  // Editable fields (initialize with existing data if available)
  const [semester, setSemester] = useState(user?.semester || '');
  const [hasBacklog, setHasBacklog] = useState(user?.hasBacklog || 'no');
  const [backlogSubjects, setBacklogSubjects] = useState(user?.backlogSubjects || '');
  const [dob, setDob] = useState(
    user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : ''
  );
  const [personalNumber, setPersonalNumber] = useState(user?.personalNumber || '');
  const [parentNumber, setParentNumber] = useState(user?.parentNumber || '');
  const [address, setAddress] = useState(user?.address || '');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load real-time profile on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const prof = await authUtils.getProfile();
        if (!mounted || !prof) return;
        setFirstName(prof.firstName || '');
        setLastName(prof.lastName || '');
        setEmail(prof.email || '');
        setStudentId(prof.studentId || '');
        setRollNumber(prof.rollNumber || '');
        setDepartment(prof.department || '');
        setYear(prof.year || '');
        setAdmissionDate(prof.admissionDate || '');
        setSemester(prof.semester || '');
        setHasBacklog(prof.hasBacklog || 'no');
        setBacklogSubjects(prof.backlogSubjects || '');
        setDob(prof.dateOfBirth ? new Date(prof.dateOfBirth).toISOString().split('T')[0] : '');
        setPersonalNumber(prof.personalNumber || '');
        setParentNumber(prof.parentNumber || '');
        setAddress(prof.address || '');
      } catch (e) {
        // ignore load errors for now, show partial UI
      }
    })();
    return () => { mounted = false; };
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const updateData = {
        // Only send editable fields that can be updated
        semester,
        hasBacklog,
        backlogSubjects,
        dob,
        personalNumber,
        parentNumber,
        address
      };
      
      const result = await api.put(API_ENDPOINTS.AUTH.PROFILE, updateData);
      
      if (result && (result.success || result.user)) {
        const fullName = `${firstName} ${lastName}`;
        setProfileName && setProfileName(fullName);
        alert('Profile updated successfully!');
      } else {
        // Handle different error formats
        const errorMessage = result.error || result.message || `Server error: ${response.status}`;
        console.error('Update failed:', errorMessage, result); // Debug log
        setError(errorMessage);
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setError('Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfilePicChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePic(URL.createObjectURL(file));
    }
  };

  return (
    <div className="p-4 lg:p-6">
      <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-4 lg:mb-6">My Profile</h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>
      )}
      
      <form onSubmit={handleUpdate} className="bg-white p-4 lg:p-8 rounded-2xl shadow-md border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {/* Profile Picture */}
          <div className="flex flex-col items-center justify-center col-span-1 md:col-span-2 lg:col-span-1 mb-4 md:mb-0">
            <img src={profilePic} alt="Profile" className="w-20 h-20 lg:w-24 lg:h-24 rounded-full mb-2 object-cover" />
            <input
              type="file"
              accept="image/*"
              onChange={handleProfilePicChange}
              className="w-full text-xs lg:text-sm text-gray-500 file:mr-2 lg:file:mr-4 file:py-1 lg:file:py-2 file:px-2 lg:file:px-4 file:rounded-full file:border-0 file:text-xs lg:file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {/* ADMISSION DATA - READ ONLY */}
          <div className="col-span-full">
            <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">Admission Information (Read Only)</h3>
          </div>

          {/* First Name - Read Only */}
          <div>
            <label className="block text-sm font-medium text-gray-700">First Name:</label>
            <input 
              type="text" 
              value={firstName} 
              readOnly 
              className="mt-1 block w-full rounded-md bg-gray-100 border-gray-300 px-3 py-2 text-sm lg:text-base text-gray-600 cursor-not-allowed" 
            />
          </div>

          {/* Last Name - Read Only */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Last Name:</label>
            <input 
              type="text" 
              value={lastName} 
              readOnly 
              className="mt-1 block w-full rounded-md bg-gray-100 border-gray-300 px-3 py-2 text-sm lg:text-base text-gray-600 cursor-not-allowed" 
            />
          </div>

          {/* Email - Read Only */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Email:</label>
            <input 
              type="email" 
              value={email} 
              readOnly 
              className="mt-1 block w-full rounded-md bg-gray-100 border-gray-300 px-3 py-2 text-sm lg:text-base text-gray-600 cursor-not-allowed" 
            />
          </div>

          {/* Student ID - Read Only */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Student ID:</label>
            <input 
              type="text" 
              value={studentId} 
              readOnly 
              className="mt-1 block w-full rounded-md bg-gray-100 border-gray-300 px-3 py-2 text-sm lg:text-base text-gray-600 cursor-not-allowed" 
            />
          </div>

          {/* Roll Number - Read Only */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Roll Number:</label>
            <input 
              type="text" 
              value={rollNumber} 
              readOnly 
              className="mt-1 block w-full rounded-md bg-gray-100 border-gray-300 px-3 py-2 text-sm lg:text-base text-gray-600 cursor-not-allowed" 
            />
          </div>

          {/* Department - Read Only */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Department:</label>
            <input 
              type="text" 
              value={department} 
              readOnly 
              className="mt-1 block w-full rounded-md bg-gray-100 border-gray-300 px-3 py-2 text-sm lg:text-base text-gray-600 cursor-not-allowed" 
            />
          </div>

          {/* Year - Read Only */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Year:</label>
            <input 
              type="text" 
              value={year ? `Year ${year}` : ''} 
              readOnly 
              className="mt-1 block w-full rounded-md bg-gray-100 border-gray-300 px-3 py-2 text-sm lg:text-base text-gray-600 cursor-not-allowed" 
            />
          </div>

          {/* Admission Date - Read Only */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Admission Date:</label>
            <input 
              type="text" 
              value={admissionDate ? new Date(admissionDate).toLocaleDateString() : ''} 
              readOnly 
              className="mt-1 block w-full rounded-md bg-gray-100 border-gray-300 px-3 py-2 text-sm lg:text-base text-gray-600 cursor-not-allowed" 
            />
          </div>

          {/* EDITABLE DATA */}
          <div className="col-span-full">
            <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2 mt-6">Additional Information (Editable)</h3>
          </div>
          {/* Select Semester */}
          <div>
            <label htmlFor="semester" className="block text-sm font-medium text-gray-700">Current Semester:</label>
            <select 
              id="semester" 
              value={semester} 
              onChange={(e) => setSemester(e.target.value)} 
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm lg:text-base"
            >
              <option value="">Select a semester</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Have a backlog */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Have a backlog?</label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center">
                <input 
                  type="radio" 
                  name="backlog" 
                  value="yes" 
                  checked={hasBacklog === 'yes'} 
                  onChange={(e) => setHasBacklog(e.target.value)} 
                  className="mr-2"
                />
                Yes
              </label>
              <label className="flex items-center">
                <input 
                  type="radio" 
                  name="backlog" 
                  value="no" 
                  checked={hasBacklog === 'no'} 
                  onChange={(e) => setHasBacklog(e.target.value)} 
                  className="mr-2"
                />
                No
              </label>
            </div>
          </div>

          {/* Select Backlog Subjects (Conditional) */}
          {hasBacklog === 'yes' && (
            <div>
              <label htmlFor="backlog-subjects" className="block text-sm font-medium text-gray-700">Backlog Subjects:</label>
              <input 
                type="text" 
                id="backlog-subjects" 
                value={backlogSubjects} 
                onChange={(e) => setBacklogSubjects(e.target.value)} 
                placeholder="Enter subject names"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm lg:text-base" 
              />
            </div>
          )}

          {/* Date Of Birth */}
          <div>
            <label htmlFor="dob" className="block text-sm font-medium text-gray-700">Date Of Birth:</label>
            <input 
              type="date" 
              id="dob" 
              value={dob} 
              onChange={(e) => setDob(e.target.value)} 
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm lg:text-base" 
            />
          </div>

          {/* Personal Number */}
          <div>
            <label htmlFor="personal-number" className="block text-sm font-medium text-gray-700">Personal Number:</label>
            <input 
              type="tel" 
              id="personal-number" 
              value={personalNumber} 
              onChange={(e) => setPersonalNumber(e.target.value)} 
              placeholder="Enter your phone number"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm lg:text-base" 
            />
          </div>

          {/* Parent Number */}
          <div>
            <label htmlFor="parent-number" className="block text-sm font-medium text-gray-700">Parent Number:</label>
            <input 
              type="tel" 
              id="parent-number" 
              value={parentNumber} 
              onChange={(e) => setParentNumber(e.target.value)} 
              placeholder="Enter parent's phone number"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm lg:text-base" 
            />
          </div>

          {/* Address */}
          <div className="md:col-span-2">
            <label htmlFor="address" className="block text-sm font-medium text-gray-700">Address:</label>
            <textarea 
              id="address" 
              value={address} 
              onChange={(e) => setAddress(e.target.value)} 
              rows={3}
              placeholder="Enter your complete address"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm lg:text-base" 
            />
          </div>
        </div>
        
        {/* Submit button */}
        <div className="flex justify-center mt-6">
          <button 
            type="submit" 
            disabled={loading}
            className="px-6 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-sm lg:text-base flex items-center"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Updating...
              </>
            ) : (
              'Update Profile'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default MyProfile;
