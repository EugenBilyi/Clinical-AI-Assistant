import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

export function SortableTableHeader<Column extends string>({
  children,
  column,
  sortBy,
  sortOrder,
  onSort,
}: {
  children: React.ReactNode;
  column: Column;
  sortBy: Column | "default" | null;
  sortOrder: "asc" | "desc";
  onSort: (column: Column) => void;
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
