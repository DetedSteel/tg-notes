import {
  isCategoryIconKey,
  type CategoryIconKey,
  type NoteCategoryDto,
} from "@tg-notes/shared";

const PATHS: Record<CategoryIconKey, React.ReactNode> = {
  cart: (
    <path d="M4 5h2l2 10h9l2-7H7M10 19a1 1 0 100-2 1 1 0 000 2zM17 19a1 1 0 100-2 1 1 0 000 2z" />
  ),
  cafe: (
    <>
      <path d="M6 9h10v5a4 4 0 01-4 4H10a4 4 0 01-4-4V9z" />
      <path d="M16 10h2a2 2 0 010 4h-2M8 4c.5 1 .5 2 0 3M12 4c.5 1 .5 2 0 3" />
    </>
  ),
  car: (
    <path d="M5 11l2-4h10l2 4v6H5v-6zM7 17v2M17 17v2M5 13h14" />
  ),
  bus: (
    <path d="M6 4h12v12H6zM6 10h12M8 16v2M16 16v2M8 7h2M14 7h2" />
  ),
  home: <path d="M4 11l8-7 8 7v9H4v-9zM10 20v-6h4v6" />,
  heart: (
    <path d="M12 19s-7-4.4-7-9a4 4 0 017-2.5A4 4 0 0119 10c0 4.6-7 9-7 9z" />
  ),
  smile: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M9 10h.01M15 10h.01M8.5 14.5a4 4 0 007 0" />
    </>
  ),
  bag: <path d="M6 7h12l-1 13H7L6 7zM9 7V5h6v2" />,
  bill: (
    <path d="M5 6h14v12H5zM8 10h8M8 14h5" />
  ),
  gift: (
    <path d="M4 11h16v9H4zM4 7h16v4H4zM12 7v13M12 7c0-2-1.5-3-3-3s-2 1.5-2 3M12 7c0-2 1.5-3 3-3s2 1.5 2 3" />
  ),
  wallet: (
    <path d="M4 7h16v12H4zM16 12h4M4 7V5h12" />
  ),
  briefcase: (
    <path d="M4 8h16v11H4zM9 8V5h6v3" />
  ),
  chart: <path d="M4 19h16M6 15l4-5 3 3 5-7" />,
  coin: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v8M9.5 10.5c.6-.8 1.5-1 2.5-1s2 .4 2 1.5-1 1.5-2.5 1.8c-1.5.3-2.5.7-2.5 1.8s1.2 1.6 2.5 1.6 2-.3 2.5-1" />
    </>
  ),
  plane: <path d="M3 12l18-8-8 18-2-7-8-3z" />,
  shirt: (
    <path d="M8 5l4 2 4-2 3 3-3 2v10H8V10L5 8l3-3z" />
  ),
  phone: <path d="M8 3h8v18H8zM11 18h2" />,
  dumbbell: <path d="M6 9v6M8 8v8M16 8v8M18 9v6M8 12h8" />,
  paw: (
    <>
      <circle cx="8" cy="8" r="1.6" />
      <circle cx="16" cy="8" r="1.6" />
      <circle cx="6.5" cy="12.5" r="1.5" />
      <circle cx="17.5" cy="12.5" r="1.5" />
      <path d="M9 17c0-2 1.5-3 3-3s3 1 3 3-1.5 3-3 3-3-1-3-3z" />
    </>
  ),
  book: <path d="M6 4h11a1 1 0 011 1v15H7a1 1 0 01-1-1V4zM6 19h12" />,
  wrench: <path d="M14 7a4 4 0 105.5 5.5L14 13l-8 8-2-2 8-8  .5-4z" />,
  spark: <path d="M12 3l1.4 6.6L20 11l-6.6 1.4L12 19l-1.4-6.6L4 11l6.6-1.4z" />,
};

export function CategoryIcon({
  icon,
  className = "size-4",
}: {
  icon: string | null | undefined;
  className?: string;
}) {
  const key = isCategoryIconKey(icon) ? icon : "spark";
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[key]}
    </svg>
  );
}

export function CategoryMark({
  category,
  className = "size-9",
}: {
  category: Pick<NoteCategoryDto, "color" | "icon">;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full text-white ${className}`}
      style={{ background: category.color || "var(--muted, #8e8e93)" }}
      aria-hidden
    >
      <CategoryIcon icon={category.icon} className="size-[55%]" />
    </span>
  );
}
