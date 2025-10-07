import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const StudyMaterial = ({ user }) => {
  const [materials, setMaterials] = useState({ studyMaterial: [], assignmentMaterial: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Map year numbers to year names for API compatibility
  const getYearName = (year) => {
    const yearMapping = {
      1: 'First Year',
      2: 'Second Year', 
      3: 'Third Year',
      4: 'Fourth Year'
    };
    return yearMapping[year] || 'First Year';
  };

  useEffect(() => {
    if (user?.year) {
      fetchMaterials();
    }
  }, [user?.year]);

  const fetchMaterials = async () => {
    if (!user?.year) return;
    
    try {
      setLoading(true);
      setError('');
      const yearName = getYearName(user.year);
      const result = await api.get(API_ENDPOINTS.STUDY_MATERIALS.BY_YEAR(yearName));
      if (result.success) {
        setMaterials(result.data);
      }
    } catch (error) {
      console.error('Error fetching materials:', error);
      setError('Failed to load study materials');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (materialId) => {
    try {
      const yearName = getYearName(user.year);
      const downloadUrl = API_ENDPOINTS.STUDY_MATERIALS.DOWNLOAD(yearName, materialId);
      await api.downloadFile(downloadUrl, `material-${materialId}.pdf`);
    } catch (error) {
      console.error('Error downloading file:', error);
      setError('Failed to download file');
      setTimeout(() => setError(''), 3000);
    }
  };

  // Combine both study materials and assignments for display
  const currentStudyMaterial = [...materials.studyMaterial, ...materials.assignmentMaterial];

  const getFileIcon = (material) => {
    // Determine file type from filename or type
    let fileType = 'document';
    if (material.fileName) {
      const ext = material.fileName.toLowerCase().split('.').pop();
      if (ext === 'pdf') fileType = 'pdf';
      else if (['zip', 'rar'].includes(ext)) fileType = 'zip';
      else if (['doc', 'docx'].includes(ext)) fileType = 'doc';
      else if (['ppt', 'pptx'].includes(ext)) fileType = 'ppt';
    } else if (material.type) {
      fileType = material.type.toLowerCase();
    }

    switch (fileType) {
      case 'pdf':
        return (
          <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
          </svg>
        );
      case 'zip':
      case 'rar':
        return (
          <svg className="w-8 h-8 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
          </svg>
        );
      default:
        return (
          <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
          </svg>
        );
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
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-2">Study Material</h2>
        {user?.department && user?.year && (
          <div className="text-sm text-gray-600">
            <span className="font-medium">{user.department}</span> - Year {user.year}
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
          <button 
            onClick={fetchMaterials}
            className="ml-2 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading study materials...</p>
        </div>
      ) : currentStudyMaterial.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center">
          <div className="text-gray-500">
            <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.835 5.577 9.53 5.309 8.243 5.175c-.99-.107-1.992-.175-3.004-.175a2.25 2.25 0 00-2.25 2.25c0 1.01.07 2.012.175 3.004.134 1.287.402 2.582 1.17 3.65L12 20.25l6.825-10.925a6.671 6.671 0 001.17-3.65 2.25 2.25 0 00-2.25-2.25c-1.01 0-2.012.07-3.004.175a9.66 9.66 0 00-1.287.402z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Study Material Available</h3>
            <p className="text-gray-600">
              {user?.department && user?.year 
                ? `No study materials found for ${user.department} - Year ${user.year}`
                : 'Complete your profile to see your study materials'
              }
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {currentStudyMaterial.map((material) => (
            <div key={material.id} className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
              <div className="flex items-start space-x-3 mb-3">
                {getFileIcon(material)}
                <div className="flex-1">
                  <span className="inline-block px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                    {material.type === 'assignment' ? 'ASSIGNMENT' : 'STUDY MATERIAL'}
                  </span>
                </div>
              </div>
              
              <h3 className="text-base lg:text-lg font-medium text-gray-800 mb-2 line-clamp-2">
                {material.title}
              </h3>
              
              <div className="space-y-1 mb-4">
                <p className="text-xs lg:text-sm text-gray-600">
                  <span className="font-medium">Type:</span> {material.type || 'Study Material'}
                </p>
                <p className="text-xs lg:text-sm text-gray-600">
                  <span className="font-medium">Published:</span> {formatDate(material.date)}
                </p>
                {material.size && (
                  <p className="text-xs lg:text-sm text-gray-600">
                    <span className="font-medium">Size:</span> {material.size}
                  </p>
                )}
              </div>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => handleDownload(material.id)}
                  className="flex-1 py-2 px-3 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm flex items-center justify-center"
                >
                  <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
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
export default StudyMaterial;