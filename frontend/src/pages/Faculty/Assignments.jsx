import React, { useState, useEffect } from 'react';
import YearDropdown from "../../components/FacultyComponent/Dropdown/YearDropdown";
import { API_ENDPOINTS, api } from '../../utils/api.js';

// Assignments Content Component
const Assignments = ({ selectedYear, setSelectedYear }) => {
  const [showModal, setShowModal] = useState(false);
  const [newAssignmentTitle, setNewAssignmentTitle] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [materialType, setMaterialType] = useState('study');
  const [materials, setMaterials] = useState({ studyMaterial: [], assignmentMaterial: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploading, setUploading] = useState(false);

  // Fetch materials when year changes
  useEffect(() => {
    fetchMaterials();
  }, [selectedYear]);

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      setError('');
      const result = await api.get(API_ENDPOINTS.STUDY_MATERIALS.BY_YEAR(selectedYear));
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

  const currentAssignments = materials;

  const handleSave = async () => {
    if (!newAssignmentTitle.trim() || !pdfFile) {
      setError('Please provide both title and file');
      return;
    }

    try {
      setUploading(true);
      setError('');
      
      const formData = new FormData();
      formData.append('file', pdfFile);
      formData.append('title', newAssignmentTitle);
      formData.append('type', materialType);
      
      const result = await api.uploadFile(API_ENDPOINTS.STUDY_MATERIALS.UPLOAD(selectedYear), formData);
      
      if (result.success) {
        setSuccess('Material uploaded successfully!');
        setShowModal(false);
        setNewAssignmentTitle('');
        setPdfFile(null);
        setMaterialType('study');
        
        // Refresh the materials list
        await fetchMaterials();
        
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (error) {
      console.error('Error uploading material:', error);
      setError(error.message || 'Failed to upload material');
    } finally {
      setUploading(false);
    }
  };
  
  const handleDownload = async (materialId) => {
    try {
      const downloadUrl = API_ENDPOINTS.STUDY_MATERIALS.DOWNLOAD(selectedYear, materialId);
      await api.downloadFile(downloadUrl, `material-${materialId}.pdf`);
    } catch (error) {
      console.error('Error downloading file:', error);
      setError('Failed to download file');
      setTimeout(() => setError(''), 3000);
    }
  };

  return (
    <div className="p-3 lg:p-6">
      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}
      
      {/* Success Message */}
      {success && (
        <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
          {success}
        </div>
      )}
      
      {/* Study Material Section */}
      <div className="mb-6 lg:mb-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 space-y-3 lg:space-y-0">
          <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">Study Material</h2>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-2 w-full lg:w-auto">
            <div className="w-full sm:w-auto">
              <YearDropdown selectedYear={selectedYear} setSelectedYear={setSelectedYear} />
            </div>
            <button onClick={() => setShowModal(true)} className="flex items-center justify-center space-x-2 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 lg:h-5 lg:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span className="text-sm lg:text-base">Add</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {loading ? (
            <div className="col-span-full text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-gray-600">Loading materials...</p>
            </div>
          ) : currentAssignments.studyMaterial.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-500">
              No study materials available for {selectedYear}
            </div>
          ) : (
            currentAssignments.studyMaterial.map((item) => (
              <div key={item.id} className="bg-white p-4 lg:p-6 rounded-xl lg:rounded-2xl shadow-md border border-gray-200">
                <h3 className="text-base lg:text-lg font-medium text-gray-800">{item.title}</h3>
                <p className="text-xs lg:text-sm text-gray-500 mt-1">Publish Date: {new Date(item.date).toLocaleDateString()}</p>
                <button 
                  onClick={() => handleDownload(item.id)}
                  className="w-full mt-3 lg:mt-4 py-2 px-3 lg:px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm lg:text-base"
                >
                  Download
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Assignment Material Section */}
      <div>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 space-y-3 lg:space-y-0">
          <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">Assignment Material</h2>
          <button onClick={() => setShowModal(true)} className="flex items-center justify-center space-x-2 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors w-full lg:w-auto">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 lg:h-5 lg:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm lg:text-base">Add</span>
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {loading ? (
            <div className="col-span-full text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-gray-600">Loading materials...</p>
            </div>
          ) : currentAssignments.assignmentMaterial.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-500">
              No assignment materials available for {selectedYear}
            </div>
          ) : (
            currentAssignments.assignmentMaterial.map((item) => (
              <div key={item.id} className="bg-white p-4 lg:p-6 rounded-xl lg:rounded-2xl shadow-md border border-gray-200">
                <h3 className="text-base lg:text-lg font-medium text-gray-800">{item.title}</h3>
                <p className="text-xs lg:text-sm text-gray-500 mt-1">Publish Date: {new Date(item.date).toLocaleDateString()}</p>
                <button 
                  onClick={() => handleDownload(item.id)}
                  className="w-full mt-3 lg:mt-4 py-2 px-3 lg:px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm lg:text-base"
                >
                  Download
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal for adding a new assignment */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center p-4">
          <div className="relative bg-white p-4 lg:p-8 rounded-lg shadow-xl w-full max-w-md">
            <h3 className="text-lg lg:text-xl font-semibold mb-4">Add New Material</h3>
            
            {/* Material Type Selection */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Material Type</label>
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="study"
                    checked={materialType === 'study'}
                    onChange={(e) => setMaterialType(e.target.value)}
                    className="mr-2"
                  />
                  Study Material
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="assignment"
                    checked={materialType === 'assignment'}
                    onChange={(e) => setMaterialType(e.target.value)}
                    className="mr-2"
                  />
                  Assignment Material
                </label>
              </div>
            </div>
            
            <div className="mb-4">
              <label htmlFor="assignment-title" className="block text-sm font-medium text-gray-700">Title</label>
              <input
                type="text"
                id="assignment-title"
                value={newAssignmentTitle}
                onChange={(e) => setNewAssignmentTitle(e.target.value)}
                placeholder="Enter material title..."
                className="mt-1 block w-full rounded-md shadow-sm border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 p-2"
              />
            </div>
            <div className="mb-4">
              <label htmlFor="assignment-pdf" className="block text-sm font-medium text-gray-700">Upload File</label>
              <input
                type="file"
                id="assignment-pdf"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                onChange={(e) => setPdfFile(e.target.files[0])}
                className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <p className="text-xs text-gray-500 mt-1">Supported formats: PDF, DOC, DOCX, PPT, PPTX, TXT (Max 50MB)</p>
            </div>
            <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-4">
              <button
                onClick={() => {
                  setShowModal(false);
                  setError('');
                  setNewAssignmentTitle('');
                  setPdfFile(null);
                  setMaterialType('study');
                }}
                disabled={uploading}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={uploading || !newAssignmentTitle.trim() || !pdfFile}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? 'Uploading...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Assignments;