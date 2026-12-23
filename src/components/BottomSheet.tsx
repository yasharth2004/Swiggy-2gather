import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from './IconButton';

export interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  children: ReactNode;
  closeLabel?: string;
}

export function BottomSheet({
  isOpen,
  onClose,
  title,
  description,
  footer,
  children,
  closeLabel = 'Close sheet',
}: BottomSheetProps) {
  const titleId = useId();
  const descId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    sheetRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="g-overlay g-overlay--sheet"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className="g-sheet"
      >
        <div className="g-sheet__handle" aria-hidden="true" />
        <div className="g-dialog__header">
          <div>
            <h2 id={titleId} className="g-dialog__title">
              {title}
            </h2>
            {description && (
              <p id={descId} className="g-dialog__desc">
                {description}
              </p>
            )}
          </div>
          <IconButton
            label={closeLabel}
            icon={<X size={18} />}
            variant="ghost"
            size="sm"
            onClick={onClose}
          />
        </div>
        <div className="g-dialog__body">{children}</div>
        {footer && <div className="g-dialog__footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
