import React from 'react';

// Assignment data based on department and year
const getAssignmentsForDepartmentAndYear = (department, year) => {
  const assignments = {
    'Computer Science Engineering': {
      '1': [
        { id: 1, title: 'Programming Fundamentals - Assignment 1', subject: 'Programming Fundamentals', date: '2025-09-15', dueDate: '2025-09-25', status: 'pending' },
        { id: 2, title: 'Mathematics I - Problem Set 1', subject: 'Mathematics I', date: '2025-09-10', dueDate: '2025-09-20', status: 'pending' },
        { id: 3, title: 'Physics - Lab Report 1', subject: 'Physics', date: '2025-09-08', dueDate: '2025-09-18', status: 'submitted' },
        { id: 4, title: 'Computer Organization - Quiz 1', subject: 'Computer Organization', date: '2025-09-12', dueDate: '2025-09-22', status: 'pending' },
      ],
      '2': [
        { id: 1, title: 'Data Structures - Assignment 2', subject: 'Data Structures', date: '2025-09-15', dueDate: '2025-09-28', status: 'pending' },
        { id: 2, title: 'OOP - Project Implementation', subject: 'Object Oriented Programming', date: '2025-09-10', dueDate: '2025-09-30', status: 'pending' },
        { id: 3, title: 'Database - ER Diagram Design', subject: 'Database Management Systems', date: '2025-09-08', dueDate: '2025-09-25', status: 'submitted' },
        { id: 4, title: 'Mathematics II - Calculus Problems', subject: 'Mathematics II', date: '2025-09-12', dueDate: '2025-09-26', status: 'pending' },
      ],
      '3': [
        { id: 1, title: 'Algorithms - Sorting Implementation', subject: 'Algorithms', date: '2025-09-15', dueDate: '2025-10-01', status: 'pending' },
        { id: 2, title: 'Operating Systems - Process Scheduling', subject: 'Operating Systems', date: '2025-09-10', dueDate: '2025-09-28', status: 'pending' },
        { id: 3, title: 'Computer Networks - Protocol Analysis', subject: 'Computer Networks', date: '2025-09-08', dueDate: '2025-09-30', status: 'pending' },
        { id: 4, title: 'Web Technologies - Frontend Project', subject: 'Web Technologies', date: '2025-09-12', dueDate: '2025-10-05', status: 'pending' },
      ],
    },
    'Electronics and Communication': {
      '1': [
        { id: 1, title: 'Circuit Theory - Problem Set 1', subject: 'Circuit Theory', date: '2025-09-15', dueDate: '2025-09-25', status: 'pending' },
        { id: 2, title: 'Basic Electronics - Lab Report', subject: 'Basic Electronics', date: '2025-09-10', dueDate: '2025-09-22', status: 'pending' },
        { id: 3, title: 'Mathematics I - Assignment 2', subject: 'Mathematics I', date: '2025-09-08', dueDate: '2025-09-20', status: 'submitted' },
      ],
      '2': [
        { id: 1, title: 'Analog Electronics - Circuit Design', subject: 'Analog Electronics', date: '2025-09-15', dueDate: '2025-09-30', status: 'pending' },
        { id: 2, title: 'Digital Electronics - Logic Gates', subject: 'Digital Electronics', date: '2025-09-10', dueDate: '2025-09-28', status: 'pending' },
        { id: 3, title: 'Signals and Systems - Fourier Analysis', subject: 'Signals and Systems', date: '2025-09-08', dueDate: '2025-09-26', status: 'pending' },
      ],
    },
    'Mechanical Engineering': {
      '1': [
        { id: 1, title: 'Engineering Mechanics - Statics Problems', subject: 'Engineering Mechanics', date: '2025-09-15', dueDate: '2025-09-25', status: 'pending' },
        { id: 2, title: 'Material Science - Properties Analysis', subject: 'Material Science', date: '2025-09-10', dueDate: '2025-09-22', status: 'pending' },
        { id: 3, title: 'Engineering Graphics - Technical Drawing', subject: 'Engineering Graphics', date: '2025-09-08', dueDate: '2025-09-20', status: 'submitted' },
      ],
      '2': [
        { id: 1, title: 'Thermodynamics - Heat Engine Analysis', subject: 'Thermodynamics', date: '2025-09-15', dueDate: '2025-09-30', status: 'pending' },
        { id: 2, title: 'Strength of Materials - Stress Analysis', subject: 'Strength of Materials', date: '2025-09-10', dueDate: '2025-09-28', status: 'pending' },
        { id: 3, title: 'Fluid Mechanics - Flow Calculations', subject: 'Fluid Mechanics', date: '2025-09-08', dueDate: '2025-09-26', status: 'pending' },
      ],
    },
  };

  return assignments[department]?.[year] || [];
};

const Assignments = ({ user }) => {
  const currentAssignments = getAssignmentsForDepartmentAndYear(user?.department, user?.year?.toString());

  const getStatusColor = (status) => {
    switch (status) {
      case 'submitted': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-2">Assignments</h2>
        {user?.department && user?.year && (
          <div className="text-sm text-gray-600">
            <span className="font-medium">{user.department}</span> - Year {user.year}
          </div>
        )}
      </div>

      {currentAssignments.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="text-gray-500">
            <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h.01M16 16h.01" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Assignments Available</h3>
            <p className="text-gray-600">
              {user?.department && user?.year 
                ? `No assignments found for ${user.department} - Year ${user.year}`
                : 'Complete your profile to see your assignments'
              }
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {currentAssignments.map((assignment) => (
            <div key={assignment.id} className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(assignment.status)}`}>
                  {assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
                </span>
              </div>
              
              <h3 className="text-base lg:text-lg font-medium text-gray-800 mb-2 line-clamp-2">
                {assignment.title}
              </h3>
              
              <div className="space-y-1 mb-4">
                <p className="text-xs lg:text-sm text-gray-600">
                  <span className="font-medium">Subject:</span> {assignment.subject}
                </p>
                <p className="text-xs lg:text-sm text-gray-600">
                  <span className="font-medium">Published:</span> {formatDate(assignment.date)}
                </p>
                <p className="text-xs lg:text-sm text-gray-600">
                  <span className="font-medium">Due:</span> {formatDate(assignment.dueDate)}
                </p>
              </div>
              
              <div className="flex gap-2">
                <button className="flex-1 py-2 px-3 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm">
                  View
                </button>
                {assignment.status !== 'submitted' && (
                  <button className="flex-1 py-2 px-3 rounded-md text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors text-sm">
                    Submit
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};


export default Assignments;