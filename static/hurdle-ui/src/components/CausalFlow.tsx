import React from 'react';
import { openJiraIssue } from '../api';
import {
  diligenceLabel,
  formatAssumptionValue,
} from '../format';
import type {
  AssumptionNode,
  DriverSnapshot,
  SimulationResult,
  ThesisBundle,
} from '../types';
import { ProbabilityChart } from './ProbabilityChart';
import { TornadoChart } from './TornadoChart';

interface CausalFlowProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  activeNodeKey: string | null;
  shockedKeys: Set<string>;
  onHoverNode: (key: string | null) => void;
  onEditNode: (node: AssumptionNode) => void;
  onAddDiligence: (node: AssumptionNode) => void;
}

export const CausalFlow: React.FC<CausalFlowProps> = ({
  bundle,
  activeResult,
  activeNodeKey,
  shockedKeys,
  onHoverNode,
  onEditNode,
  onAddDiligence,
}) => {
  const { meta, graph } = bundle;

  const driverMap = new Map<string, DriverSnapshot>(
    activeResult.drivers.map((d) => [d.key, d]),
  );

  // Build correlation map from activeNodeKey so hovering or sliding highlights coupled variables
  const coupledMap = new Map<string, number>();
  const highlightSource = activeNodeKey;
  if (highlightSource) {
    for (const c of graph.correlations) {
      if (c.fromKey === highlightSource) coupledMap.set(c.toKey, c.rho);
      if (c.toKey === highlightSource) coupledMap.set(c.fromKey, c.rho);
    }
  }

  const macroAndValNodes = graph.nodes.filter(
    (n) => n.kind === 'macro' || n.kind === 'valuation',
  );
  const operatingNodes = graph.nodes.filter(
    (n) => n.kind === 'operating' || n.kind === 'binary_catalyst',
  );

  const renderNodeCard = (node: AssumptionNode) => {
    const snap = driverMap.get(node.key);
    const displayedValue = snap?.shockedValue ?? node.baseValue;
    const isShocked =
      shockedKeys.has(node.key) ||
      (snap && Math.abs(snap.shockedValue - node.baseValue) > 1e-6);
    const hasFlagged = (snap?.flaggedIssueKeys.length ?? 0) > 0;
    const coupledRho = coupledMap.get(node.key);
    const isHighlighted =
      activeNodeKey === node.key || coupledRho !== undefined || shockedKeys.has(node.key);

    return (
      <div
        key={node.key}
        className={`node-card ${isHighlighted ? 'active' : ''} ${hasFlagged ? 'flagged' : ''}`}
        onMouseEnter={() => onHoverNode(node.key)}
        onMouseLeave={() => onHoverNode(null)}
      >
        <div className="node-head">
          <div>
            <div className="node-name" title={node.tooltip}>
              {node.label}
            </div>
            <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
              {node.key}
              {coupledRho !== undefined && (
                <span style={{ color: 'var(--accent)', marginLeft: 6, fontWeight: 700 }}>
                  ρ={coupledRho >= 0 ? '+' : ''}
                  {coupledRho.toFixed(2)}
                </span>
              )}
            </div>
          </div>

          <div className="node-val mono">
            <span style={{ color: isShocked ? 'var(--accent)' : 'var(--text-primary)' }}>
              {formatAssumptionValue(displayedValue, node.unit)}
            </span>
            {isShocked && (
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                base {formatAssumptionValue(node.baseValue, node.unit)}
              </div>
            )}
          </div>
        </div>

        <div className="node-meta mono">
          <span>
            Range: {formatAssumptionValue(node.downsideValue, node.unit)} to{' '}
            {formatAssumptionValue(node.upsideValue, node.unit)}
          </span>
          {snap && snap.varianceMultiplier > 1.01 && (
            <span className={`pill ${hasFlagged ? 'pill-blocked' : 'pill-drift'}`}>
              σ ×{snap.varianceMultiplier.toFixed(2)}
            </span>
          )}
          {snap?.isStale && <span className="pill pill-drift">STALE</span>}
        </div>

        {/* Live Jira Diligence Bindings */}
        {node.jiraBindings.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 6 }}>
            {node.jiraBindings.map((b) => (
              <button
                key={b.issueKey}
                className={`jira-chip ${b.diligenceState}`}
                onClick={() => openJiraIssue(b.issueKey)}
                title={`${b.summary} — Status: ${b.statusName} (${b.varianceMultiplier.toFixed(2)}x variance${b.isCritical ? ', Critical IC Gate Blocker' : ''})`}
              >
                <span className="dot" />
                <span className="mono">{b.issueKey}</span>
                <span style={{ opacity: 0.9 }}>{diligenceLabel(b.diligenceState)}</span>
                {b.isCritical && (
                  <span style={{ fontSize: 9.5, fontWeight: 800, opacity: 0.85 }}>
                    CRIT
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        <div className="node-actions">
          <button className="btn btn-xs btn-ghost" onClick={() => onEditNode(node)}>
            Edit / Verify
          </button>
          <button className="btn btn-xs btn-ghost" onClick={() => onAddDiligence(node)}>
            + Jira Check
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="causal-grid">
      {/* Column 1: Macro & Valuation Inputs */}
      <div>
        <div className="col-header">
          <span className="col-step">1. Macro &amp; Valuation Inputs</span>
          <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
            {macroAndValNodes.length} nodes
          </span>
        </div>
        <div className="node-stack">{macroAndValNodes.map(renderNodeCard)}</div>
      </div>

      {/* Column 2: Operating Drivers & Live Jira Nodes */}
      <div>
        <div className="col-header">
          <span className="col-step">2. Drivers &amp; Live Jira Checks</span>
          <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
            {operatingNodes.length} nodes
          </span>
        </div>
        <div className="node-stack">{operatingNodes.map(renderNodeCard)}</div>
      </div>

      {/* Column 3: Output Distribution & Tornado */}
      <div className="causal-col-output" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="col-header" style={{ marginBottom: -4 }}>
          <span className="col-step">3. Monte Carlo Risk Output</span>
          <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
            Cholesky Student-t
          </span>
        </div>

        <ProbabilityChart
          result={activeResult}
          targetUpsidePct={meta.thresholds.targetUpsidePct}
          modelType={graph.model.type}
        />

        <TornadoChart
          tornado={activeResult.tornado}
          activeNodeKey={activeNodeKey}
          onHoverNode={onHoverNode}
        />
      </div>
    </div>
  );
};
