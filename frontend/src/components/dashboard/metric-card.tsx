import { ArrowRight } from "lucide-react";
import Link from "next/link";

export function MetricCard({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-[var(--border)] bg-white p-5 hover:border-teal-200 hover:shadow-sm"
    >
      <div className="flex items-start justify-between">
        <span className="grid size-10 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon className="size-5" />
        </span>
        <ArrowRight className="size-4 text-slate-300 group-hover:text-[var(--accent)]" />
      </div>
      <p className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">
        {value}
      </p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </Link>
  );
}
