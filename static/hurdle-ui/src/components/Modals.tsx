import React, { useEffect, useRef, useState } from 'react';
import { Download, Page, TableRows, Xmark } from 'iconoir-react';
import { hurdleApi } from '../api';
import type { AssumptionNode, ThesisBundle } from '../types';

function parseFinite(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * WCAG 2.2 AA modal dialog hook: handles Escape to close, traps Tab focus inside
 * the dialog container, and restores focus to the triggering element on unmount.
 */
function useModalFocusTrap(
  containerRef: React.RefObject<HTMLDivElement | null>,
  onClose: () => void,
): void {
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const root = containerRef.current;
    const getFocusable = () =>
      root
        ? Array.from(
            root.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          )
        : [];

    const initial = getFocusable();
    if (initial.length > 0 && root && !root.contains(document.activeElement)) {
      initial[0].focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const focusable = getFocusable();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [containerRef, onClose]);
}

function useEscapeToClose(onClose: () => void): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
}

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
  const decimals = isPct ? 2 : node.unit === 'fx_rate' ? 4 : 3;

  const [baseStr, setBaseStr] = useState(String(Number((node.baseValue * mult).toFixed(decimals))));
  const [downStr, setDownStr] = useState(String(Number((node.downsideValue * mult).toFixed(decimals))));
  const [upStr, setUpStr] = useState(String(Number((node.upsideValue * mult).toFixed(decimals))));
  const [stdStr, setStdStr] = useState(String(Number((node.stdDev * mult).toFixed(decimals))));
  const [ttlStr, setTtlStr] = useState(String(node.ttlDays));
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalFocusTrap(dialogRef, onClose);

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
      <div
        ref={dialogRef}
        className="h-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${node.label}`}
        onClick={(e) => e.stopPropagation()}
      >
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
  useEscapeToClose(onClose);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    onCreate({ nodeKey: node.key, summary: summary.trim(), isCritical });
  };

  return (
    <div className="h-modal-backdrop" onClick={onClose}>
      <div
        className="h-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Add Jira diligence check"
        onClick={(e) => e.stopPropagation()}
      >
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
  useEscapeToClose(onClose);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 5) return;
    onSubmit(reason.trim());
  };

  return (
    <div className="h-modal-backdrop" onClick={onClose}>
      <div
        className="h-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Record override (${dealCode})`}
        onClick={(e) => e.stopPropagation()}
      >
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
  defaultIssueKey?: string;
  busy: boolean;
  onClose: () => void;
  onCreate: (input: { title: string; code: string }) => void;
  onImported?: (bundle: ThesisBundle) => void;
}

type IntakeTab = 'spreadsheet' | 'confluence' | 'guided';

interface MappedRow {
  field: string;
  label: string;
  kind: 'text' | 'money_m' | 'percent';
  sheetName: string;
  cellRef: string;
  rawLabel: string;
  rawValue: string;
  parsedValue: string | number;
  confidence: 'exact' | 'saved' | 'matched';
}

export const NewDealModal: React.FC<NewDealModalProps> = ({
  projectKey,
  defaultIssueKey,
  busy,
  onClose,
  onImported,
}) => {
  const [tab, setTab] = useState<IntakeTab>('spreadsheet');
  const [localBusy, setLocalBusy] = useState<string | null>(null);
  useEscapeToClose(onClose);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Spreadsheet attachment state
  const [issueKey, setIssueKey] = useState(defaultIssueKey ?? `${projectKey}-1`);
  const [attachments, setAttachments] = useState<
    Array<{ id: string; filename: string; size: number }>
  >([]);
  const [selectedAttachmentId, setSelectedAttachmentId] = useState('');

  // Confluence import state
  const [confluenceRef, setConfluenceRef] = useState('');
  const [resolvedPageId, setResolvedPageId] = useState<string | undefined>(undefined);

  // Shared mapping confirmation screen state
  const [proposalFilename, setProposalFilename] = useState<string | null>(null);
  const [mappedRows, setMappedRows] = useState<MappedRow[]>([]);
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [proposalWarnings, setProposalWarnings] = useState<string[]>([]);

  // Guided form state (pre-filled with Damodaran Jan 2026 defaults)
  const [industries, setIndustries] = useState<string[]>([
    'Software (System & Application)',
    'Software (Entertainment)',
    'Drugs (Biotechnology)',
    'Drugs (Pharmaceutical)',
    'Semiconductor',
    'Healthcare Support Services',
  ]);
  const [industryName, setIndustryName] = useState('Software (System & Application)');
  const [damoCitation, setDamoCitation] = useState('Industry data, Damodaran Jan 2026');
  const [dealTitle, setDealTitle] = useState('');
  const [dealCode, setDealCode] = useState('');
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [equityPriceM, setEquityPriceM] = useState('4200');
  const [netDebtM, setNetDebtM] = useState('300');
  const [baseRevenueM, setBaseRevenueM] = useState('1150');
  const [revCagrPct, setRevCagrPct] = useState('14.0');
  const [ebitdaMarginPct, setEbitdaMarginPct] = useState('35.9');
  const [waccPct, setWaccPct] = useState('9.34');
  const [costSynM, setCostSynM] = useState('165');
  const [revSynM, setRevSynM] = useState('90');
  const [ctaM, setCtaM] = useState('120');
  const [capexPct, setCapexPct] = useState('4.0');
  const [taxRatePct, setTaxRatePct] = useState('21.0');

  useEffect(() => {
    hurdleApi
      .getGuidedFormDefaults(industryName)
      .then((res) => {
        if (res.industries?.length > 0) setIndustries(res.industries);
        if (res.defaults) {
          setWaccPct((res.defaults.wacc * 100).toFixed(2));
          setEbitdaMarginPct((res.defaults.ebitdaMargin * 100).toFixed(1));
          setTaxRatePct((res.defaults.taxRate * 100).toFixed(1));
          setDamoCitation(res.defaults.citationWacc);
        }
      })
      .catch(() => {});
  }, [industryName]);

  const loadProposalIntoEditor = (
    filename: string,
    mapped: MappedRow[],
    warnings: string[],
  ) => {
    setProposalFilename(filename);
    setMappedRows(mapped);
    setProposalWarnings(warnings);
    const nextVals: Record<string, string> = {};
    for (const row of mapped) {
      if (row.kind === 'percent' && typeof row.parsedValue === 'number') {
        nextVals[row.field] = (row.parsedValue * 100).toFixed(2);
      } else {
        nextVals[row.field] = String(row.parsedValue);
      }
    }
    setEditedValues(nextVals);
  };

  const handleDownloadTemplate = async () => {
    setLocalBusy('download');
    setErrorMsg(null);
    try {
      const res = await hurdleApi.downloadDealTemplate();
      const bin = atob(res.base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: res.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not download template.');
    } finally {
      setLocalBusy(null);
    }
  };

  const mountedRef = useRef(true);
  const asyncSeqRef = useRef(0);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      asyncSeqRef.current += 1;
    };
  }, []);

  const handleFindAttachments = async () => {
    const seq = ++asyncSeqRef.current;
    setLocalBusy('list');
    setErrorMsg(null);
    setProposalFilename(null);
    try {
      const res = await hurdleApi.listJiraAttachments(issueKey);
      if (!mountedRef.current || seq !== asyncSeqRef.current) return;
      setAttachments(res.attachments);
      if (res.attachments.length > 0) {
        setSelectedAttachmentId(res.attachments[0].id);
      } else {
        setSelectedAttachmentId('');
        setErrorMsg(
          `No .xlsx or .csv attachments found on ${res.issueKey}. Attach your model or Hurdle-Deal-Template.xlsx to that Jira issue first.`,
        );
      }
    } catch (err) {
      if (!mountedRef.current || seq !== asyncSeqRef.current) return;
      setErrorMsg(err instanceof Error ? err.message : 'Could not load Jira attachments.');
    } finally {
      if (mountedRef.current && seq === asyncSeqRef.current) setLocalBusy(null);
    }
  };

  const handleInspectAttachment = async () => {
    const att = attachments.find((a) => a.id === selectedAttachmentId);
    if (!att) return;
    const seq = ++asyncSeqRef.current;
    setLocalBusy('inspect');
    setErrorMsg(null);
    try {
      const res = await hurdleApi.inspectSpreadsheetAttachment({
        attachmentId: att.id,
        filename: att.filename,
      });
      if (!mountedRef.current || seq !== asyncSeqRef.current) return;
      loadProposalIntoEditor(
        res.proposal.filename,
        res.proposal.mapped,
        res.proposal.warnings,
      );
    } catch (err) {
      if (!mountedRef.current || seq !== asyncSeqRef.current) return;
      setErrorMsg(err instanceof Error ? err.message : 'Could not parse spreadsheet.');
    } finally {
      if (mountedRef.current && seq === asyncSeqRef.current) setLocalBusy(null);
    }
  };

  const handleInspectConfluence = async () => {
    const seq = ++asyncSeqRef.current;
    setLocalBusy('confluence');
    setErrorMsg(null);
    try {
      const res = await hurdleApi.inspectConfluencePageImport(confluenceRef);
      if (!mountedRef.current || seq !== asyncSeqRef.current) return;
      setResolvedPageId(res.pageId);
      loadProposalIntoEditor(
        res.pageTitle,
        res.proposal.mapped,
        res.proposal.warnings,
      );
    } catch (err) {
      if (!mountedRef.current || seq !== asyncSeqRef.current) return;
      setErrorMsg(err instanceof Error ? err.message : 'Could not read Confluence page.');
    } finally {
      if (mountedRef.current && seq === asyncSeqRef.current) setLocalBusy(null);
    }
  };

  const handleConfirmImport = async () => {
    setLocalBusy('commit');
    setErrorMsg(null);
    try {
      const num = (k: string, fallback: number) => {
        const parsed = Number(editedValues[k]);
        return Number.isFinite(parsed) ? parsed : fallback;
      };
      const pct = (k: string, fallback: number) => {
        const parsed = Number(editedValues[k]);
        return Number.isFinite(parsed) ? parsed / 100 : fallback;
      };
      const fieldSources: Record<string, { kind: string; label: string; citation?: string }> = {};
      const savedCells: Record<string, { sheetName: string; cellRef: string }> = {};
      for (const row of mappedRows) {
        fieldSources[row.field] = {
          kind: 'analyst',
          label: 'Analyst estimate',
          citation: `${row.sheetName}!${row.cellRef} (${proposalFilename ?? 'import'})`,
        };
        savedCells[row.field] = { sheetName: row.sheetName, cellRef: row.cellRef };
      }

      const res = await hurdleApi.commitImportedDeal({
        projectKey,
        icIssueKey: tab === 'spreadsheet' ? issueKey.trim().toUpperCase() : undefined,
        confluencePageId: tab === 'confluence' ? resolvedPageId : undefined,
        sourceFilename: proposalFilename ?? undefined,
        dealTitle: editedValues.dealTitle?.trim() || `${proposalFilename ?? 'Imported Deal'}`,
        dealCode:
          (editedValues.dealCode?.trim() || 'DEAL-ACQ').toUpperCase().slice(0, 14),
        industryName: editedValues.industryName?.trim() || industryName,
        currencySymbol: editedValues.currencySymbol?.trim() || '$',
        equityPurchasePriceM: num('equityPurchasePriceM', 4200),
        netDebtAssumedM: num('netDebtAssumedM', 0),
        transactionFeesM: num('transactionFeesM', 0),
        baseRevenueM: num('baseRevenueM', 1000),
        revCagr: pct('revCagr', 0.1),
        ebitdaMargin: pct('ebitdaMargin', Number(ebitdaMarginPct) / 100),
        wacc: pct('wacc', Number(waccPct) / 100),
        hurdleRiskPremium: pct('hurdleRiskPremium', 0.01),
        runRateCostSynergiesM: num('runRateCostSynergiesM', 0),
        runRateRevenueSynergiesM: num('runRateRevenueSynergiesM', 0),
        costToAchieveM: num('costToAchieveM', 0),
        capexPctOfRevenue: pct('capexPctOfRevenue', 0.04),
        taxRate: pct('taxRate', 0.21),
        termGrowth: pct('termGrowth', 0.03),
        fieldSources,
        savedCells,
      });
      onImported?.(res.bundle);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to build deal from import.');
    } finally {
      setLocalBusy(null);
    }
  };

  const handleSubmitGuided = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalBusy('commit');
    setErrorMsg(null);
    try {
      const res = await hurdleApi.commitImportedDeal({
        projectKey,
        dealTitle: dealTitle.trim(),
        dealCode: dealCode.trim().toUpperCase(),
        industryName,
        currencySymbol: currencySymbol || '$',
        equityPurchasePriceM: parseFinite(equityPriceM, 1000),
        netDebtAssumedM: parseFinite(netDebtM, 0),
        baseRevenueM: parseFinite(baseRevenueM, 300),
        revCagr: parseFinite(revCagrPct, 10) / 100,
        ebitdaMargin: parseFinite(ebitdaMarginPct, 25) / 100,
        wacc: parseFinite(waccPct, 9) / 100,
        hurdleRiskPremium: 0.01,
        runRateCostSynergiesM: parseFinite(costSynM, 0),
        runRateRevenueSynergiesM: parseFinite(revSynM, 0),
        costToAchieveM: parseFinite(ctaM, 0),
        capexPctOfRevenue: parseFinite(capexPct, 4) / 100,
        taxRate: parseFinite(taxRatePct, 21) / 100,
        termGrowth: 0.03,
      });
      onImported?.(res.bundle);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create deal.');
    } finally {
      setLocalBusy(null);
    }
  };

  const isWorking = busy || localBusy !== null;
  const newDealDialogRef = useRef<HTMLDivElement | null>(null);
  useModalFocusTrap(newDealDialogRef, onClose);

  return (
    <div className="h-modal-backdrop" onClick={onClose}>
      <div
        ref={newDealDialogRef}
        className="h-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Add acquisition deal in ${projectKey}`}
        style={{ maxWidth: 680, width: '94vw' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-card-header" style={{ padding: '16px 24px' }}>
          <span className="h-h3">Add acquisition deal ({projectKey})</span>
          <button
            className="h-btn h-btn-sm h-btn-subtle"
            onClick={onClose}
            aria-label="Close"
            style={{ width: 32, padding: 0 }}
          >
            <Xmark width={16} height={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="h-card-body" style={{ maxHeight: '78vh', overflowY: 'auto' }}>
          {/* 3 Intake Tabs */}
          <div className="h-tabs" role="tablist" aria-label="Deal intake method" style={{ marginBottom: 16 }}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'spreadsheet'}
              className={`h-tab ${tab === 'spreadsheet' ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                setTab('spreadsheet');
                setProposalFilename(null);
                setErrorMsg(null);
              }}
            >
              <TableRows width={14} height={14} strokeWidth={1.5} />
              Import spreadsheet
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'confluence'}
              className={`h-tab ${tab === 'confluence' ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                setTab('confluence');
                setProposalFilename(null);
                setErrorMsg(null);
              }}
            >
              <Page width={14} height={14} strokeWidth={1.5} />
              Import from Confluence
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'guided'}
              className={`h-tab ${tab === 'guided' ? 'active' : ''}`}
              onClick={() => {
                setTab('guided');
                setErrorMsg(null);
              }}
            >
              Guided form
            </button>
          </div>

          {errorMsg && (
            <div className="h-notice" role="alert" style={{ marginBottom: 12 }}>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: SPREADSHEET ATTACHMENT IMPORT */}
          {tab === 'spreadsheet' && !proposalFilename && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="h-body" style={{ color: 'var(--text-subtle)' }}>
                Attach your <span className="mono">.xlsx</span> or{' '}
                <span className="mono">.csv</span> deal model to any Jira ticket, then inspect and
                confirm the detected cell mappings.
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div className="h-field" style={{ flex: 1, minWidth: 160, marginBottom: 0 }}>
                  <label>Jira issue key</label>
                  <input
                    className="h-input mono"
                    value={issueKey}
                    onChange={(e) => setIssueKey(e.target.value)}
                    placeholder={`${projectKey}-1`}
                  />
                </div>
                <button
                  type="button"
                  className="h-btn"
                  onClick={handleFindAttachments}
                  disabled={isWorking}
                >
                  {localBusy === 'list' ? 'Scanning...' : 'Find attachments'}
                </button>
                <button
                  type="button"
                  className="h-btn h-btn-subtle"
                  onClick={handleDownloadTemplate}
                  disabled={isWorking}
                >
                  <Download width={14} height={14} strokeWidth={1.5} />
                  Download template (.xlsx)
                </button>
              </div>

              {attachments.length > 0 && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                  <div className="h-field" style={{ flex: 1, marginBottom: 0 }}>
                    <label>Spreadsheet attachment</label>
                    <select
                      className="h-input"
                      value={selectedAttachmentId}
                      onChange={(e) => setSelectedAttachmentId(e.target.value)}
                    >
                      {attachments.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.filename} ({Math.max(1, Math.round(a.size / 1024))} KB)
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    className="h-btn h-btn-primary"
                    onClick={handleInspectAttachment}
                    disabled={isWorking || !selectedAttachmentId}
                  >
                    {localBusy === 'inspect' ? 'Reading cells...' : 'Import from attachment'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CONFLUENCE PAGE IMPORT */}
          {tab === 'confluence' && !proposalFilename && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="h-body" style={{ color: 'var(--text-subtle)' }}>
                Paste a Confluence page URL or page ID containing a deal summary table. Hurdle
                reads the table and lets you confirm every field before building the case.
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <div className="h-field" style={{ flex: 1, marginBottom: 0 }}>
                  <label>Confluence page URL or ID</label>
                  <input
                    className="h-input"
                    value={confluenceRef}
                    onChange={(e) => setConfluenceRef(e.target.value)}
                    placeholder="https://site.atlassian.net/wiki/spaces/.../pages/123456"
                  />
                </div>
                <button
                  type="button"
                  className="h-btn h-btn-primary"
                  onClick={handleInspectConfluence}
                  disabled={isWorking || !confluenceRef.trim()}
                >
                  {localBusy === 'confluence' ? 'Reading page...' : 'Inspect page'}
                </button>
              </div>
            </div>
          )}

          {/* SHARED MAPPING CONFIRMATION SCREEN (SPREADSHEET OR CONFLUENCE) */}
          {(tab === 'spreadsheet' || tab === 'confluence') && proposalFilename && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="h-body">
                Detected <strong>{mappedRows.length}</strong> fields in{' '}
                <span className="mono">{proposalFilename}</span>. Confirm or adjust any value
                below. Unmapped volatilities use Damodaran Jan 2026 industry data.
              </div>
              {proposalWarnings.map((w, i) => (
                <div key={i} className="h-caption" style={{ color: 'var(--text-subtle)' }}>
                  {w}
                </div>
              ))}
              <table className="h-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Found in</th>
                    <th>Value</th>
                    <th>Match</th>
                  </tr>
                </thead>
                <tbody>
                  {mappedRows.map((row) => (
                    <tr key={row.field}>
                      <td style={{ fontWeight: 500 }}>{row.label}</td>
                      <td className="mono h-caption" style={{ color: 'var(--text-subtle)' }}>
                        {row.sheetName}!{row.cellRef}
                      </td>
                      <td>
                        <input
                          className="h-input mono"
                          style={{ padding: '4px 8px', width: 130 }}
                          value={editedValues[row.field] ?? ''}
                          onChange={(e) =>
                            setEditedValues((prev) => ({
                              ...prev,
                              [row.field]: e.target.value,
                            }))
                          }
                        />
                        {row.kind === 'percent' && (
                          <span className="h-caption" style={{ marginLeft: 4 }}>
                            %
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="h-pill neutral">{row.confidence}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                <button
                  type="button"
                  className="h-btn"
                  onClick={() => setProposalFilename(null)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="h-btn h-btn-primary"
                  onClick={handleConfirmImport}
                  disabled={isWorking}
                >
                  {localBusy === 'commit' ? 'Building model...' : 'Confirm and build deal'}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: GUIDED FORM WITH LABELLED DAMODARAN DEFAULTS */}
          {tab === 'guided' && (
            <form onSubmit={handleSubmitGuided}>
              <div className="h-caption" style={{ color: 'var(--text-subtle)', marginBottom: 12 }}>
                WACC, EBITDA margin, tax rate, and volatility ranges pre-fill from{' '}
                <strong>{damoCitation}</strong>.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="h-field">
                  <label>Target company</label>
                  <input
                    className="h-input"
                    placeholder="Acme Cloud Security"
                    value={dealTitle}
                    onChange={(e) => setDealTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="h-field">
                  <label>Deal code</label>
                  <input
                    className="h-input mono"
                    placeholder="ACME-ACQ"
                    value={dealCode}
                    onChange={(e) => setDealCode(e.target.value)}
                    required
                  />
                </div>
                <div className="h-field">
                  <label htmlFor="guided-industry">Industry (Damodaran Jan 2026)</label>
                  <select
                    id="guided-industry"
                    className="h-select"
                    value={industryName}
                    onChange={(e) => setIndustryName(e.target.value)}
                  >
                    {industries.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="h-field">
                  <label>Currency symbol</label>
                  <input
                    className="h-input mono"
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                  />
                </div>
                <div className="h-field">
                  <label>Equity purchase price ({currencySymbol}M)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={equityPriceM}
                    onChange={(e) => setEquityPriceM(e.target.value)}
                    required
                  />
                </div>
                <div className="h-field">
                  <label>Net debt assumed ({currencySymbol}M)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={netDebtM}
                    onChange={(e) => setNetDebtM(e.target.value)}
                  />
                </div>
                <div className="h-field">
                  <label>Base revenue ({currencySymbol}M)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={baseRevenueM}
                    onChange={(e) => setBaseRevenueM(e.target.value)}
                    required
                  />
                </div>
                <div className="h-field">
                  <label>5Y revenue growth (%)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={revCagrPct}
                    onChange={(e) => setRevCagrPct(e.target.value)}
                    required
                  />
                </div>
                <div className="h-field">
                  <label>EBITDA margin % (Damodaran default)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={ebitdaMarginPct}
                    onChange={(e) => setEbitdaMarginPct(e.target.value)}
                    required
                  />
                </div>
                <div className="h-field">
                  <label>WACC % (Damodaran default)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={waccPct}
                    onChange={(e) => setWaccPct(e.target.value)}
                    required
                  />
                </div>
                <div className="h-field">
                  <label>Run-rate cost synergies ({currencySymbol}M)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={costSynM}
                    onChange={(e) => setCostSynM(e.target.value)}
                  />
                </div>
                <div className="h-field">
                  <label>Run-rate revenue synergies ({currencySymbol}M)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={revSynM}
                    onChange={(e) => setRevSynM(e.target.value)}
                  />
                </div>
                <div className="h-field">
                  <label>Cost to achieve synergies ({currencySymbol}M)</label>
                  <input
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={ctaM}
                    onChange={(e) => setCtaM(e.target.value)}
                  />
                </div>
                <div className="h-field">
                  <label htmlFor="guided-capex">Capex (% of revenue)</label>
                  <input
                    id="guided-capex"
                    className="h-input mono"
                    type="number"
                    step="any"
                    value={capexPct}
                    onChange={(e) => setCapexPct(e.target.value)}
                  />
                </div>
                <div className="h-field">
                  <label htmlFor="guided-tax">Effective tax rate (%)</label>
                  <input
                    id="guided-tax"
                    className="h-input mono"
                    type="number"
                    step="any"
                    min="0"
                    max="60"
                    value={taxRatePct}
                    onChange={(e) => setTaxRatePct(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                <button type="button" className="h-btn" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="h-btn h-btn-primary" disabled={isWorking}>
                  {localBusy === 'commit' ? 'Building model...' : 'Create deal'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
