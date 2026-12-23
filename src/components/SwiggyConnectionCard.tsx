import React, { useEffect, useState } from 'react';
import { apiClient, shouldUseMockServices } from '@/services/apiClient';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';

type ConnectionUiState =
  | 'not_connected'
  | 'connecting'
  | 'connected'
  | 'reconnect_required'
  | 'failed';

interface SwiggyStatusResponse {
  mode: string;
  connectionState: 'live' | 'fallback' | 'connecting' | 'reconnect_required';
  label: string;
  connected: boolean;
  expiresAt: string | null;
}

const STATE_META: Record<ConnectionUiState, { label: string; tone: 'neutral' | 'mint' | 'amber' | 'danger' | 'orange' }> = {
  not_connected: { label: 'Not connected', tone: 'neutral' },
  connecting: { label: 'Connecting', tone: 'orange' },
  connected: { label: 'Connected', tone: 'mint' },
  reconnect_required: { label: 'Reconnect required', tone: 'amber' },
  failed: { label: 'Connection failed', tone: 'danger' },
};

export const SwiggyConnectionCard: React.FC = () => {
  const [uiState, setUiState] = useState<ConnectionUiState>('not_connected');
  const [providerMode, setProviderMode] = useState<string>('mock');
  const [message, setMessage] = useState<string | null>(null);

  const loadStatus = async () => {
    if (shouldUseMockServices()) {
      setProviderMode('mock');
      setUiState('not_connected');
      return;
    }
    try {
      const res = await apiClient.get<SwiggyStatusResponse>('/integrations/swiggy/status');
      setProviderMode(res.mode);
      if (res.connected) {
        setUiState('connected');
      } else if (res.connectionState === 'reconnect_required') {
        setUiState('reconnect_required');
      } else {
        setUiState('not_connected');
      }
      setMessage(null);
    } catch {
      setUiState('not_connected');
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleConnect = async () => {
    if (shouldUseMockServices()) {
      setMessage('Running in local demo mode. Configure the backend with SWIGGY_MCP_MODE to connect.');
      return;
    }
    setUiState('connecting');
    setMessage(null);
    try {
      const res = await apiClient.get<{ authorizeUrl: string }>('/integrations/swiggy/connect');
      if (res.authorizeUrl) {
        window.location.href = res.authorizeUrl;
      } else {
        setUiState('failed');
        setMessage('Authorization URL was not returned by the server.');
      }
    } catch (err) {
      setUiState('failed');
      setMessage(err instanceof Error ? err.message : 'Unable to start Swiggy authorization.');
    }
  };

  const handleDisconnect = async () => {
    try {
      await apiClient.post('/integrations/swiggy/disconnect', {});
      setUiState('not_connected');
      setMessage('Swiggy account disconnected.');
    } catch (err) {
      setUiState('failed');
      setMessage(err instanceof Error ? err.message : 'Unable to disconnect Swiggy account.');
    }
  };

  const meta = STATE_META[uiState];

  return (
    <Card className="g-profile-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 'var(--text-base, 1rem)' }}>Swiggy MCP Connection</h3>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--text-sm, 0.875rem)', color: 'var(--color-text-muted, #6b7280)' }}>
            Mode: {providerMode === 'mock' ? 'Schema-Matched Fallback (demo)' : providerMode}
          </p>
        </div>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>

      {message && (
        <p style={{ margin: '10px 0 0', fontSize: 'var(--text-sm, 0.875rem)', color: 'var(--color-text-muted, #6b7280)' }}>
          {message}
        </p>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        {uiState === 'connected' ? (
          <Button variant="secondary" size="sm" onClick={handleDisconnect}>
            Disconnect Swiggy
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            onClick={handleConnect}
            disabled={uiState === 'connecting'}
          >
            {uiState === 'connecting' ? 'Connecting…' : 'Connect Swiggy'}
          </Button>
        )}
      </div>
    </Card>
  );
};
