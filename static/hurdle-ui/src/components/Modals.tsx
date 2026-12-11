import React, { useState } from 'react';
import { Xmark } from 'iconoir-react';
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
    <div className="h-modal-backdrop" onClick={onClose}>
      <div className="h-modal" onClick={(e) => e.stopPropagation()}>
        <div className="h-card-header" style={{ padding: '16px 24px' }}>
          <span className="h-h3">Edit {node.label}</span>
          <button
            className="h-btn h-btn-sm h-btn-subtle"
            onClick={onClose}
            aria-label="Close"
            style={{ width: 32, padding: 0 }}
          >
            <Xmark width={16} height={16} strokeWidth={1.5} />
          </button>
        </div>
        <form className="h-card-body" onSubmit={handleSubmit}>
          <div className="h-body" style={{ color: 'var(--text-subtle)', marginBottom: 16 }}>
            {node.tooltip} {isPct ? '(Entered in %)' : ''}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="h-field">
              <label>Base value {isPct ? '(%)' : ''}</label>
              <input
                className="h-input mono"
                type="number"
                step="any"
                value={baseStr}
                onChange={(e) => setBaseStr(e.target.value)}
                required
              />
            </div>
            <div className="h-field">
              <label>Annual range {isPct ? '(%)' : ''}</label>
              <input
                className="h-input mono"
                type="number"
                step="any"
                value={stdStr}
                onChange={(e) => setStdStr(e.target.value)}
                required
              />
            </div>
            <div className="h-field">
              <label>Downside {isPct ? '(%)' : ''}</label>
              <input
                className="h-input mono"
                type="number"
                step="any"
                value={downStr}
                onChange={(e) => setDownStr(e.target.value)}
                required
              />
            </div>
            <div className="h-field">
              <label>Upside {isPct ? '(%)' : ''}</label>
              <input
                className="h-input mono"
                type="number"
                step="any"
                value={upStr}
                onChange={(e) => setUpStr(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="h-field">
            <label>Verification window (days)</label>
            <input
              className="h-input mono"
              type="number"
              min={1}
              max={365}
              value={ttlStr}
              onChange={(e) => setTtlStr(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
            <button type="button" className="h-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="h-btn h-btn-primary" disabled={busy}>
              {busy ? 'Recalculating...' : 'Save and verify'}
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
    <div className="h-modal-backdrop" onClick={onClose}>
      <div className="h-modal" onClick={(e) => e.stopPropagation()}>
        <div className="h-card-header" style={{ padding: '16px 24px' }}>
          <span className="h-h3">Add Jira diligence check</span>
          <button
            className="h-btn h-btn-sm h-btn-subtle"
            onClick={onClose}
            aria-label="Close"
            style={{ width: 32, padding: 0 }}
          >
            <Xmark width={16} height={16} strokeWidth={1.5} />
          </button>
        </div>
        <form className="h-card-body" onSubmit={handleSubmit}>
          <div className="h-body" style={{ color: 'var(--text-subtle)', marginBottom: 16 }}>
            Creates a Jira ticket in <strong className="mono">{projectKey}</strong> linked to{' '}
            <strong>{node.label}</strong>. Flagging the ticket widens this driver&apos;s uncertainty
            range.
          </div>
          <div className="h-field">
            <label>Jira ticket summary</label>
            <input
              className="h-input"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
          </div>
          <label
            className="h-body"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              marginBottom: 16,
            }}
          >
            <input
              type="checkbox"
              checked={isCritical}
              onChange={(e) => setIsCritical(e.target.checked)}
            />
            Critical check (blocks approval when flagged)
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="h-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="h-btn h-btn-primary" disabled={busy}>
              {busy ? 'Creating...' : 'Create check'}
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
    <div className="h-modal-backdrop" onClick={onClose}>
      <div className="h-modal" onClick={(e) => e.stopPropagation()}>
        <div className="h-card-header" style={{ padding: '16px 24px' }}>
          <span className="h-h3">Record override ({dealCode})</span>
          <button
            className="h-btn h-btn-sm h-btn-subtle"
            onClick={onClose}
            aria-label="Close"
            style={{ width: 32, padding: 0 }}
          >
            <Xmark width={16} height={16} strokeWidth={1.5} />
          </button>
        </div>
        <form className="h-card-body" onSubmit={handleSubmit}>
          <div className="h-body" style={{ color: 'var(--text-subtle)', marginBottom: 16 }}>
            Permits approval in Jira for the current deal state only. Your written reason is logged
            in audit history and posted to Jira. Any input or ticket change revokes this override
            automatically.
          </div>
          <div className="h-field">
            <label>Committee reason</label>
            <input
              className="h-input"
              type="text"
              placeholder="Approved subject to closing escrow on insurer renewal"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              minLength={5}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
            <button type="button" className="h-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="h-btn h-btn-primary"
              disabled={busy || reason.trim().length < 5}
            >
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
    <div className="h-modal-backdrop" onClick={onClose}>
      <div className="h-modal" onClick={(e) => e.stopPropagation()}>
        <div className="h-card-header" style={{ padding: '16px 24px' }}>
          <span className="h-h3">New deal ({projectKey})</span>
          <button
            className="h-btn h-btn-sm h-btn-subtle"
            onClick={onClose}
            aria-label="Close"
            style={{ width: 32, padding: 0 }}
          >
            <Xmark width={16} height={16} strokeWidth={1.5} />
          </button>
        </div>
        <form className="h-card-body" onSubmit={handleSubmit}>
          <div className="h-field">
            <label>Target company</label>
            <input
              className="h-input"
              placeholder="Pacific Diagnostics Group"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="h-field">
            <label>Deal code</label>
            <input
              className="h-input mono"
              placeholder="PDG-ACQ"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
            <button type="button" className="h-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="h-btn h-btn-primary" disabled={busy}>
              {busy ? 'Creating...' : 'Create deal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
