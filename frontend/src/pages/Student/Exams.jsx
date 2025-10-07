import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../utils/api';
const studentMarks = [
  { subject: 'Mathematics 1', mark: 85, originalMark: 85, revaluationApplied: false },
  { subject: 'Physics 1', mark: 78, originalMark: 78, revaluationApplied: true },
  { subject: 'Chemistry 1', mark: 92, originalMark: 92, revaluationApplied: false },
];

const revaluationResult = [
  { subject: 'Physics 1', originalMark: 78, newMark: 82, status: 'Changed' },
];


const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const ActiveExam = () => {
  const [loading, setLoading] = useState(true);
  const [exam, setExam] = useState(null);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(null); // seconds
  const [currentIndex, setCurrentIndex] = useState(0);
  const questionRefs = useRef([]);

  const formatSeconds = (s) => {
    if (s == null) return '--:--';
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  useEffect(() => {
    const active = JSON.parse(localStorage.getItem('activeExam') || 'null');
    if (!active) {
      setError('No active exam. Start a test from Placement Tests.');
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await api.get(`${API_BASE}/exams/${active.examId}`);
        setExam(res.data);
        // prepare refs
        questionRefs.current = (res.data?.questions || []).map(() => React.createRef());
      } catch (e) {
        setError(e.message || 'Failed to load exam');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Fetch session status to get time remaining and keep in sync
  useEffect(() => {
    let tickId, pollId;
    const active = JSON.parse(localStorage.getItem('activeExam') || 'null');
    if (!active?.sessionId) return;

    const fetchStatus = async () => {
      try {
        const res = await api.get(`${API_BASE}/exam-sessions/${active.sessionId}/status`);
        const tr = res?.data?.timeRemaining;
        if (typeof tr === 'number') setTimeRemaining(tr);
      } catch (_) {}
    };

    fetchStatus();
    // decrement timer locally
    tickId = setInterval(() => {
      setTimeRemaining((t) => (t == null ? t : Math.max(0, t - 1)));
    }, 1000);
    // poll every 15s to correct drift
    pollId = setInterval(fetchStatus, 15000);
    return () => {
      if (tickId) clearInterval(tickId);
      if (pollId) clearInterval(pollId);
    };
  }, []);

  // Auto-submit when timer hits zero
  useEffect(() => {
    const active = JSON.parse(localStorage.getItem('activeExam') || 'null');
    if (timeRemaining === 0 && active?.sessionId) {
      (async () => {
        try {
          await api.post(`${API_BASE}/exam-sessions/${active.sessionId}/submit`, {});
          localStorage.removeItem('activeExam');
          alert('Time up. Your exam was auto-submitted.');
        } catch (e) {
          console.error('Auto-submit failed', e);
        }
      })();
    }
  }, [timeRemaining]);

  const handleSelect = async (questionId, option) => {
    setAnswers(prev => ({ ...prev, [questionId]: option }));
    try {
      const active = JSON.parse(localStorage.getItem('activeExam') || 'null');
      if (active?.sessionId) {
        await api.patch(`${API_BASE}/exam-sessions/${active.sessionId}/answer`, { questionId, answer: option });
      }
    } catch (e) {
      console.error('Failed to save answer', e);
    }
  };

  const handleSubmit = async () => {
    try {
      const active = JSON.parse(localStorage.getItem('activeExam') || 'null');
      if (!active?.sessionId) return alert('No active session');
      await api.post(`${API_BASE}/exam-sessions/${active.sessionId}/submit`, {});
      localStorage.removeItem('activeExam');
      alert('Exam submitted successfully. You can view results in the Exams page.');
    } catch (e) {
      alert(e.message || 'Failed to submit exam');
    }
  };

  if (loading) return <div className="p-4">Loading exam...</div>;
  if (error) return <div className="p-4 text-red-600">{error}</div>;
  if (!exam) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
      {/* Main MCQ column */}
      <div className="lg:col-span-3 bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => window.dispatchEvent(new CustomEvent('open-placement-tests'))} className="px-3 py-1 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">Back</button>
            <h3 className="text-lg lg:text-xl font-semibold">{exam.title}</h3>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-md">Time left: <span className="font-semibold">{formatSeconds(timeRemaining)}</span></div>
            <button onClick={handleSubmit} className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700">Submit</button>
          </div>
        </div>
        {exam.questions && exam.questions.length ? (
          <div className="space-y-6">
            {exam.questions.map((q, idx) => (
              <div key={q.id} ref={(el) => (questionRefs.current[idx] = el)} className={`border ${currentIndex===idx?'border-blue-400':'border-gray-200'} rounded-lg p-4`}>
                <div className="font-medium mb-2">{idx + 1}. {q.questionText}</div>
                <div className="space-y-2">
                  {(q.options || []).map((opt, i) => (
                    <label key={i} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => handleSelect(q.id, opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div>No questions found for this exam.</div>
        )}
      </div>

      {/* Sidebar navigator */}
      <aside className="lg:col-span-1 bg-white p-4 rounded-2xl shadow-md border border-gray-200 h-max">
        <div className="mb-3">
          <div className="text-sm text-gray-500">Duration: {exam.duration} min</div>
          <div className="text-sm text-gray-500">Questions: {exam.questions?.length || 0}</div>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {(exam.questions || []).map((q, idx) => {
            const answered = !!answers[q.id];
            return (
              <button
                key={q.id}
                onClick={() => {
                  setCurrentIndex(idx);
                  const el = questionRefs.current[idx];
                  if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`h-9 rounded-md text-sm font-medium ${answered ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-700'} ${currentIndex===idx ? 'ring-2 ring-blue-500' : ''}`}
                title={answered ? 'Answered' : 'Not answered'}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
};

// Exams Content Component
const Exams = () => {
  const [examView, setExamView] = useState('main'); // 'main', 'result', 'revaluation', 'revaluation-result'
  
  const handleDownloadExamTimetable = () => {
    // Placeholder for downloading exam timetable logic
    console.log('Downloading exam timetable...');
    alert('Exam timetable download functionality will be implemented here.');
  };
  
  const handleSubmitRevaluation = (subject) => {
    console.log(`Submitting revaluation for: ${subject}`);
    setExamView('revaluation-result');
  };

  const renderExamsContent = () => {
    // If an active exam session exists (from PlacementTests start), render MCQ UI
    const hasActive = !!localStorage.getItem('activeExam');
    if (hasActive) {
      return <ActiveExam />;
    }
    switch (examView) {
      case 'main':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
            {/* Exam Timetable Card */}
            <div className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-base lg:text-lg font-medium text-gray-800">Exam Timetable</h3>
              <p className="text-xs lg:text-sm text-gray-500 mt-2">Download exam schedule</p>
              <button onClick={handleDownloadExamTimetable} className="w-full mt-3 lg:mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm lg:text-base">
                Download
              </button>
            </div>
            {/* Result Card */}
            <div className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-base lg:text-lg font-medium text-gray-800">Result</h3>
              <p className="text-xs lg:text-sm text-gray-500 mt-2">click to view result</p>
              <button onClick={() => setExamView('result')} className="w-full mt-3 lg:mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm lg:text-base">
                View Result
              </button>
            </div>
            {/* Revaluation Card */}
            <div className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200 text-center">
              <h3 className="text-base lg:text-lg font-medium text-gray-800">Revaluation</h3>
              <p className="text-xs lg:text-sm text-gray-500 mt-2">click to apply for revaluation</p>
              <button onClick={() => setExamView('revaluation')} className="w-full mt-3 lg:mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm lg:text-base">
                Revaluation
              </button>
            </div>
          </div>
        );
      case 'result':
        return (
          <div className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200">
            <button onClick={() => setExamView('main')} className="mb-4 text-blue-600 hover:underline flex items-center text-sm lg:text-base">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <h3 className="text-lg lg:text-xl font-semibold mb-4">Your Result</h3>
            
            {/* Mobile Card View */}
            <div className="lg:hidden space-y-4">
              {studentMarks.map((result, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Subject:</span>
                      <span className="text-gray-600">{result.subject}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Mark:</span>
                      <span className="text-gray-600">{result.mark}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                    <th className="py-3 px-6">Subject</th>
                    <th className="py-3 px-6">Mark</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600 text-sm font-light">
                  {studentMarks.map((result, index) => (
                    <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="py-3 px-6">{result.subject}</td>
                      <td className="py-3 px-6">{result.mark}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      case 'revaluation':
        return (
          <div className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 space-y-2 sm:space-y-0">
              <button onClick={() => setExamView('main')} className="text-blue-600 hover:underline flex items-center text-sm lg:text-base">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </button>
               <button onClick={() => setExamView('revaluation-result')} className="px-3 lg:px-4 py-2 text-xs lg:text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors">
                Check Revaluation Result
              </button>
            </div>
            <h3 className="text-lg lg:text-xl font-semibold mb-4">Apply for Revaluation</h3>
            
            {/* Mobile Card View */}
            <div className="lg:hidden space-y-4">
              {studentMarks.map((result, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Subject:</span>
                      <span className="text-gray-600">{result.subject}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Mark:</span>
                      <span className="text-gray-600">{result.mark}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-gray-800">Option:</span>
                      {!result.revaluationApplied ? (
                        <button onClick={() => handleSubmitRevaluation(result.subject)} className="py-1 px-2 text-xs bg-red-500 text-white rounded hover:bg-red-600">
                          Submit
                        </button>
                      ) : (
                        <span className="text-green-600 font-semibold text-sm">Applied</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                    <th className="py-3 px-6">Subject</th>
                    <th className="py-3 px-6">Mark</th>
                    <th className="py-3 px-6">Option</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600 text-sm font-light">
                  {studentMarks.map((result, index) => (
                    <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="py-3 px-6">{result.subject}</td>
                      <td className="py-3 px-6">{result.mark}</td>
                      <td className="py-3 px-6">
                        {!result.revaluationApplied ? (
                          <button onClick={() => handleSubmitRevaluation(result.subject)} className="py-1 px-3 text-xs bg-red-500 text-white rounded hover:bg-red-600">
                            Submit for Revaluation
                          </button>
                        ) : (
                          <span className="text-green-600 font-semibold">Applied</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
       case 'revaluation-result':
        return (
          <div className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200">
            <button onClick={() => setExamView('revaluation')} className="mb-4 text-blue-600 hover:underline flex items-center text-sm lg:text-base">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <h3 className="text-lg lg:text-xl font-semibold mb-4">Revaluation Result</h3>
            
            {/* Mobile Card View */}
            <div className="lg:hidden space-y-4">
              {revaluationResult.map((result, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Subject:</span>
                      <span className="text-gray-600">{result.subject}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Original Mark:</span>
                      <span className="text-gray-600">{result.originalMark}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">New Mark:</span>
                      <span className="text-gray-600">{result.newMark}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Status:</span>
                      <span className="text-gray-600">{result.status}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                    <th className="py-3 px-6">Subject</th>
                    <th className="py-3 px-6">Original Mark</th>
                    <th className="py-3 px-6">New Mark</th>
                    <th className="py-3 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600 text-sm font-light">
                  {revaluationResult.map((result, index) => (
                    <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="py-3 px-6">{result.subject}</td>
                      <td className="py-3 px-6">{result.originalMark}</td>
                      <td className="py-3 px-6">{result.newMark}</td>
                      <td className="py-3 px-6">{result.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-4 lg:p-6">
      <div className="flex justify-between items-center mb-4 lg:mb-6">
        <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">Exam Section</h2>
      </div>
      {renderExamsContent()}
    </div>
  );
};

export default Exams;