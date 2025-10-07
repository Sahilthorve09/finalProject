const vm = require('vm');

// Very basic JS runner using Node's vm with timeouts.
// This is suitable for local/dev use only. Do not use in production without stronger sandboxing.
// Expected contract: user writes a function named `solve(input)` that returns output (string/number/array).
// We will JSON.stringify both expected and actual outputs for comparison (after trimming strings).

function normalize(val) {
  if (typeof val === 'string') return val.trim();
  try { return JSON.stringify(val); } catch (_) { return String(val); }
}

async function runJs({ code, tests, timeLimitMs = 2000 }) {
  const results = [];
  const start = Date.now();

  // Wrap user code to capture solve
  const wrapped = `${code}\n;solve;`;

  const context = vm.createContext({ console: { log: () => {} } });
  let solveFn;
  try {
    const script = new vm.Script(wrapped, { timeout: timeLimitMs });
    solveFn = script.runInContext(context, { timeout: timeLimitMs });
    if (typeof solveFn !== 'function') {
      throw new Error('Function solve(input) not found');
    }
  } catch (e) {
    return {
      error: 'compilation-error',
      message: e.message,
      results: [],
      passed: 0,
      total: tests.length,
      timeMs: Date.now() - start
    };
  }

  let passed = 0;
  for (const t of tests) {
    const tStart = Date.now();
    try {
      const actual = solveFn(t.input);
      const ok = normalize(actual) === normalize(t.output);
      passed += ok ? 1 : 0;
      results.push({ input: t.input, expected: t.output, actual, passed: ok, timeMs: Date.now() - tStart });
    } catch (e) {
      results.push({ input: t.input, expected: t.output, error: e.message, passed: false, timeMs: Date.now() - tStart });
    }
    if (Date.now() - start > timeLimitMs * Math.max(1, tests.length)) {
      return { error: 'time-limit', message: 'Time limit exceeded', results, passed, total: tests.length, timeMs: Date.now() - start };
    }
  }

  return { results, passed, total: tests.length, timeMs: Date.now() - start };
}

module.exports = { runJs };
