import React, { useEffect, useState } from 'react';
import { api } from '../../utils/api';

const PlacementTests = ({ user }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Summary state
  const [range, setRange] = useState('this-week');
  const [summary, setSummary] = useState(null);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showPendingModal, setShowPendingModal] = useState(false);

  // Quick MCQ state
  const [mcqLoading, setMcqLoading] = useState(false);
  const [mcqs, setMcqs] = useState([]);
  const [answers, setAnswers] = useState({});
  const [mcqSubmitting, setMcqSubmitting] = useState(false);
  const [mcqResult, setMcqResult] = useState(null);

  // Coding modal state
  const [showCodingModal, setShowCodingModal] = useState(false);
  const [selectedProblemId, setSelectedProblemId] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(`function solve(input) {
  // input is the test input object for each case
  return 0;
}`);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);

  // MCQ modal control (apply latest bank logic to Aptitude/Technical cards)
  const [showMcqModal, setShowMcqModal] = useState(false);
  const [mcqCategory, setMcqCategory] = useState(null); // 'aptitude' | 'tech'
  
  // Skills state
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [skillsUpdating, setSkillsUpdating] = useState(false);
  const [skillsMessage, setSkillsMessage] = useState('');

  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  const fetchAvailable = async () => {
    const res = await api.get(`${base}/placement-tests/available`);
    setData(res.data);
  };

  // Load existing skills from profile (if available)
  const loadSkills = async () => {
    try {
      const prof = await api.get(`${base}/auth/profile`);
      const s = Array.isArray(prof?.user?.skills) ? prof.user.skills : (Array.isArray(prof?.skills) ? prof.skills : []);
      setSkills(s);
    } catch (_) {}
  };

  const fetchSummary = async (r) => {
    const res = await api.get(`${base}/placement-tests/summary?range=${r}`);
    setSummary(res.data);
  };

  useEffect(() => {
    (async () => {
      try {
        await Promise.all([fetchAvailable(), fetchSummary(range), loadSkills()]);
      } catch (e) {
        setError(e.message || 'Failed to load tests');
      } finally {
        setLoading(false);
      }
    })();

    // Realtime: subscribe to MCQ bank updates via SSE
    let es;
    try {
      es = new EventSource(`${base}/placement-tests/questions/stream`);
      es.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data || '{}');
          if (msg && msg.type === 'mcq-bank-updated') {
            // If MCQ modal is open, auto-refresh with the selected category
            if (showMcqModal && (mcqs.length > 0 || mcqCategory)) {
              loadLatestMcqs(mcqCategory);
            }
          }
        } catch(_) {}
      };
    } catch(_) {}

    return () => {
      try { es && es.close(); } catch(_) {}
    };
  }, []);

  useEffect(() => {
    (async () => {
      try { await fetchSummary(range); } catch(_) {}
    })();
  }, [range]);

  const startExam = async (examId) => {
    try {
      const res = await api.post(`${base}/exam-sessions/${examId}/start`, {});
      const sessionId = res?.data?.sessionId;
      if (sessionId) {
        localStorage.setItem('activeExam', JSON.stringify({ sessionId, examId }));
      }
      window.dispatchEvent(new CustomEvent('open-exams'));
      alert('Exam session started. Opening Exams page...');
    } catch (e) {
      // If an active session already exists, fetch it and continue
      if ((e.message || '').toLowerCase().includes('active exam session')) {
        try {
          const act = await api.get(`${base}/exam-sessions/active/${examId}`);
          const sessionId = act?.data?.sessionId;
          if (sessionId) {
            localStorage.setItem('activeExam', JSON.stringify({ sessionId, examId }));
            window.dispatchEvent(new CustomEvent('open-exams'));
            alert('Resumed your active session. Opening Exams page...');
            return;
          }
        } catch(_) { /* ignore */ }
      }
      alert(e.message || 'Failed to start exam');
    }
  };

  // Coding helpers
  const openCodingModal = (problemId) => {
    if (problemId) {
      setSelectedProblemId(problemId);
    } else if (!selectedProblemId && Array.isArray(data?.codingProblems) && data.codingProblems.length) {
      setSelectedProblemId(data.codingProblems[0].id);
    }
    setSubmitResult(null);
    setShowCodingModal(true);
  };

  const loadLatestMcqs = async (category = null) => {
    try {
      setMcqLoading(true);
      setMcqResult(null);
      
      let endpoint = `${base}/placement-tests/questions/latest`;
      if (category) {
        const cat = String(category).toLowerCase();
        if (cat === 'aptitude' || cat === 'technical') {
          endpoint = `${base}/placement-tests/questions/${cat}`;
        }
      }
      
      const res = await api.get(endpoint);
      const list = res?.data || [];
      setMcqs(list);
      setAnswers({});
    } catch (e) {
      alert(e.message || 'Failed to load MCQs');
    } finally {
      setMcqLoading(false);
    }
  };

  const openMcq = async (category) => {
    setMcqCategory(category);
    await loadLatestMcqs(category);
    setShowMcqModal(true);
  };

  const submitMcq = async () => {
    try {
      if (!mcqs.length) { alert('Load MCQs first'); return; }
      setMcqSubmitting(true);
      const payload = { answers: mcqs.map(q => ({ id: q.id, answer: answers[q.id] })) };
      const res = await api.post(`${base}/placement-tests/mcq/submit`, payload);
      setMcqResult(res?.data || res);
    } catch (e) {
      alert(e.message || 'Failed to submit');
    } finally {
      setMcqSubmitting(false);
    }
  };

  const submitCode = async () => {
    try {
      if (!selectedProblemId) { alert('Please select a coding problem'); return; }
      setSubmitLoading(true);
      const res = await api.post(`${base}/placement-tests/coding/submit-judge0`, {
        problemId: selectedProblemId,
        language,
        code,
      });
      setSubmitResult(res);
    } catch (e) {
      alert(e.message || 'Failed to submit code');
    } finally {
      setSubmitLoading(false);
    }
  };

  const addSkill = () => {
    if (!skillInput.trim()) return;
    const val = skillInput.trim();
    if (!skills.includes(val)) setSkills(prev => [...prev, val]);
    setSkillInput('');
  };
  const removeSkill = (idx) => setSkills(prev => prev.filter((_, i) => i !== idx));
  const saveSkills = async () => {
    try {
      setSkillsUpdating(true);
      setSkillsMessage('');
      const payload = { skills };
      const res = await api.put(`${base}/placement-tests/me/skills`, payload);
      if (res?.success) setSkillsMessage('Skills updated successfully');
      else setSkillsMessage(res?.message || 'Failed to update skills');
    } catch (e) {
      setSkillsMessage(e.message || 'Failed to update skills');
    } finally {
      setSkillsUpdating(false);
    }
  };

  if (loading) return <div className="p-4">Loading weekly tests...</div>;
  if (error) return <div className="p-4 text-red-600">{error}</div>;

  const { week, aptitudeExamId, technicalExamId, codingProblems } = data || {};

  // Helper to map pending exam ids to labels
  const examLabels = {
    [aptitudeExamId]: 'Aptitude Test',
    [technicalExamId]: 'Technical MCQ',
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-800">Placement Tests</h2>
        <div className="flex items-center gap-2 bg-white p-1 rounded-md border border-gray-200">
          {['this-week','last-week','month'].map(r => (
            <button key={r} onClick={()=>setRange(r)} className={`px-3 py-1 rounded-md text-sm ${range===r ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-50'}`}>{r==='this-week'?'This Week': r==='last-week'?'Last Week':'Month'}</button>
          ))}
        </div>
      </div>
      {week && (
        <p className="text-sm text-gray-600">Week: {week.start} to {week.end}</p>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Performance Summary */}
        <div className="bg-white border border-gray-200 rounded-lg p-4 cursor-pointer" onClick={()=>setShowSummaryModal(true)}>
          <h3 className="font-semibold text-gray-800">Performance Summary</h3>
          <p className="text-sm text-gray-600">Range: {range==='this-week'?'This Week':range==='last-week'?'Last Week':'Last 30 days'}</p>
          <div className="mt-2 text-2xl font-bold text-gray-800">{(summary?.results?.length || 0) + (summary?.quickResults?.length || 0)} result(s)</div>
          <p className="text-xs text-gray-500 mt-1">Click to view results</p>
        </div>

        {/* My Skills */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-gray-800">My Skills</h3>
            <button onClick={saveSkills} disabled={skillsUpdating} className={`px-3 py-1 rounded-md text-white ${skillsUpdating ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}>{skillsUpdating ? 'Saving...' : 'Save'}</button>
          </div>
          <div className="flex gap-2 mb-2">
            <input
              value={skillInput}
              onChange={(e)=>setSkillInput(e.target.value)}
              onKeyDown={(e)=>{ if (e.key==='Enter'){ e.preventDefault(); addSkill(); } }}
              placeholder="Add a skill (e.g., Python Developer)"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button onClick={addSkill} className="px-3 py-2 bg-slate-700 text-white rounded-md">Add</button>
          </div>
          <div className="flex flex-wrap gap-2 mb-2">
            {skills.map((s, idx) => (
              <span key={idx} className="px-2 py-1 rounded-full bg-slate-100 text-slate-700 text-xs flex items-center gap-1">
                {s}
                <button onClick={()=>removeSkill(idx)} className="text-slate-600 hover:text-slate-800">×</button>
              </span>
            ))}
          </div>
          {skillsMessage && <div className="text-xs text-green-700">{skillsMessage}</div>}
          <div className="text-xs text-gray-500 mt-1">Suggestions: data analysis, python developer, java developer, mernstack developer, data science, UI/UX designer</div>
        </div>

        {/* Tests Given */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold text-gray-800">Tests Given</h3>
          <div className="mt-2 text-2xl font-bold text-gray-800">{(summary?.givenCount || 0) + (summary?.quickGivenCount || 0)}</div>
          <p className="text-xs text-gray-500 mt-1">Completed in selected range</p>
        </div>

        {/* Pending This Week */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-semibold text-gray-800">Pending This Week</h3>
              <div className="mt-2 text-2xl font-bold text-gray-800">{summary?.pendingThisWeekCount || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Click Manage to view pending tests</p>
            </div>
            <button onClick={()=>setShowPendingModal(true)} className="px-3 py-1 rounded-md text-sm text-white bg-blue-600 hover:bg-blue-700">Manage</button>
          </div>
        </div>
      </div>


      {/* Weekly tests cards (start/reset) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Aptitude */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold text-gray-800">Aptitude Test</h3>
          <p className="text-sm text-gray-600">Latest bank • instant scoring • explanations</p>
          <div className="flex items-center gap-2 mt-3">
            <button onClick={() => openMcq('aptitude')} className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700">Start</button>
          </div>
        </div>

        {/* Technical */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold text-gray-800">Technical MCQ</h3>
          <p className="text-sm text-gray-600">Latest bank • instant scoring • explanations</p>
          <div className="flex items-center gap-2 mt-3">
            <button onClick={() => openMcq('technical')} className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700">Start</button>
          </div>
        </div>

        {/* Coding */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold text-gray-800">Coding Challenge</h3>
          <p className="text-sm text-gray-600">Problems listed below</p>
          {codingProblems && codingProblems.length ? (
            <ul className="mt-2 text-sm text-gray-700 divide-y">
              {codingProblems.map(p => (
                <li key={p.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-800">{p.title}</div>
                    <div className="text-xs text-gray-500">{p.difficulty}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1 rounded-md text-sm text-white bg-green-600 hover:bg-green-700" onClick={() => openCodingModal(p.id)}>Solve</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500 mt-2">No coding problems this week</p>
          )}
          <div className="mt-3 flex items-center gap-2">
            <button className="px-4 py-2 rounded-md text-white bg-green-600 hover:bg-green-700" onClick={() => openCodingModal()}>Open IDE</button>
            {(import.meta.env.VITE_NODE_ENV !== 'production') && (
              <a className="px-3 py-2 rounded-md text-white bg-gray-600 hover:bg-gray-700 text-sm" href="/api/placement-tests/coding/dev-ide" target="_blank" rel="noreferrer">Dev IDE</a>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-500">Tests refresh every Monday.</p>

      {/* Summary Modal */}
      {showSummaryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-xl rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-gray-800">Performance Details</h4>
              <button onClick={()=>setShowSummaryModal(false)} className="px-2 py-1 rounded-md border">Close</button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {((summary?.results || []).length + (summary?.quickResults || []).length) ? (
                <>
                  {(summary?.results || []).length > 0 && (
                    <div className="mb-2">
                      <div className="text-xs uppercase tracking-wide text-gray-500 mb-1">Weekly Exams</div>
                      <ul className="divide-y">
                        {summary.results.map(r => (
                          <li key={r.id} className="py-2 flex items-center justify-between">
                            <div>
                              <div className="font-medium text-gray-800">{r.examTitle || `Exam ${r.examId}`}</div>
                              <div className="text-xs text-gray-500">{new Date(r.createdAt).toLocaleString()}</div>
                            </div>
                            <div className={`text-sm font-semibold ${Number(r.percentage) >= 40 ? 'text-green-600' : 'text-red-600'}`}>{Number(r.percentage).toFixed(2)}%</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {(summary?.quickResults || []).length > 0 && (
                    <div>
                      <div className="text-xs uppercase tracking-wide text-gray-500 mb-1">Quick Placement Tests</div>
                      <ul className="divide-y">
                        {summary.quickResults.map(q => (
                          <li key={q.id} className="py-2 flex items-center justify-between">
                            <div>
                              <div className="font-medium text-gray-800">{q.title}</div>
                              <div className="text-xs text-gray-500">{new Date(q.createdAt).toLocaleString()}</div>
                            </div>
                            <div className={`text-sm font-semibold ${Number(q.percentage) >= 40 ? 'text-green-600' : 'text-red-600'}`}>{Number(q.percentage).toFixed(2)}%</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-sm text-gray-600">No results in this range.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pending Modal */}
      {showPendingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-gray-800">Pending Tests (This Week)</h4>
              <button onClick={()=>setShowPendingModal(false)} className="px-2 py-1 rounded-md border">Close</button>
            </div>
            <div className="space-y-3">
              {(summary?.pendingExamIds || []).length ? (
                summary.pendingExamIds.map(id => (
                  <div key={id} className="flex items-center justify-between border rounded-md p-2">
                    <div className="text-sm font-medium text-gray-800">{examLabels[id] || `Exam ${id}`}</div>
                    <button onClick={()=>{ setShowPendingModal(false); startExam(id); }} className="px-3 py-1 rounded-md text-white bg-blue-600 hover:bg-blue-700 text-sm">Start</button>
                  </div>
                ))
              ) : (
                <div className="text-sm text-gray-600">No pending tests this week.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MCQ Modal (Aptitude/Technical using latest bank) */}
      {showMcqModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-3xl rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-800">{mcqCategory === 'technical' ? 'Technical MCQ' : 'Aptitude Test'}</h4>
              <button onClick={()=>{ setShowMcqModal(false); setMcqResult(null); }} className="px-2 py-1 rounded-md border">Close</button>
            </div>

            <div>
              {mcqLoading ? (
                <div className="p-4 text-sm text-gray-600">Loading questions...</div>
              ) : mcqs.length ? (
                <div className="space-y-3 max-h-96 overflow-auto pr-1">
                  {mcqs.map((q, idx) => (
                    <div key={q.id} className="border rounded-md p-3">
                      <div className="text-sm text-gray-800 font-medium">Q{idx+1}. {q.questionText}</div>
                      <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {Array.isArray(q.options) && q.options.map((opt, i) => (
                          <label key={i} className={`flex items-center gap-2 border rounded-md p-2 cursor-pointer ${answers[q.id] === opt ? 'bg-blue-50 border-blue-300' : 'hover:bg-gray-50'}`}>
                            <input type="radio" name={`q_${q.id}`} checked={answers[q.id] === opt} onChange={()=> setAnswers(prev => ({ ...prev, [q.id]: opt }))} />
                            <span className="text-sm text-gray-800">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-sm text-gray-600">No questions available.</div>
              )}
            </div>

            {!!mcqs.length && (
              <div className="mt-3 flex items-center gap-2">
                <button disabled={mcqSubmitting} onClick={submitMcq} className={`px-4 py-2 rounded-md text-white ${mcqSubmitting ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}>{mcqSubmitting ? 'Submitting...' : 'Submit Answers'}</button>
                {mcqResult && (
                  <div className="text-sm text-gray-700">Score: {mcqResult.score} / {mcqResult.total} ({(mcqResult.percentage ?? 0).toFixed ? (mcqResult.percentage).toFixed(2) : mcqResult.percentage}%)</div>
                )}
              </div>
            )}

            {mcqResult?.breakdown && mcqResult.breakdown.length > 0 && (
              <div className="mt-4 bg-white border rounded-md">
                <div className="px-3 py-2 border-b font-semibold text-gray-800">Answer Review</div>
                <ul className="divide-y">
                  {mcqResult.breakdown.map((b, i) => (
                    <li key={b.id || i} className="p-3">
                      <div className="flex items-start gap-2">
                        <div className={`mt-0.5 w-2.5 h-2.5 rounded-full ${b.correct ? 'bg-green-500' : 'bg-rose-500'}`}></div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate" title={b.questionText}>Q{i+1}. {b.questionText}</div>
                          <div className="mt-1 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                            <div className="text-gray-700"><span className="font-semibold">Your answer:</span> {String(b.given ?? '') || <em className="text-gray-500">(none)</em>}</div>
                            <div className="text-gray-700"><span className="font-semibold">Correct answer:</span> {String(b.expected ?? '')}</div>
                          </div>
                          {b.explanation && (
                            <div className="mt-1 text-sm text-gray-600"><span className="font-semibold">Explanation:</span> {b.explanation}</div>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Coding Modal */}
      {showCodingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-3xl rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-800">Coding IDE</h4>
              <button onClick={()=>setShowCodingModal(false)} className="px-2 py-1 rounded-md border">Close</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-1 space-y-2">
                <label className="block text-sm text-gray-700">Problem</label>
                <select className="w-full border rounded-md p-2" value={selectedProblemId || ''} onChange={(e)=>setSelectedProblemId(Number(e.target.value) || null)}>
                  <option value="">Select a problem</option>
                  {(codingProblems||[]).map(p => (
                    <option key={p.id} value={p.id}>{p.title} ({p.difficulty})</option>
                  ))}
                </select>

                <label className="block text-sm text-gray-700">Language</label>
                <select className="w-full border rounded-md p-2" value={language} onChange={(e)=>setLanguage(e.target.value)}>
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                  <option value="cpp">C++</option>
                  <option value="java">Java</option>
                  <option value="c">C</option>
                </select>

                <div className="text-xs text-gray-500">Implement function solve(input) and return the expected output.</div>

                <RunPanel language={language} code={code} base={base} />

                <button disabled={submitLoading} onClick={submitCode} className={`w-full mt-2 px-4 py-2 rounded-md text-white ${submitLoading? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}>
                  {submitLoading ? 'Submitting...' : 'Submit Code'}
                </button>
              </div>

              <div className="md:col-span-2">
                <textarea className="w-full h-64 border rounded-md p-2 font-mono text-sm" value={code} onChange={(e)=>setCode(e.target.value)} />
              </div>
            </div>

            <div className="mt-3">
              {submitResult && (
                <pre className="bg-gray-50 border p-3 rounded-md text-xs overflow-auto max-h-64">{JSON.stringify(submitResult, null, 2)}</pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Small run panel for ad-hoc execution via Judge0/local
const RunPanel = ({ language, code, base }) => {
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState(null);

  const run = async () => {
    try {
      setRunning(true);
      setOutput(null);
      const res = await api.post(`${base}/placement-tests/coding/run`, { language, code, stdin });
      setOutput(res?.data || res);
    } catch (e) {
      setOutput({ error: e.message || 'Run failed' });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mt-2 border rounded-md p-2">
      <label className="block text-xs text-gray-600">stdin</label>
      <textarea className="w-full h-16 border rounded-md p-2 text-xs font-mono" value={stdin} onChange={(e)=>setStdin(e.target.value)} />
      <button onClick={run} disabled={running} className={`mt-2 px-3 py-1.5 rounded-md text-white ${running ? 'bg-gray-400' : 'bg-slate-700 hover:bg-slate-800'}`}>{running ? 'Running...' : 'Run'}</button>
      {output && (
        <pre className="mt-2 bg-gray-50 border p-2 rounded-md text-xs overflow-auto max-h-40">{JSON.stringify(output, null, 2)}</pre>
      )}
    </div>
  );
};

export default PlacementTests;
