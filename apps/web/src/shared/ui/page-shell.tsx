import { SafeArea } from "./safe-area";

export function PageShell({
  children,
  narrow = false,
  className,
}: {
  children: React.ReactNode;
  narrow?: boolean;
  className?: string;
}) {
  return (
    <SafeArea>
      <main
        className={[
          "mx-auto w-full px-4 py-6 pb-12",
          narrow ? "max-w-md" : "max-w-3xl",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </main>
    </SafeArea>
  );
}
