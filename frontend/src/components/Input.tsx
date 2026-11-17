import { useId } from 'react';

interface InputProps {
  type?: string;
  name?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  hint?: string;
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  disabled?: boolean;
  label?: string;
  required?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  maxLength?: number;
}

export default function Input({
  type = 'text',
  name,
  autoComplete,
  inputMode,
  hint = '',
  placeholder = '',
  value = '',
  onChange,
  error = '',
  disabled = false,
  label = '',
  required = false,
  className = '',
  size = 'md',
  maxLength,
}: InputProps) {
  const id = useId();
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-base',
    lg: 'px-4 py-3 text-lg',
  };

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block font-semibold text-gray-700 mb-2.5 text-sm">
          {label}
          {required && <span className="text-red-600 ml-1">*</span>}
        </label>
      )}
      <input
        id={id}
        name={name}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`w-full border-2 rounded-md transition-all duration-200 focus:outline-hidden ${
          error
            ? 'border-red-500 focus:ring-2 focus:ring-red-200'
            : 'border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
        } disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed ${sizeClasses[size]} ${className}`}
      />
      {error ? (
        <p id={`${id}-note`} className="text-red-600 text-sm mt-2 font-medium">{error}</p>
      ) : hint ? (
        <p id={`${id}-note`} className="text-gray-500 text-xs mt-1.5">{hint}</p>
      ) : null}
    </div>
  );
}
