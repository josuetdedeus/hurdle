import React, { useState } from 'react';
import type { AssumptionNode, ValuationModelType } from '../types';

interface EditNodeModalProps {
  node: AssumptionNode;
  busy: boolean;
  onClose: () => void;
  onSave: (input: {
    nodeKey: string;
    baseValue: number;
    downsideValue: number;
    upsideValue: number;
    stdDev: number;
    ttlDays: number;
    markVerified: boolean;
  }) => void;
}

export const EditNodeModal: React.FC<EditNodeModalProps> = ({
  node,
  busy,
  onClose,
  onSave,
}) => {
  const isPct = node.unit === 'percent';
  const mult = isPct ? 100 : 1;

  const [baseStr, setBaseStr] = useState(String(Number((node.baseValue * mult).toFixed(4))));
  const [downStr, setDownStr] = useState(String(Number((node.downsideValue * mult).toFixed(4))));
  const [upStr, setUpStr] = useState(String(Number((node.upsideValue * mult).toFixed(4))));
  const [stdStr, setStdStr] = useState(String(Number((node.stdDev * mult).toFixed(4))));
  const [ttlStr, setTtlStr] = useState(String(node.ttlDays));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      nodeKey: node.key,
      baseValue: Number(baseStr) / mult,
      downsideValue: Number(downStr) / mult,
      upsideValue: Number(upStr) / mult,
      stdDev: Math.max(0, Number(stdStr) / mult),
      ttlDays: Math.max(1, Math.round(Number(ttlStr) || 30)),
      markVerified: true,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <span className="card-title">Edit Assumption: {node.label}</span>
          <button className="btn btn-xs btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>
        <form className="card-body" onSubmit={handleSubmit}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 10 }}>
            {node.tooltip} {isPct ? '(Values entered in %)' : ''}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <label>Base Case {isPct ? '(%)' : ''}</label>
              <input className="input mono" type="number" step="any" value={baseStr} onChange={(e) => setBaseStr(e.target.value)} required />
            </div>
            <div className="field">
              <label>Std Dev σ {isPct ? '(%)' : ''}</label>
              <input className="input mono" type="number" step="any" value={stdStr} onChange={(e) => setStdStr(e.target.value)} required />
            </div>
            <div className="field">
              <label>Downside {isPct ? '(%)' : ''}</label>
              <input className="input mono" type="number" step="any" value={downStr} onChange={(e) => setDownStr(e.target.value)} required />
            </div>
            <div className="field">
              <label>Upside {isPct ? '(%)' : ''}</label>
              <input className="input mono" type="number" step="any" value={upStr} onChange={(e) => setUpStr(e.target.value)} required />
            </div>
          </div>
          <div className="field">
            <label>Evidence Freshness TTL (Days)</label>
            <input className="input mono" type="number" min={1} max={365} value={ttlStr} onChange={(e) => setTtlStr(e.target.value)} required />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Recalculating...' : 'Save & Mark Verified'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddDiligenceModalProps {
  node: AssumptionNode;
  projectKey: string;
  busy: boolean;
  onClose: () => void;
  onCreate: (input: { nodeKey: string; summary: string; isCritical: boolean }) => void;
}

export const AddDiligenceModal: React.FC<AddDiligenceModalProps> = ({
  node,
  projectKey,
  busy,
  onClose,
  onCreate,
}) => {
  const [summary, setSummary] = useState(`Verify ${node.label} source data`);
  const [isCritical, setIsCritical] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    onCreate({ nodeKey: node.key, summary: summary.trim(), isCritical });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <span className="card-title">Bind New Jira Diligence Check</span>
          <button className="btn btn-xs btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>
        <form className="card-body" onSubmit={handleSubmit}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10 }}>
            Creates a live Jira issue in <strong>{projectKey}</strong> linked directly to{' '}
            <strong>{node.label}</strong> (<code className="mono">{node.key}</code>). Flagging
            it doubles node variance in the simulation.
          </div>
          <div className="field">
            <label>Jira Issue Summary</label>
            <input
              className="input"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, cursor: 'pointer', marginBottom: 12 }}>
            <input
              type="checkbox"
              checked={isCritical}
              onChange={(e) => setIsCritical(e.target.checked)}
            />
            Critical IC Blocker (locks Ship Gate if Flagged)
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Creating Jira Issue...' : 'Create & Bind to DAG'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface NewDealModalProps {
  projectKey: string;
  busy: boolean;
  onClose: () => void;
  onCreate: (input: { template: ValuationModelType; title: string; code: string }) => void;
}

export const NewDealModal: React.FC<NewDealModalProps> = ({
  projectKey,
  busy,
  onClose,
  onCreate,
}) => {
  const [template, setTemplate] = useState<ValuationModelType>('ev_ebitda_fx');
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({
      template,
      title: title.trim(),
      code: code.trim().toUpperCase(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <span className="card-title">New Investment Thesis ({projectKey})</span>
          <button className="btn btn-xs btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>
        <form className="card-body" onSubmit={handleSubmit}>
          <div className="field">
            <label>Valuation Model Template</label>
            <select
              className="select"
              value={template}
              onChange={(e) => setTemplate(e.target.value as ValuationModelType)}
            >
              <option value="dcf_fx">Equity DCF + FX Translation</option>
              <option value="ev_ebitda_fx">PE / M&amp;A Buyout (EV/EBITDA)</option>
              <option value="credit_coverage">Credit Risk (Interest Coverage)</option>
            </select>
          </div>
          <div className="field">
            <label>Deal Title (Optional)</label>
            <input
              className="input"
              placeholder="Leave blank for institutional template title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Deal Code (Optional)</label>
            <input
              className="input mono"
              placeholder="e.g. NORD-MA"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Creating...' : 'Create Thesis'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
