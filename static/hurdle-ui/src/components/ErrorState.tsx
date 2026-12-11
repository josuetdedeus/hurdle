import React from 'react';
import { Refresh, WarningCircle } from 'iconoir-react';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry }) => (
  <div className="h-page" style={{ maxWidth: 640, paddingTop: 48 }}>
    <div className="h-card" style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
        <WarningCircle
          width={20}
          height={20}
          strokeWidth={1.5}
          style={{ color: 'var(--text-subtle)', flexShrink: 0, marginTop: 2 }}
        />
        <div style={{ flex: 1 }}>
          <h2 className="h-h3" style={{ margin: '0 0 8px' }}>
            Could not load Hurdle
          </h2>
          <p className="h-body" style={{ margin: '0 0 16px', color: 'var(--text-subtle)' }}>
            {message}
          </p>
          <button className="h-btn h-btn-primary" onClick={onRetry}>
            <Refresh width={16} height={16} strokeWidth={1.5} />
            Retry
          </button>
        </div>
      </div>
    </div>
  </div>
);
