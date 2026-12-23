import React, { useEffect, useState } from 'react';
import {
  swiggyIntegrationService,
  type McpConnectionState,
} from '@/services/swiggyIntegrationService';
import { Badge } from './Badge';

const PILL_TONES: Record<
  McpConnectionState,
  'mint' | 'neutral' | 'orange' | 'amber'
> = {
  live: 'mint',
  fallback: 'neutral',
  connecting: 'orange',
  reconnect_required: 'amber',
};

const PILL_LABELS: Record<McpConnectionState, string> = {
  live: 'Live Swiggy MCP',
  fallback: 'Schema-Matched Fallback',
  connecting: 'Connecting',
  reconnect_required: 'Reconnect Required',
};

export interface McpConnectionPillProps {
  onClick?: () => void;
}

/**
 * Compact status pill displaying the current Swiggy MCP connection mode.
 */
export const McpConnectionPill: React.FC<McpConnectionPillProps> = ({ onClick }) => {
  const [state, setState] = useState<McpConnectionState>('fallback');

  useEffect(() => {
    let active = true;
    swiggyIntegrationService
      .getStatus()
      .then((res) => {
        if (active) setState(res.connectionState);
      })
      .catch(() => {
        if (active) setState('fallback');
      });
    return () => {
      active = false;
    };
  }, []);

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
        aria-label={`Swiggy MCP status: ${PILL_LABELS[state]}`}
      >
        <Badge tone={PILL_TONES[state]}>{PILL_LABELS[state]}</Badge>
      </button>
    );
  }

  return <Badge tone={PILL_TONES[state]}>{PILL_LABELS[state]}</Badge>;
};
