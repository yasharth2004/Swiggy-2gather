import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    hint,
    error,
    leftIcon,
    rightIcon,
    className,
    wrapperClassName,
    ...rest
  },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('g-field', wrapperClassName)}>
      {label && (
        <label htmlFor={inputId} className="g-field__label">
          {label}
        </label>
      )}
      <div className="g-field__control">
        {leftIcon && (
          <span className="g-field__icon-left" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn(
            'g-input',
            Boolean(leftIcon) && 'g-input--has-left',
            Boolean(rightIcon) && 'g-input--has-right',
            Boolean(error) && 'g-input--error',
            className
          )}
          {...rest}
        />
        {rightIcon && (
          <span className="g-field__icon-right" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </div>
      {error && (
        <p id={errorId} className="g-field__error" role="alert">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="g-field__hint">
          {hint}
        </p>
      )}
    </div>
  );
});
