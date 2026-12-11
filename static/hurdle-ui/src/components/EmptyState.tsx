import React, { useState } from 'react';
import type { ConfluenceSpaceInfo, SiteProject } from '../types';
import { BrandMark } from './BrandMark';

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
  onCreateBlankDeal: (projectKey?: string) => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  projects,
  defaultProjectKey,
  confluenceAvailable,
  confluenceSpaces,
  busyAction,
  onSeedDemo,
  onCreateBlankDeal,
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
    <div className="ads-page" style={{ maxWidth: 700, paddingTop: 32 }}>
      <div className="ads-card">
        <div className="ads-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark size={28} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>Hurdle</div>
              <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                Acquisition approval gates inside Jira and Confluence
              </div>
            </div>
          </div>
        </div>

        <div className="ads-card-body">
          <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600 }}>
            Set up your first acquisition portfolio
          </h2>
          <p style={{ margin: '0 0 16px', color: 'var(--text-subtle)', fontSize: 13.5 }}>
            Seed three cross-border acquisition deals in one click so you can test every approval
            state immediately: <strong>Meridian Healthcare Malaysia</strong> (Clears hurdle),{' '}
            <strong>Harborline Cold Logistics</strong> (At risk), and{' '}
            <strong>Surya Diagnostics ASEAN</strong> (Blocked).
          </p>

          <div
            className="ads-card-subtle"
            style={{
              padding: 14,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div className="ads-field" style={{ marginBottom: 0 }}>
              <label>Jira project</label>
              <select
                className="ads-select"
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
                      {p.key} · {p.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {confluenceAvailable && confluenceSpaces.length > 0 ? (
              <div className="ads-field" style={{ marginBottom: 0 }}>
                <label>Confluence space (flagship IC memo)</label>
                <select
                  className="ads-select"
                  value={selectedSpace}
                  onChange={(e) => setSelectedSpace(e.target.value)}
                  disabled={!includeConfluence}
                >
                  {confluenceSpaces.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.key} · {s.name}
                    </option>
                  ))}
                </select>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginTop: 6,
                    fontWeight: 400,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={includeConfluence}
                    onChange={(e) => setIncludeConfluence(e.target.checked)}
                  />
                  Create linked Confluence memo
                </label>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', fontSize: 12.5, color: 'var(--text-subtle)' }}>
                Jira-only site detected. Portfolio, approval blocking, and breakeven engine work
                without Confluence.
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              className="ads-btn ads-btn-primary"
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
                ? 'Creating 3 deals & Jira tickets...'
                : 'Seed 3-deal portfolio demo'}
            </button>

            <button
              className="ads-btn"
              disabled={busyAction !== null}
              onClick={() => onCreateBlankDeal(selectedProject || undefined)}
            >
              Create single deal
            </button>
          </div>
        </div>
      </div>

      <div className="ads-footer">
        <span>Eligible for Runs on Atlassian · Zero external data egress.</span>
      </div>
    </div>
  );
};
