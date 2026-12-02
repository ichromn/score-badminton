interface ShuttlecockIconProps {
  className?: string;
}

export function ShuttlecockIcon({ className = 'w-4 h-4' }: ShuttlecockIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M15.5 3.5L20.5 8.5L13 14.5L9.5 11L15.5 3.5Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 11L13 14.5L9.2 18.3C7.9 19.6 5.8 19.6 4.5 18.3C3.2 17 3.2 14.9 4.5 13.6L9.5 11Z"
        fill="currentColor"
      />
      <path
        d="M12.5 7.2L16.8 11.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
