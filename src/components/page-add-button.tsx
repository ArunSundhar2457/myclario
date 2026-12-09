import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PageAddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="fixed right-4 bottom-[max(calc(4.5rem+env(safe-area-inset-bottom)),calc(var(--consent-height,0px)+0.5rem))] z-30 h-12 w-12 rounded-full p-0 shadow-elevated md:static md:h-10 md:w-auto md:shrink-0 md:px-4 md:shadow-sm"
    >
      <Plus aria-hidden="true" />
      <span className="hidden md:inline">{label}</span>
    </Button>
  );
}
