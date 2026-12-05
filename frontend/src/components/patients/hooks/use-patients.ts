"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { api } from "@/lib/api/client";
import type { Patient } from "@/lib/api/types";

export function usePatients() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const query = useQuery({
    queryKey: ["patients", debouncedSearch],
    queryFn: () =>
      api<Patient[]>(
        `/api/patients?limit=100&query=${encodeURIComponent(debouncedSearch)}`,
      ),
  });

  return {
    ...query,
    search,
    setSearch,
    patients: query.data ?? [],
  };
}
