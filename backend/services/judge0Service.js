const axios = require('axios');

function getJudge0Config() {
  const host = process.env.JUDGE0_HOST || '';
  const key = process.env.JUDGE0_KEY || '';
  if (!host) {
    return { enabled: false, reason: 'JUDGE0_HOST not configured' };
  }
  return { enabled: true, host: host.replace(/\/$/, ''), key };
}

// Minimal mapping for common languages. Adjust as needed.
// Reference: https://ce.judge0.com (languages endpoint) for IDs
const languageMap = {
  c: 50,        // C (GCC 9.2.0) example
  cpp: 54,      // C++ (GCC 9.2.0)
  'c++': 54,
  java: 62,     // Java (OpenJDK 13)
  python: 71,   // Python (3.8.1)
  py: 71,
  javascript: 63, // JavaScript (Node.js 12.14.0)
  js: 63,
};

function mapLanguageToId(lang) {
  const key = String(lang || '').toLowerCase();
  return languageMap[key] || null;
}

async function submitAndWait({ source, language, stdin = '', expectedOutput = null, timeLimit = 2, memoryLimit = 128 }) {
  const cfg = getJudge0Config();
  if (!cfg.enabled) {
    return { ok: false, error: cfg.reason };
  }
  const language_id = mapLanguageToId(language);
  if (!language_id) {
    return { ok: false, error: `Unsupported language: ${language}` };
  }

  const payload = {
    language_id,
    source_code: source,
    stdin,
    expected_output: expectedOutput,
    cpu_time_limit: timeLimit,
    memory_limit: memoryLimit * 1024,
  };

  const headers = cfg.key ? { 'X-Auth-Token': cfg.key, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };

  try {
    const create = await axios.post(`${cfg.host}/submissions?base64_encoded=false&wait=false`, payload, { headers, timeout: 15000 });
    const token = create.data && (create.data.token || create.data);
    if (!token) return { ok: false, error: 'No token from Judge0' };

    const started = Date.now();
    while (Date.now() - started < 30000) { // 30s max
      await new Promise(r => setTimeout(r, 800));
      const resp = await axios.get(`${cfg.host}/submissions/${token}?base64_encoded=false`, { headers, timeout: 10000 });
      const data = resp.data || {};
      const statusId = data.status && data.status.id;
      if (statusId && statusId >= 3) { // 3: Accepted, 4+: error types
        return { ok: true, data };
      }
    }
    return { ok: false, error: 'Judge0 timeout' };
  } catch (e) {
    return { ok: false, error: e && e.message || 'Judge0 error' };
  }
}

module.exports = { submitAndWait, mapLanguageToId };
