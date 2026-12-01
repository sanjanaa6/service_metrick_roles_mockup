import type { ComponentProps } from "react";
import { SelectContent, SelectTrigger } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function OnboardingSelectTrigger({ className, ...props }: ComponentProps<typeof SelectTrigger>) {
  return (
    <SelectTrigger
      className={cn(
        "w-full min-w-0 text-left *:data-[slot=select-value]:line-clamp-none *:data-[slot=select-value]:block *:data-[slot=select-value]:truncate",
        className,
      )}
      {...props}
    />
  );
}

export function OnboardingSelectContent({
  matchTrigger = true,
  className,
  ...props
}: ComponentProps<typeof SelectContent> & { matchTrigger?: boolean }) {
  return (
    <SelectContent
      align="start"
      collisionPadding={8}
      sideOffset={4}
      className={cn(
        "min-w-(--radix-select-trigger-width) max-h-[min(16rem,var(--radix-select-content-available-height))] data-[side=bottom]:translate-y-0 data-[side=top]:translate-y-0",
        "motion-reduce:data-[state=open]:animate-none motion-reduce:data-[state=closed]:animate-none",
        "[&_[data-radix-select-viewport]]:min-w-0 [&_[data-slot=select-item]>span:last-child]:min-w-0 [&_[data-slot=select-item]>span:last-child]:wrap-anywhere",
        matchTrigger
          ? "w-(--radix-select-trigger-width) max-w-(--radix-select-content-available-width)"
          : "max-w-(--radix-select-trigger-width) sm:max-w-[min(20rem,var(--radix-select-content-available-width))]",
        className,
      )}
      {...props}
    />
  );
}
