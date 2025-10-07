import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const Grades = ({ user }) => {
  const [grades, setGrades] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [gradeSummary, setGradeSummary] = useState(null);

  useEffect(() => {
    fetchData();
  }, [selectedCourse]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch student's grade summary
      const summaryResult = await api.get(API_ENDPOINTS.GRADES.STUDENT_SUMMARY(user.id));
      if (summaryResult.success) {
        setGradeSummary(summaryResult.data);
      }

      // Fetch individual grades with course filter
      const params = new URLSearchParams();
      if (selectedCourse !== 'all') params.append('courseId', selectedCourse);
      params.append('studentId', user.id);

      const gradesResult = await api.get(`${API_ENDPOINTS.GRADES.BASE}?${params.toString()}`);
      if (gradesResult.success) {
        setGrades(gradesResult.data);
      }

      // Fetch enrolled courses if not already loaded
      if (courses.length === 0) {
        const enrollmentsResult = await api.get(API_ENDPOINTS.ENROLLMENTS.BASE);
        if (enrollmentsResult.success) {
          const enrolledCourses = enrollmentsResult.data
            .filter(enrollment => enrollment.status === 'enrolled')
            .map(enrollment => enrollment.course);
          setCourses(enrolledCourses);
        }
      }
    } catch (error) {
      console.error('Error fetching grades data:', error);
      setError(error.message || 'Failed to load grades data');
    } finally {
      setLoading(false);
    }
  };

  const getGradeColor = (grade) => {
    if (!grade) return 'text-gray-500';
    
    const numGrade = typeof grade === 'string' ? parseFloat(grade) : grade;
    if (numGrade >= 90) return 'text-green-600';
    if (numGrade >= 80) return 'text-blue-600';
    if (numGrade >= 70) return 'text-yellow-600';
    if (numGrade >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  const getLetterGrade = (grade) => {
    if (!grade) return '-';
    
    const numGrade = typeof grade === 'string' ? parseFloat(grade) : grade;
    if (numGrade >= 90) return 'A';
    if (numGrade >= 80) return 'B';
    if (numGrade >= 70) return 'C';
    if (numGrade >= 60) return 'D';
    return 'F';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading && grades.length === 0) {
    return (
      <div className="p-4 lg:p-6">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading grades...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-2">
          My Grades
        </h2>
        <p className="text-gray-600">
          View your grades and academic performance
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
          <button 
            onClick={fetchData}
            className="ml-2 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Grade Summary Cards */}
      {gradeSummary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {gradeSummary.totalCourses || 0}
            </div>
            <div className="text-sm text-gray-600">Total Courses</div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center">
            <div className={`text-2xl font-bold ${getGradeColor(gradeSummary.overallGPA)}`}>
              {gradeSummary.overallGPA ? gradeSummary.overallGPA.toFixed(2) : 'N/A'}
            </div>
            <div className="text-sm text-gray-600">Overall GPA</div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center">
            <div className="text-2xl font-bold text-green-600">
              {gradeSummary.publishedGrades || 0}
            </div>
            <div className="text-sm text-gray-600">Published Grades</div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {gradeSummary.pendingGrades || 0}
            </div>
            <div className="text-sm text-gray-600">Pending Grades</div>
          </div>
        </div>
      )}

      {/* Course Filter */}
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 mb-6">
        <h3 className="text-lg font-medium text-gray-800 mb-4">Filter by Course</h3>
        
        <div className="max-w-xs">
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Courses</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.subject?.name} ({course.subject?.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grades Table */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-800">Grade Details</h3>
        </div>

        {grades.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Course
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Assessment
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Grade
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Letter Grade
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Weight
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {grades.map((gradeRecord) => (
                  <tr key={gradeRecord.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {gradeRecord.course?.subject?.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {gradeRecord.course?.subject?.code}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {gradeRecord.assessmentName || 'Assessment'}
                      </div>
                      {gradeRecord.description && (
                        <div className="text-sm text-gray-500 max-w-xs truncate">
                          {gradeRecord.description}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                        {gradeRecord.assessmentType || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-lg font-bold ${getGradeColor(gradeRecord.grade)}`}>
                        {gradeRecord.grade !== null ? `${gradeRecord.grade}%` : '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-lg font-bold ${getGradeColor(gradeRecord.grade)}`}>
                        {getLetterGrade(gradeRecord.grade)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {gradeRecord.weight ? `${gradeRecord.weight}%` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {gradeRecord.assessmentDate ? formatDate(gradeRecord.assessmentDate) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        gradeRecord.isPublished 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {gradeRecord.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-12 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Grades Available
            </h3>
            <p className="text-gray-600">
              {selectedCourse !== 'all' 
                ? 'No grades found for the selected course.'
                : 'No grades have been published yet. Grades will appear here once your instructors publish them.'}
            </p>
          </div>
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

export default Grades;
