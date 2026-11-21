/**
 * Demo sandbox for the coding round. Runs a JavaScript `solve` function against test cases
 * inside a throwaway Web Worker with no network, and kills it after a time limit.
 *
 * In production this is replaced by Judge0 running in Docker on the server, which supports
 * every language and keeps hidden test cases off the client. Swap runTests() for a call to
 * the API; the result shape stays the same.
 */
import type { TestCase } from '../domain/types'

export interface TestResult {
  id: string
  pass: boolean
  hidden: boolean
  got?: string
  expected?: string
  error?: string
  ms: number
}

export interface RunResult {
  results: TestResult[]
  passed: number
  total: number
  runtimeMs: number
  error?: string
}

const WORKER = `
self.fetch = undefined; self.XMLHttpRequest = undefined; self.importScripts = undefined; self.WebSocket = undefined;
self.onmessage = (e) => {
  const { code, tests } = e.data;
  let solve;
  try {
    solve = new Function(code + '\\n;return typeof solve === "function" ? solve : undefined;')();
  } catch (err) {
    self.postMessage({ fatal: 'Your code did not compile: ' + err.message });
    return;
  }
  if (!solve) { self.postMessage({ fatal: 'Define a function called solve.' }); return; }
  const results = tests.map((t) => {
    const t0 = performance.now();
    try {
      const got = solve(structuredClone(t.input));
      const ms = performance.now() - t0;
      const g = JSON.stringify(got), x = JSON.stringify(t.expected);
      return { id: t.id, pass: g === x, got: g, ms };
    } catch (err) {
      return { id: t.id, pass: false, error: String(err && err.message || err), ms: performance.now() - t0 };
    }
  });
  self.postMessage({ results });
};
`

let url: string | null = null

export function runTests(code: string, tests: TestCase[], timeoutMs = 2500): Promise<RunResult> {
  url ??= URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }))
  const worker = new Worker(url)
  const started = performance.now()
  return new Promise((resolve) => {
    const finish = (r: RunResult) => {
      clearTimeout(timer)
      worker.terminate()
      resolve(r)
    }
    const timer = setTimeout(
      () =>
        finish({
          results: tests.map((t) => ({ id: t.id, pass: false, hidden: t.hidden, error: 'Time limit exceeded', ms: timeoutMs })),
          passed: 0,
          total: tests.length,
          runtimeMs: timeoutMs,
          error: `Stopped after ${timeoutMs / 1000} seconds. Look for an endless loop.`,
        }),
      timeoutMs,
    )
    worker.onmessage = (e: MessageEvent<{ fatal?: string; results?: Omit<TestResult, 'hidden'>[] }>) => {
      if (e.data.fatal) {
        finish({ results: [], passed: 0, total: tests.length, runtimeMs: 0, error: e.data.fatal })
        return
      }
      const results = (e.data.results ?? []).map((r) => {
        const t = tests.find((x) => x.id === r.id)!
        return { ...r, hidden: t.hidden, expected: t.hidden ? undefined : JSON.stringify(t.expected), got: t.hidden ? undefined : r.got }
      })
      finish({ results, passed: results.filter((r) => r.pass).length, total: tests.length, runtimeMs: Math.round(performance.now() - started) })
    }
    worker.onerror = (e) => finish({ results: [], passed: 0, total: tests.length, runtimeMs: 0, error: e.message })
    worker.postMessage({ code, tests: tests.map((t) => ({ id: t.id, input: t.input, expected: t.expected })) })
  })
}
