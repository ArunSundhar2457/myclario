import { ClarioMark } from "@/components/clario-mark";
import { cn } from "@/lib/utils";

export function ClarioBrand({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <span className="flex items-center gap-2.5" aria-label="MyClario">
      <ClarioMark className={cn("shrink-0", compact ? "h-8 w-8" : "h-10 w-10")} />
      <span>
        <span
          className={cn(
            "block font-display font-semibold leading-none",
            compact ? "text-lg" : "text-xl",
            dark ? "text-navy-foreground" : "text-foreground",
          )}
        >
          MyClario
        </span>
        {!compact && (
          <span
            className={cn(
              "mt-1 block text-[9px] leading-none",
              dark ? "text-navy-foreground/60" : "text-muted-foreground",
            )}
          >
            Your money. Your day. Sorted.
          </span>
        )}
      </span>
    </span>
  );
}
