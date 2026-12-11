import React, { useState } from 'react';
import type {
  ConfluenceSpaceInfo,
  SiteProject,
  ValuationModelType,
} from '../types';

interface EmptyStateProps {
  projects: SiteProject[];
  defaultProjectKey?: string;
  confluenceAvailable: boolean;
  confluenceSpaces: ConfluenceSpaceInfo[];
  busyAction: string | null;
  onSeedDemo: (params: {
    projectKey?: string;
    spaceId?: string;
    includeConfluence: boolean;
  }) => void;
  onCreateTemplate: (template: ValuationModelType, projectKey?: string) => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  projects,
  defaultProjectKey,
  confluenceAvailable,
  confluenceSpaces,
  busyAction,
  onSeedDemo,
  onCreateTemplate,
}) => {
  const [selectedProject, setSelectedProject] = useState(
    defaultProjectKey ?? projects[0]?.key ?? '',
  );
  const [selectedSpace, setSelectedSpace] = useState(
    confluenceSpaces[0]?.id ?? '',
  );
  const [includeConfluence, setIncludeConfluence] = useState(
    confluenceAvailable && confluenceSpaces.length > 0,
  );

  return (
    <div style={{ maxWidth: 760, margin: '28px auto' }}>
      <div className="card">
        <div className="card-header" style={{ padding: '14px 18px' }}>
          <div className="brand-group">
            <span className="brand-icon">H</span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, letterSpacing: '0.06em' }}>
                HURDLE
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                Automated stress-testing and approval gates for capital decisions
              </div>
            </div>
          </div>
          <span className="pill pill-cleared">
            <span className="dot" />
            Runs on Atlassian
          </span>
        </div>

        <div className="card-body" style={{ padding: '20px 18px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 750 }}>
            Launch Your First Live Investment Gate
          </h2>
          <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)', fontSize: 13 }}>
            Seed the flagship <strong>Apex Photonics Malaysia (APX-MY)</strong> semiconductor
            deal in one click. Hurdle creates 1 Jira IC Approval ticket, 4 linked due-diligence
            tickets{confluenceAvailable ? ', and a synced Confluence Investment Memo' : ''}, then runs
            a 5,000-trial Cholesky Student-t simulation inside Forge.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 12,
              padding: 14,
              borderRadius: 9,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              marginBottom: 16,
            }}
          >
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Target Jira Project</label>
              <select
                className="select"
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
              >
                {projects.length === 0 ? (
                  <option value={defaultProjectKey ?? ''}>
                    {defaultProjectKey ?? 'Auto-discover project'}
                  </option>
                ) : (
                  projects.map((p) => (
                    <option key={p.id} value={p.key}>
                      {p.key} | {p.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {confluenceAvailable && confluenceSpaces.length > 0 ? (
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Confluence Space (Optional Memo)</label>
                <select
                  className="select"
                  value={selectedSpace}
                  onChange={(e) => setSelectedSpace(e.target.value)}
                  disabled={!includeConfluence}
                >
                  {confluenceSpaces.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.key} | {s.name}
                    </option>
                  ))}
                </select>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginTop: 5,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={includeConfluence}
                    onChange={(e) => setIncludeConfluence(e.target.checked)}
                  />
                  Create synced Confluence IC Memo
                </label>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
                Jira-only mode detected. Full Monte Carlo engine, Shock Lab, and Jira Ship Gate work out of the box.
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
            <button
              className="btn btn-primary"
              style={{ height: 36, padding: '0 16px', fontSize: 13 }}
              disabled={busyAction !== null}
              onClick={() =>
                onSeedDemo({
                  projectKey: selectedProject || undefined,
                  spaceId: includeConfluence ? selectedSpace || undefined : undefined,
                  includeConfluence,
                })
              }
            >
              {busyAction === 'seedDemo'
                ? 'Seeding Jira & Monte Carlo Baseline...'
                : 'Seed Institutional Demo (1 Click)'}
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 8 }}>
              Or Start From an Institutional Model Template
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                className="btn"
                disabled={busyAction !== null}
                onClick={() => onCreateTemplate('dcf_fx', selectedProject || undefined)}
              >
                Equity DCF + FX
              </button>
              <button
                className="btn"
                disabled={busyAction !== null}
                onClick={() => onCreateTemplate('ev_ebitda_fx', selectedProject || undefined)}
              >
                PE / M&amp;A (EV/EBITDA)
              </button>
              <button
                className="btn"
                disabled={busyAction !== null}
                onClick={() => onCreateTemplate('credit_coverage', selectedProject || undefined)}
              >
                Credit Coverage
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
