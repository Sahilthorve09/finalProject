import React, { useMemo, useState } from 'react';
import { api } from '../../utils/api';

const validateQuestion = (q, idx) => {
  const errors = [];
  if (!q) { errors.push(`Row ${idx+1}: empty`); return errors; }
  if (!q.category) errors.push(`Row ${idx+1}: category missing`);
  if (!q.questionText) errors.push(`Row ${idx+1}: questionText missing`);
  if (!Array.isArray(q.options) || q.options.length === 0) errors.push(`Row ${idx+1}: options missing`);
  if (typeof q.correctAnswer === 'undefined' || q.correctAnswer === null || q.correctAnswer === '') errors.push(`Row ${idx+1}: correctAnswer missing`);
  return errors;
};

function tryParseJSON(text) {
  try { return JSON.parse(text); } catch { return null; }
}

function toArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    const json = tryParseJSON(val);
    if (Array.isArray(json)) return json;
    // split by | or ,
    return val.split(/[|,]/).map(s => s.trim()).filter(Boolean);
  }
  return [];
}

function normalizeDifficulty(d) {
  const s = String(d || '').toLowerCase();
  return ['easy','medium','hard'].includes(s) ? s : 'medium';
}

function normalizeCategory(c) {
  const s = String(c || '').toLowerCase();
  return s === 'tech' ? 'tech' : 'aptitude';
}

// Very simple CSV parser (supports "," separator and quoted fields with ")
function parseCSV(text) {
  const rows = [];
  let i = 0; let cur = ''; let inQuotes = false; const out = [];
  const pushField = () => { out.push(cur); cur = ''; };
  const pushRow = () => { rows.push(out.slice()); out.length = 0; };
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i+1] === '"') { cur += '"'; i += 2; continue; }
      inQuotes = !inQuotes; i++; continue;
    }
    if (!inQuotes && ch === ',') { pushField(); i++; continue; }
    if (!inQuotes && (ch === '\n' || ch === '\r')) {
      // handle CRLF
      pushField(); pushRow();
      if (ch === '\r' && text[i+1] === '\n') i += 2; else i++;
      continue;
    }
    cur += ch; i++;
  }
  // last field
  pushField(); if (out.length > 1 || (out.length === 1 && out[0] !== '')) pushRow();
  return rows;
}

function csvToQuestions(csvText) {
  const rows = parseCSV(csvText);
  if (!rows.length) return [];
  const headers = rows[0].map(h => String(h || '').trim());
  const dataRows = rows.slice(1).filter(r => r.some(cell => String(cell).trim() !== ''));

  const idx = (name) => headers.findIndex(h => h.toLowerCase() === name.toLowerCase());
  const get = (r, name) => {
    const i = idx(name);
    return i >= 0 ? r[i] : '';
  };

  const optionKeys = ['options','option1','option2','option3','option4','option5','option6','o1','o2','o3','o4','o5','o6'];

  const list = dataRows.map((r) => {
    // Build options
    let options = [];
    const optionsRaw = get(r, 'options');
    if (optionsRaw) {
      const parsed = tryParseJSON(optionsRaw);
      if (Array.isArray(parsed)) options = parsed;
      else options = toArray(optionsRaw);
    } else {
      for (const k of optionKeys) {
        const v = get(r, k);
        if (v) options.push(String(v).trim());
      }
      if (options.length === 0) {
        // also scan headers containing 'option' prefix
        headers.forEach((h, idxH) => {
          if (/^option\d+$/i.test(h) || /^o\d+$/i.test(h)) {
            const v = r[idxH]; if (v) options.push(String(v).trim());
          }
        });
      }
    }

    const tagsRaw = get(r, 'tags');
    const tags = toArray(tagsRaw);

    return {
      category: normalizeCategory(get(r, 'category')),
      topic: get(r, 'topic') || null,
      tags: tags.length ? tags : null,
      difficulty: normalizeDifficulty(get(r, 'difficulty')),
      questionText: String(get(r, 'questionText') || get(r, 'question') || '').trim(),
      options,
      correctAnswer: String(get(r, 'correctAnswer') || get(r, 'answer') || '').trim(),
      explanation: String(get(r, 'explanation') || '').trim() || null,
    };
  }).filter(q => q.questionText);

  return list;
}

const QuestionBankUploader = () => {
  const [file, setFile] = useState(null);
  const [pasteJSON, setPasteJSON] = useState('');
  const [questions, setQuestions] = useState([]);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentCount, setCurrentCount] = useState(null);

  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  const preview = useMemo(() => questions.slice(0, 10), [questions]);

  const handleFileChange = async (e) => {
    const f = e.target.files?.[0];
    setFile(f || null);
    setMessage(''); setErrors([]); setQuestions([]);
    if (!f) return;

    const text = await f.text();
    const name = (f.name || '').toLowerCase();

    let parsed = [];
    if (name.endsWith('.json')) {
      const arr = tryParseJSON(text);
      if (!Array.isArray(arr)) { setErrors(['File is not a JSON array']); return; }
      parsed = arr;
    } else if (name.endsWith('.csv')) {
      parsed = csvToQuestions(text);
    } else {
      // Try JSON first then CSV as fallback
      const arr = tryParseJSON(text);
      parsed = Array.isArray(arr) ? arr : csvToQuestions(text);
    }

    setQuestions(parsed);
  };

  const handleValidate = () => {
    const errs = [];
    if (!Array.isArray(questions) || questions.length === 0) errs.push('No questions loaded');
    (questions || []).forEach((q, i) => errs.push(...validateQuestion(q, i)));
    setErrors(errs);
    setMessage(errs.length ? 'Validation failed' : `Validation passed (${questions.length} questions)`);
  };

  const handleReplace = async () => {
    try {
      setLoading(true);
      setMessage(''); setErrors([]);

      if (!questions.length && pasteJSON.trim()) {
        const arr = tryParseJSON(pasteJSON);
        if (!Array.isArray(arr)) { setErrors(['Pasted JSON is not an array']); setLoading(false); return; }
        setQuestions(arr);
      }
      if (!questions.length) { setErrors(['No questions to upload']); setLoading(false); return; }

      // Final validation
      const errs = [];
      (questions || []).forEach((q, i) => errs.push(...validateQuestion(q, i)));
      if (errs.length) { setErrors(errs); setMessage('Validation failed'); setLoading(false); return; }

      const res = await api.post(`${base}/placement-tests/questions/upload`, { questions });
      if (res?.success) {
        setMessage(`Replaced question bank. Inserted: ${res?.data?.count ?? 0}`);
      } else {
        setMessage(res?.message || 'Upload failed');
      }
    } catch (e) {
      setMessage(e.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const handleFetchCount = async () => {
    try {
      setMessage('');
      const res = await api.get(`${base}/placement-tests/questions/latest`);
      const list = res?.data || [];
      setCurrentCount(list.length);
      setMessage(`Current active MCQs: ${list.length}`);
    } catch (e) {
      setMessage(e.message || 'Failed to fetch current MCQs');
    }
  };

  const loadSample = () => {
    const sample = [
      {
        category: 'aptitude',
        topic: 'Arithmetic',
        tags: ['sample'],
        difficulty: 'easy',
        questionText: '2 + 2 = ?',
        options: ['1','2','3','4'],
        correctAnswer: '4',
        explanation: 'Basic addition'
      }
    ];
    setPasteJSON(JSON.stringify(sample, null, 2));
    setQuestions(sample);
    setErrors([]);
    setMessage('Sample loaded');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={handleFetchCount} className="px-3 py-1.5 rounded-md text-white bg-slate-600 hover:bg-slate-700">Fetch Current Count</button>
        {currentCount !== null && <span className="text-sm text-gray-700">Current: {currentCount}</span>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border rounded-md p-4 bg-white">
          <h4 className="font-semibold text-gray-800">Upload File (.json or .csv)</h4>
          <input type="file" accept=".json,.csv,text/csv,application/json" onChange={handleFileChange} className="mt-2" />
          <p className="text-xs text-gray-500 mt-2">CSV columns supported: category, questionText, options (JSON or pipe/comma-separated) OR option1..option6, correctAnswer, difficulty, topic, tags (JSON/comma/pipe).</p>
        </div>
        <div className="border rounded-md p-4 bg-white">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-gray-800">Or Paste JSON Array</h4>
            <button onClick={loadSample} className="px-2 py-1 text-xs rounded-md bg-gray-100 hover:bg-gray-200">Load sample</button>
          </div>
          <textarea value={pasteJSON} onChange={(e)=>setPasteJSON(e.target.value)} className="w-full h-48 border rounded-md p-2 font-mono text-xs mt-2" placeholder='[ { "category": "aptitude", ... } ]' />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={handleValidate} className="px-4 py-2 rounded-md text-white bg-indigo-600 hover:bg-indigo-700">Validate</button>
        <button onClick={handleReplace} disabled={loading} className={`px-4 py-2 rounded-md text-white ${loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}>{loading ? 'Uploading...' : 'Replace Bank'}</button>
        {message && <span className="text-sm text-gray-700">{message}</span>}
      </div>

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded p-3 text-sm whitespace-pre-wrap">
          {errors.join('\n')}
        </div>
      )}

      {preview.length > 0 && (
        <div className="bg-white border rounded-md p-3">
          <h4 className="font-semibold text-gray-800 mb-2">Preview (first {preview.length})</h4>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-2 py-1 text-left">#</th>
                  <th className="px-2 py-1 text-left">Category</th>
                  <th className="px-2 py-1 text-left">Question</th>
                  <th className="px-2 py-1 text-left">Options</th>
                  <th className="px-2 py-1 text-left">Answer</th>
                  <th className="px-2 py-1 text-left">Difficulty</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {preview.map((q, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-2 py-1">{i+1}</td>
                    <td className="px-2 py-1">{q.category}</td>
                    <td className="px-2 py-1 max-w-[400px] truncate" title={q.questionText}>{q.questionText}</td>
                    <td className="px-2 py-1 max-w-[300px] truncate" title={(q.options||[]).join(' | ')}>{(q.options||[]).join(' | ')}</td>
                    <td className="px-2 py-1">{q.correctAnswer}</td>
                    <td className="px-2 py-1">{q.difficulty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionBankUploader;
