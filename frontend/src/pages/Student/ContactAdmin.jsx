import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const ContactAdmin = () => {
  const [formData, setFormData] = useState({
    type: 'general',
    title: '',
    message: '',
    priority: 'medium'
  });
  const [sentQueries, setSentQueries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('new');
  
  // Fetch user's sent notifications on component mount
  useEffect(() => {
    fetchSentQueries();
  }, []);

  const fetchSentQueries = async () => {
    try {
      setLoading(true);
      const result = await api.get(`${API_ENDPOINTS.NOTIFICATIONS.SENT}?type=query&limit=20`);
      if (result.success) {
        setSentQueries(result.data);
      }
    } catch (error) {
      console.error('Error fetching queries:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.message.trim()) {
      setError('Please fill in all required fields');
      return;
    }
    
    // Debug: Check if user is authenticated
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    console.log('Auth token exists:', !!token);
    console.log('User data exists:', !!user);
    
    if (!token) {
      setError('You must be logged in to submit queries. Please log in and try again.');
      return;
    }
    
    try {
      setSubmitting(true);
      setError('');
      
      const queryData = {
        type: 'query',
        priority: formData.priority,
        title: formData.title,
        message: formData.message,
        targetRole: 'admin'
      };
      
      const result = await api.post(API_ENDPOINTS.NOTIFICATIONS.BASE, queryData);
      
      if (result.success) {
        setSuccess('Your query has been submitted successfully!');
        setFormData({
          type: 'general',
          title: '',
          message: '',
          priority: 'medium'
        });
        fetchSentQueries(); // Refresh the queries list
        setTimeout(() => setSuccess(''), 5000);
      } else {
        setError(result.message || 'Failed to submit query');
      }
    } catch (error) {
      console.error('Error submitting query:', error);
      // More detailed error handling
      let errorMessage = 'Failed to submit query. Please try again.';
      
      if (error.message.includes('401') || error.message.includes('unauthorized')) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (error.message.includes('403')) {
        errorMessage = 'Access denied. You may not have permission to submit queries.';
      } else if (error.message.includes('500')) {
        errorMessage = 'Server error. Please try again later.';
      } else if (error.message.includes('NetworkError') || error.message.includes('fetch')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };
  
  const handleInputChange = (field, value) => {
    setFormData(prev => {
      const newData = {
        ...prev,
        [field]: value
      };
      
      // Auto-fill title and message for bonafide requests
      if (field === 'type' && value === 'bonafide') {
        newData.title = 'Bonafide Certificate Request';
        newData.message = 'Dear Admin,\n\nI request you to kindly issue me a bonafide certificate for general purposes. I am a student of this institution and require this certificate for official use.\n\nThank you for your consideration.\n\nRegards';
      }
      
      return newData;
    });
  };
  
  // Function to handle certificate download
  const handleDownloadCertificate = async (actionUrl) => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        setError('Please log in to download the certificate.');
        return;
      }

      console.log('Downloading from URL:', actionUrl);
      
      // Build the full URL if it's a relative path
      const baseUrl = 'http://localhost:5000';
      const fullUrl = actionUrl.startsWith('http') ? actionUrl : `${baseUrl}${actionUrl}`;
      
      console.log('Full URL:', fullUrl);
      
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        },
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      if (response.ok) {
        const contentType = response.headers.get('content-type');
        console.log('Content type:', contentType);
        
        if (contentType && contentType.includes('application/pdf')) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Bonafide_Certificate.pdf`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
          
          setSuccess('Certificate downloaded successfully!');
          setTimeout(() => setSuccess(''), 3000);
        } else {
          // If not PDF, log the response text for debugging
          const text = await response.text();
          console.log('Response text:', text);
          throw new Error('Response is not a PDF');
        }
      } else {
        const errorText = await response.text();
        console.error('Download failed:', errorText);
        throw new Error(`Failed to download certificate: ${response.status}`);
      }
    } catch (error) {
      console.error('Error downloading certificate:', error);
      setError(`Failed to download certificate: ${error.message}`);
      setTimeout(() => setError(''), 5000);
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
  
  const getStatusBadge = (isRead) => {
    return isRead 
      ? 'px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700'
      : 'px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800';
  };

  return (
    <div className="p-6 lg:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-800 mb-2">Contact Admin</h1>
        <p className="text-gray-600">Submit queries or view your previous submissions</p>
      </div>
      
      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('new')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'new'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              New Query
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'history'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Query History ({sentQueries.length})
            </button>
          </nav>
        </div>
      </div>
      
      {/* Success Message */}
      {success && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}
      
      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      
      {activeTab === 'new' && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-sm border">
          {/* Query Type */}
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="type">
              Query Type
            </label>
            <select
              id="type"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.type}
              onChange={(e) => handleInputChange('type', e.target.value)}
            >
              <option value="general">General Inquiry</option>
              <option value="academic">Academic Issue</option>
              <option value="technical">Technical Support</option>
              <option value="financial">Financial/Fees</option>
              <option value="bonafide">Bonafide Certificate Request</option>
              <option value="complaint">Complaint</option>
            </select>
          </div>
          
          {/* Bonafide Certificate Info */}
          {formData.type === 'bonafide' && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-center mb-2">
                <div className="text-blue-500 mr-2">ℹ️</div>
                <h3 className="text-blue-800 font-semibold">Bonafide Certificate Request</h3>
              </div>
              <p className="text-blue-700 text-sm mb-3">
                Your bonafide certificate will be automatically generated after submitting this request.
                You can download it from your query history once it's ready.
              </p>
              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium text-gray-800 mb-1">Certificate will include:</h4>
                <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
                  <li>Your full name and student details</li>
                  <li>Course and department information</li>
                  <li>Academic year and class details</li>
                  <li>Official Alard University seal and signature</li>
                </ul>
              </div>
            </div>
          )}
          
          {/* Priority */}
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="priority">
              Priority
            </label>
            <select
              id="priority"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.priority}
              onChange={(e) => handleInputChange('priority', e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          
          {/* Title */}
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="title">
              Subject/Title *
            </label>
            <input
              type="text"
              id="title"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              placeholder="Brief description of your query..."
              required
            />
          </div>
          
          {/* Message */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="message">
              Message *
            </label>
            <textarea
              id="message"
              rows="5"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.message}
              onChange={(e) => handleInputChange('message', e.target.value)}
              placeholder="Please provide detailed information about your query..."
              required
            />
          </div>
          
          {/* Submit Button */}
          <div className="flex items-center justify-between">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2 px-6 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-200"
            >
              {submitting ? 'Submitting...' : 'Submit Query'}
            </button>
            <span className="text-sm text-gray-500">* Required fields</span>
          </div>
        </form>
      )}
      
      {activeTab === 'history' && (
        <div className="bg-white rounded-lg shadow-sm border">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading queries...</p>
            </div>
          ) : sentQueries.length === 0 ? (
            <div className="p-8 text-center text-gray-600">
              <p>No queries submitted yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {sentQueries.map((query) => (
                <div key={query.id || query._id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-medium text-gray-900 flex-1 mr-4">
                      {query.title}
                    </h3>
                    <div className="flex items-center space-x-2">
                      <span className={getPriorityBadge(query.priority || 'medium')}>
                        {query.priority || 'Medium'}
                      </span>
                      <span className={getStatusBadge(query.isRead)}>
                        {query.isRead ? 'Read' : 'Unread'}
                      </span>
                    </div>
                  </div>
                  <p className="text-gray-700 mb-3 line-clamp-2">{query.message}</p>
                  
                  {/* Certificate download section */}
                  {query.actionUrl && query.actionText && (
                    <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-md">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="text-green-500 mr-2">📜</div>
                          <span className="text-green-800 font-medium">Bonafide Certificate Ready</span>
                        </div>
                        <button
                          onClick={() => handleDownloadCertificate(query.actionUrl)}
                          className="bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-2 rounded transition-colors"
                        >
                          {query.actionText}
                        </button>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>Submitted: {formatDate(query.createdAt)}</span>
                    <div className="flex items-center space-x-4">
                      <span className="capitalize">{query.type || 'general'} query</span>
                      {query.isRead && query.readAt && (
                        <span className="text-green-600">Read: {formatDate(query.readAt)}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ContactAdmin;