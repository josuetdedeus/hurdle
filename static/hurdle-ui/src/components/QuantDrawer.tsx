import React, { useState } from 'react';
import {
  formatPct,
  formatShortTimestamp,
  formatSignedPct,
  gateClass,
} from '../format';
import type {
  AuditVerificationResult,
  SimulationResult,
  ThesisBundle,
} from '../types';

interface QuantDrawerProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  auditCheck: AuditVerificationResult | null;
  busyAction: string | null;
  onVerifyAudit: () => void;
}

function corrCellBg(rho: number): string {
  if (Math.abs(rho - 1) < 1e-4) return 'var(--bg-subtle)';
  if (rho > 0.01) {
    return `rgba(16, 185, 129, ${Math.min(0.45, Math.abs(rho) * 0.55)})`;
  }
  if (rho < -0.01) {
    return `rgba(239, 68, 68, ${Math.min(0.45, Math.abs(rho) * 0.55)})`;
  }
  return 'transparent';
}

export const QuantDrawer: React.FC<QuantDrawerProps> = ({
  bundle,
  activeResult,
  auditCheck,
  busyAction,
  onVerifyAudit,
}) => {
  const [tab, setTab] = useState<'quant' | 'audit'>('quant');

  const keys = activeResult.nodeKeys;
  const auditRows = [...bundle.auditTrail].reverse();

  return (
    <div className="card quant-drawer">
      <div className="card-header">
        <div className="tab-strip">
          <button
            className={`tab-btn ${tab === 'quant' ? 'active' : ''}`}
            onClick={() => setTab('quant')}
          >
            Correlation &amp; Cholesky Matrix
          </button>
          <button
            className={`tab-btn ${tab === 'audit' ? 'active' : ''}`}
            onClick={() => setTab('audit')}
          >
            SHA-256 Audit Chain ({bundle.auditTrail.length})
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Seed: {activeResult.seed} | Student-t df={activeResult.degreesOfFreedom} |{' '}
            {activeResult.matrixRepaired ? 'PSD Repaired' : 'Exact PSD'}
          </span>
          {tab === 'audit' && (
            <button
              className="btn btn-xs"
              onClick={onVerifyAudit}
              disabled={busyAction !== null}
            >
              {busyAction === 'verifyAudit' ? 'Checking...' : 'Verify SHA-256 Chain'}
            </button>
          )}
        </div>
      </div>

      <div className="card-body">
        {tab === 'quant' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
            {/* Correlation Matrix R */}
            <div style={{ overflowX: 'auto' }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6, color: 'var(--text-secondary)' }}>
                Correlation Matrix R (Cross-Variable Dependence)
              </div>
              <table className="matrix-table mono">
                <thead>
                  <tr>
                    <th />
                    {keys.map((k) => (
                      <th key={k}>{k.replace(/_/g, ' ').slice(0, 8)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeResult.correlationMatrix.map((row, rIdx) => (
                    <tr key={keys[rIdx]}>
                      <th style={{ textAlign: 'left' }}>{keys[rIdx]}</th>
                      {row.map((val, cIdx) => (
                        <td key={cIdx} style={{ background: corrCellBg(val) }}>
                          {val.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cholesky Lower-Triangular Factor L */}
            <div style={{ overflowX: 'auto' }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6, color: 'var(--text-secondary)' }}>
                Cholesky Lower-Triangular Factor L (L · Lᵀ = R)
              </div>
              <table className="matrix-table mono">
                <thead>
                  <tr>
                    <th />
                    {keys.map((k) => (
                      <th key={k}>{k.replace(/_/g, ' ').slice(0, 8)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeResult.choleskyLower.map((row, rIdx) => (
                    <tr key={keys[rIdx]}>
                      <th style={{ textAlign: 'left' }}>{keys[rIdx]}</th>
                      {row.map((val, cIdx) => (
                        <td
                          key={cIdx}
                          style={{
                            color: cIdx > rIdx ? 'var(--text-muted)' : 'var(--text-primary)',
                            opacity: cIdx > rIdx ? 0.35 : 1,
                          }}
                        >
                          {val.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div>
            {auditCheck && (
              <div
                className={`banner ${auditCheck.valid ? 'success' : 'error'}`}
                style={{ marginBottom: 10 }}
              >
                <span className="mono">
                  {auditCheck.valid
                    ? `CRYPTOGRAPHIC CHAIN VERIFIED | ${auditCheck.checkedCount} snapshots | Head: ${auditCheck.headHash?.slice(0, 20) ?? 'none'}`
                    : `CHAIN INTEGRITY FAILURE at #${auditCheck.brokenAtSequence}: ${auditCheck.reason}`}
                </span>
              </div>
            )}

            <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 8, overflow: 'hidden' }}>
              {auditRows.map((snap) => (
                <div key={snap.id} className="audit-row">
                  <span className="mono" style={{ color: 'var(--text-muted)', fontWeight: 700 }}>
                    #{snap.sequence}
                  </span>
                  <span className={`pill pill-${gateClass(snap.gateStatus)}`}>
                    {snap.gateStatus}
                  </span>
                  <div>
                    <div style={{ fontWeight: 600 }}>{snap.summary}</div>
                    <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                      {snap.triggerSource} | {formatShortTimestamp(snap.timestamp)}
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    P={formatPct(snap.pHurdleMet, 1)} | CVaR{' '}
                    {formatSignedPct(snap.cvar5UpsidePct, 1)}
                  </div>
                  <div
                    className="mono"
                    style={{ fontSize: 10.5, color: 'var(--text-muted)', textAlign: 'right' }}
                    title={`SHA-256: ${snap.hash}\nPrev: ${snap.prevHash}`}
                  >
                    {snap.hash.slice(0, 12)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
