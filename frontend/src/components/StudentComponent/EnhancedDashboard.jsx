import React, { useState, useEffect } from 'react';
import { useAuthStore, useNotificationStore, useDashboardStore } from '../../store';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const EnhancedStudentDashboard = () => {
  const { user } = useAuthStore();
  const { unreadCount, fetchUnreadCount } = useNotificationStore();
  const { dashboardData, fetchDashboard, loading: dashboardLoading } = useDashboardStore();
  
  const [courses, setCourses] = useState([]);
  const [grades, setGrades] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStudentData();
  }, []);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch all student data concurrently
      const promises = [
        fetchDashboard(),
        fetchUnreadCount(),
        fetchStudentCourses(),
        fetchStudentGrades(),
        fetchStudentAttendance(),
      ];

      await Promise.allSettled(promises);
    } catch (error) {
      console.error('Error loading student data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentCourses = async () => {
    try {
      const data = await api.get(`${API_ENDPOINTS.ENROLLMENTS.BASE}?studentId=${user?.id}`);
      setCourses(data.enrollments || []);
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };

  const fetchStudentGrades = async () => {
    try {
      const data = await api.get(API_ENDPOINTS.GRADES.STUDENT_SUMMARY(user?.id));
      setGrades(data.grades || []);
    } catch (error) {
      console.error('Error fetching grades:', error);
    }
  };

  const fetchStudentAttendance = async () => {
    try {
      const data = await api.get(API_ENDPOINTS.ATTENDANCE.STUDENT(user?.id));
      setAttendance(data.attendance || null);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    }
  };

  const calculateOverallAttendance = () => {
    if (!attendance || !attendance.length) return 0;
    const totalClasses = attendance.reduce((sum, course) => sum + (course.totalClasses || 0), 0);
    const attendedClasses = attendance.reduce((sum, course) => sum + (course.attendedClasses || 0), 0);
    return totalClasses > 0 ? ((attendedClasses / totalClasses) * 100).toFixed(1) : 0;
  };

  const calculateGPA = () => {
    if (!grades || !grades.length) return 'N/A';
    const totalPoints = grades.reduce((sum, grade) => sum + (grade.gradePoint || 0), 0);
    return (totalPoints / grades.length).toFixed(2);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">
              Welcome back, {user?.firstName} {user?.lastName}!
            </h1>
            <p className="text-blue-100">
              {user?.department && user?.year ? 
                `${user.department} - Year ${user.year}` : 
                'Student Dashboard'
              }
            </p>
            {user?.rollNumber && (
              <p className="text-blue-200 text-sm mt-1">Roll No: {user.rollNumber}</p>
            )}
          </div>
          <div className="text-right">
            <div className="text-3xl">👋</div>
            {unreadCount > 0 && (
              <div className="mt-2 bg-red-500 text-white rounded-full px-3 py-1 text-sm">
                {unreadCount} new notifications
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="text-red-400 text-xl mr-3">⚠️</div>
            <div>
              <h4 className="text-red-800 font-medium">Error Loading Data</h4>
              <p className="text-red-700 text-sm">{error}</p>
              <button 
                onClick={loadStudentData}
                className="mt-2 text-red-600 hover:text-red-800 underline text-sm"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Enrolled Courses</p>
              <p className="text-2xl font-bold text-blue-600">{courses.length}</p>
            </div>
            <div className="text-blue-500 text-3xl">📚</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Overall Attendance</p>
              <p className="text-2xl font-bold text-green-600">{calculateOverallAttendance()}%</p>
            </div>
            <div className="text-green-500 text-3xl">✅</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Current GPA</p>
              <p className="text-2xl font-bold text-purple-600">{calculateGPA()}</p>
            </div>
            <div className="text-purple-500 text-3xl">🎯</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Notifications</p>
              <p className="text-2xl font-bold text-orange-600">{unreadCount}</p>
            </div>
            <div className="text-orange-500 text-3xl">🔔</div>
          </div>
        </div>
      </div>

      {/* Recent Courses */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">Your Courses</h3>
        </div>
        <div className="p-6">
          {courses.length > 0 ? (
            <div className="grid gap-4">
              {courses.slice(0, 3).map((course, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">{course.courseName || course.name}</h4>
                    <p className="text-sm text-gray-600">{course.courseCode || course.code}</p>
                    {course.instructor && (
                      <p className="text-sm text-gray-500">Instructor: {course.instructor}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-600">Status</div>
                    <div className={`text-sm font-medium ${course.status === 'active' ? 'text-green-600' : 'text-gray-600'}`}>
                      {course.status || 'Active'}
                    </div>
                  </div>
                </div>
              ))}
              {courses.length > 3 && (
                <div className="text-center pt-4">
                  <p className="text-sm text-gray-600">And {courses.length - 3} more courses...</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-gray-400 text-4xl mb-4">📚</div>
              <p className="text-gray-600">No courses enrolled yet</p>
              <p className="text-sm text-gray-500">Contact your academic advisor to enroll in courses</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Grades */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">Recent Grades</h3>
        </div>
        <div className="p-6">
          {grades.length > 0 ? (
            <div className="grid gap-4">
              {grades.slice(0, 5).map((grade, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">{grade.courseName}</h4>
                    <p className="text-sm text-gray-600">{grade.assessmentType || 'Assessment'}</p>
                  </div>
                  <div className="text-right">
                    <div className={`text-lg font-bold ${
                      grade.grade >= 90 ? 'text-green-600' :
                      grade.grade >= 80 ? 'text-blue-600' :
                      grade.grade >= 70 ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {grade.grade || 'N/A'}
                    </div>
                    {grade.maxMarks && (
                      <div className="text-sm text-gray-500">out of {grade.maxMarks}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-gray-400 text-4xl mb-4">📊</div>
              <p className="text-gray-600">No grades available yet</p>
              <p className="text-sm text-gray-500">Grades will appear here once assessments are published</p>
            </div>
          )}
        </div>
      </div>

      {/* Refresh Button */}
      <div className="text-center">
        <button
          onClick={loadStudentData}
          disabled={loading || dashboardLoading}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading || dashboardLoading ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>
    </div>
  );
};

export default EnhancedStudentDashboard;