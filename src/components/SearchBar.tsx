import { Search, SlidersHorizontal, X } from 'lucide-react';
import { type InputHTMLAttributes } from 'react';
import { IconButton } from './IconButton';
import { cn } from '@/utils/cn';

export interface SearchBarProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  onFilterClick?: () => void;
  filterLabel?: string;
  clearLabel?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  onFilterClick,
  filterLabel = 'Open filters',
  clearLabel = 'Clear search',
  placeholder = 'Search restaurants, concerts, comedy...',
  className,
  ...rest
}: SearchBarProps) {
  return (
    <div className={cn('g-search', className)} role="search">
      <Search size={18} className="g-search__icon" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={rest['aria-label'] ?? placeholder}
        className="g-search__input"
        {...rest}
      />
      {value.length > 0 && (
        <IconButton
          label={clearLabel}
          icon={<X size={16} />}
          variant="ghost"
          size="sm"
          onClick={() => onChange('')}
        />
      )}
      {onFilterClick && (
        <IconButton
          label={filterLabel}
          icon={<SlidersHorizontal size={16} />}
          variant="ghost"
          size="sm"
          onClick={onFilterClick}
        />
      )}
    </div>
  );
}
