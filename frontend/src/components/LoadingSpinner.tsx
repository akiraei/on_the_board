// Loading spinner component

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'primary' | 'white' | 'gray';
  text?: string;
  fullScreen?: boolean;
  overlay?: boolean;
  className?: string;
  'aria-label'?: string;
}

export function LoadingSpinner({
  size = 'md',
  color = 'primary',
  text,
  fullScreen = false,
  overlay = false,
  className = '',
  'aria-label': ariaLabel = 'Loading',
}: LoadingSpinnerProps) {
  const sizeStyles = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  const colorStyles = {
    primary: 'text-blue-600',
    white: 'text-white',
    gray: 'text-gray-600',
  };

  const containerBaseStyles = 'flex justify-center items-center';
  const containerFullScreenStyles = fullScreen ? 'min-h-screen' : '';
  const containerOverlayStyles = overlay
    ? 'fixed inset-0 bg-black bg-opacity-50 z-50'
    : '';
  const containerTextStyles = text ? 'flex-col gap-2' : '';

  return (
    <div
      className={`${containerBaseStyles} ${containerFullScreenStyles} ${containerOverlayStyles} ${containerTextStyles} ${className}`}
      role="status"
      aria-label={ariaLabel}
    >
      <svg
        className={`animate-spin ${sizeStyles[size]} ${colorStyles[color]}`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      {text && <p className="text-sm text-gray-600 mt-2">{text}</p>}
    </div>
  );
}
