import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import type { ToastMessage } from '../types/campaign';

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertTriangle
              : toast.tone === 'error'
                ? XCircle
                : Info;
        const color =
          toast.tone === 'success'
            ? 'var(--success-text)'
            : toast.tone === 'warning'
              ? 'var(--warning-text)'
              : toast.tone === 'error'
                ? 'var(--danger-text)'
                : 'var(--info-text)';
        return (
          <div
            key={toast.id}
            className={`toast ${toast.tone}`}
            onClick={() => onDismiss(toast.id)}
            style={{ cursor: 'pointer' }}
          >
            <Icon size={17} style={{ color, flexShrink: 0 }} />
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
