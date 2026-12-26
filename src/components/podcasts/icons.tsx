type IconProps = { className?: string };

export function PlayIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
      <path d="M6 3.6v12.8a.6.6 0 0 0 .9.5l10.4-6.4a.6.6 0 0 0 0-1L6.9 3.1a.6.6 0 0 0-.9.5Z" />
    </svg>
  );
}

export function PauseIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
      <path d="M5 3.5h3.5v13H5zM11.5 3.5H15v13h-3.5z" />
    </svg>
  );
}

export function VideoIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
      <path d="M2.5 5h10A1.5 1.5 0 0 1 14 6.5v7a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 1 13.5v-7A1.5 1.5 0 0 1 2.5 5ZM15 8.6l3.2-2.2a.5.5 0 0 1 .8.4v6.4a.5.5 0 0 1-.8.4L15 11.4z" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m5 5 10 10M15 5 5 15" />
    </svg>
  );
}

/** A circling arrow around the number of seconds, mirrored to skip forward. */
export function SkipIcon({
  seconds,
  forward = false,
  className,
}: IconProps & { seconds: number; forward?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g
        transform={forward ? "matrix(-1 0 0 1 24 0)" : undefined}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7.2 5.6A8.6 8.6 0 1 0 12 4.2" />
        <path d="M10.4 1.6 7 5.4l4 3" />
      </g>
      <text
        x="12"
        y="15.6"
        textAnchor="middle"
        fontSize="7.6"
        fontWeight="700"
        fill="currentColor"
      >
        {seconds}
      </text>
    </svg>
  );
}
