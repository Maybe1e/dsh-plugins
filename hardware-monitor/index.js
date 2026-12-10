import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';

const execAsync = promisify(exec);

export const inject = ['timer', 'webServer'];

export function apply(ctx, config = {}) {
  const interval = config.pollIntervalMs || 3000;
  const enabled = config.enabled !== false;

  let lastMetrics = null;
  let isCollecting = false;
  let cpuBaseline = null;

  // Lightweight async collection
  async function collectMetrics() {
    if (isCollecting) return lastMetrics;
    isCollecting = true;

    try {
      const metrics = {
        timestamp: Date.now(),
        cpu: await getCpuUsage(),
        memory: getMemoryUsage(),
        gpu: await getGpuInfo(),
        platform: os.platform(),
        hostname: os.hostname(),
      };

      lastMetrics = metrics;
      return metrics;
    } finally {
      isCollecting = false;
    }
  }

  // Async CPU usage with caching
  async function getCpuUsage() {
    const cores = os.cpus().length;
    const model = os.cpus()[0]?.model || 'Unknown';

    try {
      if (os.platform() === 'win32') {
        // Use async PowerShell call
        const { stdout } = await execAsync(
          'powershell -NoProfile -Command "(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average"',
          { timeout: 2000 }
        );
        const usage = parseInt(stdout.trim(), 10);
        return {
          usage: isNaN(usage) ? 0 : usage,
          cores,
          model,
          loadAvg: os.loadavg(),
        };
      }
    } catch (e) {
      // Fallback to delta sampling
      return getCpuUsageDelta(cores, model);
    }

    return getCpuUsageDelta(cores, model);
  }

  // Delta sampling fallback (async)
  function getCpuUsageDelta(cores, model) {
    const cpus = os.cpus();
    let totalIdle = 0, totalTick = 0;

    for (const cpu of cpus) {
      for (const type in cpu.times) totalTick += cpu.times[type];
      totalIdle += cpu.times.idle;
    }

    if (cpuBaseline) {
      const idleDiff = totalIdle - cpuBaseline.idle;
      const tickDiff = totalTick - cpuBaseline.tick;
      if (tickDiff > 0) {
        const usage = Math.round(((tickDiff - idleDiff) / tickDiff) * 100);
        cpuBaseline = { idle: totalIdle, tick: totalTick };
        return {
          usage: Math.min(100, Math.max(0, usage)),
          cores,
          model,
          loadAvg: os.loadavg(),
        };
      }
    }

    cpuBaseline = { idle: totalIdle, tick: totalTick };
    return { usage: 0, cores, model, loadAvg: os.loadavg() };
  }

  // Memory usage (synchronous, fast)
  function getMemoryUsage() {
    const total = os.totalmem();
    const free = os.freemem();
    const used = total - free;
    return {
      total,
      free,
      used,
      usagePercent: (used / total) * 100,
    };
  }

  // Async GPU info with caching
  let gpuCache = null;
  let gpuCacheTime = 0;
  const GPU_CACHE_TTL = 5000; // 5 seconds

  async function getGpuInfo() {
    const now = Date.now();
    if (gpuCache && now - gpuCacheTime < GPU_CACHE_TTL) {
      return gpuCache;
    }

    try {
      if (os.platform() === 'win32') {
        const { stdout } = await execAsync(
          'nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu --format=csv,noheader,nounits',
          { timeout: 2000 }
        );

        const gpus = stdout.trim().split('\n').map(line => {
          const parts = line.split(',').map(s => s.trim());
          return {
            name: parts[0],
            utilization: parseFloat(parts[1]) || 0,
            memoryUsed: parseInt(parts[2], 10) || 0,
            memoryTotal: parseInt(parts[3], 10) || 0,
            temperature: parseInt(parts[4], 10) || 0,
            vendor: 'nvidia',
          };
        });

        gpuCache = gpus;
        gpuCacheTime = now;
        return gpus;
      }
    } catch (e) {
      // No GPU or nvidia-smi not available
    }

    gpuCache = [];
    gpuCacheTime = now;
    return [];
  }

  // Initialize
  collectMetrics();

  // ---- Local LLM gateway control: status + release ----
  // Base URL of the local gateway exposing /v1/status and /v1/unload
  // (config `llmBaseUrl`, e.g. 'http://127.0.0.1:8080'). An empty value
  // disables the feature: llm-status reports configured:false (the panel
  // hides its LLM row) and release answers 503.
  const llmBaseUrl = (typeof config.llmBaseUrl === 'string' ? config.llmBaseUrl : '').trim().replace(/\/+$/u, '');
  const LLM_STATUS_URL = llmBaseUrl === '' ? '' : llmBaseUrl + '/v1/status';
  const LLM_UNLOAD_URL = llmBaseUrl === '' ? '' : llmBaseUrl + '/v1/unload';

  function fetchWithTimeout(url, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
  }

  async function getLlmStatus() {
    if (llmBaseUrl === '') return { configured: false, reachable: false };
    try {
      const res = await fetchWithTimeout(LLM_STATUS_URL, { method: 'GET' }, 2500);
      if (!res.ok) return { reachable: false, error: `HTTP ${res.status}` };
      const d = await res.json();
      return {
        reachable: true,
        engine: d.engine || null,
        model: d.model || null,
        loaded: !!d.loaded,
        loading: !!d.loading,
        asleep: !!d.asleep,
      };
    } catch (e) {
      const msg = e && e.name === 'AbortError' ? 'timeout' : String((e && e.message) || e);
      return { reachable: false, error: msg };
    }
  }

  // Set up periodic updates (async, non-blocking)
  if (enabled) {
    ctx.effect(() => {
      const cleanup = ctx.timer.interval(() => {
        collectMetrics();
      }, interval);
      return cleanup;
    });
  }

  // Register HTTP endpoints using webServer handler mode (supports all methods)
  ctx.effect(() => {
    // Metrics endpoint (GET only)
    const disposeMetrics = ctx.webServer.register({
      kind: 'exact',
      path: '/api/hardware-monitor/metrics',
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          res.writeHead(405, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        const metrics = lastMetrics || await collectMetrics();
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=1',
        });
        res.end(JSON.stringify(metrics));
      },
    });

    // Restart endpoint (POST only)
    const disposeRestart = ctx.webServer.register({
      kind: 'exact',
      path: '/api/hardware-monitor/restart',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        const restartScript = typeof config.restartScriptPath === 'string' ? config.restartScriptPath.trim() : '';
        if (restartScript === '') {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'restartScriptPath is not configured' }));
          return;
        }

        try {
          // Launch the detached restart script via WMI so it survives DSH's
          // own exit. Point Win32_Process.Create at a tiny launcher .cmd that
          // in turn runs the real restart script; this avoids fragile nested
          // quoting. Windows-only: set `restartScriptPath` in the profile's
          // cordis.patch.yml to enable this endpoint.
          const quoted = restartScript.replace(/'/gu, "''");
          const { stdout } = await execAsync(
            'powershell -NoProfile -Command "(Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=\'' + quoted + '\'}).ProcessId"',
            { timeout: 5000 }
          );

          const processId = parseInt(stdout.trim(), 10);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: true,
            message: 'Restart initiated',
            processId: isNaN(processId) ? null : processId,
          }));
        } catch (e) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            error: e.message,
          }));
        }
      },
    });
    // LLM status endpoint (GET only): proxies the local gateway's /v1/status
    const disposeLlmStatus = ctx.webServer.register({
      kind: 'exact',
      path: '/api/hardware-monitor/llm-status',
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          res.writeHead(405, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        const status = await getLlmStatus();
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        });
        res.end(JSON.stringify(status));
      },
    });

    // Release endpoint (POST only): ask the gateway to unload the loaded
    // model now. The gateway server stays up; the next request reloads the
    // model automatically, so callers see no behavior change beyond a slow
    // first reply.
    const disposeRelease = ctx.webServer.register({
      kind: 'exact',
      path: '/api/hardware-monitor/release-llm',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        if (llmBaseUrl === '') {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'llmBaseUrl is not configured' }));
          return;
        }
        try {
          const r = await fetchWithTimeout(LLM_UNLOAD_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
          }, 45000);
          const text = await r.text();
          let body = {};
          try { body = JSON.parse(text); } catch (e) { /* non-JSON body */ }
          if (r.status === 200) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, status: body.status || 'unloaded' }));
            return;
          }
          if (r.status === 409) {
            res.writeHead(409, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, error: 'busy', message: 'LLM is serving a request; retry when idle' }));
            return;
          }
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: `upstream HTTP ${r.status}`, detail: text.slice(0, 300) }));
        } catch (e) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: String((e && e.message) || e) }));
        }
      },
    });

    // Release all routes on unload so a plugin reload can re-register them
    // without a duplicate-route collision.
    return () => {
      disposeMetrics();
      disposeRestart();
      disposeLlmStatus();
      disposeRelease();
    };
  });
}