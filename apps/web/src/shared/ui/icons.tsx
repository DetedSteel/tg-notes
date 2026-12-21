type IconProps = { className?: string };

function Icon({
  children,
  className = "size-4",
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function ArrowLeftIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M19 12H5m7-7-7 7 7 7" />
    </Icon>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M6 9l6 6 6-6" />
    </Icon>
  );
}

export function ChevronUpIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M6 15l6-6 6 6" />
    </Icon>
  );
}

function FilledChevron({
  className,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className ?? "size-5"}
      fill="currentColor"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <FilledChevron className={className}>
      <path
        opacity="0.32"
        d="M15.15 6.55a1.15 1.15 0 0 1 0 1.63L11.33 12l3.82 3.82a1.15 1.15 0 1 1-1.63 1.63l-4.63-4.63a1.15 1.15 0 0 1 0-1.64l4.63-4.63a1.15 1.15 0 0 1 1.63 0z"
        transform="translate(1.15 .85)"
      />
      <path d="M14.7 5.2a1.25 1.25 0 0 1 0 1.77L10.67 11l4.03 4.03a1.25 1.25 0 1 1-1.77 1.77l-4.91-4.91a1.25 1.25 0 0 1 0-1.78l4.91-4.91a1.25 1.25 0 0 1 1.77 0z" />
    </FilledChevron>
  );
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <FilledChevron className={className}>
      <path
        opacity="0.32"
        d="M8.85 6.55a1.15 1.15 0 0 1 1.63 0l4.63 4.63a1.15 1.15 0 0 1 0 1.64l-4.63 4.63a1.15 1.15 0 1 1-1.63-1.63L12.67 12 8.85 8.18a1.15 1.15 0 0 1 0-1.63z"
        transform="translate(1.15 .85)"
      />
      <path d="M9.3 5.2a1.25 1.25 0 0 1 1.77 0l4.91 4.91a1.25 1.25 0 0 1 0 1.78l-4.91 4.91a1.25 1.25 0 1 1-1.77-1.77L13.33 11 9.3 6.97A1.25 1.25 0 0 1 9.3 5.2z" />
    </FilledChevron>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function TrashIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6" />
    </Icon>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </Icon>
  );
}

export function BellIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M6 9a6 6 0 1112 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6zM10 19a2 2 0 004 0" />
    </Icon>
  );
}

export function UserIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" />
    </Icon>
  );
}

export function LinkIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M10 13a4 4 0 006 .5l2-2a4 4 0 10-5.7-5.7l-1 1" />
      <path d="M14 11a4 4 0 00-6-.5l-2 2A4 4 0 009.7 18l1-1" />
    </Icon>
  );
}

export function StarIcon({
  className,
  filled = false,
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className ?? "size-4"}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 4l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z" />
    </svg>
  );
}

export function DragIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01" />
    </Icon>
  );
}
