import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/geist-sans/400.css';
import '@fontsource/geist-sans/500.css';
import '@fontsource/geist-sans/600.css';
import '@fontsource/geist-mono/400.css';
import '@fontsource/geist-mono/500.css';
import '@fontsource/geist-mono/600.css';
import 'glisse/styles.css';
import {
  createPortfolioDemoDeals,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
  MACRO_SHOCK_PRESETS,
  runSimulation,
} from '../../../../src/engine/index';
import type {
  AuditSnapshot,
  ShockDelta,
  SiteBootstrapResponse,
  SnapshotDiffResult,
  ThesisBundle,
  ThesisSummaryItem,
} from '../types';
import { App } from '../App';
import '../styles.css';

const params = new URLSearchParams(window.location.search);
const surface = params.get('surface') ?? 'portfolio';
const themeParam = params.get('theme') === 'dark' ? 'dark' : 'light';

(window as unknown as { __HURDLE_PREVIEW_THEME__?: 'light' | 'dark' }).__HURDLE_PREVIEW_THEME__ =
  themeParam;
document.documentElement.setAttribute('data-theme', themeParam);
document.documentElement.setAttribute('data-color-mode', themeParam);

const BASE_TIME = Date.parse('2026-12-11T09:30:00.000Z');
const PREV_TIME = Date.parse('2026-12-08T14:15:00.000Z');
const BASE_ISO = new Date(BASE_TIME).toISOString();
const PREV_ISO = new Date(PREV_TIME).toISOString();

function fakeHash(seedStr: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < seedStr.length; i++) {
    const ch = seedStr.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return (part(h1) + part(h2) + part(h1 ^ h2) + part(h1 + h2)).repeat(2);
}

const demoSeeds = createPortfolioDemoDeals('CD', BASE_ISO);
const icKeys = ['CD-12', 'CD-17', 'CD-21', 'CD-25'];

const bundles = new Map<string, ThesisBundle>();

demoSeeds.forEach((seed, idx) => {
  const meta = {
    ...seed.meta,
    icIssueKey: icKeys[idx],
    confluencePageId: idx === 0 ? '48291044' : undefined,
    confluenceSpaceKey: idx === 0 ? 'DEALS' : undefined,
    confluencePageTitle:
      idx === 0 ? `IC Memo: ${seed.meta.title} (${seed.meta.code})` : undefined,
  };

  // Remap diligence ticket keys cleanly per deal
  const baseIssueNum = 13 + idx * 5;
  let issueCursor = baseIssueNum;
  const graph = {
    ...seed.graph,
    nodes: seed.graph.nodes.map((node) => ({
      ...node,
      jiraBindings: node.jiraBindings.map((b) => ({
        ...b,
        issueKey: `KAN-${issueCursor++}`,
      })),
    })),
  };

  const latest = runSimulation(
    meta,
    graph,
    {
      trials: DEFAULT_SIMULATION_TRIALS,
      degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
      seed: DEFAULT_SIMULATION_SEED,
      triggerSource: 'manual',
    },
    BASE_TIME,
  );

  const driverValues: Record<string, number> = {};
  const jiraStates: Record<string, 'verified' | 'in_progress' | 'overdue' | 'flagged'> = {};
  for (const n of graph.nodes) {
    driverValues[n.key] = n.baseValue;
    for (const b of n.jiraBindings) {
      jiraStates[b.issueKey] = b.diligenceState;
    }
  }

  const prevSnap: AuditSnapshot = {
    id: `snap-${meta.id}-1`,
    thesisId: meta.id,
    timestamp: PREV_ISO,
    sequence: 1,
    prevHash: '0'.repeat(64),
    hash: fakeHash(`${meta.id}-1`),
    triggerSource: 'manual',
    actor: 'Committee reviewer',
    summary: 'Initial committee baseline after management presentation.',
    gateStatus: idx === 2 ? 'DRIFT' : 'CLEARED',
    pHurdleMet: Math.min(0.95, latest.pHurdleMet + (idx === 2 ? 0.23 : 0.04)),
    cvar5UpsidePct: latest.cvar5UpsidePct + (idx === 2 ? 8.2 : 1.4),
    baseUpsidePct: latest.baseUpsidePct + (idx === 2 ? 4.1 : 0.8),
    appliedShocks: [],
    isCommitteeReview: true,
    reviewLabel: 'Dec 8 IC Review',
    driverValues,
    jiraStates:
      idx === 2
        ? Object.fromEntries(Object.keys(jiraStates).map((k) => [k, 'in_progress' as const]))
        : jiraStates,
    openBlockerKeys: [],
  };

  const currSnap: AuditSnapshot = {
    id: `snap-${meta.id}-2`,
    thesisId: meta.id,
    timestamp: BASE_ISO,
    sequence: 2,
    prevHash: prevSnap.hash,
    hash: fakeHash(`${meta.id}-2`),
    triggerSource: idx === 2 ? 'jira_event' : 'manual',
    actor: idx === 2 ? 'Jira automation' : 'Analyst',
    summary:
      idx === 2
        ? 'Flagged critical diligence ticket KAN-23 widened insurer renewal variance.'
        : 'Synced Jira diligence checks and re-ran correlated valuation model.',
    gateStatus: latest.gateStatus,
    prevGateStatus: prevSnap.gateStatus,
    pHurdleMet: latest.pHurdleMet,
    cvar5UpsidePct: latest.cvar5UpsidePct,
    baseUpsidePct: latest.baseUpsidePct,
    appliedShocks: [],
    driverValues,
    jiraStates,
    openBlockerKeys: graph.nodes.flatMap((n) =>
      n.jiraBindings.filter((b) => b.diligenceState === 'flagged').map((b) => b.issueKey),
    ),
  };

  bundles.set(meta.id, {
    meta,
    graph,
    latest,
    auditTrail: [prevSnap, currSnap],
  });
});

function toSummary(bundle: ThesisBundle): ThesisSummaryItem {
  const openTickets = bundle.graph.nodes.flatMap((n) =>
    n.jiraBindings.filter((b) => b.diligenceState !== 'verified'),
  );
  const flagged = openTickets.find((t) => t.diligenceState === 'flagged');
  let primaryBlocker = '';
  if (bundle.latest.gateStatus !== 'CLEARED') {
    if (flagged) {
      const cleaned = flagged.summary
        .replace(/^(Verify|Audit|Confirm|Review|Check)\s+/i, '')
        .split(/\s+/)
        .slice(0, 4)
        .join(' ');
      primaryBlocker = `${cleaned} flagged`;
    } else if (bundle.latest.gateStatus === 'DRIFT') {
      primaryBlocker = `Chance of clearing below ${Math.round(bundle.meta.thresholds.driftHurdleProbability * 100)}%`;
    } else {
      primaryBlocker = `Chance of clearing below ${Math.round(bundle.meta.thresholds.minHurdleProbability * 100)}%`;
    }
  }
  const head = bundle.auditTrail[bundle.auditTrail.length - 1];
  return {
    id: bundle.meta.id,
    code: bundle.meta.code,
    title: bundle.meta.title,
    sector: bundle.meta.sector,
    template: bundle.meta.template,
    projectKey: bundle.meta.projectKey,
    icIssueKey: bundle.meta.icIssueKey,
    confluencePageId: bundle.meta.confluencePageId,
    gateStatus: bundle.latest.gateStatus,
    pHurdleMet: bundle.latest.pHurdleMet,
    cvar5UpsidePct: bundle.latest.cvar5UpsidePct,
    baseUpsidePct: bundle.latest.baseUpsidePct,
    openBlockerCount: bundle.latest.openBlockerCount,
    staleNodeCount: bundle.latest.staleNodeCount,
    primaryBlocker,
    hasActiveOverride: Boolean(
      bundle.meta.activeOverride &&
        head &&
        bundle.meta.activeOverride.snapshotHash === head.hash,
    ),
    updatedAt: bundle.meta.updatedAt,
    isDemo: bundle.meta.isDemo,
  };
}

function resolveModuleAndActive(): {
  moduleKey: string;
  activeThesisId?: string;
  empty?: boolean;
} {
  switch (surface) {
    case 'empty':
      return { moduleKey: 'hurdle-project-page', empty: true };
    case 'issue-panel':
      return { moduleKey: 'hurdle-issue-panel', activeThesisId: 'deal-msft-atvi' };
    case 'issue-panel-cleared':
      return { moduleKey: 'hurdle-issue-panel', activeThesisId: 'deal-avgo-vmw' };
    case 'issue-glance':
      return { moduleKey: 'hurdle-issue-context', activeThesisId: 'deal-msft-atvi' };
    case 'confluence-macro':
      return { moduleKey: 'hurdle-memo-macro', activeThesisId: 'deal-avgo-vmw' };
    case 'deal-cleared':
    case 'deal-shock':
    case 'deal-show-math':
      return { moduleKey: 'hurdle-project-page', activeThesisId: 'deal-avgo-vmw' };
    case 'deal-at-risk':
      return { moduleKey: 'hurdle-project-page', activeThesisId: 'deal-pfe-sgen' };
    case 'deal-blocked':
      return { moduleKey: 'hurdle-project-page', activeThesisId: 'deal-msft-atvi' };
    case 'portfolio':
    default:
      return { moduleKey: 'hurdle-project-page' };
  }
}

const initialCfg = resolveModuleAndActive();
let isEmpty = initialCfg.empty === true;
if (
  initialCfg.moduleKey === 'hurdle-project-page' &&
  initialCfg.activeThesisId &&
  !isEmpty
) {
  (window as unknown as { __HURDLE_PREVIEW_DEAL_ID__?: string }).__HURDLE_PREVIEW_DEAL_ID__ =
    initialCfg.activeThesisId;
}

(window as unknown as {
  __HURDLE_MOCK_INVOKE__: (fnKey: string, payload?: Record<string, unknown>) => Promise<unknown>;
}).__HURDLE_MOCK_INVOKE__ = async (fnKey: string, payload?: Record<string, unknown>) => {
  if (surface === 'loading' && fnKey === 'getSiteBootstrap') {
    return new Promise(() => {});
  }
  if (surface === 'error' && fnKey === 'getSiteBootstrap') {
    throw new Error('Could not reach Jira project KAN. Check app permissions and retry.');
  }

  const cfg = resolveModuleAndActive();

  switch (fnKey) {
    case 'getSiteBootstrap': {
      const theses = isEmpty ? [] : Array.from(bundles.values()).map(toSummary);
      const resp: SiteBootstrapResponse = {
        ok: true,
        capabilities: {
          hasJira: true,
          hasConfluence: true,
          moduleKey: cfg.moduleKey,
          projectKey: 'CD',
          issueKey: cfg.activeThesisId === 'deal-msft-atvi' ? 'CD-21' : 'CD-12',
        },
        projects: [
          { id: '10001', key: 'CD', name: 'Corporate Development' },
          { id: '10002', key: 'IC', name: 'Investment Committee' },
        ],
        confluenceAvailable: true,
        confluenceSpaces: [{ id: '20001', key: 'DEALS', name: 'Deal Memos' }],
        theses,
        activeThesisId: isEmpty ? null : (cfg.activeThesisId ?? null),
        macroPresets: MACRO_SHOCK_PRESETS,
        validatorHeartbeat: {
          lastCheckedAt: BASE_ISO,
          lastIssueKey: 'CD-21',
          lastResult: 'blocked',
          lastMessage: 'Blocked on UK CMA diligence check.',
          totalChecks: 3,
        },
      };
      return resp;
    }

    case 'getThesisBundle': {
      const id = (payload?.thesisId as string) ?? cfg.activeThesisId ?? 'deal-avgo-vmw';
      return { ok: true, bundle: bundles.get(id) ?? null };
    }

    case 'getChangesSinceLastReview': {
      const id = (payload?.thesisId as string) ?? 'deal-avgo-vmw';
      const b = bundles.get(id);
      if (!b || b.auditTrail.length < 2) return { ok: true, diff: null };
      const fromSnapshot = b.auditTrail[0];
      const toSnapshot = b.auditTrail[b.auditTrail.length - 1];
      const diff: SnapshotDiffResult = {
        fromSnapshot,
        toSnapshot,
        gateTransition:
          fromSnapshot.gateStatus === toSnapshot.gateStatus
            ? `Unchanged (${toSnapshot.gateStatus})`
            : `${fromSnapshot.gateStatus} to ${toSnapshot.gateStatus}`,
        pHurdleDeltaPp: (toSnapshot.pHurdleMet - fromSnapshot.pHurdleMet) * 100,
        cvar5DeltaPp: toSnapshot.cvar5UpsidePct - fromSnapshot.cvar5UpsidePct,
        baseUpsideDeltaPct: toSnapshot.baseUpsidePct - fromSnapshot.baseUpsidePct,
        driverChanges: [
          {
            key: b.graph.nodes[0].key,
            label: b.graph.nodes[0].label,
            unit: b.graph.nodes[0].unit,
            before: b.graph.nodes[0].baseValue * 0.985,
            after: b.graph.nodes[0].baseValue,
          },
        ],
        jiraChanges:
          id === 'deal-msft-atvi'
            ? [{ issueKey: 'CD-23', before: 'in_progress', after: 'flagged' }]
            : [],
        plainSummary:
          id === 'deal-msft-atvi'
            ? 'Blocked since Dec 8 IC Review. Flagging CD-23 blocked approval.'
            : 'Deal remains on track since Dec 8 IC Review with verified Jira checks.',
      };
      return { ok: true, diff };
    }

    case 'runShockPreview': {
      const thesisId = payload?.thesisId as string;
      const shocks = (payload?.shocks as ShockDelta[]) ?? [];
      const b = bundles.get(thesisId);
      if (!b) throw new Error('Deal not found');
      const result = runSimulation(
        b.meta,
        b.graph,
        {
          shocks,
          trials: DEFAULT_SIMULATION_TRIALS,
          degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
          seed: DEFAULT_SIMULATION_SEED,
          triggerSource: 'shock_lab',
        },
        BASE_TIME,
      );
      return { ok: true, result };
    }

    case 'seedDemoWorkspace': {
      isEmpty = false;
      return {
        ok: true,
        thesisId: 'deal-avgo-vmw',
        thesisIds: Array.from(bundles.keys()),
        projectKey: 'CD',
        createdIssueKeys: ['CD-12', 'CD-17', 'CD-21'],
        confluencePageId: '48291044',
        warnings: [],
        bundle: bundles.get('deal-avgo-vmw')!,
      };
    }

    case 'resetDemoWorkspace': {
      isEmpty = true;
      return {
        ok: true,
        removedThesisIds: Array.from(bundles.keys()),
        deletedIssueKeys: ['CD-12', 'CD-17', 'CD-21'],
        deletedConfluencePage: true,
        warnings: [],
      };
    }

    case 'refreshJiraBindings': {
      const thesisId = (payload?.thesisId as string) ?? 'deal-avgo-vmw';
      return { ok: true, changed: false, updatedKeys: [], bundle: bundles.get(thesisId)! };
    }

    case 'verifyAuditTrail': {
      const thesisId = (payload?.thesisId as string) ?? 'deal-avgo-vmw';
      const b = bundles.get(thesisId)!;
      return { valid: true, checkedCount: b.auditTrail.length, headHash: b.auditTrail[b.auditTrail.length - 1]?.hash ?? null };
    }

    default:
      return { ok: true, bundle: bundles.get('deal-avgo-vmw') };
  }
};

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
