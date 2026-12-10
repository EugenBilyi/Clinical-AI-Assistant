import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import type { PatientSortBy, PatientSortOrder } from "@/components/patients/hooks/use-patients";

export function SortableTableHeader({
  children,
  column,
  sortBy,
  sortOrder,
  onSort,
}: {
  children: React.ReactNode;
  column: Exclude<PatientSortBy, "default">;
  sortBy: PatientSortBy;
  sortOrder: PatientSortOrder;
  onSort: (column: Exclude<PatientSortBy, "default">) => void;
}) {
  const active = sortBy === column;
  const Icon = !active
    ? ChevronsUpDown
    : sortOrder === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <th
      className="px-5 py-3 font-semibold"
      aria-sort={
        active
          ? sortOrder === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <button
        type="button"
        className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap hover:text-slate-900"
        onClick={() => onSort(column)}
      >
        {children}
        <Icon
          className={`size-3.5 ${
            active ? "text-[var(--accent)]" : "text-slate-400"
          }`}
        />
      </button>
    </th>
  );
}
