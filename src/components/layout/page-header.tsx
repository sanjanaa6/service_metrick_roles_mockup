import { cn } from "@/lib/utils";

interface PageHeaderProps {
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({ children, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        "top-0 z-10 w-full h-22 shrink-0 border-b border-border/60 bg-white px-6 flex items-center justify-between gap-4",
        className
      )}
    >
      {children}
    </header>
  );
}
