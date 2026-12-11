import React, { useState } from 'react';
import { sliderBoundsForUnit } from '../format';
import type {
  MacroShockPreset,
  ShockDelta,
  SimulationResult,
  ThesisBundle,
} from '../types';

interface ShockLabRailProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  presets: MacroShockPreset[];
  shocks: Record<string, ShockDelta>;
  confluenceAvailable: boolean;
  busyAction: string | null;
  onChangeShock: (shock: ShockDelta | null, nodeKey: string) => void;
  onApplyPreset: (preset: MacroShockPreset) => void;
  onResetSliders: () => void;
  onCommitScenario: (note: string, postComment: boolean) => void;
  onPullConfluence: () => void;
  onPushConfluence: () => void;
  onHoverNode: (key: string | null) => void;
}

export const ShockLabRail: React.FC<ShockLabRailProps> = ({
  bundle,
  activeResult,
  presets,
  shocks,
  confluenceAvailable,
  busyAction,
  onChangeShock,
  onApplyPreset,
  onResetSliders,
  onCommitScenario,
  onPullConfluence,
  onPushConfluence,
  onHoverNode,
}) => {
  const [note, setNote] = useState('');
  const [postComment, setPostComment] = useState(true);
  const [copiedRovo, setCopiedRovo] = useState(false);

  const activeShockList = Object.values(shocks).filter(
    (s) => Math.abs(s.delta) > 1e-9,
  );
  const hasShocks = activeShockList.length > 0;
  const sliderNodes = bundle.graph.nodes.slice(0, 5);

  const rovoPrompt = `Use Hurdle to check ${bundle.meta.code}, run a +6% FX shock and +100 bps WACC stress test, and list the top due-diligence risks.`;

  const copyRovoPrompt = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(rovoPrompt).catch(() => {});
    }
    setCopiedRovo(true);
    setTimeout(() => setCopiedRovo(false), 1800);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Shock Lab Controls */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="card-title">Shock Lab</span>
            {hasShocks && (
              <span className="pill pill-accent">
                {activeShockList.length} live
              </span>
            )}
          </div>
          {hasShocks && (
            <button className="btn btn-xs btn-ghost" onClick={onResetSliders}>
              Reset
            </button>
          )}
        </div>

        <div className="card-body">
          {/* 1-Click Institutional Presets */}
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>
            1-Click Macro Stress Presets
          </div>
          <div className="preset-grid">
            {presets.map((preset) => (
              <button
                key={preset.id}
                className="btn"
                style={{ justifyContent: 'flex-start', padding: '0 9px', fontSize: 11.5 }}
                onClick={() => onApplyPreset(preset)}
                title={preset.description}
              >
                {preset.shortLabel}
              </button>
            ))}
          </div>

          {/* Interactive Sliders */}
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
            Interactive Assumption Shocks
          </div>

          <div>
            {sliderNodes.map((node) => {
              const cfg = sliderBoundsForUnit(node.baseValue, node.unit);
              const cur = shocks[node.key]?.delta ?? 0;
              const isMoved = Math.abs(cur) > 1e-9;

              return (
                <div
                  key={node.key}
                  className="slider-row"
                  onMouseEnter={() => onHoverNode(node.key)}
                  onMouseLeave={() => onHoverNode(null)}
                >
                  <div className="slider-head">
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{node.label}</span>
                    <span
                      className="mono"
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: isMoved ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                    >
                      {isMoved ? cfg.formatDelta(cur) : '0'}
                    </span>
                  </div>
                  <input
                    type="range"
                    className="range-input"
                    min={cfg.minDelta}
                    max={cfg.maxDelta}
                    step={cfg.step}
                    value={cur}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Math.abs(val) < 1e-9) {
                        onChangeShock(null, node.key);
                      } else {
                        onChangeShock(
                          { nodeKey: node.key, delta: val, mode: cfg.mode },
                          node.key,
                        );
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Commit to SHA-256 Audit Trail */}
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
            <input
              type="text"
              className="input"
              style={{ width: '100%', marginBottom: 8 }}
              placeholder="Optional scenario note for audit trail..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            {bundle.meta.icIssueKey && (
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                  marginBottom: 8,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={postComment}
                  onChange={(e) => setPostComment(e.target.checked)}
                />
                Post attribution comment on {bundle.meta.icIssueKey}
              </label>
            )}
            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={busyAction !== null}
              onClick={() => {
                onCommitScenario(note.trim(), postComment);
                setNote('');
              }}
            >
              {busyAction === 'commitShock'
                ? 'Recording SHA-256 Snapshot...'
                : hasShocks
                  ? `Commit Scenario (${activeResult.gateStatus})`
                  : 'Record Baseline Audit Snapshot'}
            </button>
          </div>
        </div>
      </div>

      {/* Confluence Memo Sync Card */}
      {confluenceAvailable && bundle.meta.confluencePageId && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Confluence Memo Sync</span>
            <span className="pill pill-cleared">Linked</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              Edit assumptions directly in the Confluence memo table and pull updates straight into the Monte Carlo DAG.
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                className="btn"
                onClick={onPullConfluence}
                disabled={busyAction !== null}
              >
                {busyAction === 'pullConfluence' ? 'Pulling...' : 'Pull Table'}
              </button>
              <button
                className="btn"
                onClick={onPushConfluence}
                disabled={busyAction !== null}
              >
                {busyAction === 'pushConfluence' ? 'Pushing...' : 'Push Verdict'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rovo Assistant & MCP Quick Launch */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Rovo &amp; MCP Ready</span>
          <span className="pill pill-accent">5 tools</span>
        </div>
        <div className="card-body">
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
            Open <strong>Atlassian Rovo</strong> and invoke{' '}
            <strong>Hurdle Scenario Assistant</strong> (or connect any MCP client to{' '}
            <code className="mono">Hurdle Risk Engine</code>):
          </div>
          <div
            className="mono"
            style={{
              fontSize: 11,
              padding: '8px 9px',
              borderRadius: 7,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
              marginBottom: 8,
            }}
          >
            {rovoPrompt}
          </div>
          <button className="btn" style={{ width: '100%' }} onClick={copyRovoPrompt}>
            {copiedRovo ? 'Copied Rovo Prompt' : 'Copy Rovo Review Prompt'}
          </button>
        </div>
      </div>
    </div>
  );
};
