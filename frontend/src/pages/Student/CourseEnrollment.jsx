import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const CourseEnrollment = ({ user }) => {
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('available'); // 'available' or 'enrolled'
  const [enrollingCourseId, setEnrollingCourseId] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch available courses for student's department and year
      const coursesPromise = api.get(API_ENDPOINTS.COURSES.BASE, {
        params: {
          departmentId: user.departmentId,
          year: user.year,
          status: 'active'
        }
      });

      // Fetch student's current enrollments
      const enrollmentsPromise = api.get(API_ENDPOINTS.ENROLLMENTS.BASE);

      const [coursesResult, enrollmentsResult] = await Promise.all([
        coursesPromise,
        enrollmentsPromise
      ]);

      if (coursesResult.success) {
        setCourses(coursesResult.data);
      }

      if (enrollmentsResult.success) {
        setEnrollments(enrollmentsResult.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(error.message || 'Failed to load course data');
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollment = async (courseId) => {
    try {
      setEnrollingCourseId(courseId);
      setError('');

      const result = await api.post(API_ENDPOINTS.ENROLLMENTS.BASE, {
        courseId: courseId
      });

      if (result.success) {
        // Refresh data to show updated enrollments
        fetchData();
        alert('Successfully enrolled in the course!');
      } else {
        setError(result.message || 'Failed to enroll in course');
      }
    } catch (error) {
      console.error('Error enrolling in course:', error);
      setError(error.message || 'Failed to enroll in course');
    } finally {
      setEnrollingCourseId(null);
    }
  };

  const handleDropCourse = async (enrollmentId) => {
    if (!window.confirm('Are you sure you want to drop this course?')) {
      return;
    }

    try {
      setError('');

      const result = await api.put(API_ENDPOINTS.ENROLLMENTS.BY_ID(enrollmentId), {
        status: 'dropped'
      });

      if (result.success) {
        // Refresh data to show updated enrollments
        fetchData();
        alert('Successfully dropped the course!');
      } else {
        setError(result.message || 'Failed to drop course');
      }
    } catch (error) {
      console.error('Error dropping course:', error);
      setError(error.message || 'Failed to drop course');
    }
  };

  const isEnrolledInCourse = (courseId) => {
    return enrollments.some(enrollment => 
      enrollment.courseId === courseId && 
      enrollment.status === 'enrolled'
    );
  };

  const getAvailableCourses = () => {
    return courses.filter(course => !isEnrolledInCourse(course.id));
  };

  const getEnrolledCourses = () => {
    return enrollments
      .filter(enrollment => enrollment.status === 'enrolled')
      .map(enrollment => enrollment.course);
  };

  const renderCourseCard = (course, isEnrolled = false, enrollment = null) => (
    <div key={course.id} className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">
            {course.subject?.name || 'Unknown Subject'}
          </h3>
          <p className="text-sm text-gray-600">
            {course.subject?.code} • {course.subject?.credits} Credits
          </p>
        </div>
        <div className="text-right">
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            isEnrolled 
              ? 'bg-green-100 text-green-800' 
              : 'bg-blue-100 text-blue-800'
          }`}>
            {isEnrolled ? 'Enrolled' : 'Available'}
          </span>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center text-sm text-gray-600">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          Faculty: {course.faculty?.firstName} {course.faculty?.lastName}
        </div>

        <div className="flex items-center text-sm text-gray-600">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m2 0h2M7 16h6M7 8h6v4H7V8z" />
          </svg>
          {course.departmentInfo?.name} - Year {course.year}
        </div>

        <div className="flex items-center text-sm text-gray-600">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          {course.currentEnrollment || 0}/{course.maxStudents || 60} Students
        </div>

        {course.description && (
          <div className="mt-3 p-3 bg-gray-50 rounded text-sm text-gray-700">
            {course.description}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        {isEnrolled ? (
          <button
            onClick={() => handleDropCourse(enrollment.id)}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition-colors"
          >
            Drop Course
          </button>
        ) : (
          <button
            onClick={() => handleEnrollment(course.id)}
            disabled={
              enrollingCourseId === course.id || 
              course.currentEnrollment >= course.maxStudents
            }
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              course.currentEnrollment >= course.maxStudents
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : enrollingCourseId === course.id
                  ? 'bg-blue-400 text-white cursor-wait'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {enrollingCourseId === course.id 
              ? 'Enrolling...' 
              : course.currentEnrollment >= course.maxStudents
                ? 'Course Full'
                : 'Enroll'
            }
          </button>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="p-4 lg:p-6">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading courses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-2">
          Course Enrollment
        </h2>
        <p className="text-gray-600">
          Enroll in courses for {user.department} - Year {user.year}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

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
              Available Courses ({getAvailableCourses().length})
            </button>
            <button
              onClick={() => setActiveTab('enrolled')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'enrolled'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Enrolled Courses ({getEnrolledCourses().length})
            </button>
          </nav>
        </div>
      </div>

      {/* Course Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {activeTab === 'available' ? (
          getAvailableCourses().length > 0 ? (
            getAvailableCourses().map(course => renderCourseCard(course))
          ) : (
            <div className="col-span-full text-center py-8">
              <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M12 6.253v13m0-13C10.835 5.577 9.53 5.309 8.243 5.175c-.99-.107-1.992-.175-3.004-.175a2.25 2.25 0 00-2.25 2.25c0 1.01.07 2.012.175 3.004.134 1.287.402 2.582 1.17 3.65L12 20.25l6.825-10.925a6.671 6.671 0 001.17-3.65 2.25 2.25 0 00-2.25-2.25c-1.01 0-2.012.07-3.004.175a9.66 9.66 0 00-1.287.402z" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No Available Courses
              </h3>
              <p className="text-gray-600">
                All courses for your department and year are either enrolled or unavailable.
              </p>
            </div>
          )
        ) : (
          getEnrolledCourses().length > 0 ? (
            getEnrolledCourses().map(course => {
              const enrollment = enrollments.find(e => e.courseId === course.id);
              return renderCourseCard(course, true, enrollment);
            })
          ) : (
            <div className="col-span-full text-center py-8">
              <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No Enrolled Courses
              </h3>
              <p className="text-gray-600">
                You haven't enrolled in any courses yet. Check the Available Courses tab to enroll.
              </p>
            </div>
          )
        )}
      </div>

      {/* Refresh Button */}
      <div className="mt-6 text-center">
        <button
          onClick={fetchData}
          disabled={loading}
          className="px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-md hover:bg-gray-700 transition-colors disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>
    </div>
  );
};

export default CourseEnrollment;
