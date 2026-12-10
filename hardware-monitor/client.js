window.__ModuleLoader__.load({
  id: '@local/hardware-monitor',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    // Design tokens
    const BASE = {
      container: { position: 'fixed', bottom: '16px', right: '16px', zIndex: 1000, fontSize: '11px' },
      panel: { position: 'relative', overflow: 'hidden', padding: '8px 12px', minWidth: '200px' },
      header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', paddingBottom: '5px' },
      title: { fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1.5px', opacity: 0.7 },
      button: { cursor: 'pointer', padding: '4px 8px', fontSize: '10px', border: 'none', background: 'transparent', borderRadius: '4px', transition: 'opacity 0.15s ease' },
      metric: { display: 'flex', flexDirection: 'column', gap: '1px', marginBottom: '2px' },
      metricLine: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' },
      metricSub: { fontSize: '9px', fontVariantNumeric: 'tabular-nums', opacity: 0.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      label: { fontSize: '10px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', opacity: 0.6 },
      value: { fontWeight: 600, fontVariantNumeric: 'tabular-nums', fontSize: '13px', transition: 'color 0.4s ease' },
      valueHigh: { fontWeight: 700, fontSize: '14px' },
      bar: { height: '3px', marginBottom: '6px', overflow: 'hidden', borderRadius: '2px' },
      barFill: { height: '100%', transition: 'transform 0.3s ease', borderRadius: '2px', transformOrigin: 'left' },
      subInfo: { fontSize: '9px', marginBottom: '6px', fontVariantNumeric: 'tabular-nums', opacity: 0.5 },
      footer: { fontSize: '9px', marginTop: '4px', paddingTop: '4px', opacity: 0.4 },
      pill: { cursor: 'pointer', display: 'flex', gap: '10px', alignItems: 'center', padding: '7px 14px', fontSize: '10px', fontWeight: 600, fontVariantNumeric: 'tabular-nums', borderRadius: '99px', transition: 'box-shadow 0.2s ease, transform 0.15s ease' },
      statusPill: { padding: '8px 14px', fontSize: '11px', display: 'flex', gap: '8px', alignItems: 'center' },
    };

    const SEMANTIC = {
      ok: 'var(--dsw-alias-success, #10b981)',
      warn: 'var(--dsw-alias-warning, #f59e0b)',
      danger: 'var(--dsw-alias-danger, #ef4444)',
    };

    function statusColor(percent) {
      if (percent < 50) return SEMANTIC.ok;
      if (percent < 80) return SEMANTIC.warn;
      return SEMANTIC.danger;
    }

    function formatBytes(bytes) {
      if (!bytes || bytes <= 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
      return `${Math.round((bytes / Math.pow(k, i)) * 10) / 10} ${sizes[i]}`;
    }

    // Style definitions: BASE + per-style delta
    const STYLES = {
      material: {
        container: { fontFamily: 'Roboto, system-ui, sans-serif' },
        panel: { background: 'var(--dsw-alias-bg-layer-1, #fff)', border: '1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08))', borderRadius: '12px', color: 'var(--dsw-alias-label-primary, #1a1a1a)', boxShadow: '0 1px 2px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.08)' },
        header: { borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.06))' },
        title: { color: 'var(--dsw-alias-label-primary, #1a1a1a)' },
        button: { background: 'transparent', border: 'none', color: 'var(--dsw-alias-label-secondary, #666)', borderRadius: '4px' },
        label: { color: 'var(--dsw-alias-label-secondary, #666)' },
        value: { color: 'var(--dsw-alias-label-primary, #1a1a1a)' },
        bar: { background: 'var(--dsw-alias-bg-layer-2, #f0f0f0)', borderRadius: '3px' },
        barFill: { borderRadius: '2px', background: 'var(--dsw-alias-accent-primary, #6366f1)' },
        subInfo: { color: 'var(--dsw-alias-label-secondary, #888)' },
        footer: { color: 'var(--dsw-alias-label-secondary, #888)', borderTop: '1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.06))', paddingTop: '5px', marginTop: '5px' },
        pill: { background: 'var(--dsw-alias-bg-layer-1, #fff)', border: '1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08))', borderRadius: '20px', color: 'var(--dsw-alias-label-primary, #1a1a1a)', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' },
      },
    };

    // Resolve style tokens (memoized by style key)
    const resolvedStyles = new Map();
    function resolveStyle(styleKey) {
      if (resolvedStyles.has(styleKey)) return resolvedStyles.get(styleKey);
      const delta = STYLES[styleKey];
      const out = {};
      for (const key of Object.keys(BASE)) out[key] = { ...BASE[key] };
      for (const [slot, values] of Object.entries(delta)) {
        out[slot] = { ...(out[slot] || BASE[slot] || {}), ...values };
      }
      resolvedStyles.set(styleKey, out);
      return out;
    }

    // CSS
    const CSS = `
      .hm-focusable:focus-visible {
        outline: 2px solid var(--dsw-alias-accent-primary, #6366f1);
        outline-offset: 2px;
      }
      .hm-btn:hover { opacity: 0.85; }
    .hm-pill:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.12); transform: translateY(-1px); }
    .hm-pill:active { transform: scale(0.98); }
      .hm-btn:active { opacity: 0.7; transform: scale(0.94); }
      .hm-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      @media (prefers-reduced-motion: reduce) {
        * { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; }
      }
    `;

    // Shared components
    const ProgressBar = React.memo(function ProgressBar({ percent, style }) {
      const color = statusColor(percent);
      const pct = Math.max(0, Math.min(100, percent));
      return h('div', {
        style: style.bar,
        role: 'progressbar',
        'aria-valuenow': Math.round(pct),
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-label': `${Math.round(pct)} percent`,
      },
        h('div', { style: { ...style.barFill, background: color, transform: `scaleX(${pct / 100})`, width: '100%' } })
      );
    });

    const MetricRow = React.memo(function MetricRow({ label, percent, value, sub, extra, style }) {
      const color = statusColor(percent);
      const high = percent >= 80;
      const valueStyle = high
        ? { ...style.value, ...style.valueHigh, color }
        : { ...style.value, color };
      return h('div', { style: style.metric }, [
        h('div', { key: 'line', style: style.metricLine }, [
          h('span', { key: 'l', style: style.label }, label),
          h('span', { key: 'r', style: { display: 'flex', gap: '6px', alignItems: 'baseline' } }, [
            h('span', { key: 'v', style: valueStyle }, value != null ? value : `${Math.round(percent)}%`),
            extra || null,
          ]),
        ]),
        sub ? h('div', { key: 's', style: style.metricSub }, sub) : null,
      ]);
    });

    // Main component
    const POLL_MS = 3000;
    const STYLE_KEY = 'hm-style';
    const COLLAPSE_KEY = 'hm-collapsed';

    function HardwareMonitor() {
      const [metrics, setMetrics] = React.useState(null);
      const [error, setError] = React.useState(null);
      const [collapsed, setCollapsed] = React.useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
      const [style] = React.useState(() => {
        const s = localStorage.getItem(STYLE_KEY);
        return STYLES[s] ? s : 'material';
      });
      const [restarting, setRestarting] = React.useState(false);
      const [confirmRestart, setConfirmRestart] = React.useState(false);
      const [llm, setLlm] = React.useState(null);
      const [releasing, setReleasing] = React.useState(false);
      const [confirmRelease, setConfirmRelease] = React.useState(false);
      const [llmNote, setLlmNote] = React.useState(null);
      const tokens = resolveStyle(style);

      // Persist style preference
      React.useEffect(() => { localStorage.setItem(STYLE_KEY, style); }, [style]);

      // Polling with visibility awareness
      const fetchMetrics = React.useCallback(async () => {
        try {
          const res = await fetch('/api/hardware-monitor/metrics');
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          setMetrics(data);
          setError(null);
        } catch (e) {
          setError(e.message || 'Fetch failed');
        }
      }, []);

      // LLM gateway status (local gateway /v1/status, proxied by the host plugin)
      const fetchLlmStatus = React.useCallback(async () => {
        try {
          const res = await fetch('/api/hardware-monitor/llm-status');
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          setLlm(await res.json());
        } catch {
          setLlm({ reachable: false, error: 'unreachable' });
        }
      }, []);

      React.useEffect(() => {
        let timer = null;
        const tick = () => { fetchMetrics(); fetchLlmStatus(); };
        const start = () => {
          stop();
          tick();
          timer = setInterval(tick, POLL_MS);
        };
        const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
        const onVisibility = () => {
          if (document.hidden) stop();
          else start();
        };
        start();
        document.addEventListener('visibilitychange', onVisibility);
        return () => { stop(); document.removeEventListener('visibilitychange', onVisibility); };
      }, [fetchMetrics, fetchLlmStatus]);

      const handleRetry = React.useCallback(() => {
        setError(null);
        fetchMetrics();
      }, [fetchMetrics]);

      const handleRestart = React.useCallback(async () => {
        if (restarting) return;
        setConfirmRestart(false);
        setRestarting(true);
        try {
          const res = await fetch('/api/hardware-monitor/restart', { method: 'POST' });
          const result = await res.json();
          if (result && result.success) return;
          setRestarting(false);
          setError((result && result.error) || 'Restart failed');
        } catch {
          // Connection drop expected during shutdown
        }
      }, [restarting]);

      const handleRelease = React.useCallback(async () => {
        if (releasing) return;
        setConfirmRelease(false);
        setReleasing(true);
        setLlmNote(null);
        try {
          const res = await fetch('/api/hardware-monitor/release-llm', { method: 'POST' });
          const result = await res.json();
          if (result && result.success) {
            setLlm((prev) => ({ ...(prev || {}), reachable: true, loaded: false, loading: false }));
          } else {
            setLlmNote((result && (result.message || result.error)) || 'release failed');
          }
        } catch {
          setLlmNote('release failed');
        } finally {
          setReleasing(false);
        }
      }, [releasing]);

      const toggleCollapsed = React.useCallback((next) => {
        setCollapsed(next);
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      }, []);

      // Loading state
      if (!metrics && !error) {
        return h('div', { style: tokens.container },
          h('div', {
            style: { ...tokens.statusPill, ...tokens.pill, opacity: 0.7 },
            role: 'status',
          }, 'Loading...')
        );
      }

      // Error state
      if (error && !metrics) {
        return h('div', { style: tokens.container },
          h('div', {
            style: { ...tokens.statusPill, ...tokens.pill, borderColor: SEMANTIC.danger, color: SEMANTIC.danger },
            role: 'alert',
          }, [
            h('span', { key: 'msg' }, `Error: ${error}`),
            h('button', {
              key: 'retry',
              type: 'button',
              className: 'hm-focusable hm-btn',
              style: { ...tokens.button, marginLeft: '8px' },
              onClick: handleRetry,
              'aria-label': 'Retry loading metrics',
            }, 'Retry'),
          ])
        );
      }

      // Collapsed pill
      if (collapsed && metrics) {
        const cpuPct = Math.round(metrics.cpu.usage);
        const memPct = Math.round(metrics.memory.usagePercent);
        return h('div', { style: tokens.container },
          h('div', {
            className: 'hm-focusable hm-pill',
            style: tokens.pill,
            role: 'button',
            tabIndex: 0,
            'aria-label': `Expand hardware monitor. CPU ${cpuPct} percent, memory ${memPct} percent`,
            onClick: () => toggleCollapsed(false),
            onKeyDown: (e) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCollapsed(false); }
            },
          }, [
            h('span', { key: 'c', style: { color: statusColor(cpuPct) } }, `CPU ${cpuPct}%`),
            h('span', { key: 'm', style: { color: statusColor(memPct) } }, `MEM ${memPct}%`),
          ])
        );
      }

      // Expanded panel
      const { cpu, memory, gpu } = metrics;
      const cpuPercent = Math.round(cpu.usage);
      const memPercent = Math.round(memory.usagePercent);
      const g = gpu && gpu[0];
      const gpuPercent = g ? Math.round(g.utilization) : 0;
      const vramPercent = g && g.memoryTotal > 0 ? (g.memoryUsed / g.memoryTotal) * 100 : 0;

      const errorBanner = error && h('div', {
        role: 'alert',
        style: { ...tokens.subInfo, color: SEMANTIC.danger, display: 'flex', gap: '8px', alignItems: 'center' },
      }, [
        h('span', { key: 'm' }, 'Update failed'),
        h('button', {
          key: 'r',
          type: 'button',
          className: 'hm-focusable hm-btn',
          style: { ...tokens.button, padding: '2px 8px', fontSize: '10px' },
          onClick: handleRetry,
        }, 'Retry'),
      ]);

      return h('div', { style: tokens.container },
        h('div', { style: tokens.panel }, [
          h('div', { key: 'header', style: tokens.header }, [
            h('span', { key: 'title', style: tokens.title }, 'SYS MONITOR'),
            h('div', { key: 'controls', style: { display: 'flex', gap: '6px', alignItems: 'center' } }, [
              h('button', {
                key: 'min',
                type: 'button',
                className: 'hm-focusable hm-btn',
                style: tokens.button,
                onClick: () => toggleCollapsed(true),
                'aria-label': 'Minimize monitor',
                title: 'Minimize',
              }, '_'),
              confirmRestart
                ? h('button', {
                    key: 'restart-confirm',
                    type: 'button',
                    className: 'hm-focusable hm-btn',
                    style: { ...tokens.button, background: SEMANTIC.danger, color: '#fff', border: 'none' },
                    onClick: handleRestart,
                    onBlur: () => setConfirmRestart(false),
                    'aria-label': 'Confirm restart: click again to restart DSH',
                  }, 'Sure?')
                : h('button', {
                    key: 'restart',
                    type: 'button',
                    className: 'hm-focusable hm-btn',
                    style: { ...tokens.button, color: restarting ? SEMANTIC.warn : tokens.button.color },
                    onClick: () => setConfirmRestart(true),
                    disabled: restarting,
                    'aria-label': restarting ? 'Restarting' : 'Restart DSH (requires confirmation)',
                    title: restarting ? 'Restarting...' : 'Restart DSH',
                  }, restarting ? '...' : 'R'),
            ]),
          ]),

          h('div', {
            key: 'live',
            'aria-live': 'polite',
            'aria-atomic': 'true',
            style: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap' },
          }, `CPU ${cpuPercent} percent, memory ${memPercent} percent${g ? `, GPU ${gpuPercent} percent${g.memoryTotal > 0 ? `, VRAM ${Math.round(vramPercent)} percent` : ''}${g.temperature > 0 ? `, temperature ${g.temperature} Celsius` : ''}` : ''}`),

          errorBanner,

          h(MetricRow, { key: 'cpu', label: 'CPU', percent: cpuPercent, style: tokens }),
          h(ProgressBar, { key: 'cpu-bar', percent: cpuPercent, style: tokens }),
          h(MetricRow, {
            key: 'mem', label: 'MEM', percent: memPercent, style: tokens,
            sub: `${formatBytes(memory.used)} / ${formatBytes(memory.total)}`,
          }),
          h(ProgressBar, { key: 'mem-bar', percent: memPercent, style: tokens }),

          g && h('div', { key: 'gpu' }, [
            h(MetricRow, {
              key: 'gpu-m', label: 'GPU', percent: gpuPercent, style: tokens,
              // Temperature rides on the GPU row as a threshold-colored value,
              // keeping the panel one bar shorter.
              extra: g.temperature > 0
                ? h('span', {
                    key: 't',
                    style: { fontSize: '10px', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: statusColor(g.temperature) },
                  }, `${g.temperature} °C`)
                : null,
            }),
            h(ProgressBar, { key: 'gpu-bar', percent: gpuPercent, style: tokens }),
          ]),
          g && g.memoryTotal > 0 && h('div', { key: 'vram' }, [
            h(MetricRow, {
              key: 'vram-m', label: 'VRAM', percent: vramPercent, style: tokens,
              sub: `${formatBytes(g.memoryUsed * 1024 * 1024)} / ${formatBytes(g.memoryTotal * 1024 * 1024)}`,
            }),
            h(ProgressBar, { key: 'vram-bar', percent: vramPercent, style: tokens }),
          ]),

          // The LLM row hides itself when the host reports the gateway
          // feature as not configured (empty `llmBaseUrl`).
          llm !== null && llm.configured === false ? null : (() => {
            const st = !llm ? 'unknown'
              : !llm.reachable ? 'offline'
              : llm.loading ? 'loading'
              : llm.loaded ? 'loaded'
              : 'unloaded';
            const stColor = st === 'loaded' ? SEMANTIC.ok
              : st === 'loading' ? SEMANTIC.warn
              : st === 'offline' ? SEMANTIC.danger
              : tokens.value.color;
            return h('div', {
              key: 'llm',
              style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '3px', paddingTop: '5px', borderTop: '1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.06))' },
            }, [
              h('span', { key: 'l', style: tokens.label }, 'LLM'),
              h('span', { key: 'v', style: { ...tokens.value, fontSize: '11px', color: stColor } }, `Qwen4 ${st}`),
              confirmRelease
                ? h('button', {
                    key: 'rel-confirm',
                    type: 'button',
                    className: 'hm-focusable hm-btn',
                    style: { ...tokens.button, background: SEMANTIC.danger, color: '#fff', border: 'none', fontSize: '9px' },
                    onClick: handleRelease,
                    onBlur: () => setConfirmRelease(false),
                    'aria-label': 'Confirm release: click again to unload Qwen4',
                  }, 'Sure?')
                : h('button', {
                    key: 'rel',
                    type: 'button',
                    className: 'hm-focusable hm-btn',
                    style: { ...tokens.button, fontSize: '9px', color: (llm && llm.loaded) ? SEMANTIC.warn : tokens.button.color },
                    onClick: () => setConfirmRelease(true),
                    disabled: releasing || !(llm && llm.loaded),
                    'aria-label': 'Release the loaded Qwen4 model',
                    title: (llm && llm.loaded) ? 'Unload Qwen4 now; the next request reloads it' : 'Qwen4 is not loaded',
                  }, releasing ? '...' : 'UNLOAD'),
              llmNote ? h('span', { key: 'n', style: { ...tokens.subInfo, margin: '0', color: SEMANTIC.danger, width: '100%' } }, llmNote) : null,
            ]);
          })(),

          h('div', { key: 'footer', style: tokens.footer },
            metrics.hostname),
        ])
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.effect(() => {
          const styleEl = document.createElement('style');
          styleEl.id = 'hardware-monitor-styles';
          styleEl.textContent = CSS;
          document.head.appendChild(styleEl);
          return () => {
            if (document.head.contains(styleEl)) document.head.removeChild(styleEl);
          };
        });

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'hardware-monitor',
          order: 100,
          label: 'Hardware Monitor',
        }, HardwareMonitor));
      },
    };
  },
});
