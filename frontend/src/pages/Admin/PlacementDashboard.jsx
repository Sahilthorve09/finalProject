import React, { useState, useEffect, useCallback } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

// Import From Message Modal component
const ImportFromMessageModal = ({ isOpen, onClose, onParsed, defaultFallbackDays = 5 }) => {
  const [message, setMessage] = useState('');
  const [fallbackDays, setFallbackDays] = useState(defaultFallbackDays);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const parseNow = async () => {
    try {
      setParsing(true);
      setError('');
      if (!message.trim()) {
        setError('Please paste a placement/company message to parse.');
        setParsing(false);
        return;
      }
      const result = await api.post(`${API_ENDPOINTS.JOBS.PARSE_MESSAGE}?minimal=1&provider=gemini`, {
        message,
        fallbackDeadlineDays: parseInt(fallbackDays) || defaultFallbackDays
      });
      if (result.success && result.data) {
        const parsed = result.data.parsed ?? result.data;
        // Open the job form prefilled with parsed data
        onParsed({
          ...parsed,
          // Ensure ISO datetime string for datetime-local if needed later
          applicationDeadline: parsed.applicationDeadline || null
        }, message);
      } else {
        setError(result.message || 'Failed to parse message.');
      }
    } catch (e) {
      setError(e.message || 'Failed to parse message.');
    } finally {
      setParsing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-gray-800">Import Job From Message</h2>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        <div className="p-4 sm:p-6 space-y-4">
          {error && <div className="p-3 bg-red-100 border border-red-200 text-red-700 rounded text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Paste Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={10}
              placeholder="Paste the placement/company message here..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fallback Deadline (days)</label>
              <input
                type="number"
                value={fallbackDays}
                min={1}
                max={30}
                onChange={(e) => setFallbackDays(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="text-xs text-gray-500 flex items-end">If the message has no deadline, we will set it to today + fallback days.</div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <button onClick={onClose} className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200">Cancel</button>
            <button onClick={parseNow} disabled={parsing} className={`flex-1 px-4 py-2 rounded-md text-white ${parsing ? 'bg-blue-400 cursor-wait' : 'bg-blue-600 hover:bg-blue-700'}`}>
              {parsing ? 'Parsing...' : 'Parse & Continue'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Job Form Modal component
const JobFormModal = ({ job, isOpen, onClose, onSave, isLoading, defaultFallbackDays = 5, originalMessage = '' }) => {
  const [formData, setFormData] = useState({
    jobTitle: '',
    companyName: '',
    companyLogo: '',
    jobType: 'Full-Time',
    workMode: 'On-Site',
    location: '',
    jobDescription: '',
    responsibilities: '',
    requiredSkills: [],
    preferredSkills: [],
    qualifications: '',
    eligibleDepartments: [],
    eligibleYears: [],
    minCgpa: '',
    salaryMin: '',
    salaryMax: '',
    currency: 'INR',
    applicationDeadline: '',
    interviewProcess: '',
    contactEmail: '',
    contactPhone: '',
    jobUrl: '',
    maxApplications: '',
    priority: 'Medium',
    featured: false,
    status: 'Draft'
  });
  const [skillInput, setSkillInput] = useState('');
  const [preferredSkillInput, setPreferredSkillInput] = useState('');

  useEffect(() => {
    if (job) {
      setFormData({
        ...job,
        requiredSkills: job.requiredSkills || [],
        preferredSkills: job.preferredSkills || [],
        eligibleDepartments: job.eligibleDepartments || [],
        eligibleYears: job.eligibleYears || [],
        applicationDeadline: job.applicationDeadline ? 
          new Date(job.applicationDeadline).toISOString().slice(0, 16) : '',
        salaryMin: job.salaryMin || '',
        salaryMax: job.salaryMax || '',
        minCgpa: job.minCGPA || '',
        maxApplications: job.maxApplications || ''
      });
    } else {
      setFormData({
        jobTitle: '',
        companyName: '',
        companyLogo: '',
        jobType: 'Full-Time',
        workMode: 'On-Site',
        location: '',
        jobDescription: '',
        responsibilities: '',
        requiredSkills: [],
        preferredSkills: [],
        qualifications: '',
        eligibleDepartments: [],
        eligibleYears: [],
        minCgpa: '',
        salaryMin: '',
        salaryMax: '',
        currency: 'INR',
        applicationDeadline: '',
        interviewProcess: '',
        contactEmail: '',
        contactPhone: '',
        jobUrl: '',
        maxApplications: '',
        priority: 'Medium',
        featured: false,
        status: 'Draft'
      });
    }
  }, [job]);

  const handleSubmit = (e) => {
    e.preventDefault();

    // Apply defaults if fields are empty
    const fallbackDays = defaultFallbackDays || 5;
    const deadlineDate = formData.applicationDeadline
      ? new Date(formData.applicationDeadline)
      : (() => { const d = new Date(); d.setDate(d.getDate() + fallbackDays); return d; })();

    const safeDescription = (formData.jobDescription && formData.jobDescription.trim())
      ? formData.jobDescription
      : (originalMessage || 'Placement opportunity details to be announced.');

    const safeRequiredSkills = (Array.isArray(formData.requiredSkills) && formData.requiredSkills.length)
      ? formData.requiredSkills
      : ['Communication', 'Teamwork'];

    const submitData = {
      ...formData,
      jobTitle: formData.jobTitle?.trim() || 'Placement Opportunity',
      companyName: formData.companyName?.trim() || 'TBD',
      jobType: formData.jobType || 'Full-Time',
      workMode: formData.workMode || 'Hybrid',
      location: formData.location?.trim() || 'Pune',
      jobDescription: safeDescription,
      requiredSkills: safeRequiredSkills,
      salaryMin: formData.salaryMin ? parseFloat(formData.salaryMin) : null,
      salaryMax: formData.salaryMax ? parseFloat(formData.salaryMax) : null,
      minCGPA: formData.minCgpa ? parseFloat(formData.minCgpa) : null,
      maxApplications: formData.maxApplications ? parseInt(formData.maxApplications) : null,
      applicationDeadline: deadlineDate.toISOString(),
      currency: formData.currency || 'INR',
      status: formData.status || 'Draft',
      priority: formData.priority || 'Medium'
    };

    onSave(submitData);
  };

  const addSkill = (type) => {
    const input = type === 'required' ? skillInput : preferredSkillInput;
    if (input.trim()) {
      const skillArray = type === 'required' ? 'requiredSkills' : 'preferredSkills';
      setFormData(prev => ({
        ...prev,
        [skillArray]: [...prev[skillArray], input.trim()]
      }));
      if (type === 'required') {
        setSkillInput('');
      } else {
        setPreferredSkillInput('');
      }
    }
  };

  const removeSkill = (type, index) => {
    const skillArray = type === 'required' ? 'requiredSkills' : 'preferredSkills';
    setFormData(prev => ({
      ...prev,
      [skillArray]: prev[skillArray].filter((_, i) => i !== index)
    }));
  };

  const handleMultiSelectChange = (field, value) => {
    const values = Array.from(value.target.selectedOptions, option => option.value);
    setFormData(prev => ({ ...prev, [field]: values }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">
              {job ? 'Edit Job Posting' : 'Create New Job Posting'}
            </h2>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6">
          <div className="space-y-4 sm:space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Job Title *</label>
                <input
                  type="text"
                  value={formData.jobTitle}
                  onChange={(e) => setFormData(prev => ({ ...prev, jobTitle: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
                <input
                  type="text"
                  value={formData.companyName}
                  onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Job Type *</label>
                <select
                  value={formData.jobType}
                  onChange={(e) => setFormData(prev => ({ ...prev, jobType: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Part-Time">Part-Time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Work Mode *</label>
                <select
                  value={formData.workMode}
                  onChange={(e) => setFormData(prev => ({ ...prev, workMode: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Remote">Remote</option>
                  <option value="On-Site">On-Site</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Salary Information */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Min Salary</label>
                <input
                  type="number"
                  value={formData.salaryMin}
                  onChange={(e) => setFormData(prev => ({ ...prev, salaryMin: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Salary</label>
                <input
                  type="number"
                  value={formData.salaryMax}
                  onChange={(e) => setFormData(prev => ({ ...prev, salaryMax: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
            </div>

            {/* Application Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Application Deadline *</label>
                <input
                  type="datetime-local"
                  value={formData.applicationDeadline}
                  onChange={(e) => setFormData(prev => ({ ...prev, applicationDeadline: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Applications</label>
                <input
                  type="number"
                  value={formData.maxApplications}
                  onChange={(e) => setFormData(prev => ({ ...prev, maxApplications: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Leave empty for unlimited"
                />
              </div>
            </div>

            {/* Descriptions */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Description</label>
              <textarea
                rows={4}
                value={formData.jobDescription}
                onChange={(e) => setFormData(prev => ({ ...prev, jobDescription: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Key Responsibilities</label>
              <textarea
                rows={3}
                value={formData.responsibilities}
                onChange={(e) => setFormData(prev => ({ ...prev, responsibilities: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Qualifications</label>
              <textarea
                rows={3}
                value={formData.qualifications}
                onChange={(e) => setFormData(prev => ({ ...prev, qualifications: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Required Skills */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Required Skills</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill('required'))}
                  placeholder="Add a skill and press Enter"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => addSkill('required')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.requiredSkills.map((skill, index) => (
                  <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-2">
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill('required', index)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Preferred Skills */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Skills</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={preferredSkillInput}
                  onChange={(e) => setPreferredSkillInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill('preferred'))}
                  placeholder="Add a skill and press Enter"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => addSkill('preferred')}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.preferredSkills.map((skill, index) => (
                  <span key={index} className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm flex items-center gap-2">
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill('preferred', index)}
                      className="text-green-600 hover:text-green-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Eligibility Criteria */}
            <div>
              <h4 className="text-md font-medium text-gray-800 mb-3">Eligibility Criteria</h4>
              
              {/* Eligible Departments */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Eligible Departments</label>
                <select
                  multiple
                  value={formData.eligibleDepartments}
                  onChange={(e) => {
                    const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
                    setFormData(prev => ({ ...prev, eligibleDepartments: selectedOptions }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 h-32"
                >
                  <option value="Computer Science and Engineering">Computer Science and Engineering</option>
                  <option value="Cyber Security and Forensics">Cyber Security and Forensics</option>
                  <option value="Artificial Intelligence and Data Science">Artificial Intelligence and Data Science</option>
                  <option value="Artificial Intelligence and Machine Learning">Artificial Intelligence and Machine Learning</option>
                  <option value="Civil Engineering">Civil Engineering</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                  <option value="Electronics & Telecommunication Engineering">Electronics & Telecommunication Engineering</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple departments. Leave empty for all departments.</p>
              </div>

              {/* Eligible Years */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Eligible Academic Years</label>
                <select
                  multiple
                  value={formData.eligibleYears}
                  onChange={(e) => {
                    const selectedOptions = Array.from(e.target.selectedOptions, option => parseInt(option.value));
                    setFormData(prev => ({ ...prev, eligibleYears: selectedOptions }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={1}>First Year</option>
                  <option value={2}>Second Year</option>
                  <option value={3}>Third Year</option>
                  <option value={4}>Fourth Year</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple years. Leave empty for all years.</p>
              </div>
            </div>

            {/* Additional Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                <input
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => setFormData(prev => ({ ...prev, contactEmail: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                <input
                  type="tel"
                  value={formData.contactPhone}
                  onChange={(e) => setFormData(prev => ({ ...prev, contactPhone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Min CGPA</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={formData.minCgpa}
                  onChange={(e) => setFormData(prev => ({ ...prev, minCgpa: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Draft jobs can be edited later, Published jobs are visible to students.</p>
              </div>
            </div>

            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.featured}
                  onChange={(e) => setFormData(prev => ({ ...prev, featured: e.target.checked }))}
                  className="mr-2"
                />
                <span className="text-sm font-medium text-gray-700">Featured Job</span>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Interview Process</label>
              <textarea
                rows={3}
                value={formData.interviewProcess}
                onChange={(e) => setFormData(prev => ({ ...prev, interviewProcess: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Describe the interview process..."
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-6 sm:mt-8 pt-4 sm:pt-6 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 sm:px-6 py-2 sm:py-3 bg-gray-100 text-gray-700 font-medium rounded-md hover:bg-gray-200 transition-colors text-sm sm:text-base"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className={`flex-1 px-4 sm:px-6 py-2 sm:py-3 font-medium rounded-md transition-colors text-sm sm:text-base ${
                isLoading
                  ? 'bg-blue-400 text-white cursor-wait'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isLoading ? 'Saving...' : (job ? 'Update Job' : 'Create Job')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Main Placement Dashboard component
const PlacementDashboard = ({ user }) => {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    placedStudents: 0
  });
  const [loading, setLoading] = useState(false);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [showJobForm, setShowJobForm] = useState(false);
  const [savingJob, setSavingJob] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importOriginalMessage, setImportOriginalMessage] = useState('');
  const [activeTab, setActiveTab] = useState('jobs');
  const [downloadingExcel, setDownloadingExcel] = useState(false);

  // Performance state
  const [perfLoading, setPerfLoading] = useState(false);
  const [performance, setPerformance] = useState([]);
  const [perfError, setPerfError] = useState('');
  const [perfFilters, setPerfFilters] = useState({ departmentId: '', department: '', year: '', skills: '' });

  const perfBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  const fetchPerformance = useCallback(async () => {
    try {
      setPerfLoading(true);
      setPerfError('');
      const params = new URLSearchParams();
      if (perfFilters.departmentId) params.append('departmentId', perfFilters.departmentId);
      if (perfFilters.department) params.append('department', perfFilters.department);
      if (perfFilters.skills) params.append('skills', perfFilters.skills);
      if (perfFilters.year) params.append('year', perfFilters.year);
      const res = await api.get(`${perfBase}/placement-tests/admin/performance?${params.toString()}`);
      const list = res?.data || [];
      setPerformance(list);
    } catch (e) {
      setPerfError(e.message || 'Failed to load performance');
    } finally {
      setPerfLoading(false);
    }
  }, [perfFilters]);

  useEffect(() => {
    if (activeTab === 'performance') {
      fetchPerformance();
    }
  }, [activeTab, fetchPerformance]);

  useEffect(() => {
    fetchJobs();
    fetchStats();
    fetchApplications();
  }, []);

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      // Admin should see all jobs including drafts, so we explicitly pass status=all
      const result = await api.get(`${API_ENDPOINTS.JOBS.BASE}?status=all`);
      
      console.log('fetchJobs API result:', result);
      
      if (result.success) {
        const jobsData = result.data.jobs || result.data;
        console.log('Jobs data extracted:', jobsData);
        console.log('First job:', jobsData[0]);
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
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const result = await api.get(API_ENDPOINTS.JOBS.STATS);
      if (result.success) {
        setStats(result.data.overview || result.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  }, []);

  const fetchApplications = useCallback(async () => {
    try {
      setApplicationsLoading(true);
      setError('');

      const result = await api.get(`${API_ENDPOINTS.APPLICATIONS.BASE}?limit=100`);
      
      if (result.success) {
        const applicationsData = result.data.applications || result.data;
        setApplications(applicationsData);
      } else {
        setError(result.message || 'Failed to load applications');
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      setError(error.message || 'Failed to load applications');
    } finally {
      setApplicationsLoading(false);
    }
  }, []);

  const handleCreateJob = () => {
    setSelectedJob(null);
    setShowJobForm(true);
  };

  const handleEditJob = (job) => {
    setSelectedJob(job);
    setShowJobForm(true);
  };

  const handleSaveJob = async (jobData) => {
    try {
      setSavingJob(true);
      setError('');

      let result;
      if (selectedJob) {
        // Update existing job
        result = await api.put(API_ENDPOINTS.JOBS.UPDATE(selectedJob.id), jobData);
      } else {
        // Create new job
        result = await api.post(API_ENDPOINTS.JOBS.CREATE, jobData);
      }

      if (result.success) {
        setShowJobForm(false);
        setSelectedJob(null);
        fetchJobs();
        fetchStats();
        alert(selectedJob ? 'Job updated successfully!' : 'Job created successfully!');
      } else {
        setError(result.message || 'Failed to save job');
      }
    } catch (error) {
      console.error('Error saving job:', error);
      setError(error.message || 'Failed to save job');
    } finally {
      setSavingJob(false);
    }
  };

  const handlePublishJob = async (jobId) => {
    console.log('handlePublishJob called with jobId:', jobId);
    console.log('Jobs in state:', jobs);
    
    if (!jobId) {
      alert('Error: Job ID is missing. Please refresh the page and try again.');
      return;
    }
    
    try {
      const result = await api.put(API_ENDPOINTS.JOBS.PUBLISH(jobId));
      if (result.success) {
        fetchJobs();
        fetchStats();
        alert('Job published successfully!');
      } else {
        alert(result.message || 'Failed to publish job');
      }
    } catch (error) {
      console.error('Error publishing job:', error);
      alert(error.message || 'Failed to publish job');
    }
  };

  const handleCloseJob = async (jobId) => {
    if (!window.confirm('Are you sure you want to close this job posting?')) {
      return;
    }

    try {
      const result = await api.put(API_ENDPOINTS.JOBS.CLOSE(jobId));
      if (result.success) {
        fetchJobs();
        fetchStats();
        alert('Job closed successfully!');
      } else {
        alert(result.message || 'Failed to close job');
      }
    } catch (error) {
      console.error('Error closing job:', error);
      alert(error.message || 'Failed to close job');
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job posting? This action cannot be undone.')) {
      return;
    }

    try {
      const result = await api.delete(API_ENDPOINTS.JOBS.DELETE(jobId));
      if (result.success) {
        fetchJobs();
        fetchStats();
        fetchApplications(); // Refresh applications too
        alert('Job deleted successfully!');
      } else {
        alert(result.message || 'Failed to delete job');
      }
    } catch (error) {
      console.error('Error deleting job:', error);
      alert(error.message || 'Failed to delete job');
    }
  };

  const handleDownloadExcel = async (jobId = null) => {
    try {
      setDownloadingExcel(true);
      const params = new URLSearchParams();
      if (jobId) params.append('jobId', jobId);
      
      const url = `${API_ENDPOINTS.APPLICATIONS.EXPORT_EXCEL}?${params.toString()}`;
      const filename = jobId ? `job_${jobId}_applications_${new Date().toISOString().split('T')[0]}.xlsx` : `all_applications_${new Date().toISOString().split('T')[0]}.xlsx`;
      
      await api.downloadFile(url, filename);
      alert('Excel file downloaded successfully!');
    } catch (error) {
      console.error('Error downloading Excel:', error);
      alert(error.message || 'Failed to download Excel file');
    } finally {
      setDownloadingExcel(false);
    }
  };

  const handleUpdateApplicationStatus = async (applicationId, newStatus) => {
    try {
      const result = await api.put(API_ENDPOINTS.APPLICATIONS.UPDATE_STATUS(applicationId), {
        status: newStatus
      });
      if (result.success) {
        fetchApplications();
        fetchStats();
        alert('Application status updated successfully!');
      } else {
        alert(result.message || 'Failed to update application status');
      }
    } catch (error) {
      console.error('Error updating application status:', error);
      alert(error.message || 'Failed to update application status');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Published': return 'bg-green-100 text-green-800';
      case 'Draft': return 'bg-yellow-100 text-yellow-800';
      case 'Closed': return 'bg-gray-100 text-gray-800';
      case 'Cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-3 sm:p-4 lg:p-6">
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 space-y-3 sm:space-y-0">
          <div>
            <h2 className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-800 mb-1 sm:mb-2">
              Placement Dashboard
            </h2>
            <p className="text-sm sm:text-base text-gray-600">
              Manage job postings and track placement activities
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <button
              onClick={handleCreateJob}
              className="w-full sm:w-auto px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors text-sm sm:text-base"
            >
              <span className="sm:hidden">+ New Job</span>
              <span className="hidden sm:inline">Create New Job</span>
            </button>
            <button
              onClick={() => setShowImportModal(true)}
              className="w-full sm:w-auto px-4 py-2 bg-purple-600 text-white font-medium rounded-md hover:bg-purple-700 transition-colors text-sm sm:text-base"
            >
              Import from Message
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="bg-white p-3 sm:p-4 rounded-lg shadow border border-gray-200">
            <div className="flex items-center">
              <div className="p-1.5 sm:p-2 bg-blue-100 rounded-lg flex-shrink-0">
                <svg className="w-4 h-4 sm:w-6 sm:h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 00-2 2h-4a2 2 0 00-2-2V6m8 0h2a2 2 0 012 2v6a2 2 0 01-2 2h-2M8 6H6a2 2 0 00-2 2v6a2 2 0 002 2h2" />
                </svg>
              </div>
              <div className="ml-2 sm:ml-4 min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Total Jobs</p>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{stats.totalJobs}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-3 sm:p-4 rounded-lg shadow border border-gray-200">
            <div className="flex items-center">
              <div className="p-1.5 sm:p-2 bg-green-100 rounded-lg flex-shrink-0">
                <svg className="w-4 h-4 sm:w-6 sm:h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-2 sm:ml-4 min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Active Jobs</p>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{stats.activeJobs}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-3 sm:p-4 rounded-lg shadow border border-gray-200">
            <div className="flex items-center">
              <div className="p-1.5 sm:p-2 bg-yellow-100 rounded-lg flex-shrink-0">
                <svg className="w-4 h-4 sm:w-6 sm:h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="ml-2 sm:ml-4 min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Applications</p>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{stats.totalApplications}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-3 sm:p-4 rounded-lg shadow border border-gray-200">
            <div className="flex items-center">
              <div className="p-1.5 sm:p-2 bg-purple-100 rounded-lg flex-shrink-0">
                <svg className="w-4 h-4 sm:w-6 sm:h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div className="ml-2 sm:ml-4 min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Placements</p>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{stats.placedStudents}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('jobs')}
              className={`py-2 px-6 border-b-2 font-medium text-sm ${
                activeTab === 'jobs'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Job Postings ({jobs.length})
            </button>
            <button
              onClick={() => setActiveTab('applications')}
              className={`py-2 px-6 border-b-2 font-medium text-sm ${
                activeTab === 'applications'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Applied Students ({applications.length})
            </button>
            <button
              onClick={() => setActiveTab('mcq')}
              className={`py-2 px-6 border-b-2 font-medium text-sm ${
                activeTab === 'mcq'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              MCQ Bank
            </button>
            <button
              onClick={() => setActiveTab('performance')}
              className={`py-2 px-6 border-b-2 font-medium text-sm ${
                activeTab === 'performance'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Performance
            </button>
          </nav>
        </div>
        
        <div className="p-6">
          {activeTab === 'jobs' ? (
            <>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Job Postings</h3>
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading jobs...</p>
                </div>
              ) : jobs.length > 0 ? (
                <div className="space-y-4">
                  {jobs.map((job) => (
                    <div key={job.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      {/* Job Header */}
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-semibold text-gray-900">{job.jobTitle}</h4>
                          <p className="text-sm text-gray-600">{job.companyName} • {job.location}</p>
                        </div>
                        <div className="flex space-x-2">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(job.status)}`}>
                            {job.status}
                          </span>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            job.jobType === 'Full-Time' ? 'bg-green-100 text-green-800' :
                            job.jobType === 'Internship' ? 'bg-blue-100 text-blue-800' :
                            job.jobType === 'Part-Time' ? 'bg-orange-100 text-orange-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {job.jobType}
                          </span>
                        </div>
                      </div>
                      
                      {/* Job Details */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm text-gray-600 mb-4">
                        <div>
                          <span className="font-medium">Applications:</span>
                          <p>{job.currentApplications || 0} / {job.maxApplications || '∞'}</p>
                        </div>
                        <div>
                          <span className="font-medium">Deadline:</span>
                          <p>{formatDate(job.applicationDeadline)}</p>
                        </div>
                        <div className="col-span-2">
                          <span className="font-medium">Salary:</span>
                          <p>{job.salaryMin ? `${job.currency} ${job.salaryMin}${job.salaryMax ? ` - ${job.salaryMax}` : '+'}` : 'Not disclosed'}</p>
                        </div>
                      </div>
                      
                      {/* Actions */}
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => handleEditJob(job)} className="px-3 py-1 text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100">
                          Edit
                        </button>
                        {job.status === 'Draft' && (
                          <button onClick={() => handlePublishJob(job.id)} className="px-3 py-1 text-sm text-green-700 bg-green-50 border border-green-200 rounded hover:bg-green-100">
                            Publish
                          </button>
                        )}
                        {job.status === 'Published' && (
                          <button onClick={() => handleCloseJob(job.id)} className="px-3 py-1 text-sm text-orange-700 bg-orange-50 border border-orange-200 rounded hover:bg-orange-100">
                            Close
                          </button>
                        )}
                        <button onClick={() => handleDeleteJob(job.id)} className="px-3 py-1 text-sm text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100">
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 text-gray-300">
                    <svg fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Jobs Created</h3>
                  <p className="text-gray-600 mb-4">Create your first job posting to get started.</p>
                  <button onClick={handleCreateJob} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                    Create Job
                  </button>
                </div>
              )}
            </>
          ) : activeTab === 'applications' ? (
            // Applications Table
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 space-y-3 sm:space-y-0">
                <h3 className="text-lg font-semibold text-gray-800">Applied Students</h3>
                <button
                  onClick={() => handleDownloadExcel()}
                  disabled={downloadingExcel}
                  className={`w-full sm:w-auto px-4 py-2 font-medium rounded-md transition-colors text-sm sm:text-base ${
                    downloadingExcel
                      ? 'bg-gray-400 text-white cursor-wait'
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  {downloadingExcel ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Downloading...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Download Excel
                    </>
                  )}
                </button>
              </div>
              
              {applicationsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading applications...</p>
                </div>
              ) : applications.length > 0 ? (
                <>
                  {/* Mobile Card View */}
                  <div className="block sm:hidden space-y-3">
                    {applications.map((application) => (
                      <div key={application.id} className="bg-white border border-gray-200 rounded-lg p-3 space-y-3 shadow-sm">
                        {/* Student Info Header */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-gray-900 text-sm truncate">
                                {application.student?.firstName} {application.student?.lastName}
                              </h4>
                              <p className="text-xs text-gray-600 truncate">
                                ID: {application.student?.studentId}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <span className="text-xs text-gray-500 whitespace-nowrap">
                                CGPA: {application.currentCGPA || 'N/A'}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs text-gray-500 truncate">
                              {application.student?.email}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {application.student?.department} - Year {application.student?.year}
                            </p>
                          </div>
                        </div>
                        
                        {/* Job Info */}
                        <div className="bg-gray-50 rounded-md p-2 space-y-1">
                          <p className="font-medium text-gray-900 text-xs truncate">{application.job?.jobTitle}</p>
                          <p className="text-xs text-gray-600 truncate">{application.job?.companyName}</p>
                          <p className="text-xs text-gray-500">Applied: {formatDate(application.applicationDate)}</p>
                        </div>
                          
                        {/* Status and Actions */}
                        <div className="space-y-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Status:</label>
                            <select
                              value={application.status}
                              onChange={(e) => handleUpdateApplicationStatus(application.id, e.target.value)}
                              className={`w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                application.status === 'Selected' ? 'bg-green-50 border-green-200 text-green-800' :
                                application.status === 'Rejected' ? 'bg-red-50 border-red-200 text-red-800' :
                                application.status === 'Shortlisted' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' :
                                'bg-white text-gray-700'
                              }`}
                            >
                              <option value="Applied">Applied</option>
                              <option value="Under Review">Under Review</option>
                              <option value="Shortlisted">Shortlisted</option>
                              <option value="Interview Scheduled">Interview Scheduled</option>
                              <option value="Interview Completed">Interview Completed</option>
                              <option value="Selected">Selected</option>
                              <option value="Rejected">Rejected</option>
                            </select>
                          </div>
                          
                          <div className="grid grid-cols-1 gap-2">
                            <button
                              onClick={() => handleDownloadExcel(application.job?.id)}
                              className="w-full px-3 py-2 text-xs font-medium text-green-700 bg-green-50 border border-green-200 rounded-md hover:bg-green-100 transition-colors"
                              title="Download applications for this job"
                            >
                              📥 Export Job Data
                            </button>
                            {application.resumeUrl && (
                              <a
                                href={application.resumeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block w-full px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors text-center"
                              >
                                📄 View Resume
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Tablet Card View */}
                  <div className="hidden sm:block lg:hidden space-y-3">
                    {applications.map((application) => (
                      <div key={application.id} className="bg-white border border-gray-200 rounded-lg p-3 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Student Info */}
                          <div className="space-y-1">
                            <h4 className="font-semibold text-gray-900 text-sm truncate">
                              {application.student?.firstName} {application.student?.lastName}
                            </h4>
                            <p className="text-xs text-gray-600 truncate">
                              ID: {application.student?.studentId}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {application.student?.email}
                            </p>
                            <div className="flex justify-between items-center">
                              <p className="text-xs text-gray-500 truncate">
                                {application.student?.department} - Y{application.student?.year}
                              </p>
                              <span className="text-xs text-gray-600 bg-blue-50 px-2 py-0.5 rounded">
                                CGPA: {application.currentCGPA || 'N/A'}
                              </span>
                            </div>
                          </div>
                          
                          {/* Job Info */}
                          <div className="space-y-1">
                            <p className="font-medium text-gray-900 text-sm truncate">{application.job?.jobTitle}</p>
                            <p className="text-xs text-gray-600 truncate">{application.job?.companyName}</p>
                            <p className="text-xs text-gray-500">Applied: {formatDate(application.applicationDate)}</p>
                          </div>
                        </div>
                        
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-gray-200">
                          <div className="flex items-center space-x-2">
                            <label className="text-xs font-medium text-gray-700 whitespace-nowrap">Status:</label>
                            <select
                              value={application.status}
                              onChange={(e) => handleUpdateApplicationStatus(application.id, e.target.value)}
                              className={`flex-1 min-w-0 px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                application.status === 'Selected' ? 'bg-green-50 border-green-200 text-green-800' :
                                application.status === 'Rejected' ? 'bg-red-50 border-red-200 text-red-800' :
                                application.status === 'Shortlisted' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' :
                                'bg-white text-gray-700'
                              }`}
                            >
                              <option value="Applied">Applied</option>
                              <option value="Under Review">Under Review</option>
                              <option value="Shortlisted">Shortlisted</option>
                              <option value="Interview Scheduled">Interview Scheduled</option>
                              <option value="Interview Completed">Interview Completed</option>
                              <option value="Selected">Selected</option>
                              <option value="Rejected">Rejected</option>
                            </select>
                          </div>
                          
                          <div className="flex flex-wrap gap-1">
                            <button
                              onClick={() => handleDownloadExcel(application.job?.id)}
                              className="px-2 py-1 text-xs font-medium text-green-700 bg-green-50 border border-green-200 rounded hover:bg-green-100 transition-colors"
                              title="Download applications for this job"
                            >
                              📥 Export
                            </button>
                            {application.resumeUrl && (
                              <a
                                href={application.resumeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors"
                              >
                                📄 Resume
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Desktop Table View */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job</th>
                          <th className="hidden xl:table-cell px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                          <th className="hidden xl:table-cell px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CGPA</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="hidden xl:table-cell px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applied</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {applications.map((application) => (
                          <tr key={application.id} className="hover:bg-gray-50">
                            <td className="px-3 py-3">
                              <div className="max-w-48">
                                <p className="font-medium text-gray-900 text-sm truncate">
                                  {application.student?.firstName} {application.student?.lastName}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                  {application.student?.studentId}
                                </p>
                                <p className="text-xs text-gray-400 truncate">
                                  {application.student?.email}
                                </p>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="max-w-40">
                                <p className="font-medium text-gray-900 text-sm truncate">{application.job?.jobTitle}</p>
                                <p className="text-xs text-gray-500 truncate">{application.job?.companyName}</p>
                              </div>
                            </td>
                            <td className="hidden xl:table-cell px-3 py-3 text-sm text-gray-900">
                              <div className="max-w-32">
                                <p className="truncate text-xs">{application.student?.department}</p>
                                <p className="text-xs text-gray-500">Year {application.student?.year}</p>
                              </div>
                            </td>
                            <td className="hidden xl:table-cell px-3 py-3">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {application.currentCGPA || 'N/A'}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <select
                                value={application.status}
                                onChange={(e) => handleUpdateApplicationStatus(application.id, e.target.value)}
                                className={`w-full max-w-32 px-2 py-1 text-xs font-medium rounded border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                  application.status === 'Selected' ? 'bg-green-50 border-green-200 text-green-800' :
                                  application.status === 'Rejected' ? 'bg-red-50 border-red-200 text-red-800' :
                                  application.status === 'Shortlisted' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' :
                                  'bg-gray-50 border-gray-300 text-gray-700'
                                }`}
                              >
                                <option value="Applied">Applied</option>
                                <option value="Under Review">Under Review</option>
                                <option value="Shortlisted">Shortlisted</option>
                                <option value="Interview Scheduled">Interview Scheduled</option>
                                <option value="Interview Completed">Interview Completed</option>
                                <option value="Selected">Selected</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </td>
                            <td className="hidden xl:table-cell px-3 py-3 text-sm text-gray-500">
                              {formatDate(application.applicationDate)}
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex flex-col xl:flex-row gap-1">
                                <button
                                  onClick={() => handleDownloadExcel(application.job?.id)}
                                  className="inline-flex items-center justify-center px-2 py-1 text-xs font-medium text-green-700 bg-green-50 border border-green-200 rounded hover:bg-green-100 transition-colors whitespace-nowrap"
                                  title="Download applications for this job"
                                >
                                  <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                  Export
                                </button>
                                {application.resumeUrl && (
                                  <a
                                    href={application.resumeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors whitespace-nowrap"
                                  >
                                    <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    Resume
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Applications Yet</h3>
                  <p className="text-gray-600">Students haven't applied to any jobs yet.</p>
                </div>
              )}
            </>
          ) : activeTab === 'mcq' ? (
            <QuestionBankUploader />
          ) : activeTab === 'performance' ? (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department ID</label>
                  <input
                    type="number"
                    value={perfFilters.departmentId}
                    onChange={(e)=>setPerfFilters(prev=>({...prev, departmentId: e.target.value }))}
                    className="w-full sm:w-40 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department Name</label>
                  <input
                    type="text"
                    value={perfFilters.department}
                    onChange={(e)=>setPerfFilters(prev=>({...prev, department: e.target.value }))}
                    className="w-full sm:w-56 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Computer Science"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Skills (comma separated)</label>
                  <input
                    type="text"
                    value={perfFilters.skills}
                    onChange={(e)=>setPerfFilters(prev=>({...prev, skills: e.target.value }))}
                    className="w-full sm:w-64 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., python developer, data science"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                  <select
                    value={perfFilters.year}
                    onChange={(e)=>setPerfFilters(prev=>({...prev, year: e.target.value }))}
                    className="w-full sm:w-28 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button onClick={fetchPerformance} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Refresh</button>
                  <button
                    onClick={async () => {
                      const params = new URLSearchParams();
                      if (perfFilters.departmentId) params.append('departmentId', perfFilters.departmentId);
                      if (perfFilters.department) params.append('department', perfFilters.department);
                      if (perfFilters.skills) params.append('skills', perfFilters.skills);
                      if (perfFilters.year) params.append('year', perfFilters.year);
                      const url = `${perfBase}/placement-tests/admin/performance/export?${params.toString()}`;
                      try {
                        await api.downloadFile(url, `performance_filtered_${new Date().toISOString().slice(0,10)}.csv`);
                      } catch (e) {
                        alert(e.message || 'Failed to download');
                      }
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Download Excel
                  </button>
                </div>
              </div>

              {perfError && <div className="mb-4 p-3 bg-red-100 border border-red-200 text-red-700 rounded">{perfError}</div>}

              {perfLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading performance...</p>
                </div>
              ) : performance.length ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Student</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Department</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Year</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Skills</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Weekly Avg%</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Weekly Attempts</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Quick Avg%</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Quick Attempts</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Combined Avg%</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {performance.map((row)=> (
                        <tr key={row.studentId}>
                          <td className="px-3 py-2 text-sm text-gray-900">{row.name}</td>
                          <td className="px-3 py-2 text-sm text-gray-700">{row.department || row.departmentId || '-'}</td>
                          <td className="px-3 py-2 text-sm text-gray-700">{row.year || '-'}</td>
                          <td className="px-3 py-2 text-sm">
                            <div className="flex flex-wrap gap-1">
{(row.skills || []).map((s, i) => {
                                const label = typeof s === 'string' ? s : (s?.name || '');
                                return <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">{label}</span>;
                              })}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-sm">{row.weekly?.avgPercentage?.toFixed ? row.weekly.avgPercentage.toFixed(1) : Number(row.weekly?.avgPercentage || 0).toFixed(1)}</td>
                          <td className="px-3 py-2 text-sm">{row.weekly?.attempts || 0}</td>
                          <td className="px-3 py-2 text-sm">{row.quick?.avgPercentage?.toFixed ? row.quick.avgPercentage.toFixed(1) : Number(row.quick?.avgPercentage || 0).toFixed(1)}</td>
                          <td className="px-3 py-2 text-sm">{row.quick?.attempts || 0}</td>
                          <td className="px-3 py-2 text-sm font-semibold">{Number(row.combinedAvg || 0).toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-600">No data found.</div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Import From Message Modal */}
      <ImportFromMessageModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onParsed={(parsedJob, originalMessage) => {
          setShowImportModal(false);
          setSelectedJob(parsedJob);
          setImportOriginalMessage(originalMessage || '');
          setShowJobForm(true);
        }}
      />

      {/* Job Form Modal */}
      <JobFormModal
        job={selectedJob}
        isOpen={showJobForm}
        onClose={() => {
          setShowJobForm(false);
          setSelectedJob(null);
        }}
        onSave={handleSaveJob}
        isLoading={savingJob}
        defaultFallbackDays={5}
        originalMessage={importOriginalMessage}
      />
    </div>
  );
};

import QuestionBankUploader from '../../components/Placement/QuestionBankUploader';

// Admin MCQ bank panel component (deprecated, replaced by QuestionBankUploader)
const AdminMcqBankPanel = () => {
  const [jsonText, setJsonText] = useState('[\n  {\n    "category": "aptitude",\n    "questionText": "2 + 2 = ?",\n    "options": ["3","4","5","6"],\n    "correctAnswer": "4",\n    "difficulty": "easy",\n    "topic": "Arithmetic",\n    "tags": ["math"]\n  }\n]');
  const [uploading, setUploading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [message, setMessage] = useState('');
  const [count, setCount] = useState(null);

  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  const fetchCurrent = async () => {
    try {
      setFetching(true);
      setMessage('');
      const res = await api.get(`${base}/placement-tests/questions/latest`);
      const list = res?.data || [];
      setCount(list.length);
      setMessage(`Current active MCQs: ${list.length}`);
    } catch (e) {
      setMessage(e.message || 'Failed to fetch current MCQs');
    } finally {
      setFetching(false);
    }
  };

  const upload = async () => {
    try {
      setUploading(true);
      setMessage('');
      let payload;
      try {
        const parsed = JSON.parse(jsonText);
        if (!Array.isArray(parsed)) throw new Error('JSON must be an array of questions');
        payload = { questions: parsed };
      } catch (e) {
        setMessage(`Invalid JSON: ${e.message}`);
        setUploading(false);
        return;
      }
      const res = await api.post(`${base}/placement-tests/questions/upload`, payload);
      if (res?.success) {
        setMessage(`Replaced question bank. Inserted: ${res?.data?.count ?? 0}`);
        setCount(res?.data?.count ?? null);
      } else {
        setMessage(res?.message || 'Upload failed');
      }
    } catch (e) {
      setMessage(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-800">MCQ Question Bank</h3>
      <p className="text-sm text-gray-600">Paste a JSON array of questions. Uploading will replace the entire MCQ bank for students. Students connected to Placement Tests will receive updates in real-time.</p>

      <div className="flex items-center gap-2">
        <button onClick={fetchCurrent} disabled={fetching} className={`px-3 py-1.5 rounded-md text-white ${fetching ? 'bg-gray-400' : 'bg-slate-600 hover:bg-slate-700'}`}>{fetching ? 'Fetching...' : 'Fetch Current Count'}</button>
        {count !== null && (<span className="text-sm text-gray-700">Current: {count}</span>)}
      </div>

      <textarea className="w-full h-64 border rounded-md p-2 font-mono text-sm" value={jsonText} onChange={(e)=>setJsonText(e.target.value)} />
      <div className="flex items-center gap-2">
        <button onClick={upload} disabled={uploading} className={`px-4 py-2 rounded-md text-white ${uploading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}>{uploading ? 'Uploading...' : 'Replace Bank'}</button>
        {message && <span className="text-sm text-gray-700">{message}</span>}
      </div>

      <div className="text-xs text-gray-500">
        Required fields per question: category ('aptitude' | 'tech'), questionText, options[], correctAnswer. Optional: difficulty ('easy'|'medium'|'hard'), topic, tags[], explanation.
      </div>
    </div>
  );
};

export default PlacementDashboard;
