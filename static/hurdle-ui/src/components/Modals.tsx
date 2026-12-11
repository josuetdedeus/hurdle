import React, { useState } from 'react';
import type { AssumptionNode } from '../types';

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
    <div className="ads-modal-backdrop" onClick={onClose}>
      <div className="ads-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ads-card-header">
          <strong>Edit driver: {node.label}</strong>
          <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={onClose}>
            Close
          </button>
        </div>
        <form className="ads-card-body" onSubmit={handleSubmit}>
          <div style={{ fontSize: 12.5, color: 'var(--text-subtle)', marginBottom: 12 }}>
            {node.tooltip} {isPct ? '(Entered in %)' : ''}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="ads-field">
              <label>Base value {isPct ? '(%)' : ''}</label>
              <input className="ads-input mono" type="number" step="any" value={baseStr} onChange={(e) => setBaseStr(e.target.value)} required />
            </div>
            <div className="ads-field">
              <label>Annual volatility σ {isPct ? '(%)' : ''}</label>
              <input className="ads-input mono" type="number" step="any" value={stdStr} onChange={(e) => setStdStr(e.target.value)} required />
            </div>
            <div className="ads-field">
              <label>Downside {isPct ? '(%)' : ''}</label>
              <input className="ads-input mono" type="number" step="any" value={downStr} onChange={(e) => setDownStr(e.target.value)} required />
            </div>
            <div className="ads-field">
              <label>Upside {isPct ? '(%)' : ''}</label>
              <input className="ads-input mono" type="number" step="any" value={upStr} onChange={(e) => setUpStr(e.target.value)} required />
            </div>
          </div>
          <div className="ads-field">
            <label>Verification freshness window (days)</label>
            <input className="ads-input mono" type="number" min={1} max={365} value={ttlStr} onChange={(e) => setTtlStr(e.target.value)} required />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button type="button" className="ads-btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="ads-btn ads-btn-primary" disabled={busy}>
              {busy ? 'Recalculating...' : 'Save & verify'}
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
    <div className="ads-modal-backdrop" onClick={onClose}>
      <div className="ads-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ads-card-header">
          <strong>Add Jira due-diligence check</strong>
          <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={onClose}>
            Close
          </button>
        </div>
        <form className="ads-card-body" onSubmit={handleSubmit}>
          <div style={{ fontSize: 12.5, color: 'var(--text-subtle)', marginBottom: 12 }}>
            Creates a live Jira issue in <strong>{projectKey}</strong> linked to{' '}
            <strong>{node.label}</strong>. Flagging the ticket widens this driver&apos;s
            uncertainty range 2x.
          </div>
          <div className="ads-field">
            <label>Jira issue summary</label>
            <input
              className="ads-input"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, cursor: 'pointer', marginBottom: 14 }}>
            <input
              type="checkbox"
              checked={isCritical}
              onChange={(e) => setIsCritical(e.target.checked)}
            />
            Critical check (blocks approval transition if flagged)
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="ads-btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="ads-btn ads-btn-primary" disabled={busy}>
              {busy ? 'Creating...' : 'Create Jira check'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface OverrideModalProps {
  dealCode: string;
  snapshotSequence: number;
  busy: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export const OverrideModal: React.FC<OverrideModalProps> = ({
  dealCode,
  snapshotSequence,
  busy,
  onClose,
  onSubmit,
}) => {
  const [reason, setReason] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 5) return;
    onSubmit(reason.trim());
  };

  return (
    <div className="ads-modal-backdrop" onClick={onClose}>
      <div className="ads-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ads-card-header">
          <strong>Record committee override ({dealCode})</strong>
          <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={onClose}>
            Close
          </button>
        </div>
        <form className="ads-card-body" onSubmit={handleSubmit}>
          <div style={{ fontSize: 12.5, color: 'var(--text-subtle)', marginBottom: 12 }}>
            Allows approving this deal in Jira for <strong>Snapshot #{snapshotSequence}</strong>{' '}
            only. The justification is recorded permanently in the SHA-256 history and posted to
            the Jira ticket. Any subsequent assumption or ticket change automatically revokes this
            override.
          </div>
          <div className="ads-field">
            <label>Written committee justification</label>
            <input
              className="ads-input"
              type="text"
              placeholder="e.g. IC approved subject to closing escrow on insurer renewal"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              minLength={5}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button type="button" className="ads-btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="ads-btn ads-btn-primary" disabled={busy || reason.trim().length < 5}>
              {busy ? 'Recording...' : 'Record override'}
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
  onCreate: (input: { title: string; code: string }) => void;
}

export const NewDealModal: React.FC<NewDealModalProps> = ({
  projectKey,
  busy,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({
      title: title.trim(),
      code: code.trim().toUpperCase(),
    });
  };

  return (
    <div className="ads-modal-backdrop" onClick={onClose}>
      <div className="ads-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ads-card-header">
          <strong>New acquisition deal ({projectKey})</strong>
          <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={onClose}>
            Close
          </button>
        </div>
        <form className="ads-card-body" onSubmit={handleSubmit}>
          <div className="ads-field">
            <label>Target company &amp; deal name</label>
            <input
              className="ads-input"
              placeholder="e.g. Pacific Diagnostics Group (Acquisition)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="ads-field">
            <label>Deal code</label>
            <input
              className="ads-input mono"
              placeholder="e.g. PDG-ACQ"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button type="button" className="ads-btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="ads-btn ads-btn-primary" disabled={busy}>
              {busy ? 'Creating...' : 'Create deal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
