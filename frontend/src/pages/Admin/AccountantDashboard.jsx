import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const AccountantDashboard = () => {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentType, setPaymentType] = useState('Tuition Fee');
  const [paymentDescription, setPaymentDescription] = useState('');
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('firstName');
  const [sortOrder, setSortOrder] = useState('ASC');
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [studentsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  
  // Statistics states
  const [dashboardStats, setDashboardStats] = useState(null);
  const [availableDepartments, setAvailableDepartments] = useState([]);
  
  // Payment history modal
  const [showPaymentHistory, setShowPaymentHistory] = useState(false);
  const [selectedStudentHistory, setSelectedStudentHistory] = useState(null);

  // Fetch students data with filters and pagination
  const fetchStudentsData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: studentsPerPage.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(departmentFilter && { department: departmentFilter }),
        ...(paymentStatusFilter && { paymentStatus: paymentStatusFilter }),
        sortBy: sortBy,
        sortOrder: sortOrder
      });

      const result = await api.get(`${API_ENDPOINTS.ADMIN_PAYMENT.STUDENTS}?${params}`);
      if (result.success) {
        setStudents(result.data.students);
        setFilteredStudents(result.data.students);
        setTotalPages(result.data.pagination.totalPages);
        setAvailableDepartments(result.data.filters.departments);
      } else {
        setError(result.message || 'Failed to load students data');
      }
    } catch (error) {
      console.error('Error fetching students data:', error);
      setError('Failed to load students data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch dashboard statistics
  const fetchDashboardStats = async () => {
    try {
      const result = await api.get(API_ENDPOINTS.ADMIN_PAYMENT.DASHBOARD_STATS);
      if (result.success) {
        setDashboardStats(result.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  // Handle cash payment processing
  const handleCashPayment = async () => {
    if (!selectedStudentId || !paymentAmount || parseFloat(paymentAmount) <= 0) {
      setError('Please enter a valid payment amount');
      return;
    }

    try {
      setProcessingPayment(true);
      setError('');
      
      const result = await api.post(API_ENDPOINTS.ADMIN_PAYMENT.CASH_PAYMENT, {
        studentId: selectedStudentId,
        amount: parseFloat(paymentAmount),
        paymentType: paymentType,
        description: paymentDescription
      });
      
      if (result.success) {
        setSuccess('Cash payment processed successfully!');
        
        // Download receipt automatically
        await downloadReceipt(result.data.receipt);
        
        // Reset form and refresh data
        setPaymentAmount('');
        setPaymentDescription('');
        setSelectedStudentId(null);
        setShowPaymentOptions(false);
        fetchStudentsData();
        fetchDashboardStats();
        
        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(result.message || 'Failed to process payment');
      }
    } catch (error) {
      console.error('Payment processing error:', error);
      setError('Payment processing failed. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  // Download receipt function
  const downloadReceipt = async (receiptData) => {
    try {
      const response = await fetch(API_ENDPOINTS.ADMIN_PAYMENT.RECEIPT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify(receiptData)
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `admin-receipt-${receiptData.receiptNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        console.error('Failed to download receipt');
      }
    } catch (error) {
      console.error('Receipt download error:', error);
    }
  };

  // Fetch student payment history
  const fetchStudentHistory = async (studentId) => {
    try {
      const result = await api.get(API_ENDPOINTS.ADMIN_PAYMENT.STUDENT_HISTORY(studentId));
      if (result.success) {
        setSelectedStudentHistory(result.data);
        setShowPaymentHistory(true);
      } else {
        setError('Failed to load payment history');
      }
    } catch (error) {
      console.error('Error fetching student history:', error);
      setError('Failed to load payment history');
    }
  };

  // Handle search
  const handleSearch = (term) => {
    setSearchTerm(term);
    setCurrentPage(1); // Reset to first page when searching
  };

  // Handle sorting
  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
    setCurrentPage(1);
  };

  // Use effects
  useEffect(() => {
    fetchStudentsData();
    fetchDashboardStats();
  }, [currentPage, searchTerm, departmentFilter, paymentStatusFilter, sortBy, sortOrder]);

  // Clear messages after timeout
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const selectedStudent = students.find(s => s.id === selectedStudentId);

  if (loading && !students.length) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-500">Loading student payment data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6">
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 space-y-3 sm:space-y-0">
          <div>
            <h2 className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-800 mb-1 sm:mb-2">
              Fee Management Dashboard
            </h2>
            <p className="text-sm sm:text-base text-gray-600">
              Monitor student payments and process fee collections
            </p>
          </div>
          <div className="text-xs sm:text-sm text-gray-500">
            Last updated: {new Date().toLocaleString()}
          </div>
        </div>

        {/* Stats Cards */}
        {dashboardStats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="bg-white p-3 sm:p-4 rounded-lg shadow border border-gray-200">
              <div className="flex items-center">
                <div className="p-1.5 sm:p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <svg className="w-4 h-4 sm:w-6 sm:h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div className="ml-2 sm:ml-4 min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Total Students</p>
                  <p className="text-lg sm:text-2xl font-bold text-gray-900">{dashboardStats.overview.totalStudents}</p>
                </div>
              </div>
            </div>
          
            <div className="bg-white p-3 sm:p-4 rounded-lg shadow border border-gray-200">
              <div className="flex items-center">
                <div className="p-1.5 sm:p-2 bg-green-100 rounded-lg flex-shrink-0">
                  <svg className="w-4 h-4 sm:w-6 sm:h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M12 8c1.657 0 3-1.343 3-3s-1.343-3-3-3S9 3.343 9 5s1.343 3 3 3zm-7 6c0-1.657 1.343-3 3-3h8c1.657 0 3 1.343 3 3v2H5v-2z" />
                  </svg>
                </div>
                <div className="ml-2 sm:ml-4 min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Collected</p>
                  <p className="text-lg sm:text-2xl font-bold text-gray-900">₹{dashboardStats.overview.totalPaidAmount.toLocaleString()}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-3 sm:p-4 rounded-lg shadow border border-gray-200">
              <div className="flex items-center">
                <div className="p-1.5 sm:p-2 bg-yellow-100 rounded-lg flex-shrink-0">
                  <svg className="w-4 h-4 sm:w-6 sm:h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-2 sm:ml-4 min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Pending</p>
                  <p className="text-lg sm:text-2xl font-bold text-gray-900">₹{dashboardStats.overview.totalPendingAmount.toLocaleString()}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-3 sm:p-4 rounded-lg shadow border border-gray-200">
              <div className="flex items-center">
                <div className="p-1.5 sm:p-2 bg-purple-100 rounded-lg flex-shrink-0">
                  <svg className="w-4 h-4 sm:w-6 sm:h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="ml-2 sm:ml-4 min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Collection Rate</p>
                  <p className="text-lg sm:text-2xl font-bold text-gray-900">{dashboardStats.overview.collectionRate}%</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          {success}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex" aria-label="Tabs">
            <button
              className="py-2 px-6 border-b-2 border-blue-500 text-blue-600 font-medium text-sm"
            >
              Student Fee Management
            </button>
          </nav>
        </div>
        
        <div className="p-6">
          {/* Search and Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-6">
              {/* Search Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Search Students</label>
                <input
                  type="text"
                  placeholder="Search by name, ID, or email..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              {/* Department Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Departments</option>
                  {availableDepartments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              
              {/* Payment Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Status</label>
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Status</option>
                  <option value="paid">Fully Paid</option>
                  <option value="partial">Partially Paid</option>
                  <option value="pending">Not Paid</option>
                </select>
              </div>
              
              {/* Sort Options */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [field, order] = e.target.value.split('-');
                    setSortBy(field);
                    setSortOrder(order);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="firstName-ASC">Name (A-Z)</option>
                  <option value="firstName-DESC">Name (Z-A)</option>
                  <option value="department-ASC">Department (A-Z)</option>
                  <option value="pendingAmount-DESC">Pending Amount (High-Low)</option>
                  <option value="paidAmount-DESC">Paid Amount (High-Low)</option>
                </select>
              </div>
            </div>

          {/* Students Management */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading students...</p>
            </div>
          ) : students.length > 0 ? (
            <>
              {/* Mobile Card View (visible on small screens) */}
              <div className="sm:hidden space-y-3">
                {students.map(student => (
                  <div key={student.id} className="bg-white border border-gray-200 rounded-lg p-3 space-y-3">
                    {/* Student Info */}
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium text-gray-900 text-sm">
                          {student.firstName} {student.lastName}
                        </div>
                        <div className="text-xs text-gray-500">
                          ID: {student.studentId}
                        </div>
                        <div className="text-xs text-gray-500">
                          {student.department}
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        student.paymentStatus === 'Fully Paid' ? 'bg-green-100 text-green-800' :
                        student.paymentStatus === 'Partial' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {student.paymentStatus}
                      </span>
                    </div>
                    
                    {/* Financial Info */}
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-gray-500">Total:</span>
                        <div className="font-medium">₹{parseFloat(student.totalFees || 0).toLocaleString()}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">Paid:</span>
                        <div className="font-medium text-green-600">₹{parseFloat(student.paidAmount || 0).toLocaleString()}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">Pending:</span>
                        <div className="font-medium text-red-600">₹{parseFloat(student.pendingAmount || 0).toLocaleString()}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">Progress:</span>
                        <div className="font-medium">{parseFloat(student.paymentProgress || 0).toFixed(1)}%</div>
                      </div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, parseFloat(student.paymentProgress || 0))}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => setSelectedStudentId(student.id)}
                        className="flex-1 px-3 py-2 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                      >
                        Manage Payment
                      </button>
                      <button 
                        onClick={() => fetchStudentHistory(student.id)}
                        className="flex-1 px-3 py-2 text-xs bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                      >
                        View History
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Desktop Table View (hidden on small screens) */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr className="text-gray-600 text-xs sm:text-sm">
                <th 
                  className="px-3 sm:px-6 py-3 sm:py-4 text-left font-medium cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('firstName')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Student</span>
                    {sortBy === 'firstName' && (
                      <span className="text-blue-500">
                        {sortOrder === 'ASC' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-6 py-3 sm:py-4 text-left font-medium cursor-pointer hover:bg-gray-100 hidden lg:table-cell"
                  onClick={() => handleSort('department')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Department</span>
                    {sortBy === 'department' && (
                      <span className="text-blue-500">
                        {sortOrder === 'ASC' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left font-medium hidden md:table-cell">Total Fees</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left font-medium">Paid</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left font-medium">Pending</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left font-medium hidden lg:table-cell">Progress</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left font-medium hidden md:table-cell">Status</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {students.map(student => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-3 sm:px-6 py-3 sm:py-4">
                    <div className="flex flex-col">
                      <div className="font-medium text-gray-900 text-sm">
                        {student.firstName} {student.lastName}
                      </div>
                      <div className="text-xs sm:text-sm text-gray-500">
                        ID: {student.studentId}
                      </div>
                      <div className="text-xs text-gray-500 lg:hidden">
                        {student.department}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4 text-sm text-gray-900 hidden lg:table-cell">
                    {student.department}
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-gray-900 hidden md:table-cell">
                    ₹{parseFloat(student.totalFees || 0).toLocaleString()}
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-green-600">
                    ₹{parseFloat(student.paidAmount || 0).toLocaleString()}
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-red-600">
                    ₹{parseFloat(student.pendingAmount || 0).toLocaleString()}
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4 hidden lg:table-cell">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, parseFloat(student.paymentProgress || 0))}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-600 whitespace-nowrap">
                        {parseFloat(student.paymentProgress || 0).toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4 hidden md:table-cell">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full whitespace-nowrap ${
                      student.paymentStatus === 'Fully Paid' ? 'bg-green-100 text-green-800' :
                      student.paymentStatus === 'Partial' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {student.paymentStatus}
                    </span>
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4">
                    <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <button 
                        onClick={() => setSelectedStudentId(student.id)}
                        className="px-2 sm:px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors whitespace-nowrap"
                      >
                        Manage
                      </button>
                      <button 
                        onClick={() => fetchStudentHistory(student.id)}
                        className="px-2 sm:px-3 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors whitespace-nowrap"
                      >
                        History
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
                </table>
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-3 sm:px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm text-gray-700 order-2 sm:order-1">
                    Showing page {currentPage} of {totalPages}
                  </div>
                  <div className="flex space-x-2 order-1 sm:order-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="px-2 sm:px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="px-2 sm:px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 text-gray-300">
                <svg fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Students Found</h3>
              <p className="text-gray-600 mb-4">No students match your current search criteria.</p>
            </div>
          )}
        </div>
      </div>

      {/* Payment Management Modal */}
      {selectedStudentId && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
            <div className="p-3 sm:p-6 border-b border-gray-200">
              <div className="flex justify-between items-start">
                <h3 className="text-base sm:text-xl font-semibold pr-4">
                  Payment Management - {selectedStudent.firstName} {selectedStudent.lastName}
                </h3>
                <button 
                  onClick={() => setSelectedStudentId(null)}
                  className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-xs sm:text-sm">
                <div>
                  <span className="text-gray-500">Student ID:</span>
                  <div className="font-medium">{selectedStudent.studentId}</div>
                </div>
                <div>
                  <span className="text-gray-500">Department:</span>
                  <div className="font-medium">{selectedStudent.department}</div>
                </div>
                <div>
                  <span className="text-gray-500">Scholarship:</span>
                  <div className="font-medium">{selectedStudent.scholarship}%</div>
                </div>
              </div>
            </div>
            
            <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
              {/* Fee Summary */}
              <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                <h4 className="font-semibold mb-3 text-sm sm:text-base">Fee Summary</h4>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-gray-600">Total Fees:</span>
                    <div className="font-semibold">₹{parseFloat(selectedStudent.totalFees || 0).toLocaleString()}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Payable Fees:</span>
                    <div className="font-semibold">₹{parseFloat(selectedStudent.payableFees || 0).toLocaleString()}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Paid Amount:</span>
                    <div className="font-semibold text-green-600">₹{parseFloat(selectedStudent.paidAmount || 0).toLocaleString()}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Pending Amount:</span>
                    <div className="font-semibold text-red-600">₹{parseFloat(selectedStudent.pendingAmount || 0).toLocaleString()}</div>
                  </div>
                </div>
              </div>

              {/* Cash Payment Form */}
              <div className="border border-gray-200 rounded-lg p-3 sm:p-4">
                <h4 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base">Process Cash Payment</h4>
                <div className="space-y-3 sm:space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                        Payment Amount *
                      </label>
                      <input 
                        type="number"
                        placeholder="Enter amount"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        max={selectedStudent.pendingAmount}
                        min="1"
                        step="0.01"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={processingPayment}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Maximum: ₹{parseFloat(selectedStudent.pendingAmount || 0).toLocaleString()}
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                        Payment Type
                      </label>
                      <select
                        value={paymentType}
                        onChange={(e) => setPaymentType(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={processingPayment}
                      >
                        <option value="Tuition Fee">Tuition Fee</option>
                        <option value="Hostel Fee">Hostel Fee</option>
                        <option value="Exam Fee">Exam Fee</option>
                        <option value="Library Fee">Library Fee</option>
                        <option value="Lab Fee">Lab Fee</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                      Description (Optional)
                    </label>
                    <textarea
                      placeholder="Payment description or notes..."
                      value={paymentDescription}
                      onChange={(e) => setPaymentDescription(e.target.value)}
                      rows="3"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={processingPayment}
                    />
                  </div>
                  
                  <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3">
                    <button 
                      onClick={() => setSelectedStudentId(null)}
                      className="px-3 sm:px-4 py-2 text-sm text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors order-2 sm:order-1"
                      disabled={processingPayment}
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleCashPayment}
                      disabled={processingPayment || !paymentAmount || parseFloat(paymentAmount) <= 0}
                      className="px-3 sm:px-4 py-2 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center order-1 sm:order-2"
                    >
                      {processingPayment ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Processing...
                        </>
                      ) : (
                        <span className="whitespace-nowrap">Process Cash Payment</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment History Modal */}
      {showPaymentHistory && selectedStudentHistory && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
            <div className="p-3 sm:p-6 border-b border-gray-200">
              <div className="flex justify-between items-start">
                <h3 className="text-base sm:text-xl font-semibold pr-4">
                  Payment History - {selectedStudentHistory.student.name}
                </h3>
                <button 
                  onClick={() => setShowPaymentHistory(false)}
                  className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="p-3 sm:p-6">
              {/* Payment Statistics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
                <div className="bg-blue-50 p-3 sm:p-4 rounded-lg text-center">
                  <div className="text-xl sm:text-2xl font-bold text-blue-600">{selectedStudentHistory.statistics.totalPayments}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Total Payments</div>
                </div>
                <div className="bg-green-50 p-3 sm:p-4 rounded-lg text-center">
                  <div className="text-xl sm:text-2xl font-bold text-green-600">₹{selectedStudentHistory.statistics.totalPaidFromRecords.toLocaleString()}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Total Amount</div>
                </div>
                <div className="bg-purple-50 p-3 sm:p-4 rounded-lg text-center">
                  <div className="text-xl sm:text-2xl font-bold text-purple-600">₹{selectedStudentHistory.statistics.averagePayment.toFixed(0)}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Average Payment</div>
                </div>
              </div>

              {/* Payment History Table */}
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr className="text-gray-600 text-xs sm:text-sm">
                      <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-medium">Receipt No.</th>
                      <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-medium">Date</th>
                      <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-medium">Amount</th>
                      <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-medium hidden sm:table-cell">Method</th>
                      <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-medium hidden md:table-cell">Type</th>
                      <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-medium">Status</th>
                      <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-medium hidden lg:table-cell">Collected By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {selectedStudentHistory.payments.map(payment => (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="px-2 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium">{payment.receiptNumber}</td>
                        <td className="px-2 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">{new Date(payment.paymentDate).toLocaleDateString()}</td>
                        <td className="px-2 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium">₹{parseFloat(payment.amount).toLocaleString()}</td>
                        <td className="px-2 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hidden sm:table-cell">{payment.paymentMethod}</td>
                        <td className="px-2 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hidden md:table-cell">{payment.paymentType}</td>
                        <td className="px-2 sm:px-4 py-2 sm:py-3">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full whitespace-nowrap ${
                            payment.paymentStatus === 'Completed' ? 'bg-green-100 text-green-800' :
                            payment.paymentStatus === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {payment.paymentStatus}
                          </span>
                        </td>
                        <td className="px-2 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hidden lg:table-cell">
                          {payment.collector ? 
                            `${payment.collector.firstName} ${payment.collector.lastName}` : 
                            'System'
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {selectedStudentHistory.payments.length === 0 && (
                <div className="text-center py-6 sm:py-8 text-sm text-gray-500">
                  No payment history found for this student.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountantDashboard;