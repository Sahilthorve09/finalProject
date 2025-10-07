const MONTHS = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function parseLPA(text) {
  // Extract salary as LPA ranges like "3 lpa to 3.5 lpa" or "Sal: 3 lpa"
  const regexRange = /(\d+(?:\.\d+)?)\s*l\s*p\s*a\b\s*(?:to|-)\s*(\d+(?:\.\d+)?)\s*l\s*p\s*a\b/i;
  const matchRange = text.match(regexRange);
  if (matchRange) {
    const min = parseFloat(matchRange[1]);
    const max = parseFloat(matchRange[2]);
    return { salaryMin: Math.round(min * 100000), salaryMax: Math.round(max * 100000), currency: 'INR' };
  }
  const regexSingle = /(?:sal(?:ary)?\s*[:\-]?\s*)?(\d+(?:\.\d+)?)\s*l\s*p\s*a\b/i;
  const matchSingle = text.match(regexSingle);
  if (matchSingle) {
    const val = parseFloat(matchSingle[1]);
    return { salaryMin: Math.round(val * 100000), salaryMax: Math.round(val * 100000), currency: 'INR' };
  }
  return { salaryMin: null, salaryMax: null, currency: 'INR' };
}

function parseWorkMode(text) {
  const lower = text.toLowerCase();
  const hasWFH = /\b(wfh|work\s*from\s*home|remote)\b/.test(lower);
  const hasWFO = /\b(wfo|work\s*from\s*office|on\s*-?site|onsite)\b/.test(lower);
  if (hasWFH && hasWFO) return 'Hybrid';
  if (hasWFH) return 'Remote';
  if (hasWFO) return 'On-Site';
  return null;
}

function parseLocation(text) {
  // Try to catch patterns like "Work from Pune - Kharadi" or city names like Pune, Bangalore
  const workFrom = /work\s*from\s*([^\n\r]+)/i.exec(text);
  if (workFrom) {
    // Clean up trailing parentheses/notes
    return workFrom[1].replace(/\(.*$/,'').trim();
  }
  // Fallback: city list heuristic
  const cities = ['Pune','Bengaluru','Bangalore','Hyderabad','Mumbai','Chennai','Delhi','Gurgaon','Noida','Kolkata','Pune - Kharadi'];
  for (const c of cities) {
    if (new RegExp(`\\b${c.replace(/[-/\\]/g, r=>r)}\\b`, 'i').test(text)) return c;
  }
  return null;
}

function parseJobTitle(text) {
  const m = /job\s*title\s*[:\-]\s*(.+)/i.exec(text);
  if (m) return m[1].trim();
  // Fallback: If message headline contains a role
  const headline = text.split(/\r?\n/)[0];
  if (headline && headline.length < 180) return headline.replace(/^✅\s*/,'').trim();
  return null;
}

function parseCompany(text) {
  const byLine = /virtual\s*campus\s*by\s*([^,\n]+)/i.exec(text);
  if (byLine) return byLine[1].trim();
  const whyJoin = /why\s+join\s+([A-Za-z0-9 &_.-]+)/i.exec(text);
  if (whyJoin) return whyJoin[1].trim();
  const about = /About\s+Company\s*:\s*(.+)/i.exec(text);
  if (about) {
    // Generic description; skip if too generic
    const val = about[1].trim();
    if (!/^it\s+is\s+a\s+/i.test(val)) return val;
  }
  return null;
}

function parseDates(text) {
  // Parse patterns like "23/24 Sept 2025" or "23 Sept 2025"
  const results = [];
  const dayMonthYear = /(\d{1,2})(?:\/(\d{1,2}))?\s*([A-Za-z]{3,9})\s*(\d{4})/g;
  let m;
  while ((m = dayMonthYear.exec(text)) !== null) {
    const d1 = parseInt(m[1], 10);
    const d2 = m[2] ? parseInt(m[2], 10) : null;
    const mon = MONTHS[m[3].toLowerCase()] ?? null;
    const year = parseInt(m[4], 10);
    if (mon != null) {
      results.push(new Date(year, mon, d1));
      if (d2) results.push(new Date(year, mon, d2));
    }
  }
  return results;
}

function parseDeadline(text, fallbackDays = 5) {
  // Try to find explicit deadline
  const dd = /deadline\s*to\s*apply\s*[:\-]?\s*(.+)/i.exec(text);
  if (dd) {
    const val = dd[1].trim();
    // If date-like, attempt Date.parse
    const dateTry = Date.parse(val);
    if (!isNaN(dateTry)) return new Date(dateTry);
  }
  // If "within 1 week" present, set today + 5 days
  if (/within\s*1\s*week/i.test(text)) {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d;
  }
  // Default fallback
  const d = new Date();
  d.setDate(d.getDate() + fallbackDays);
  return d;
}

function extractUrl(text) {
  const m = /(https?:\/\/[\w.-]+\.[\w./?=&%-]+)/i.exec(text);
  return m ? m[1] : null;
}

function pickSkills(text) {
  const keywords = [
    'Python','Git','VSCode','Ubuntu','Windows','Networking','Data Collection','Data Labeling','Annotation','Prompt',
    'Bounding Boxes','Video Analysis','Object Detection','Spatial','Logs','Debugging'
  ];
  const lower = text.toLowerCase();
  const out = [];
  for (const k of keywords) {
    if (lower.includes(k.toLowerCase())) out.push(k);
  }
  // Ensure non-empty array due to model constraint
  return out.length ? out : ['Communication','Teamwork'];
}

function buildDescription(text) {
  // Use the body minus greetings/footer as description
  return text.trim();
}

function parseWorkModeAndLocation(text) {
  const workMode = parseWorkMode(text);
  const location = parseLocation(text);
  // If Hybrid and we have a city after "Work from" parentheses mention
  return { workMode, location };
}

function parsePlacementMessage(message, options = {}) {
  const text = message.replace(/[\u{1F600}-\u{1F64F}]/gu, '').trim();
  const companyName = parseCompany(text);
  const jobTitle = parseJobTitle(text);
  const { salaryMin, salaryMax, currency } = parseLPA(text);
  const { workMode, location } = parseWorkModeAndLocation(text);
  const jobUrl = extractUrl(text);
  const requiredSkills = pickSkills(text);
  const jobDescription = buildDescription(text);
  const potentialDates = parseDates(text);
  const applicationDeadline = parseDeadline(text, options.fallbackDeadlineDays || 5);

  const parsed = {
    jobTitle: jobTitle || 'Placement Opportunity',
    companyName: companyName || 'TBD',
    jobType: 'Full-Time',
    workMode: workMode || 'Hybrid',
    location: location || 'Pune',
    jobDescription,
    responsibilities: null,
    requiredSkills,
    preferredSkills: [],
    qualifications: null,
    eligibleDepartments: null, // Keep open by default
    eligibleYears: null,       // Keep open by default
    minCGPA: null,
    salaryMin,
    salaryMax,
    currency,
    applicationDeadline,
    interviewProcess: null,
    contactEmail: null,
    contactPhone: null,
    jobUrl,
    maxApplications: null,
    status: 'Draft',
    priority: 'Medium',
    featured: false
  };

  const meta = {
    potentialEventDates: potentialDates,
    hints: {
      reason: 'These are interpreted dates from lines like "Online Test Date"; not stored in Job by default.'
    }
  };

  // Confidence heuristic
  let confidence = 0.6;
  if (companyName) confidence += 0.1;
  if (jobTitle) confidence += 0.1;
  if (salaryMin || salaryMax) confidence += 0.05;
  if (workMode) confidence += 0.05;

  return { parsed, meta, confidence: Math.min(confidence, 0.95) };
}

module.exports = { parsePlacementMessage };