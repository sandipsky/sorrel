import { useEffect, useState } from 'react';
import { cx } from '@/lib/cx';
import { useUI, type IToast } from '@/stores';
import { HrefLink } from '../HrefLink';
import './Toaster.scss';

const ToastItem = ({ toast }: { toast: IToast }) => {
  const dismiss = useUI((s) => s.dismiss);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setLeaving(true), toast.duration ?? 3200);
    return () => clearTimeout(id);
  }, [toast.duration]);

  const { action } = toast;
  return (
    <div className={cx('toast', leaving && 'is-leaving')} onAnimationEnd={() => leaving && dismiss(toast.id)}>
      <span>{toast.message}</span>
      {action?.href && (
        <HrefLink href={action.href} onClick={() => dismiss(toast.id)}>
          {action.label}
        </HrefLink>
      )}
      {action && !action.href && (
        <button
          type="button"
          onClick={() => {
            action.onClick?.();
            dismiss(toast.id);
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
};

/** The one live region for toasts (`.toast-region`). Mounted once, in routes/__root.tsx. Call toast() from @/stores. */
export const Toaster = () => {
  const toasts = useUI((s) => s.toasts);
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
};
