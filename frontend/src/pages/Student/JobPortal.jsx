import React, { useState, useEffect, useCallback } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

// Job Card component
const JobCard = ({ job, onViewDetails, onApply, isApplied, isApplying }) => {
  const formatSalary = (min, max, currency = 'INR') => {
    if (!min && !max) return 'Salary not disclosed';
    if (min && max) return `${currency} ${min.toLocaleString()} - ${max.toLocaleString()}`;
    if (min) return `${currency} ${min.toLocaleString()}+`;
    return `Up to ${currency} ${max.toLocaleString()}`;
  };

  const formatDeadline = (deadline) => {
    const date = new Date(deadline);
    const now = new Date();
    const diffTime = date - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Expired';
    if (diffDays === 0) return 'Deadline Today';
    if (diffDays === 1) return 'Deadline Tomorrow';
    return `${diffDays} days left`;
  };

  const isDeadlineSoon = (deadline) => {
    const date = new Date(deadline);
    const now = new Date();
    const diffTime = date - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 3;
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-semibold text-gray-800 flex-1">
              {job.jobTitle}
            </h3>
            {job.featured && (
              <span className="ml-2 px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
                ⭐ Featured
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 font-medium mb-1">
            {job.companyName}
          </p>
          <div className="flex flex-wrap gap-2 mb-3">
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              job.jobType === 'Full-Time' ? 'bg-green-100 text-green-800' :
              job.jobType === 'Internship' ? 'bg-blue-100 text-blue-800' :
              job.jobType === 'Part-Time' ? 'bg-orange-100 text-orange-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {job.jobType}
            </span>
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              job.workMode === 'Remote' ? 'bg-purple-100 text-purple-800' :
              job.workMode === 'Hybrid' ? 'bg-indigo-100 text-indigo-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {job.workMode}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center text-sm text-gray-600">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {job.location}
        </div>

        <div className="flex items-center text-sm text-gray-600">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
          </svg>
          {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
        </div>

        <div className="flex items-center text-sm text-gray-600">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0V6a2 2 0 012-2h4a2 2 0 012 2v1m-6 0h8m-8 0H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V9a2 2 0 00-2-2h-2" />
          </svg>
          {job.currentApplications || 0} / {job.maxApplications || '∞'} applications
        </div>

        <div className={`flex items-center text-sm ${isDeadlineSoon(job.applicationDeadline) ? 'text-red-600' : 'text-gray-600'}`}>
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {formatDeadline(job.applicationDeadline)}
        </div>
      </div>

      {/* Required Skills */}
      {(() => {
        // Parse requiredSkills if it's a string, otherwise use as-is
        const skills = typeof job.requiredSkills === 'string' 
          ? JSON.parse(job.requiredSkills || '[]') 
          : (job.requiredSkills || []);
        
        return skills && Array.isArray(skills) && skills.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-gray-500 mb-2">Required Skills:</p>
            <div className="flex flex-wrap gap-1">
              {skills.slice(0, 4).map((skill, index) => (
                <span key={index} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded">
                  {skill}
                </span>
              ))}
              {skills.length > 4 && (
                <span className="px-2 py-1 bg-gray-50 text-gray-500 text-xs rounded">
                  +{skills.length - 4} more
                </span>
              )}
            </div>
          </div>
        );
      })()}

      <div className="flex gap-2">
        <button
          onClick={() => onViewDetails(job)}
          className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200 transition-colors"
        >
          View Details
        </button>
        {!isApplied ? (
          <button
            onClick={() => onApply(job)}
            disabled={isApplying}
            className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              isApplying
                ? 'bg-blue-400 text-white cursor-wait'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isApplying ? 'Applying...' : 'Apply Now'}
          </button>
        ) : (
          <span className="flex-1 px-4 py-2 bg-green-100 text-green-800 text-sm font-medium rounded-md text-center">
            Applied
          </span>
        )}
      </div>
    </div>
  );
};

// Job Details Modal component
const JobDetailsModal = ({ job, isOpen, onClose, onApply, isApplied, isApplying }) => {
  if (!isOpen || !job) return null;

  const formatSalary = (min, max, currency = 'INR') => {
    if (!min && !max) return 'Salary not disclosed';
    if (min && max) return `${currency} ${min.toLocaleString()} - ${max.toLocaleString()}`;
    if (min) return `${currency} ${min.toLocaleString()}+`;
    return `Up to ${currency} ${max.toLocaleString()}`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">{job.jobTitle}</h2>
              <p className="text-lg text-gray-600 font-medium">{job.companyName}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  job.jobType === 'Full-Time' ? 'bg-green-100 text-green-800' :
                  job.jobType === 'Internship' ? 'bg-blue-100 text-blue-800' :
                  job.jobType === 'Part-Time' ? 'bg-orange-100 text-orange-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {job.jobType}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  job.workMode === 'Remote' ? 'bg-purple-100 text-purple-800' :
                  job.workMode === 'Hybrid' ? 'bg-indigo-100 text-indigo-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {job.workMode}
                </span>
                {job.featured && (
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-sm font-medium rounded-full">
                    ⭐ Featured
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="ml-4 p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Job Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center text-sm">
              <svg className="w-5 h-5 mr-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              <span className="font-medium text-gray-700">Location:</span>
              <span className="ml-1">{job.location}</span>
            </div>
            <div className="flex items-center text-sm">
              <svg className="w-5 h-5 mr-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
              <span className="font-medium text-gray-700">Salary:</span>
              <span className="ml-1">{formatSalary(job.salaryMin, job.salaryMax, job.currency)}</span>
            </div>
            <div className="flex items-center text-sm">
              <svg className="w-5 h-5 mr-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-medium text-gray-700">Deadline:</span>
              <span className="ml-1">{new Date(job.applicationDeadline).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center text-sm">
              <svg className="w-5 h-5 mr-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0V6a2 2 0 012-2h4a2 2 0 012 2v1m-6 0h8m-8 0H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V9a2 2 0 00-2-2h-2" />
              </svg>
              <span className="font-medium text-gray-700">Applications:</span>
              <span className="ml-1">{job.currentApplications || 0} / {job.maxApplications || '∞'}</span>
            </div>
          </div>

          {/* Job Description */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Job Description</h3>
            <div className="prose prose-sm max-w-none text-gray-600">
              <p>{job.jobDescription}</p>
            </div>
          </div>

          {/* Responsibilities */}
          {job.responsibilities && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Key Responsibilities</h3>
              <div className="prose prose-sm max-w-none text-gray-600">
                <p>{job.responsibilities}</p>
              </div>
            </div>
          )}

          {/* Required Skills */}
          {(() => {
            const skills = typeof job.requiredSkills === 'string' 
              ? JSON.parse(job.requiredSkills || '[]') 
              : (job.requiredSkills || []);
            return skills && Array.isArray(skills) && skills.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Required Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <span key={index} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Preferred Skills */}
          {(() => {
            const skills = typeof job.preferredSkills === 'string' 
              ? JSON.parse(job.preferredSkills || '[]') 
              : (job.preferredSkills || []);
            return skills && Array.isArray(skills) && skills.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Preferred Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <span key={index} className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Qualifications */}
          {job.qualifications && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Qualifications</h3>
              <div className="prose prose-sm max-w-none text-gray-600">
                <p>{job.qualifications}</p>
              </div>
            </div>
          )}

          {/* Eligibility Criteria */}
          {(() => {
            const departments = typeof job.eligibleDepartments === 'string' 
              ? JSON.parse(job.eligibleDepartments || '[]') 
              : (job.eligibleDepartments || []);
            const years = typeof job.eligibleYears === 'string' 
              ? JSON.parse(job.eligibleYears || '[]') 
              : (job.eligibleYears || []);
            
            return (departments && Array.isArray(departments) && departments.length > 0) || 
                   (years && Array.isArray(years) && years.length > 0) || 
                   job.minCGPA ? (
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Eligibility Criteria</h3>
                <div className="space-y-3">
                  {departments && Array.isArray(departments) && departments.length > 0 && (
                    <div>
                      <span className="font-medium text-gray-700">Eligible Departments:</span>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {departments.map((dept, index) => (
                          <span key={index} className="px-2 py-1 bg-blue-50 text-blue-700 text-sm rounded">
                            {dept}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {years && Array.isArray(years) && years.length > 0 && (
                    <div>
                      <span className="font-medium text-gray-700">Eligible Academic Years:</span>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {years.map((year, index) => (
                          <span key={index} className="px-2 py-1 bg-green-50 text-green-700 text-sm rounded">
                            {year === 1 ? '1st Year' : year === 2 ? '2nd Year' : year === 3 ? '3rd Year' : '4th Year'}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {job.minCGPA && (
                    <div>
                      <span className="font-medium text-gray-700">Minimum CGPA:</span>
                      <span className="ml-2 px-2 py-1 bg-yellow-50 text-yellow-700 text-sm rounded">
                        {job.minCGPA}/10.0
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Eligibility Criteria</h3>
                <p className="text-green-600 font-medium">✓ Open to all students</p>
              </div>
            );
          })()}

          {/* Interview Process */}
          {job.interviewProcess && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Interview Process</h3>
              <div className="prose prose-sm max-w-none text-gray-600">
                <p>{job.interviewProcess}</p>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-6">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 font-medium rounded-md hover:bg-gray-200 transition-colors"
            >
              Close
            </button>
            {!isApplied ? (
              <button
                onClick={() => onApply(job)}
                disabled={isApplying}
                className={`flex-1 px-6 py-3 font-medium rounded-md transition-colors ${
                  isApplying
                    ? 'bg-blue-400 text-white cursor-wait'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isApplying ? 'Applying...' : 'Apply Now'}
              </button>
            ) : (
              <span className="flex-1 px-6 py-3 bg-green-100 text-green-800 font-medium rounded-md text-center">
                Already Applied
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Main Job Portal component
const JobPortal = ({ user }) => {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('available');
  const [filters, setFilters] = useState({
    jobType: '',
    workMode: '',
    location: '',
    search: ''
  });
  const [selectedJob, setSelectedJob] = useState(null);
  const [showJobDetails, setShowJobDetails] = useState(false);
  const [applyingJobId, setApplyingJobId] = useState(null);

  useEffect(() => {
    fetchJobs();
    fetchApplications();
  }, [filters]);

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (filters.jobType) params.append('jobType', filters.jobType);
      if (filters.workMode) params.append('workMode', filters.workMode);
      if (filters.location) params.append('location', filters.location);
      if (filters.search) params.append('search', filters.search);
      params.append('status', 'Published');

      const apiUrl = `${API_ENDPOINTS.JOBS.BASE}?${params.toString()}`;
      const result = await api.get(apiUrl);
      
      if (result.success) {
        const jobsData = result.data.jobs || result.data;
        setJobs(jobsData);
      } else {
        setError(result.message || 'Failed to load jobs');
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setError(error.message || 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchApplications = useCallback(async () => {
    try {
      const result = await api.get(API_ENDPOINTS.APPLICATIONS.STUDENT_APPLICATIONS);
      if (result.success) {
        setApplications(result.data.applications || result.data);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
    }
  }, []);

  const handleApplyToJob = async (job) => {
    try {
      setApplyingJobId(job.id);
      setError('');

      const result = await api.post(API_ENDPOINTS.APPLICATIONS.APPLY, {
        jobId: job.id
      });

      if (result.success) {
        setShowJobDetails(false);
        fetchApplications(); // Refresh applications
        alert('Application submitted successfully!');
      } else {
        setError(result.message || 'Failed to submit application');
      }
    } catch (error) {
      console.error('Error applying to job:', error);
      setError(error.message || 'Failed to submit application');
    } finally {
      setApplyingJobId(null);
    }
  };

  const handleViewJobDetails = (job) => {
    setSelectedJob(job);
    setShowJobDetails(true);
  };

  const isAppliedToJob = (jobId) => {
    return applications.some(app => app.jobId === jobId);
  };

  const getAppliedJobs = () => {
    return applications
      .filter(app => app.status !== 'Withdrawn')
      .map(app => app.job)
      .filter(Boolean);
  };

  const getAvailableJobs = () => {
    return jobs.filter(job => !isAppliedToJob(job.id));
  };

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-2">
          Job Portal
        </h2>
        <p className="text-gray-600">
          Explore job opportunities and apply for positions that match your skills
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* Search and Filters */}
      <div className="mb-6 bg-white p-4 rounded-lg shadow border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <input
              type="text"
              placeholder="Search jobs..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <select
              value={filters.jobType}
              onChange={(e) => setFilters(prev => ({ ...prev, jobType: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Job Types</option>
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>
          </div>
          <div>
            <select
              value={filters.workMode}
              onChange={(e) => setFilters(prev => ({ ...prev, workMode: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Work Modes</option>
              <option value="Remote">Remote</option>
              <option value="On-Site">On-Site</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>
          <div>
            <input
              type="text"
              placeholder="Location"
              value={filters.location}
              onChange={(e) => setFilters(prev => ({ ...prev, location: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('available')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'available'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Available Jobs ({getAvailableJobs().length})
            </button>
            <button
              onClick={() => setActiveTab('applied')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'applied'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              My Applications ({getAppliedJobs().length})
            </button>
          </nav>
        </div>
      </div>

      {/* Jobs Grid */}
      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading jobs...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {activeTab === 'available' ? (
            getAvailableJobs().length > 0 ? (
              getAvailableJobs().map(job => (
                <JobCard
                  key={job.id}
                  job={job}
                  onViewDetails={handleViewJobDetails}
                  onApply={handleApplyToJob}
                  isApplied={false}
                  isApplying={applyingJobId === job.id}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 00-2 2h-4a2 2 0 00-2-2V6m8 0h2a2 2 0 012 2v6a2 2 0 01-2 2h-2M8 6H6a2 2 0 00-2 2v6a2 2 0 002 2h2" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Available Jobs</h3>
                <p className="text-gray-600">No job opportunities match your current filters.</p>
              </div>
            )
          ) : (
            getAppliedJobs().length > 0 ? (
              getAppliedJobs().map(job => (
                <JobCard
                  key={job.id}
                  job={job}
                  onViewDetails={handleViewJobDetails}
                  onApply={handleApplyToJob}
                  isApplied={true}
                  isApplying={false}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Applications</h3>
                <p className="text-gray-600">You haven't applied to any jobs yet. Check the Available Jobs tab to start applying.</p>
              </div>
            )
          )}
        </div>
      )}

      {/* Job Details Modal */}
      <JobDetailsModal
        job={selectedJob}
        isOpen={showJobDetails}
        onClose={() => setShowJobDetails(false)}
        onApply={handleApplyToJob}
        isApplied={selectedJob ? isAppliedToJob(selectedJob.id) : false}
        isApplying={applyingJobId === selectedJob?.id}
      />
    </div>
  );
};

export default JobPortal;
