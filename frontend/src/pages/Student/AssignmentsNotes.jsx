import React, { useEffect, useState } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const AssignmentsNotes = ({ user }) => {
  const [tab, setTab] = useState('assignments'); // 'assignments' | 'notes'
  const [data, setData] = useState({ assignments: [], notes: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(API_ENDPOINTS.ASSIGNMENTS_NOTES.STUDENT);
      if (res.success) {
        setData(res.data || { assignments: [], notes: [] });
      }
    } catch (e) {
      console.error('Failed to load assignments & notes:', e);
      setError('Failed to load assignments & notes');
    } finally {
      setLoading(false);
    }
  };

  const onDownload = async (item) => {
    try {
      const filename = item.originalName || item.title || 'document';
      const url = item.fileUrl;
      if (!url) throw new Error('Invalid file URL');
      await api.downloadFile(url, filename);
    } catch (e) {
      console.error('Download error:', e);
      setError('Failed to download file');
      setTimeout(() => setError(''), 3000);
    }
  };

  const list = tab === 'assignments' ? data.assignments : data.notes;

  const TabButton = ({ value, label, count }) => (
    <button
      onClick={() => setTab(value)}
      className={`px-4 py-2 rounded-md text-sm font-medium border ${
        tab === value ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
      }`}
    >
      {label} {typeof count === 'number' ? `(${count})` : ''}
    </button>
  );

  const formatDate = (d) => {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-3">Assignments & Notes</h2>
        {user?.department && user?.year && (
          <div className="text-sm text-gray-600">
            <span className="font-medium">{user.department}</span> - Year {user.year}
          </div>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded flex items-center justify-between">
          <span>{error}</span>
          <button onClick={fetchData} className="underline hover:no-underline text-sm">Retry</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <TabButton value="assignments" label="Assignments" count={data.assignments?.length || 0} />
        <TabButton value="notes" label="Notes" count={data.notes?.length || 0} />
      </div>

      {loading ? (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="text-gray-500">
            <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h.01M16 16h.01" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No {tab === 'assignments' ? 'Assignments' : 'Notes'} Available</h3>
            <p className="text-gray-600">Items will appear here once published.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {list.map((item) => (
            <div key={item.id} className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
              <h3 className="text-base lg:text-lg font-medium text-gray-800 mb-2 line-clamp-2">
                {item.title || item.originalName}
              </h3>
              <div className="space-y-1 mb-4 text-xs lg:text-sm text-gray-600">
                <p><span className="font-medium">Type:</span> {item.category === 'assignment' ? 'Assignment' : 'Study Material'}</p>
                <p><span className="font-medium">Uploaded:</span> {formatDate(item.uploadedAt)}</p>
                {item.uploadedBy && (
                  <p><span className="font-medium">By:</span> {item.uploadedBy.firstName} {item.uploadedBy.lastName}</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onDownload(item)}
                  className="flex-1 py-2 px-3 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm"
                >
                  Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AssignmentsNotes;
