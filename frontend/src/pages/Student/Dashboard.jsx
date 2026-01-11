import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';
import MetricCard from '../../components/common/MetricCard.jsx';
import Alert from '../../components/common/Alert.jsx';
import { User, Building, CreditCard, DollarSign, CheckCircle, Award } from 'lucide-react';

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
        color: 'purple',
        icon: User
      },
      { 
        title: 'Department', 
        value: user?.department || 'Not Assigned', 
        color: 'green',
        icon: Building
      },
      { 
        title: 'Pending Fees', 
        value: pendingFees > 0 ? `₹${pendingFees.toLocaleString()}` : '₹0', 
        color: pendingFees > 0 ? 'red' : 'green',
        icon: CreditCard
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
        color: 'blue',
        icon: DollarSign
      });
    }
    
    if (paidAmount > 0) {
      data.push({
        title: 'Amount Paid', 
        value: `₹${paidAmount.toLocaleString()}`, 
        color: 'green',
        icon: CheckCircle
      });
    }
    
    if (scholarshipPercent > 0) {
      const scholarshipAmount = totalFees > 0 ? (totalFees * parseFloat(scholarshipPercent)) / 100 : 0;
      data.push({
        title: 'Scholarship', 
        value: `${scholarshipPercent}% (₹${scholarshipAmount.toLocaleString()})`, 
        color: 'green',
        icon: Award
      });
    }
    
    return data;
  };
  
  const studentSummaryData = getStudentSummaryData();
  
  if (loading) {
    return (
      <div className="p-4 lg:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
              <div className="h-8 bg-gray-200 rounded w-32"></div>
            </div>
          ))}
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
          <MetricCard
            key={index}
            title={item.title}
            value={item.value}
            icon={item.icon}
            color={item.color}
            className="anim-slide-up card-hover"
            style={{ animationDelay: `${index*80}ms` }}
          />
        ))}
      </div>
      
      {/* Fee Status Alert */}
      {feeData && feeData.pendingAmount > 0 && (
        <div className="mt-6">
          <Alert
            type="warning"
            title="Pending Fee Payment"
            message={`You have ₹${feeData.pendingAmount.toLocaleString()} in pending fees. Please make payment to avoid late fees.`}
          />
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
};

export default StudentDashboard;
