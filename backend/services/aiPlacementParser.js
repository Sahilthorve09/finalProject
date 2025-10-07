// AI-powered placement message parser using Google Gemini
// Reads API key from process.env.GEMINI_API_KEY
// Returns a minimal Job payload with only required fields

const MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

function normalizeJobType(v) {
  const map = {
    'full-time': 'Full-Time',
    'full time': 'Full-Time',
    'internship': 'Internship',
    'part-time': 'Part-Time',
    'part time': 'Part-Time',
    'contract': 'Contract'
  };
  const s = String(v || '').toLowerCase().trim();
  return map[s] || 'Full-Time';
}

function normalizeWorkMode(v) {
  const s = String(v || '').toLowerCase();
  if (/(remote|wfh|work\s*from\s*home)/.test(s)) return 'Remote';
  if (/(on\s*-?site|onsite|wfo|work\s*from\s*office)/.test(s)) return 'On-Site';
  if (/hybrid/.test(s)) return 'Hybrid';
  return 'Hybrid';
}

function toISODateOrNull(v) {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d) ? null : d.toISOString();
}

function toIntOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

async function parseWithGemini(message) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not set');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;

  const instructions = `You are an information extraction service for campus placement messages.
Return ONLY strict JSON with these exact keys and types, nothing else:
{
  "jobTitle": string | null,
  "companyName": string | null,
  "jobType": "Full-Time" | "Part-Time" | "Internship" | "Contract",
  "workMode": "Remote" | "On-Site" | "Hybrid",
  "location": string | null,
  "jobDescription": string | null,
  "requiredSkills": string[] | null,
  "applicationDeadline": string | null, // ISO-8601 date or null
  "salaryMin": number | null,           // in INR (per annum)
  "salaryMax": number | null,           // in INR (per annum)
  "currency": string | null,            // prefer "INR"
  "jobUrl": string | null
}
Rules:
- If salary is specified in LPA (lakhs per annum), convert to rupees (e.g., 3.5 LPA => 350000).
- If no value is present, use null.
- For jobType, choose the closest from the enumerated set.
- For workMode, choose Remote, On-Site, or Hybrid only.
- applicationDeadline must be an ISO date string if present.
- Do not add extra keys or commentary.`;

  const body = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: instructions },
          { text: '\n\nMessage to parse:\n' + String(message) }
        ]
      }
    ],
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json'
    }
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error: ${res.status} ${errText}`);
  }

  const data = await res.json();
  // Try to locate the JSON payload in candidates
  let text = '';
  try {
    text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  } catch (_) {}
  if (!text) {
    // Some responses might use inline "output_text"
    text = data.output_text || '';
  }
  if (!text) {
    throw new Error('Gemini response had no content');
  }

  let parsed = {};
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    // Attempt to extract JSON block
    const m = text.match(/\{[\s\S]*\}/);
    if (m) parsed = JSON.parse(m[0]); else throw e;
  }

  // Normalize and enforce shape
  const result = {
    jobTitle: (parsed.jobTitle ?? null) || null,
    companyName: (parsed.companyName ?? null) || null,
    jobType: normalizeJobType(parsed.jobType),
    workMode: normalizeWorkMode(parsed.workMode),
    location: parsed.location ?? null,
    jobDescription: parsed.jobDescription ?? null,
    requiredSkills: Array.isArray(parsed.requiredSkills) ? parsed.requiredSkills.filter(Boolean) : null,
    applicationDeadline: toISODateOrNull(parsed.applicationDeadline),
    salaryMin: toIntOrNull(parsed.salaryMin),
    salaryMax: toIntOrNull(parsed.salaryMax),
    currency: parsed.currency || 'INR',
    jobUrl: parsed.jobUrl ?? null
  };

  return result;
}

module.exports = { parseWithGemini };