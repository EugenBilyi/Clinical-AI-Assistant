"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { api } from "@/lib/api/client";
import type { Patient } from "@/lib/api/types";

export type PatientSortBy = "default" | "name" | "date_of_birth";
export type PatientSortOrder = "asc" | "desc";

export function usePatients() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState<PatientSortBy>("default");
  const [sortOrder, setSortOrder] = useState<PatientSortOrder>("asc");

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const query = useQuery({
    queryKey: ["patients", debouncedSearch, sortBy, sortOrder],
    queryFn: () =>
      api<Patient[]>(
        `/api/patients?limit=100&query=${encodeURIComponent(debouncedSearch)}&sort_by=${sortBy}&sort_order=${sortOrder}`,
      ),
  });

  function sort(column: Exclude<PatientSortBy, "default">) {
    if (sortBy === column) {
      setSortOrder((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortBy(column);
    setSortOrder("asc");
  }

  return {
    ...query,
    search,
    setSearch,
    sortBy,
    sortOrder,
    sort,
    patients: query.data ?? [],
  };
}
