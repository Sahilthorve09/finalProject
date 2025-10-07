const API_BASE = (window.VITE_API_BASE_URL || '/api');

const qs = (sel) => document.querySelector(sel);
const qsa = (sel) => Array.from(document.querySelectorAll(sel));

function fmtPct(n) {
  const v = Number(n || 0);
  if (!Number.isFinite(v)) return '0.00%';
  return v.toFixed(2) + '%';
}
function fmtDate(iso) {
  try { const d = new Date(iso); return d.toLocaleString(); } catch { return String(iso || ''); }
}

async function apiGet(path) {
  const token = localStorage.getItem('authToken');
  if (!token) throw new Error('NO_AUTH');
  const resp = await fetch(path.startsWith('http') ? path : `${API_BASE}${path}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`HTTP ${resp.status} ${t}`);
  }
  return resp.json();
}

async function loadDashboard() {
  const data = await apiGet('/dashboard');
  const placement = data?.data?.placement;
  const leader = data?.data?.leaderboard;

  // Overview
  const ov = placement?.overview || {};
  qs('#statAttempts').textContent = String(ov.attempts ?? '0');
  qs('#statAvg').textContent = fmtPct(ov.averagePercentage);
  qs('#statBest').textContent = fmtPct(ov.bestPercentage);
  qs('#statPass').textContent = fmtPct(ov.passRate);

  // Recent table
  const tbody = qs('#recentTable tbody');
  tbody.innerHTML = '';
  for (const r of (placement?.recentResults || [])) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${(r.examTitle || 'Placement Exam')}</td>
      <td>${fmtPct(r.percentage)}</td>
      <td>${r.passed ? '<span class="pill ok">Passed</span>' : '<span class="pill bad">Failed</span>'}</td>
      <td>${fmtDate(r.createdAt)}</td>
    `;
    tbody.appendChild(tr);
  }

  // Leaderboard (from dashboard payload)
  const ltbody = qs('#leaderTable tbody');
  ltbody.innerHTML = '';
  (leader?.top || []).forEach((row, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${row.name || ('Student #' + row.studentId)}</td>
      <td>${fmtPct(row.avgPercentage)}</td>
      <td>${row.attempts ?? 0}</td>
    `;
    ltbody.appendChild(tr);
  });
  const scope = leader?.scope;
  qs('#leaderScopeInfo').textContent = scope ? `Scope: dept ${scope.departmentId ?? '—'}, year ${scope.year ?? '—'}, range ${scope.range}` : '';
}

async function loadLeaderboardWithFilters() {
  const scope = qs('#scope').value;
  const range = qs('#range').value;
  let url = `/placement-tests/leaderboard?scope=${encodeURIComponent(scope)}&range=${encodeURIComponent(range)}&limit=10`;
  const data = await apiGet(url);

  const ltbody = qs('#leaderTable tbody');
  ltbody.innerHTML = '';
  (data?.data || []).forEach((row, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${row.name || ('Student #' + row.studentId)}</td>
      <td>${fmtPct(row.avgPercentage)}</td>
      <td>${row.attempts ?? 0}</td>
    `;
    ltbody.appendChild(tr);
  });
  qs('#leaderScopeInfo').textContent = `Scope: ${data?.scope}, range: ${data?.range}`;
}

async function bootstrap() {
  const token = localStorage.getItem('authToken');
  if (!token) {
    qs('#authWarning').style.display = '';
    return;
  }
  try {
    await loadDashboard();
  } catch (e) {
    if (String(e?.message).includes('NO_AUTH')) {
      qs('#authWarning').style.display = '';
      return;
    }
    console.error(e);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  bootstrap();
  qs('#refresh').addEventListener('click', async () => {
    try {
      await loadLeaderboardWithFilters();
    } catch (e) {
      console.error(e);
    }
  });
});
