// Centralized API configuration and utilities
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// API endpoints configuration
export const API_ENDPOINTS = {
  // Public endpoints
  PUBLIC: {
    CONTACT: `${API_BASE_URL}/public/contact`,
  },
  // Authentication
  AUTH: {
    LOGIN: `${API_BASE_URL}/auth/login`,
    REGISTER: `${API_BASE_URL}/auth/register`,
    PROFILE: `${API_BASE_URL}/auth/profile`,
    LOGOUT: `${API_BASE_URL}/auth/logout`,
    CHANGE_PASSWORD: `${API_BASE_URL}/auth/change-password`,
    FORCE_PASSWORD_CHANGE: `${API_BASE_URL}/auth/force-password-change`,
  },
  
  // Users
  USERS: {
    BASE: `${API_BASE_URL}/users`,
    BY_ID: (id) => `${API_BASE_URL}/users/${id}`,
    STATS: `${API_BASE_URL}/users/stats`,
    STUDENTS_OVERVIEW: `${API_BASE_URL}/users/students-overview`,
    FACULTY_OVERVIEW: `${API_BASE_URL}/users/faculty-overview`,
    ACTIVATE: (id) => `${API_BASE_URL}/users/${id}/activate`,
    DEACTIVATE: (id) => `${API_BASE_URL}/users/${id}/deactivate`,
  },
  
  // Universities
  UNIVERSITIES: {
    BASE: `${API_BASE_URL}/universities`,
    BY_ID: (id) => `${API_BASE_URL}/universities/${id}`,
    DEPARTMENTS: (universityId) => `${API_BASE_URL}/universities/${universityId}/departments`,
  },
  
  // Departments
  DEPARTMENTS: {
    BY_ID: (id) => `${API_BASE_URL}/departments/${id}`,
  },
  
  // Courses
  COURSES: {
    BASE: `${API_BASE_URL}/courses`,
    BY_ID: (id) => `${API_BASE_URL}/courses/${id}`,
  },
  
  // Enrollments
  ENROLLMENTS: {
    BASE: `${API_BASE_URL}/enrollments`,
    BY_ID: (id) => `${API_BASE_URL}/enrollments/${id}`,
    BULK: `${API_BASE_URL}/enrollments/bulk`,
  },
  
  // Attendance
  ATTENDANCE: {
    BASE: `${API_BASE_URL}/attendance`,
    MARK: `${API_BASE_URL}/attendance/mark`,
    SUMMARY: (courseId) => `${API_BASE_URL}/attendance/summary/${courseId}`,
    STUDENT: (studentId) => `${API_BASE_URL}/attendance/student/${studentId}`,
    SESSIONS_START: `${API_BASE_URL}/attendance/sessions/start`,
    SESSIONS_START_TEST: `${API_BASE_URL}/attendance/sessions/start-test`,
    SESSIONS_SCAN: `${API_BASE_URL}/attendance/sessions/scan`,
    SESSIONS_CLOSE: `${API_BASE_URL}/attendance/sessions/close`,
    FACULTY_SUBJECTS: `${API_BASE_URL}/attendance/faculty/subjects`,
  },
  
  // Grades
  GRADES: {
    BASE: `${API_BASE_URL}/grades`,
    BY_ID: (id) => `${API_BASE_URL}/grades/${id}`,
    PUBLISH: (id) => `${API_BASE_URL}/grades/${id}/publish`,
    BULK_PUBLISH: (courseId) => `${API_BASE_URL}/grades/course/${courseId}/publish`,
    STUDENT_SUMMARY: (studentId) => `${API_BASE_URL}/grades/student/${studentId}/summary`,
    COURSE_STATS: (courseId) => `${API_BASE_URL}/grades/course/${courseId}/stats`,
  },
  
  // Notifications
  NOTIFICATIONS: {
    BASE: `${API_BASE_URL}/notifications`,
    BY_ID: (id) => `${API_BASE_URL}/notifications/${id}`,
    UNREAD_COUNT: `${API_BASE_URL}/notifications/unread-count`,
    MARK_READ: (id) => `${API_BASE_URL}/notifications/${id}/read`,
    MARK_ALL_READ: `${API_BASE_URL}/notifications/mark-all-read`,
    SENT: `${API_BASE_URL}/notifications/sent`,
    ADMIN_QUERIES: `${API_BASE_URL}/notifications/admin-queries`,
  },
  
  // Dashboard
  DASHBOARD: {
    BASE: `${API_BASE_URL}/dashboard`,
    ANALYTICS: `${API_BASE_URL}/dashboard/analytics`,
  },
  
  // Schedule
  SCHEDULE: {
    TODAY: `${API_BASE_URL}/schedule/today`,
    WEEK: `${API_BASE_URL}/schedule/week`,
  },
  
  // Payment
  PAYMENT: {
    HISTORY: `${API_BASE_URL}/payment/history`,
    PROCESS: `${API_BASE_URL}/payment/process`,
    RECEIPT: `${API_BASE_URL}/payment/receipt`,
  },
  
  // Admin Payment
  ADMIN_PAYMENT: {
    DASHBOARD_STATS: `${API_BASE_URL}/admin/payment/dashboard/stats`,
    STUDENTS: `${API_BASE_URL}/admin/payment/students`,
    STUDENT_HISTORY: (studentId) => `${API_BASE_URL}/admin/payment/students/${studentId}/history`,
    CASH_PAYMENT: `${API_BASE_URL}/admin/payment/cash-payment`,
    RECEIPT: `${API_BASE_URL}/admin/payment/receipt`,
  },
  
  // Admission
  ADMISSION: {
    OPTIONS: `${API_BASE_URL}/admission/options`,
    ADMIT: `${API_BASE_URL}/admission/admit`,
    STUDENTS: `${API_BASE_URL}/admission/students`,
    STATS: `${API_BASE_URL}/admission/stats`,
    UPDATE_STUDENT: (id) => `${API_BASE_URL}/admission/students/${id}`,
  },
  
  // Jobs (Placement Module)
  JOBS: {
    BASE: `${API_BASE_URL}/jobs`,
    BY_ID: (id) => `${API_BASE_URL}/jobs/${id}`,
    CREATE: `${API_BASE_URL}/jobs`,
    UPDATE: (id) => `${API_BASE_URL}/jobs/${id}`,
    DELETE: (id) => `${API_BASE_URL}/jobs/${id}`,
    PUBLISH: (id) => `${API_BASE_URL}/jobs/${id}/publish`,
    CLOSE: (id) => `${API_BASE_URL}/jobs/${id}/close`,
    STATS: `${API_BASE_URL}/jobs/stats/overview`,
    FEATURED: `${API_BASE_URL}/jobs/featured`,
    PARSE_MESSAGE: `${API_BASE_URL}/jobs/parse-message`,
  },
  
  // Job Applications (Placement Module)
  APPLICATIONS: {
    BASE: `${API_BASE_URL}/applications`,
    BY_ID: (id) => `${API_BASE_URL}/applications/${id}`,
    APPLY: `${API_BASE_URL}/applications`,
    WITHDRAW: (id) => `${API_BASE_URL}/applications/${id}/withdraw`,
    UPDATE_STATUS: (id) => `${API_BASE_URL}/applications/${id}/status`,
    STUDENT_APPLICATIONS: `${API_BASE_URL}/applications`,
    JOB_APPLICATIONS: (jobId) => `${API_BASE_URL}/applications/job/${jobId}`,
    RESPOND_TO_OFFER: (id) => `${API_BASE_URL}/applications/${id}/offer-response`,
    STATS: `${API_BASE_URL}/applications/stats`,
    EXPORT_EXCEL: `${API_BASE_URL}/applications/export/excel`,
  },
  
  // Bonafide Certificates
  BONAFIDE: {
    BASE: `${API_BASE_URL}/bonafide`,
    BY_ID: (id) => `${API_BASE_URL}/bonafide/${id}`,
    GENERATE: `${API_BASE_URL}/bonafide/generate`,
    DOWNLOAD: (id) => `${API_BASE_URL}/bonafide/${id}/download`,
  },
  
  // Exam Timetables
  EXAM_TIMETABLES: {
    BASE: `${API_BASE_URL}/exam-timetables`,
    PUBLISH: `${API_BASE_URL}/exam-timetables/publish`,
    DOWNLOAD: (id) => `${API_BASE_URL}/exam-timetables/${id}/download`,
  },
  
  // Faculty Management
  FACULTY: {
    BASE: `${API_BASE_URL}/faculty`,
    BY_ID: (id) => `${API_BASE_URL}/faculty/${id}`,
    CREATE: `${API_BASE_URL}/faculty`,
    UPDATE: (id) => `${API_BASE_URL}/faculty/${id}`,
    RESET_PASSWORD: (id) => `${API_BASE_URL}/faculty/${id}/reset-password`,
    STATS: `${API_BASE_URL}/faculty/stats`,
    AVAILABILITY: (departmentId) => `${API_BASE_URL}/faculty/availability${departmentId ? `?departmentId=${departmentId}` : ''}`,
    LIST: `${API_BASE_URL}/faculty`,
  },
  
  // Study Materials (legacy - student view now uses ASSIGNMENTS_NOTES)
  STUDY_MATERIALS: {
    BY_YEAR: (year) => `${API_BASE_URL}/study-materials/${year}`,
    UPLOAD: (year) => `${API_BASE_URL}/study-materials/${year}`,
    DOWNLOAD: (year, id) => `${API_BASE_URL}/study-materials/download/${year}/${id}`,
    DELETE: (year, id) => `${API_BASE_URL}/study-materials/${year}/${id}`,
  },

  // Assignments & Notes (unified)
  ASSIGNMENTS_NOTES: {
    STUDENT: `${API_BASE_URL}/assignments-notes/student`,
    FACULTY_UPLOAD: `${API_BASE_URL}/assignments-notes/faculty/upload`,
    FACULTY_BY_COURSE: (courseId) => `${API_BASE_URL}/assignments-notes/faculty/course/${courseId}`,
  },
  
};

// HTTP methods helper
export const HTTP_METHODS = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  DELETE: 'DELETE',
  PATCH: 'PATCH',
};

// Default headers
const getDefaultHeaders = () => {
  const token = localStorage.getItem('authToken');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// API request wrapper with error handling
export const apiRequest = async (url, options = {}) => {
  try {
    const defaultOptions = {
      headers: getDefaultHeaders(),
    };

    const requestOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    };

    const response = await fetch(url, requestOptions);
    const data = await response.json();

    if (!response.ok) {
      // Handle authentication errors
      if (response.status === 401) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        window.location.href = '/';
        throw new Error('Session expired. Please login again.');
      }
      
      throw new Error(data.error || data.message || `HTTP ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('API Request Error:', error);
    throw error;
  }
};

// Convenience methods
export const api = {
  get: (url, options = {}) => apiRequest(url, { method: HTTP_METHODS.GET, ...options }),
  post: (url, data, options = {}) => apiRequest(url, { 
    method: HTTP_METHODS.POST, 
    body: JSON.stringify(data), 
    ...options 
  }),
  put: (url, data, options = {}) => apiRequest(url, { 
    method: HTTP_METHODS.PUT, 
    body: JSON.stringify(data), 
    ...options 
  }),
  delete: (url, options = {}) => apiRequest(url, { method: HTTP_METHODS.DELETE, ...options }),
  patch: (url, data, options = {}) => apiRequest(url, { 
    method: HTTP_METHODS.PATCH, 
    body: JSON.stringify(data), 
    ...options 
  }),
  // File download helper
  downloadFile: async (url, filename = 'download.xlsx', options = {}) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
      
      return { success: true, message: 'File downloaded successfully' };
    } catch (error) {
      console.error('File download error:', error);
      throw error;
    }
  },
  
  // File upload helper for form data (multipart/form-data)
  uploadFile: async (url, formData, options = {}) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
          // Don't set Content-Type for FormData - browser will set it with boundary
          ...options.headers,
        },
        body: formData,
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          window.location.href = '/';
          throw new Error('Session expired. Please login again.');
        }
        throw new Error(data.error || data.message || `HTTP ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('File upload error:', error);
      throw error;
    }
  },
};

export default API_ENDPOINTS;
