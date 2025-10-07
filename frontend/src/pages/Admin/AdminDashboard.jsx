import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const AdminDashboard = () => {
  const [view, setView] = useState('main'); 
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [studentQueries, setStudentQueries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    fetchStudentQueries();
  }, []);

  const fetchStudentQueries = async () => {
    try {
      setLoading(true);
      setError('');
      const result = await api.get(`${API_ENDPOINTS.NOTIFICATIONS.ADMIN_QUERIES}?limit=50`);
      if (result.success) {
        // Transform notifications to match expected query format
        const transformedQueries = result.data.map(notification => ({
          id: notification.id,
          studentName: notification.sender ? 
            `${notification.sender.firstName} ${notification.sender.lastName}` : 
            'Unknown Student',
          queryType: notification.type || 'general',
          subject: notification.title,
          message: notification.message,
          status: notification.isRead ? 'Resolved' : 'Pending',
          priority: notification.priority || 'medium',
          createdAt: notification.createdAt,
          isRead: notification.isRead,
          rawNotification: notification
        }));
        setStudentQueries(transformedQueries);
      } else {
        setError('Failed to fetch student queries');
      }
    } catch (error) {
      console.error('Error fetching queries:', error);
      setError('Failed to load student queries');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveQuery = async (queryId) => {
    try {
      const query = studentQueries.find(q => q.id === queryId);
      if (!query) return;
      
      const result = await api.patch(`${API_ENDPOINTS.NOTIFICATIONS.BASE}/${queryId}`, {
        isRead: true
      });
      
      if (result.success) {
        // Update local state
        setStudentQueries(prevQueries => 
          prevQueries.map(q => 
            q.id === queryId ? { ...q, status: 'Resolved', isRead: true } : q
          )
        );
        setView('main');
        alert('Query marked as resolved!');
      } else {
        alert('Failed to resolve query');
      }
    } catch (error) {
      console.error('Error resolving query:', error);
      alert('Failed to resolve query');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800'
    };
    return `px-2 py-1 rounded-full text-xs font-semibold ${colors[priority] || colors.medium}`;
  };

  const filteredQueries = studentQueries.filter(query => {
    const statusMatch = filterStatus === 'all' || 
      (filterStatus === 'pending' && query.status === 'Pending') ||
      (filterStatus === 'resolved' && query.status === 'Resolved');
      
    const typeMatch = filterType === 'all' || query.queryType === filterType;
    
    return statusMatch && typeMatch;
  });

  const renderContent = () => {
    if (view === 'query-details') {
      return (
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <button onClick={() => setView('main')} className="mb-6 text-blue-600 hover:underline flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to Queries
          </button>
          
          <div className="flex items-start justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-900 flex-1 mr-4">{selectedQuery.subject}</h3>
            <div className="flex items-center space-x-2">
              <span className={getPriorityBadge(selectedQuery.priority)}>
                {selectedQuery.priority || 'Medium'}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                selectedQuery.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
              }`}>
                {selectedQuery.status}
              </span>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="space-y-4">
              <div className="border-b border-gray-200 pb-3">
                <p className="text-sm font-semibold text-gray-700 mb-1">Student</p>
                <p className="text-gray-900">{selectedQuery.studentName}</p>
              </div>
              <div className="border-b border-gray-200 pb-3">
                <p className="text-sm font-semibold text-gray-700 mb-1">Query Type</p>
                <p className="text-gray-900 capitalize">{selectedQuery.queryType}</p>
              </div>
              <div className="border-b border-gray-200 pb-3">
                <p className="text-sm font-semibold text-gray-700 mb-1">Submitted</p>
                <p className="text-gray-900">{formatDate(selectedQuery.createdAt)}</p>
              </div>
            </div>
            
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-3">Message</p>
              <div className="bg-gray-50 p-4 rounded-lg border">
                <p className="text-gray-900 whitespace-pre-wrap">{selectedQuery.message}</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <button 
              onClick={() => handleResolveQuery(selectedQuery.id)} 
              disabled={selectedQuery.status === 'Resolved'}
              className="px-6 py-2 rounded-md text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {selectedQuery.status === 'Resolved' ? 'Already Resolved' : 'Mark as Resolved'}
            </button>
            
            <div className="text-sm text-gray-500">
              Status: <span className="font-medium">{selectedQuery.status}</span>
            </div>
          </div>
        </div>
      );
    }
    
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Student Queries</h3>
            <p className="text-gray-600">Manage and respond to student queries</p>
          </div>
          <button
            onClick={fetchStudentQueries}
            className="mt-4 sm:mt-0 px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Refresh
          </button>
        </div>
        
        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-yellow-800">Pending Queries</h4>
            <p className="text-2xl font-bold text-yellow-600">
              {studentQueries.filter(q => q.status === 'Pending').length}
            </p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-green-800">Resolved Queries</h4>
            <p className="text-2xl font-bold text-green-600">
              {studentQueries.filter(q => q.status === 'Resolved').length}
            </p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-blue-800">Total Queries</h4>
            <p className="text-2xl font-bold text-blue-600">{studentQueries.length}</p>
          </div>
        </div>
        
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Type</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="general">General Inquiry</option>
              <option value="academic">Academic Issue</option>
              <option value="technical">Technical Support</option>
              <option value="financial">Financial/Fees</option>
              <option value="complaint">Complaint</option>
            </select>
          </div>
        </div>
        
        {/* Error Message */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}
        
        {/* Loading State */}
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading queries...</p>
          </div>
        ) : filteredQueries.length === 0 ? (
          <div className="p-8 text-center text-gray-600">
            <p>No queries found matching the current filters.</p>
          </div>
        ) : (
        <>
          {/* Mobile Card View */}
          <div className="block lg:hidden space-y-4">
            {filteredQueries.map(query => (
              <div key={query.id} className="bg-gray-50 rounded-lg p-4 border hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 truncate">{query.studentName}</h4>
                    <p className="text-sm text-gray-600 capitalize">{query.queryType}</p>
                    <p className="text-sm text-gray-800 truncate mt-1">{query.subject}</p>
                  </div>
                  <div className="flex flex-col items-end space-y-1">
                    <span className={getPriorityBadge(query.priority)}>
                      {query.priority || 'Medium'}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      query.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                    }`}>
                      {query.status}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  {formatDate(query.createdAt)}
                </p>
                <button 
                  onClick={() => { setSelectedQuery(query); setView('query-details'); }} 
                  className="w-full py-2 px-3 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
          
          {/* Desktop Table View */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gray-100 border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Student</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Type</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Subject</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Priority</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQueries.map(query => (
                  <tr key={query.id} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-gray-900">{query.studentName}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="capitalize text-gray-700">{query.queryType}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="max-w-xs truncate text-gray-900">{query.subject}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={getPriorityBadge(query.priority)}>
                        {query.priority || 'Medium'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-gray-600">{formatDate(query.createdAt)}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        query.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {query.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button 
                        onClick={() => { setSelectedQuery(query); setView('query-details'); }} 
                        className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
        )}
      </div>
    );
  };
  
  return (
    <div className="p-6 lg:p-8 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <h2 className="text-2xl lg:text-3xl font-bold text-gray-800 mb-2">Admin Department</h2>
        <p className="text-gray-600">Manage student queries and administrative tasks</p>
      </div>
      {renderContent()}
    </div>
  );
};

export default AdminDashboard;