import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

// Dashboard Content Component
const StudentDashboard = ({ profilePic, profileName, user }) => {
  const [feeData, setFeeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchFeeData();
  }, []);

  const fetchFeeData = async () => {
    try {
      setLoading(true);
      const result = await api.get(API_ENDPOINTS.PAYMENT.HISTORY);
      if (result.success) {
        setFeeData(result.data.fees);
      }
    } catch (error) {
      console.error('Error fetching fee data:', error);
      setError('Failed to load fee information');
    } finally {
      setLoading(false);
    }
  };

  // Generate dynamic student data based on user information and fee data
  const getStudentSummaryData = () => {
    // Use fee data from API if available, otherwise fallback to user data
    const pendingFees = feeData ? feeData.pendingAmount : 
      (user?.payableFees ? parseFloat(user.payableFees) - (parseFloat(user.paidAmount) || 0) : 0);
    
    const data = [
      { 
        title: 'Student ID', 
        value: user?.studentId || user?.rollNumber || 'Not Assigned', 
        color: 'text-purple-500', 
        icon: '🆔' 
      },
      { 
        title: 'Department', 
        value: user?.department || 'Not Assigned', 
        color: 'text-green-500', 
        icon: '🏫' 
      },
      { 
        title: 'Pending Fees', 
        value: pendingFees > 0 ? `₹${pendingFees.toLocaleString()}` : '₹0', 
        color: pendingFees > 0 ? 'text-red-500' : 'text-green-500', 
        icon: '💳' 
      },
    ];
    
    // Add fee-related data if available
    const totalFees = feeData ? feeData.totalFees : (user?.totalFees ? parseFloat(user.totalFees) : 0);
    const paidAmount = feeData ? feeData.paidAmount : (user?.paidAmount ? parseFloat(user.paidAmount) : 0);
    const scholarshipPercent = feeData ? feeData.scholarship : (user?.scholarship || 0);
    
    if (totalFees > 0) {
      data.push({
        title: 'Total Fees', 
        value: `₹${totalFees.toLocaleString()}`, 
        color: 'text-blue-500', 
        icon: '💰'
      });
    }
    
    if (paidAmount > 0) {
      data.push({
        title: 'Amount Paid', 
        value: `₹${paidAmount.toLocaleString()}`, 
        color: 'text-green-600', 
        icon: '💳'
      });
    }
    
    if (scholarshipPercent > 0) {
      const scholarshipAmount = totalFees > 0 ? (totalFees * parseFloat(scholarshipPercent)) / 100 : 0;
      data.push({
        title: 'Scholarship', 
        value: `${scholarshipPercent}% (₹${scholarshipAmount.toLocaleString()})`, 
        color: 'text-green-600', 
        icon: '🎓'
      });
    }
    
    return data;
  };
  
  const studentSummaryData = getStudentSummaryData();
  
  if (loading) {
    return (
      <div className="p-4 lg:p-6">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 anim-fade-in">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 space-y-4 sm:space-y-0">
        <div className="flex items-center space-x-3 lg:space-x-4">
          <img src={profilePic} alt="Profile" className="w-12 h-12 lg:w-16 lg:h-16 rounded-full" />
          <div>
            <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">Welcome back, {profileName}!</h2>
            <p className="text-sm lg:text-base text-gray-500">
              {user?.department && user?.year ? `${user.department} - Year ${user.year}` : 'Student Portal'}
            </p>
            {user?.rollNumber && (
              <p className="text-xs text-gray-400">Roll No: {user.rollNumber}</p>
            )}
          </div>
        </div>
        {error && (
          <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded">
            {error}
            <button onClick={fetchFeeData} className="ml-2 underline hover:no-underline">
              Retry
            </button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {studentSummaryData.map((item, index) => (
          <div key={index} className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200 text-center anim-slide-up card-hover" style={{ animationDelay: `${index*80}ms` }}>
            <h3 className="text-base lg:text-lg font-medium text-gray-700">{item.title}</h3>
            <p className={`text-2xl lg:text-4xl font-bold mt-2 ${item.color}`}>{item.value}</p>
            {item.icon && <div className="text-2xl mt-1">{item.icon}</div>}
          </div>
        ))}
      </div>
      
      {/* Fee Status Alert */}
      {feeData && feeData.pendingAmount > 0 && (
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="text-yellow-400 text-xl mr-3">⚠️</div>
            <div>
              <h4 className="text-yellow-800 font-medium">Pending Fee Payment</h4>
              <p className="text-yellow-700 text-sm">
                You have ₹{feeData.pendingAmount.toLocaleString()} in pending fees. 
                Please make payment to avoid late fees.
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Refresh Data Button */}
      <div className="mt-6 text-center">
        <button
          onClick={fetchFeeData}
          disabled={loading}
          className="px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-md hover:bg-gray-700 transition-colors disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>
    </div>
  );
}; // ✅ properly closes the component

export default StudentDashboard;
