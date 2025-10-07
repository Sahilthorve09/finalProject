import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const MyClasses = ({ user }) => {
  const [todayClasses, setTodayClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('today'); // 'today' or 'week'
  const [weekSchedule, setWeekSchedule] = useState(null);
  const [currentDay, setCurrentDay] = useState('');

  useEffect(() => {
    if (user && user.department && user.year) {
      fetchTodayClasses();
    }
  }, [user]);

  const fetchTodayClasses = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('authToken');
      
      const result = await api.get(API_ENDPOINTS.SCHEDULE.TODAY);
      if (result.success) {
        setTodayClasses(result.classes);
        setCurrentDay(result.day);
      } else {
        setError(result.error || 'Failed to fetch today\'s classes');
      }
    } catch (error) {
      console.error('Error fetching today classes:', error);
      setError('Failed to load classes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchWeekSchedule = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('authToken');
      
      const result = await api.get(API_ENDPOINTS.SCHEDULE.WEEK);
      if (result.success) {
        setWeekSchedule(result.schedule);
      } else {
        setError(result.error || 'Failed to fetch week schedule');
      }
    } catch (error) {
      console.error('Error fetching week schedule:', error);
      setError('Failed to load week schedule. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewChange = (mode) => {
    setViewMode(mode);
    if (mode === 'week' && !weekSchedule) {
      fetchWeekSchedule();
    }
  };

  const formatDay = (day) => {
    return day.charAt(0).toUpperCase() + day.slice(1);
  };

  const formatTime12Hour = (time24) => {
    if (!time24) return time24;
    const [hours, minutes] = time24.split(':');
    const hour24 = parseInt(hours);
    const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
    const ampm = hour24 >= 12 ? 'PM' : 'AM';
    return `${hour12}:${minutes} ${ampm}`;
  };

  const classData = viewMode === 'today' ? todayClasses : [];

  if (loading) {
    return (
      <div className="p-4 lg:p-6">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading classes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-2">My Classes</h2>
            {user?.department && user?.year && (
              <div className="text-sm text-gray-600">
                <span className="font-medium">{user.department}</span> - Year {user.year}
                {currentDay && (
                  <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                    Today: {formatDay(currentDay)}
                  </span>
                )}
              </div>
            )}
          </div>
          
          {/* View Toggle Buttons */}
          <div className="flex space-x-2">
            <button
              onClick={() => handleViewChange('today')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'today' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Today's Classes
            </button>
            <button
              onClick={() => handleViewChange('week')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'week' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Full Week
            </button>
          </div>
        </div>
      </div>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
          {error}
          <button 
            onClick={viewMode === 'today' ? fetchTodayClasses : fetchWeekSchedule}
            className="ml-2 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}
      
      {viewMode === 'today' ? (
        // Today's Classes View
        todayClasses.length === 0 && !loading ? (
          <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
            <div className="text-gray-500">
              <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.835 5.577 9.53 5.309 8.243 5.175c-.99-.107-1.992-.175-3.004-.175a2.25 2.25 0 00-2.25 2.25c0 1.01.07 2.012.175 3.004.134 1.287.402 2.582 1.17 3.65L12 20.25l6.825-10.925a6.671 6.671 0 001.17-3.65 2.25 2.25 0 00-2.25-2.25c-1.01 0-2.012.07-3.004.175a9.66 9.66 0 00-1.287.402z" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No Classes Today!
              </h3>
              <p className="text-gray-600">
                {currentDay 
                  ? `No classes scheduled for ${formatDay(currentDay)}`
                  : 'No classes found for today'
                }
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
            {todayClasses.map((classItem) => (
              <div key={classItem.id} className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-semibold text-gray-800 text-lg">{classItem.subject}</h3>
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                    {classItem.code}
                  </span>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {formatTime12Hour(classItem.startTime)} - {formatTime12Hour(classItem.endTime)}
                  </div>
                  
                  {classItem.room && (
                    <div className="flex items-center text-sm text-gray-600">
                      <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {classItem.room}
                    </div>
                  )}
                  
                  {classItem.teacher && (
                    <div className="flex items-center text-sm text-gray-600">
                      <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      {classItem.teacher}
                    </div>
                  )}
                </div>
                
                <div className="text-xs text-gray-500">
                  {classItem.credits} Credits
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        // Week Schedule View
        <div className="bg-white rounded-lg shadow-md border border-gray-200">
          {weekSchedule ? (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-gray-100 border-b">
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Time</th>
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                      <th key={day} className="py-3 px-4 text-center text-sm font-medium text-gray-700 min-w-32">
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* This would need more complex logic to display the full week schedule */}
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-gray-500">
                      Week schedule view - Coming soon!
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              Click "Full Week" to load the complete schedule
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default MyClasses;