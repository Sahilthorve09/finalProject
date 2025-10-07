import React, { useState } from 'react';
import { api, API_ENDPOINTS } from '../../utils/api.js';

const ExamDashboard = () => {
  const [examView, setExamView] = useState('main'); 
  const [published, setPublished] = useState({});

  const handlePublish = (fileType) => {
    const now = new Date();
    setPublished(prev => ({ ...prev, [fileType]: now.toLocaleString() }));
    alert(`${fileType} published on ${now.toLocaleString()}`);
  };

  const [year, setYear] = useState('1');
  const [examType, setExamType] = useState('endsem');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handlePublishExamTimetable = async () => {
    try {
      setUploadError('');
      if (!file) {
        alert('Please select a PDF file');
        return;
      }
      setUploading(true);
      const form = new FormData();
      form.append('timetablePdf', file);
      form.append('year', year);
      form.append('examType', examType);
      if (title) form.append('title', title);
      if (description) form.append('description', description);
      if (departmentId) form.append('departmentId', departmentId);
      const endpoint = API_ENDPOINTS.EXAM_TIMETABLES.PUBLISH;
      console.log('Publishing timetable to:', endpoint);
      const res = await api.uploadFile(endpoint, form);
      const now = new Date();
      setPublished(prev => ({ ...prev, examTimetable: now.toLocaleString() }));
      alert(res.message || `Exam Timetable published on ${now.toLocaleString()}`);
    } catch (e) {
      console.error('Publish timetable error:', e);
      setUploadError(e.message || 'Failed to publish timetable');
    } finally {
      setUploading(false);
    }
  };
  
  const renderExamsContent = () => {
    switch (examView) {
      case 'main':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-lg font-medium text-gray-800">Exam Timetable</h3>
              <p className="text-sm text-gray-500 mt-2">{published.examTimetable ? `Published on: ${published.examTimetable}` : 'Upload a PDF timetable and publish'}</p>
              <button onClick={() => setShowModal(true)} className="w-full mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">
                Publish
              </button>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-lg font-medium text-gray-800">Hall Ticket</h3>
              <p className="text-sm text-gray-500 mt-2">{published.hallticket ? `Published on: ${published.hallticket}` : 'Click to publish'}</p>
              <button onClick={() => handlePublish('hallticket')} className="w-full mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">
                Publish
              </button>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-lg font-medium text-gray-800">Exam Form</h3>
              <p className="text-sm text-gray-500 mt-2">{published.examform ? `Published on: ${published.examform}` : 'Click to publish'}</p>
              <button onClick={() => handlePublish('examform')} className="w-full mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">
                Publish
              </button>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-lg font-medium text-gray-800">Result</h3>
              <p className="text-sm text-gray-500 mt-2">{published.result ? `Published on: ${published.result}` : 'Click to publish'}</p>
              <button onClick={() => handlePublish('result')} className="w-full mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">
                Publish
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };
  
  return (
    <div className="p-6">
      <h2 className="text-2xl font-semibold text-gray-800 mb-6">Exam Department</h2>
      {renderExamsContent()}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-50" onClick={()=>!uploading && setShowModal(false)}></div>
          <div className="relative bg-white w-full max-w-lg mx-4 rounded-2xl shadow-xl border p-6">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-semibold text-gray-800">Publish Exam Timetable</h3>
              <button disabled={uploading} onClick={()=>setShowModal(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-700">Year</label>
                <select value={year} onChange={(e)=>setYear(e.target.value)} className="mt-1 w-full rounded-md bg-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="1">First Year</option>
                  <option value="2">Second Year</option>
                  <option value="3">Third Year</option>
                  <option value="4">Fourth Year</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-700">Exam Type</label>
                <select value={examType} onChange={(e)=>setExamType(e.target.value)} className="mt-1 w-full rounded-md bg-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="insem">Internal Semester</option>
                  <option value="endsem">End Semester</option>
                  <option value="remedial">Remedial</option>
                  <option value="special">Special</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="text-sm text-gray-700">Title (optional)</label>
                <input value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="e.g., FY EndSem Timetable" className="mt-1 w-full rounded-md bg-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Department ID (optional)</label>
                <input value={departmentId} onChange={(e)=>setDepartmentId(e.target.value)} placeholder="Department ID or blank for all" className="mt-1 w-full rounded-md bg-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm text-gray-700">Description (optional)</label>
                <textarea value={description} onChange={(e)=>setDescription(e.target.value)} rows={3} placeholder="Notes for students/faculty" className="mt-1 w-full rounded-md bg-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm text-gray-700">Timetable PDF</label>
                <input type="file" accept="application/pdf" onChange={(e)=> setFile(e.target.files?.[0] || null)} className="mt-1 block w-full text-sm" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button disabled={uploading} onClick={()=>setShowModal(false)} className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-50 disabled:opacity-60">Cancel</button>
              <button disabled={uploading} onClick={async()=>{ await handlePublishExamTimetable(); if (!uploading) setShowModal(false); }} className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60">
                {uploading ? 'Publishing...' : 'Publish'}
              </button>
            </div>
            {uploadError && (
              <div className="mt-3 text-sm text-red-600" role="alert">{uploadError}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamDashboard;