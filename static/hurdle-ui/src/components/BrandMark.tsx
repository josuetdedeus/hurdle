import React from 'react';

interface BrandMarkProps {
  size?: number;
}

/**
 * Direction 1 (Atlassian Native) Hurdle geometric gate mark.
 * Legible at 16px, 24px, 32px, and Marketplace 512px scales.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 24 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 512 512"
    width={size}
    height={size}
    style={{ display: 'block', flexShrink: 0 }}
    aria-hidden="true"
  >
    <rect width="512" height="512" rx="108" fill="#0C66E4" />
    <rect x="116" y="132" width="52" height="248" rx="14" fill="#FFFFFF" />
    <rect x="344" y="132" width="52" height="248" rx="14" fill="#FFFFFF" />
    <rect x="148" y="232" width="216" height="48" rx="12" fill="#FFFFFF" />
    <rect x="266" y="132" width="52" height="72" rx="14" fill="#4BCE97" />
  </svg>
);
