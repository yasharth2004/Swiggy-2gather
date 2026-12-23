import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { IconButton } from './IconButton';
import { cn } from '@/utils/cn';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

export interface ToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

const TONE_ICON = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: AlertCircle,
} as const;

export function Toast({ toast, onDismiss }: ToastProps) {
  const tone = toast.tone ?? 'info';
  const Icon = TONE_ICON[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('g-toast', `g-toast--${tone}`)}
    >
      <Icon size={18} className="g-toast__icon" aria-hidden="true" />
      <div className="g-toast__content">
        <p className="g-toast__title">{toast.title}</p>
        {toast.description && <p className="g-toast__desc">{toast.description}</p>}
      </div>
      <IconButton
        label="Dismiss notification"
        icon={<X size={15} />}
        variant="ghost"
        size="sm"
        onClick={() => onDismiss(toast.id)}
      />
    </div>
  );
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (input: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const durationMs = input.durationMs ?? 3800;
      const item: ToastItem = { ...input, id };

      setToasts((prev) => [...prev.slice(-3), item]);

      if (durationMs > 0) {
        const timer = window.setTimeout(() => dismissToast(id), durationMs);
        timersRef.current.set(id, timer);
      }
    },
    [dismissToast]
  );

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="g-toast-region" aria-live="polite" aria-relevant="additions">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
