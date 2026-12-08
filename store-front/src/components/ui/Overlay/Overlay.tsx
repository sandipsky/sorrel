import type { CSSProperties, ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { cx } from '@/lib/cx';
import { IconButton } from '../IconButton';
import './Overlay.scss';

// Radix Dialog does the hard parts (plan §2): focus trap, Escape, scroll lock, focus return,
// and hiding the rest of the page from screen readers. Open and close are CSS animations keyed
// on [data-state], which Radix waits for before unmounting.

export interface IDrawerProps {
  open: boolean;
  onClose: () => void;
  side?: 'right' | 'left';
  /** The dialog's name. Shown in the head unless `head` replaces it. */
  title: ReactNode;
  /** Replaces the head's title, e.g. with the logo. `title` is then read to screen readers only. */
  head?: ReactNode;
  closeLabel?: string;
  /** Between the head and the scrolling body: the bag's shipping meter. */
  beforeBody?: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** The mockup's `.drawer`: a panel from the side. The bag, the mobile menu, the listing's filters. */
export const Drawer = ({
  open,
  onClose,
  side = 'right',
  title,
  head,
  closeLabel = 'Close',
  beforeBody,
  footer,
  className,
  bodyClassName,
  children,
}: IDrawerProps) => (
  <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
    <Dialog.Portal>
      <Dialog.Overlay className="drawer-scrim" />
      <Dialog.Content className={cx('drawer', side === 'left' && 'left', className)} aria-describedby={undefined}>
        <div className="drawer-head">
          {head ? (
            <>
              {head}
              <Dialog.Title className="visually-hidden">{title}</Dialog.Title>
            </>
          ) : (
            <Dialog.Title className="drawer-title">{title}</Dialog.Title>
          )}
          <IconButton icon="close" label={closeLabel} onClick={onClose} />
        </div>
        {beforeBody}
        <div className={cx('drawer-body', bodyClassName)}>{children}</div>
        {footer && <div className="drawer-foot">{footer}</div>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);

export interface IModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Max width in px. Default 720. */
  width?: number;
  footer?: ReactNode;
  /** `zoom` for the full-screen product image viewer. */
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** The mockup's `.modal`: centred on larger screens, a bottom sheet under 720px. */
export const Modal = ({ open, onClose, title, width, footer, className, bodyClassName, children }: IModalProps) => (
  <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
    <Dialog.Portal>
      <Dialog.Overlay className={cx('modal', className)}>
        <Dialog.Content
          className="modal-dialog"
          style={width ? ({ '--modal-w': `${width}px` } as CSSProperties) : undefined}
          aria-describedby={undefined}
        >
          <div className="modal-head">
            <Dialog.Title className="h4">{title}</Dialog.Title>
            <IconButton icon="close" label="Close" onClick={onClose} />
          </div>
          <div className={cx('modal-body', bodyClassName)}>{children}</div>
          {footer && <div className="modal-foot">{footer}</div>}
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  </Dialog.Root>
);
