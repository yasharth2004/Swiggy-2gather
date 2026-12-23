import { RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  swiggyIntegrationService,
  type McpConnectionState,
  type McpTraceEntry,
  type SwiggyStatusPayload,
} from '@/services/swiggyIntegrationService';
import { Badge } from './Badge';
import { Button } from './Button';

const STATUS_BADGE: Record<
  McpConnectionState,
  { label: string; tone: 'mint' | 'amber' | 'orange' | 'neutral' }
> = {
  live: { label: 'Live MCP', tone: 'mint' },
  fallback: { label: 'Sandbox fallback', tone: 'amber' },
  connecting: { label: 'Connecting', tone: 'orange' },
  reconnect_required: { label: 'Reconnect required', tone: 'amber' },
};

export interface McpInfoDrawerProps {
  open: boolean;
  onClose: () => void;
  status: SwiggyStatusPayload | null;
  onTraceCountChange?: (count: number) => void;
}

export function McpInfoDrawer({
  open,
  onClose,
  status,
  onTraceCountChange,
}: McpInfoDrawerProps) {
  const [selectedServer, setSelectedServer] = useState<'all' | 'dineout' | 'scenes'>('dineout');
  const [tools, setTools] = useState<string[]>([]);
  const [officialInventory, setOfficialInventory] = useState(false);
  const [traces, setTraces] = useState<McpTraceEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const loadTraces = useCallback(
    async (silent = false) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await swiggyIntegrationService.getTraces(30, selectedServer);
        const items = res.items || [];
        setTraces(items);
        onTraceCountChange?.(res.total ?? items.length);
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Unable to load tool traces.');
        }
      } finally {
        inFlightRef.current = false;
        if (!silent) setLoading(false);
      }
    },
    [onTraceCountChange, selectedServer]
  );

  // Fetch immediately on open and poll every 3s while open; clean up on close.
  useEffect(() => {
    if (!open) return;
    void loadTraces(false);
    const intervalId = window.setInterval(() => {
      void loadTraces(true);
    }, 3000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [open, loadTraces]);

  const [toolsLoading, setToolsLoading] = useState(false);

  const loadTools = useCallback(async () => {
    setToolsLoading(true);
    try {
      if (selectedServer === 'all') {
        const [dRes, sRes] = await Promise.all([
          swiggyIntegrationService.getTools('dineout'),
          swiggyIntegrationService.getTools('scenes'),
        ]);
        const merged = [
          ...(Array.isArray(dRes.tools) ? dRes.tools : []),
          ...(Array.isArray(sRes.tools) ? sRes.tools : []),
        ];
        setTools(merged);
        setOfficialInventory(
          Boolean(dRes.officialInventoryAvailable || sRes.officialInventoryAvailable)
        );
      } else {
        const res = await swiggyIntegrationService.getTools(selectedServer);
        setTools(Array.isArray(res.tools) ? res.tools : []);
        setOfficialInventory(Boolean(res.officialInventoryAvailable));
      }
    } catch {
      setTools([]);
      setOfficialInventory(false);
    } finally {
      setToolsLoading(false);
    }
  }, [selectedServer]);

  const handleRefresh = useCallback(() => {
    void loadTraces(false);
    void loadTools();
  }, [loadTraces, loadTools]);

  useEffect(() => {
    if (!open) return;
    void loadTools();
  }, [open, loadTools]);

  if (!open) return null;

  const connState: McpConnectionState = status?.connectionState ?? 'fallback';
  const badgeMeta = STATUS_BADGE[connState];
  const endpoint =
    selectedServer === 'all'
      ? 'https://mcp.swiggy.com/dineout · /scenes'
      : selectedServer === 'scenes'
        ? 'https://mcp.swiggy.com/scenes'
        : 'https://mcp.swiggy.com/dineout';
  const title =
    selectedServer === 'all'
      ? 'Swiggy MCP Activity'
      : selectedServer === 'dineout'
        ? 'Swiggy Dineout MCP'
        : 'Swiggy Scenes MCP';
  const filteredTraces = traces;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Swiggy MCP Inspector"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        backgroundColor: 'rgba(15, 23, 42, 0.35)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '420px',
          height: '100%',
          backgroundColor: 'var(--color-surface, #ffffff)',
          color: 'var(--color-text, #111827)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-8px 0 32px rgba(0,0,0,0.16)',
          overflow: 'hidden',
        }}
      >
        {/* Header matching reference screenshot */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            padding: '16px 20px 12px',
            borderBottom: '1px solid var(--color-border, #e5e7eb)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#ea580c' }}>&gt;_</span>
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{title}</h2>
              <Badge tone={badgeMeta.tone} size="sm">
                {badgeMeta.label}
              </Badge>
            </div>
            <div
              style={{
                marginTop: 4,
                fontSize: '0.76rem',
                fontFamily: 'monospace',
                color: 'var(--color-text-muted, #6b7280)',
              }}
            >
              {endpoint}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Swiggy MCP drawer"
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              padding: 4,
              display: 'inline-flex',
              color: 'inherit',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '14px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {/* Server Switcher */}
          <div style={{ display: 'flex', gap: 8 }}>
            <Button
              size="sm"
              variant={selectedServer === 'all' ? 'primary' : 'secondary'}
              onClick={() => setSelectedServer('all')}
            >
              All Activity
            </Button>
            <Button
              size="sm"
              variant={selectedServer === 'dineout' ? 'primary' : 'secondary'}
              onClick={() => setSelectedServer('dineout')}
            >
              Dineout
            </Button>
            <Button
              size="sm"
              variant={selectedServer === 'scenes' ? 'primary' : 'secondary'}
              onClick={() => setSelectedServer('scenes')}
            >
              Scenes
            </Button>
          </div>

          {/* Registered Tools */}
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: 8 }}>
              {officialInventory
                ? `Discovered MCP tools (${tools.length})`
                : `Local supported operations (${tools.length})`}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {tools.map((tool) => (
                <code
                  key={tool}
                  style={{
                    fontSize: '0.73rem',
                    fontWeight: 600,
                    padding: '4px 8px',
                    borderRadius: 6,
                    color: '#c2410c',
                    backgroundColor: '#fff7ed',
                    border: '1px solid #fed7aa',
                  }}
                >
                  {tool}
                </code>
              ))}
            </div>
          </div>

          {/* Live Tool Traces */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                Live tool traces ({traces.length}/30)
              </span>
              <button
                type="button"
                className="mcp-refresh-button"
                onClick={handleRefresh}
                disabled={loading || toolsLoading}
              >
                <RefreshCw
                  aria-hidden="true"
                  style={loading || toolsLoading ? { animation: 'spin 0.8s linear infinite' } : undefined}
                />
                <span>{loading || toolsLoading ? 'Refreshing…' : 'Refresh'}</span>
              </button>
            </div>

            {loading && traces.length === 0 && (
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted, #6b7280)' }}>
                Loading tool traces…
              </p>
            )}
            {error && (
              <p style={{ fontSize: '0.82rem', color: '#dc2626' }}>{error}</p>
            )}
            {!loading && !error && filteredTraces.length === 0 && (
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted, #6b7280)' }}>
                No {selectedServer} traces yet. Open a plan or call availability to populate live traces.
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredTraces.map((trace) => (
                <div
                  key={trace.id}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: '1px solid var(--color-border, #e5e7eb)',
                    backgroundColor: 'var(--color-surface, #ffffff)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <code style={{ fontSize: '0.84rem', fontWeight: 700 }}>{trace.toolName}</code>
                    <Badge tone={trace.origin === 'mcp-live' ? 'mint' : 'amber'} size="sm">
                      {trace.origin === 'mcp-live' ? 'live' : 'fallback'}
                    </Badge>
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: '0.74rem',
                      color: 'var(--color-text-muted, #6b7280)',
                    }}
                  >
                    tools/call · {trace.durationMs}ms ·{' '}
                    {new Date(trace.timestamp).toLocaleTimeString()}
                  </div>
                  {trace.summary && (
                    <div style={{ marginTop: 6, fontSize: '0.79rem', color: '#374151' }}>
                      {trace.summary}
                    </div>
                  )}
                  {trace.args && (
                    <pre
                      style={{
                        margin: '8px 0 0',
                        padding: '8px 10px',
                        borderRadius: 8,
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        fontSize: '0.72rem',
                        overflowX: 'auto',
                        lineHeight: 1.4,
                      }}
                    >
                      {JSON.stringify(trace.args, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
