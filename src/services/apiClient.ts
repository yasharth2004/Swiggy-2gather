import type { ApiErrorPayload } from '@/types/domain';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string>;
  readonly requestId?: string;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.fieldErrors = payload.fieldErrors;
    this.requestId = payload.requestId;
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function isValidationError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 400 || error.status === 422);
}

export function isConflictError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409;
}

export interface ApiClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  getAuthToken?: () => string | null;
  onUnauthorized?: (error: ApiError) => void;
}

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

const DEFAULT_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'http://localhost:8080/api/v1';

export class ApiClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private getAuthToken?: () => string | null;
  private onUnauthorized?: (error: ApiError) => void;

  constructor(config?: Partial<ApiClientConfig>) {
    this.baseUrl = (config?.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
    this.timeoutMs = config?.timeoutMs ?? 12_000;
    this.getAuthToken = config?.getAuthToken;
    this.onUnauthorized = config?.onUnauthorized;
  }

  configureAuth(handlers: {
    getAuthToken?: () => string | null;
    onUnauthorized?: (error: ApiError) => void;
  }): void {
    this.getAuthToken = handlers.getAuthToken;
    this.onUnauthorized = handlers.onUnauthorized;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  private buildUrl(path: string, query?: RequestOptions['query']): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  async request<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), this.timeoutMs);

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options?.headers,
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const token = this.getAuthToken?.();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (options?.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    }

    try {
      const response = await fetch(this.buildUrl(path, options?.query), {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: options?.signal ?? controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      const parsed = contentType.includes('application/json')
        ? ((await response.json()) as unknown)
        : undefined;

      if (!response.ok) {
        const errorBody = (parsed as { error?: ApiErrorPayload } | undefined)?.error ?? {
          code: response.status === 401 ? 'UNAUTHORIZED' : response.status === 403 ? 'FORBIDDEN' : 'REQUEST_FAILED',
          message:
            response.status === 401
              ? 'Your session has expired. Please sign in again.'
              : response.status === 403
                ? 'You do not have permission to perform this action.'
                : `Request failed with status ${response.status}.`,
        };
        const apiError = new ApiError(response.status, errorBody);
        if (response.status === 401 || response.status === 403) {
          this.onUnauthorized?.(apiError);
        }
        throw apiError;
      }

      // Unwrap standard { data: T } envelope if backend returns it
      if (parsed && typeof parsed === 'object' && 'data' in parsed) {
        return (parsed as { data: T }).data;
      }
      return parsed as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError(408, {
          code: 'TIMEOUT',
          message: 'The request timed out. Please try again.',
        });
      }
      throw new ApiError(0, {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the server. Check your connection and try again.',
      });
    } finally {
      globalThis.clearTimeout(timer);
    }
  }

  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('POST', path, body, options);
  }

  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PATCH', path, body, options);
  }

  delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, undefined, options);
  }
}

export const apiClient = new ApiClient();

export function shouldUseMockServices(): boolean {
  const flag =
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_USE_MOCK_SERVICES : 'true';
  return flag !== 'false';
}
