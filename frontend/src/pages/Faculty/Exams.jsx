import React, { useEffect, useState } from 'react';
import { api, API_ENDPOINTS } from '../../utils/api.js';
import YearDropdown from "../../components/FacultyComponent/Dropdown/YearDropdown";

// Student data for exam management
const studentData = {
  'First Year': [
    { rollNo: 1, name: 'John Doe', contact: 'XXXXXXXXXX', address: '123 Main St, City 1', parentContact: 'YYYYYYYYYY', email: 'john.d@university.edu' },
    { rollNo: 2, name: 'Jane Smith', contact: 'XXXXXXXXXX', address: '456 Oak Ave, City 1', parentContact: 'YYYYYYYYYY', email: 'jane.s@university.edu' },
    { rollNo: 3, name: 'Peter Jones', contact: 'XXXXXXXXXX', address: '789 Pine Ln, City 1', parentContact: 'YYYYYYYYYY', email: 'peter.j@university.edu' },
  ],
  'Second Year': [
    { rollNo: 4, name: 'Mary Brown', contact: 'XXXXXXXXXX', address: '101 Elm St, City 2', parentContact: 'YYYYYYYYYY', email: 'mary.b@university.edu' },
    { rollNo: 5, name: 'David Wilson', contact: 'XXXXXXXXXX', address: '202 Maple Dr, City 2', parentContact: 'YYYYYYYYYY', email: 'david.w@university.edu' },
  ],
  'Third Year': [
    { rollNo: 6, name: 'Emily Davis', contact: 'XXXXXXXXXX', address: '303 Cedar Rd, City 3', parentContact: 'YYYYYYYYYY', email: 'emily.d@university.edu' },
  ],
  'Fourth Year': [
    { rollNo: 7, name: 'Sarah Miller', contact: 'XXXXXXXXXX', address: '404 Birch Blv, City 4', parentContact: 'YYYYYYYYYY', email: 'sarah.m@university.edu' },
  ],
};

const Exams = ({ selectedYear, setSelectedYear }) => {
  const [examView, setExamView] = useState('main'); // 'main', 'result', 'revaluation'
  const [selectedSubject, setSelectedSubject] = useState('');
  const [studentMarks, setStudentMarks] = useState([]);

  const subjectsByYear = {
    'First Year': ['Mathematics 1', 'Physics 1', 'Chemistry 1'],
    'Second Year': ['Data Structures', 'Algorithms', 'Networking'],
    'Third Year': ['AI', 'WT', 'CN'],
    'Fourth Year': ['Final Year Project', 'Research Methodology'],
  };

  const handleFetchStudents = () => {
    // Dummy data fetching logic for student marks
    const students = studentData[selectedYear] || [];
    const marks = students.map(student => ({
      rollNo: student.rollNo,
      seatNo: `S${student.rollNo}-2025`,
      name: student.name,
      marks: Math.floor(Math.random() * 101),
      originalMarks: Math.floor(Math.random() * 101),
    }));
    setStudentMarks(marks);
    setExamView('result');
  };

  const handleUpdateMark = (rollNo, newMark) => {
    setStudentMarks(prevMarks =>
      prevMarks.map(student =>
        student.rollNo === rollNo ? { ...student, marks: parseInt(newMark) || 0 } : student
      )
    );
  };

  const handleSubmitMarks = () => {
    console.log('Submitting marks:', studentMarks);
    setExamView('main');
  };
  
  const handleRevaluationChange = (rollNo, newMark) => {
    setStudentMarks(prevMarks =>
      prevMarks.map(student =>
        student.rollNo === rollNo ? { ...student, marks: parseInt(newMark) || 0 } : student
      )
    );
  };

  const handleRevaluationSubmit = () => {
    console.log('Submitting revaluation marks:', studentMarks);
    setExamView('main');
  };
  
  const [timetables, setTimetables] = useState([]);
  const [loadingTT, setLoadingTT] = useState(false);
  const [errorTT, setErrorTT] = useState('');

  const fetchTimetables = async () => {
    setErrorTT('');
    setLoadingTT(true);
    try {
      const yearNum = selectedYear === 'First Year' ? 1 : selectedYear === 'Second Year' ? 2 : selectedYear === 'Third Year' ? 3 : 4;
      const params = new URLSearchParams({ year: yearNum });
      const res = await api.get(`${API_ENDPOINTS.EXAM_TIMETABLES.BASE}?${params.toString()}`);
      setTimetables(res.data || []);
    } catch (e) {
      setErrorTT(e.message || 'Failed to load timetables');
    } finally {
      setLoadingTT(false);
    }
  };

  useEffect(() => {
    fetchTimetables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedYear]);

  const handleDownloadExamTimetable = async (tt) => {
    try {
      await api.downloadFile(API_ENDPOINTS.EXAM_TIMETABLES.DOWNLOAD(tt.id), tt.pdfFileName || 'timetable.pdf');
    } catch (e) {
      alert(e.message || 'Download failed');
    }
  };
  
  const renderExamsContent = () => {
    switch (examView) {
      case 'main':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Exam Timetables */}
            <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-md border border-gray-200">
              <h3 className="text-base sm:text-lg font-medium text-gray-800 text-center">Exam Timetables</h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-2 text-center">Year-wise schedules for your department</p>
              {loadingTT ? (
                <div className="mt-4 text-center text-sm text-gray-500">Loading...</div>
              ) : errorTT ? (
                <div className="mt-4 text-center text-sm text-red-600">{errorTT}</div>
              ) : (
                <div className="mt-4 space-y-3">
                  {timetables.length === 0 && (
                    <div className="text-sm text-gray-500 text-center">No timetables available</div>
                  )}
                  {timetables.map(tt => (
                    <div key={tt.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <div className="text-sm font-medium text-gray-800">{tt.title}</div>
                        <div className="text-xs text-gray-500">Year {tt.year} • {tt.examType?.toUpperCase()} • {(new Date(tt.publishedAt)).toLocaleDateString()}</div>
                      </div>
                      <button onClick={() => handleDownloadExamTimetable(tt)} className="px-3 py-2 text-xs rounded-md text-white bg-blue-600 hover:bg-blue-700">Download PDF</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* Result Card */}
            <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-base sm:text-lg font-medium text-gray-800">Result</h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-2">click to Fill Result</p>
              <button onClick={handleFetchStudents} className="w-full mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm sm:text-base">
                Fill Result
              </button>
            </div>
            {/* Revaluation Card */}
            <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-base sm:text-lg font-medium text-gray-800">Revaluation</h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-2">click to Revaluation</p>
              <button onClick={() => {
                const students = studentData[selectedYear] || [];
                const marks = students.map(student => ({
                  rollNo: student.rollNo,
                  seatNo: `S${student.rollNo}-2025`,
                  name: student.name,
                  marks: Math.floor(Math.random() * 101),
                  originalMarks: Math.floor(Math.random() * 101),
                  revaluationChange: 'No'
                }));
                setStudentMarks(marks);
                setExamView('revaluation');
              }} className="w-full mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm sm:text-base">
                Revaluation
              </button>
            </div>
          </div>
        );
      case 'result':
        return (
          <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-md border border-gray-200">
            <button onClick={() => setExamView('main')} className="mb-4 text-blue-600 hover:underline flex items-center text-sm sm:text-base">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <h3 className="text-lg sm:text-xl font-semibold mb-4">Fill Marks for {selectedYear}</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 uppercase text-xs sm:text-sm leading-normal">
                    <th className="py-2 sm:py-3 px-2 sm:px-6">Seat No</th>
                    <th className="py-2 sm:py-3 px-2 sm:px-6">Student Name</th>
                    <th className="py-2 sm:py-3 px-2 sm:px-6">Mark</th>
                    <th className="py-2 sm:py-3 px-2 sm:px-6">Update</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600 text-xs sm:text-sm font-light">
                  {studentMarks.map((student) => (
                    <tr key={student.rollNo} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="py-2 sm:py-3 px-2 sm:px-6">{student.seatNo}</td>
                      <td className="py-2 sm:py-3 px-2 sm:px-6">{student.name}</td>
                      <td className="py-2 sm:py-3 px-2 sm:px-6">
                        <input
                          type="number"
                          value={student.marks}
                          onChange={(e) => handleUpdateMark(student.rollNo, e.target.value)}
                          className="w-16 sm:w-20 rounded-md shadow-sm border-none focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs sm:text-sm"
                        />
                      </td>
                      <td className="py-2 sm:py-3 px-2 sm:px-6">
                        <button onClick={() => alert('Mark updated locally.')} className="py-1 px-2 sm:px-3 text-xs bg-blue-600 text-white rounded hover:bg-blue-700">Update</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={handleSubmitMarks} className="px-4 sm:px-6 py-2 rounded-md text-white bg-green-600 hover:bg-green-700 text-sm sm:text-base">
                Submit All Marks
              </button>
            </div>
          </div>
        );
      case 'revaluation':
        return (
          <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-md border border-gray-200">
            <button onClick={() => setExamView('main')} className="mb-4 text-blue-600 hover:underline flex items-center text-sm sm:text-base">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <h3 className="text-lg sm:text-xl font-semibold mb-4">Revaluation for {selectedYear}</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 uppercase text-xs sm:text-sm leading-normal">
                    <th className="py-2 sm:py-3 px-2 sm:px-6">Seat No</th>
                    <th className="py-2 sm:py-3 px-2 sm:px-6">Student Name</th>
                    <th className="py-2 sm:py-3 px-2 sm:px-6">Original Mark</th>
                    <th className="py-2 sm:py-3 px-2 sm:px-6">New Mark</th>
                    <th className="py-2 sm:py-3 px-2 sm:px-6">Change?</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600 text-xs sm:text-sm font-light">
                  {studentMarks.map((student) => (
                    <tr key={student.rollNo} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="py-2 sm:py-3 px-2 sm:px-6">{student.seatNo}</td>
                      <td className="py-2 sm:py-3 px-2 sm:px-6">{student.name}</td>
                      <td className="py-2 sm:py-3 px-2 sm:px-6">{student.originalMarks}</td>
                      <td className="py-2 sm:py-3 px-2 sm:px-6">
                         <input
                          type="number"
                          value={student.marks}
                          onChange={(e) => handleRevaluationChange(student.rollNo, e.target.value)}
                          className="w-16 sm:w-20 rounded-md shadow-sm border-none focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs sm:text-sm"
                        />
                      </td>
                      <td className="py-2 sm:py-3 px-2 sm:px-6">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          student.marks !== student.originalMarks 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {student.marks !== student.originalMarks ? 'Yes' : 'No'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={handleRevaluationSubmit} className="px-4 sm:px-6 py-2 rounded-md text-white bg-green-600 hover:bg-green-700 text-sm sm:text-base">
                Submit Revaluation
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">Exam Section</h2>
        {examView === 'main' && (
          <div className="w-full sm:w-auto sm:min-w-[200px]">
            <YearDropdown selectedYear={selectedYear} setSelectedYear={setSelectedYear} />
          </div>
        )}
      </div>
      {renderExamsContent()}
    </div>
  );
};


export default Exams;