import type { LucideIcon } from "lucide-react";

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-ink/25 bg-paper-3 px-6 py-14 text-center">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-ink bg-vermilion text-paper shadow-[4px_4px_0_0_#15130f]">
          <Icon className="h-7 w-7" />
        </div>
        <div>
          <h2 className="font-serif text-2xl text-ink">{title}</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-ink-soft">
            {description}
          </p>
        </div>
        {action}
      </div>
    </div>
  );
}
