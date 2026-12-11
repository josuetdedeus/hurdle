import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { invoke } from '@forge/bridge';

interface HealthPayload {
  ok: boolean;
  app: string;
  version: string;
  timestamp: string;
  capabilities: {
    hasJira: boolean;
    hasConfluence: boolean;
    moduleKey: string;
    projectKey?: string;
    issueKey?: string;
    contentId?: string;
    spaceKey?: string;
  };
}

function App() {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    invoke<HealthPayload>('getHealth')
      .then((res) => setHealth(res))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  return (
    <div
      style={{
        padding: '20px 24px',
        background: '#0b0f17',
        color: '#e5e9f0',
        minHeight: '140px',
        border: '1px solid #1e293b',
        borderRadius: '10px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 700, letterSpacing: '0.08em', fontSize: 14 }}>HURDLE</span>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>IC Stress-Testing &amp; Ship Gate</span>
        </div>
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '3px 8px',
            borderRadius: 999,
            background: health?.ok ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.14)',
            color: health?.ok ? '#34d399' : '#fbbf24',
            border: `1px solid ${health?.ok ? 'rgba(16,185,129,0.35)' : 'rgba(245,158,11,0.35)'}`,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {health?.ok ? `ONLINE v${health.version}` : error ? 'ERROR' : 'CONNECTING'}
        </span>
      </div>

      {error && (
        <div style={{ fontSize: 12, color: '#f87171', fontFamily: 'monospace' }}>{error}</div>
      )}

      {health && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 10,
            fontSize: 12,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <div style={{ background: '#111827', padding: '10px 12px', borderRadius: 8, border: '1px solid #1f2937' }}>
            <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>SURFACE</div>
            <div style={{ fontFamily: 'monospace' }}>{health.capabilities.moduleKey}</div>
          </div>
          <div style={{ background: '#111827', padding: '10px 12px', borderRadius: 8, border: '1px solid #1f2937' }}>
            <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>CONTEXT</div>
            <div style={{ fontFamily: 'monospace' }}>
              {health.capabilities.issueKey ?? health.capabilities.projectKey ?? health.capabilities.spaceKey ?? 'Global'}
            </div>
          </div>
          <div style={{ background: '#111827', padding: '10px 12px', borderRadius: 8, border: '1px solid #1f2937' }}>
            <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>CHAPTER 1</div>
            <div style={{ color: '#34d399' }}>Baseline Connected</div>
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
