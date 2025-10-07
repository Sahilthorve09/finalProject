import React, { useState, useEffect, useRef } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';
import jsQR from 'jsqr';

const Attendance = ({ user }) => {
  // Historical attendance view states
  const [attendance, setAttendance] = useState([]);
  const [stats, setStats] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // QR Scanner states
  const [activeTab, setActiveTab] = useState('scanner'); // 'scanner' or 'history'
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanMessage, setScanMessage] = useState('');
  const [scanError, setScanError] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // QR Scanner Functions
  const startCamera = async () => {
    try {
      setScanError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setScanning(true);
      setTimeout(scanForQR, 1000);
    } catch (err) {
      setScanError('Camera access denied or not available');
      console.error('Camera error:', err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanning(false);
  };

  const scanForQR = () => {
    if (!scanning || !videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      try {
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code && code.data) {
          // Auto-stop camera and mark attendance
          stopCamera();
          markAttendance(code.data);
          return; // Do not schedule next scan
        }
      } catch (e) {
        // ignore decoding errors and continue scanning
      }
    }
    
    if (scanning) {
      setTimeout(scanForQR, 500);
    }
  };

  const markAttendance = async (qrData) => {
    try {
      setScanLoading(true);
      setScanError('');
      setScanMessage('');
      
      let payload;
      try {
        payload = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
      } catch {
        payload = { code: qrData };
      }

      // Normalize payload to expected API shape
      const body = {};
      if (payload.sessionId && payload.code) {
        body.sessionId = payload.sessionId;
        body.code = payload.code;
      } else if (payload.s && payload.c) {
        body.sessionId = payload.s;
        body.code = payload.c;
      } else if (payload.code) {
        // Fallback if only code provided (will likely fail server-side without sessionId)
        body.code = payload.code;
      }

      if (navigator.geolocation) {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 5000
          });
        });
        body.lat = position.coords.latitude;
        body.lng = position.coords.longitude;
      }

      const response = await api.post(API_ENDPOINTS.ATTENDANCE.SESSIONS_SCAN, body);
      
      if (response.success) {
        setScanMessage('✅ Attendance marked successfully!');
        setManualCode('');
        stopCamera();
        // Refresh attendance data to show the new record
        if (activeTab === 'history') {
          fetchData();
        }
      } else {
        setScanError(response.message || 'Failed to mark attendance');
      }
    } catch (err) {
      console.error('Attendance error:', err);
      setScanError(err.response?.data?.message || err.message || 'Failed to mark attendance');
    } finally {
      setScanLoading(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualCode.trim()) {
      markAttendance(manualCode.trim());
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      fetchData();
    }
    return () => {
      stopCamera(); // Clean up camera on unmount
    };
  }, [selectedCourse, dateRange, activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      // Build query parameters
      const params = new URLSearchParams();
      if (selectedCourse !== 'all') params.append('courseId', selectedCourse);
      if (dateRange.startDate) params.append('startDate', dateRange.startDate);
      if (dateRange.endDate) params.append('endDate', dateRange.endDate);

      // Fetch student's attendance
      const attendanceResult = await api.get(
        `${API_ENDPOINTS.ATTENDANCE.STUDENT(user.id)}?${params.toString()}`
      );

      if (attendanceResult.success) {
        setAttendance(attendanceResult.data);
        setStats(attendanceResult.stats);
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
      console.error('Error fetching attendance data:', error);
      setError(error.message || 'Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const handleDateRangeChange = (field, value) => {
    setDateRange(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const clearDateRange = () => {
    setDateRange({
      startDate: '',
      endDate: ''
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'present':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'absent':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'late':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'excused':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'present':
        return '✓';
      case 'absent':
        return '✗';
      case 'late':
        return '⏰';
      case 'excused':
        return '📋';
      default:
        return '?';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && attendance.length === 0) {
    return (
      <div className="p-4 lg:p-6">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading attendance data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-2">
          Attendance
        </h2>
        <p className="text-gray-600">
          Mark your attendance or view historical records
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-1" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('scanner')}
              className={`py-2 px-4 text-sm font-medium rounded-t-lg ${
                activeTab === 'scanner'
                  ? 'bg-blue-100 text-blue-700 border-b-2 border-blue-700'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
              }`}
            >
              📱 Mark Attendance
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-2 px-4 text-sm font-medium rounded-t-lg ${
                activeTab === 'history'
                  ? 'bg-blue-100 text-blue-700 border-b-2 border-blue-700'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
              }`}
            >
              📊 View History
            </button>
          </nav>
        </div>
      </div>

      {/* QR Scanner Tab */}
      {activeTab === 'scanner' && (
        <div>
          {scanError && (
            <div className="mb-4 p-3 rounded bg-red-50 text-red-700 border border-red-200">
              {scanError}
            </div>
          )}
          
          {scanMessage && (
            <div className="mb-4 p-3 rounded bg-green-50 text-green-700 border border-green-200">
              {scanMessage}
            </div>
          )}

          <div className="bg-white p-4 lg:p-6 rounded-xl shadow-md border border-gray-200 space-y-6">
            {/* QR Scanner Section */}
            <div>
              <h3 className="text-lg font-medium text-gray-700 mb-3">Scan QR Code</h3>
              
              {!scanning ? (
                <button 
                  onClick={startCamera}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  📷 Start Camera Scanner
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="relative">
                    <video 
                      ref={videoRef}
                      className="w-full max-w-md border rounded-lg"
                      autoPlay
                      playsInline
                      muted
                    />
                    <canvas ref={canvasRef} style={{ display: 'none' }} />
                    <div className="absolute inset-0 border-2 border-blue-500 border-dashed rounded-lg pointer-events-none flex items-center justify-center">
                      <div className="bg-blue-500 text-white px-3 py-1 rounded text-sm">
                        Position QR code in frame
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={stopCamera}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                  >
                    Stop Camera
                  </button>
                </div>
              )}
            </div>

            {/* Manual Code Entry */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-700 mb-3">Or Enter Code Manually</h3>
              
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Session Code or QR Data
                  </label>
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="Enter session code or paste QR data..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    disabled={scanLoading}
                  />
                </div>
                
                <button 
                  type="submit"
                  disabled={!manualCode.trim() || scanLoading}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {scanLoading ? '⏳ Marking...' : '✓ Mark Attendance'}
                </button>
              </form>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="font-medium text-blue-800 mb-2">How to mark attendance:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Scan the QR code shown by your instructor, OR</li>
                <li>• Enter the session code manually</li>
                <li>• Make sure you're within the required location (if geofencing is enabled)</li>
                <li>• Attendance will be marked for the active session</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div>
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

      {/* Filters */}
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 mb-6">
        <h3 className="text-lg font-medium text-gray-800 mb-4">Filters</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Course Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Course
            </label>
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

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => handleDateRangeChange('startDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => handleDateRangeChange('endDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <button
            onClick={clearDateRange}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
          >
            Clear Dates
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.totalClasses}</div>
            <div className="text-sm text-gray-600">Total Classes</div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.presentCount}</div>
            <div className="text-sm text-gray-600">Present</div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center">
            <div className="text-2xl font-bold text-red-600">{stats.absentCount}</div>
            <div className="text-sm text-gray-600">Absent</div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center">
            <div className="text-2xl font-bold text-purple-600">{stats.attendancePercentage}%</div>
            <div className="text-sm text-gray-600">Attendance Rate</div>
          </div>
        </div>
      )}

      {/* Attendance Records */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-800">Attendance Records</h3>
        </div>

        {attendance.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Course
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time In
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time Out
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {attendance.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(record.date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {record.course?.subject?.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {record.course?.subject?.code}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(record.status)}`}>
                        <span className="mr-1">{getStatusIcon(record.status)}</span>
                        {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatTime(record.timeIn)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatTime(record.timeOut)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                      {record.notes || '-'}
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
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Attendance Records
            </h3>
            <p className="text-gray-600">
              {selectedCourse !== 'all' || dateRange.startDate || dateRange.endDate
                ? 'No attendance records found for the selected filters.'
                : 'No attendance records found. Your attendance will appear here once faculty starts marking attendance.'}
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
      )}
    </div>
  );
};

export default Attendance;
