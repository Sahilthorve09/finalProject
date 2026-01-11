import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const loginSuccessRate = new Rate('login_success_rate');
const riskScoreTrend = new Trend('risk_score');
const authLatency = new Trend('auth_latency');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 20 },   // Warm-up: ramp to 20 users
    { duration: '1m', target: 50 },    // Load: ramp to 50 users
    { duration: '2m', target: 100 },   // Peak: ramp to 100 users
    { duration: '1m', target: 100 },   // Sustain: hold at 100 users
    { duration: '30s', target: 0 },    // Cool-down: ramp down to 0
  ],
  thresholds: {
    'http_req_duration': ['p(95)<500'],         // 95% requests under 500ms
    'http_req_failed': ['rate<0.01'],           // Error rate under 1%
    'login_success_rate': ['rate>0.95'],        // 95% login success
    'risk_score': ['avg<50'],                   // Average risk score < 50
    'auth_latency': ['p(95)<200'],              // 95% auth checks < 200ms
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

// Test data
const users = [
  { email: 'admin@unispider.com', password: '123456', role: 'admin' },
  { email: 'faculty@unispider.com', password: '123456', role: 'faculty' },
  { email: 'student@unispider.com', password: '123456', role: 'student' },
];

export default function () {
  // Select random user
  const user = users[Math.floor(Math.random() * users.length)];

  // Test 1: Login with intelligent access control
  testLogin(user);

  sleep(1);

  // Test 2: Access protected resource (if token obtained)
  if (__ITER > 0) {
    testProtectedAccess(user);
    sleep(0.5);
  }
}

function testLogin(user) {
  const loginPayload = JSON.stringify({
    email: user.email,
    password: user.password,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'k6-load-test/1.0',
    },
  };

  const startTime = Date.now();
  const response = http.post(`${BASE_URL}/api/auth/login`, loginPayload, params);
  const duration = Date.now() - startTime;

  // Check response
  const success = check(response, {
    'login status is 200': (r) => r.status === 200,
    'has token': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.token !== undefined;
      } catch {
        return false;
      }
    },
    'has user data': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.user && body.user.email === user.email;
      } catch {
        return false;
      }
    },
    'has security metadata': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.security && body.security.riskScore !== undefined;
      } catch {
        return false;
      }
    },
    'risk score is valid': (r) => {
      try {
        const body = JSON.parse(r.body);
        const score = body.security?.riskScore;
        return score >= 0 && score <= 100;
      } catch {
        return false;
      }
    },
    'response time under 500ms': () => duration < 500,
  });

  // Record metrics
  loginSuccessRate.add(success);
  authLatency.add(duration);

  if (response.status === 200) {
    try {
      const body = JSON.parse(response.body);
      if (body.security && body.security.riskScore !== undefined) {
        riskScoreTrend.add(body.security.riskScore);
      }
    } catch (e) {
      console.error('Failed to parse login response:', e);
    }
  }
}

function testProtectedAccess(user) {
  // First, get a token
  const loginPayload = JSON.stringify({
    email: user.email,
    password: user.password,
  });

  const loginResponse = http.post(
    `${BASE_URL}/api/auth/login`,
    loginPayload,
    {
      headers: { 'Content-Type': 'application/json' },
    }
  );

  if (loginResponse.status !== 200) return;

  let token;
  try {
    const body = JSON.parse(loginResponse.body);
    token = body.token;
  } catch {
    return;
  }

  // Now test protected endpoint
  const startTime = Date.now();
  const response = http.get(`${BASE_URL}/api/auth/profile`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': 'k6-load-test/1.0',
    },
  });
  const duration = Date.now() - startTime;

  check(response, {
    'protected access status is 200': (r) => r.status === 200,
    'zero-trust check passed': (r) => r.status !== 401,
    'ABAC policy allowed': (r) => r.status !== 403,
    'auth check under 200ms': () => duration < 200,
  });

  authLatency.add(duration);
}

// Summary report
export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'summary.json': JSON.stringify(data),
  };
}

function textSummary(data, options) {
  const indent = options.indent || '';
  let summary = '\n';
  summary += `${indent}=====================================\n`;
  summary += `${indent}  Intelligent Access Control Test\n`;
  summary += `${indent}=====================================\n\n`;

  // HTTP metrics
  summary += `${indent}HTTP Metrics:\n`;
  summary += `${indent}  Requests: ${data.metrics.http_reqs?.values.count || 0}\n`;
  summary += `${indent}  Duration (avg): ${(data.metrics.http_req_duration?.values.avg || 0).toFixed(2)}ms\n`;
  summary += `${indent}  Duration (p95): ${(data.metrics.http_req_duration?.values['p(95)'] || 0).toFixed(2)}ms\n`;
  summary += `${indent}  Failed: ${((data.metrics.http_req_failed?.values.rate || 0) * 100).toFixed(2)}%\n\n`;

  // Custom metrics
  summary += `${indent}Authentication Metrics:\n`;
  summary += `${indent}  Login Success Rate: ${((data.metrics.login_success_rate?.values.rate || 0) * 100).toFixed(2)}%\n`;
  summary += `${indent}  Auth Latency (avg): ${(data.metrics.auth_latency?.values.avg || 0).toFixed(2)}ms\n`;
  summary += `${indent}  Auth Latency (p95): ${(data.metrics.auth_latency?.values['p(95)'] || 0).toFixed(2)}ms\n\n`;

  // Risk score metrics
  summary += `${indent}AI Risk Scoring:\n`;
  summary += `${indent}  Risk Score (avg): ${(data.metrics.risk_score?.values.avg || 0).toFixed(2)}\n`;
  summary += `${indent}  Risk Score (min): ${(data.metrics.risk_score?.values.min || 0).toFixed(2)}\n`;
  summary += `${indent}  Risk Score (max): ${(data.metrics.risk_score?.values.max || 0).toFixed(2)}\n\n`;

  // Threshold results
  summary += `${indent}Threshold Results:\n`;
  const thresholds = data.root_group?.checks || [];
  let passed = 0;
  let failed = 0;

  for (const check of thresholds) {
    if (check.passes > 0) passed++;
    if (check.fails > 0) failed++;
  }

  summary += `${indent}  Passed: ${passed}\n`;
  summary += `${indent}  Failed: ${failed}\n`;
  summary += `${indent}  Status: ${failed === 0 ? '✅ PASS' : '❌ FAIL'}\n\n`;

  return summary;
}
