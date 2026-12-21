import type { NoteKind } from "@tg-notes/shared";

const PATHS: Record<NoteKind, React.ReactNode> = {
  text: (
    <path
      d="M6 4h12v16H6zM9 8h6M9 12h6M9 16h3"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  todo: (
    <path
      d="M4 7l2 2 3-3M4 16l2 2 3-3M13 8h7M13 17h7"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  shopping: (
    <path
      d="M4 5h2l2 10h9l2-7H7M10 19a1 1 0 100-2 1 1 0 000 2zM17 19a1 1 0 100-2 1 1 0 000 2z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  events: (
    <path
      d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  collection: (
    <path
      d="M5 4h5v16H5zM12 4h3v16h-3zM17 6l3 12"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  journal: (
    <path
      d="M6 3h11a1 1 0 011 1v16a1 1 0 01-1 1H6a2 2 0 01-2-2V5a2 2 0 012-2zM4 17h14M9 7h5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  finance: (
    <path
      d="M12 3a9 9 0 109 9h-9z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  metrics: (
    <path
      d="M4 19h16M6 15l4-5 3 3 5-7"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  habits: (
    <path
      d="M4 5h4v4H4zM10 5h4v4h-4zM16 5h4v4h-4zM4 11h4v4H4zM10 11h4v4h-4zM4 17h4v4H4z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  ),
};

export function NoteKindIcon({
  kind,
  className = "size-5",
}: {
  kind: NoteKind;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      {PATHS[kind]}
    </svg>
  );
}
