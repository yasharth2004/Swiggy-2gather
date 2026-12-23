import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface FilterChipOption {
  id: string;
  label: string;
  count?: number;
  icon?: ReactNode;
}

export interface FilterChipsProps {
  options: FilterChipOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  label?: string;
  className?: string;
}

export function FilterChips({
  options,
  selectedId,
  onSelect,
  label = 'Filter options',
  className,
}: FilterChipsProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const lastIndex = options.length - 1;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') nextIndex = index === lastIndex ? 0 : index + 1;
    if (event.key === 'ArrowLeft') nextIndex = index === 0 ? lastIndex : index - 1;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = lastIndex;

    if (nextIndex !== null) {
      event.preventDefault();
      buttonRefs.current[nextIndex]?.focus();
      onSelect(options[nextIndex].id);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('g-chips no-scrollbar', className)}
    >
      {options.map((option, index) => {
        const isActive = option.id === selectedId;
        return (
          <button
            key={option.id}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSelect(option.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn('g-chip', isActive && 'g-chip--active')}
          >
            {option.icon && <span aria-hidden="true">{option.icon}</span>}
            <span>{option.label}</span>
            {typeof option.count === 'number' && (
              <span className="g-chip__count">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
