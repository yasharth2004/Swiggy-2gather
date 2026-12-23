/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_REALTIME_URL?: string;
  readonly VITE_REALTIME_TRANSPORT?: 'websocket' | 'sse' | 'mock';
  readonly VITE_USE_MOCK_SERVICES?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
