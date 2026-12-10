"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { SearchablePicker } from "@/components/ui/searchable-picker";
import { api } from "@/lib/api/client";
import type { Patient } from "@/lib/api/types";

export function PatientPicker({
  value,
  onChange,
  onBlur,
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  invalid: boolean;
}) {
  const t = useTranslations();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const patients = useQuery({
    queryKey: ["patient-picker", debounced],
    queryFn: () =>
      api<Patient[]>(`/api/patients?limit=100&query=${encodeURIComponent(debounced)}`),
    enabled: open,
  });
  const results = debounced === search.trim() ? patients.data : undefined;
  const selected = useQuery({
    queryKey: ["patient", value],
    queryFn: () => api<Patient>(`/api/patients/${value}`),
    enabled: Boolean(value),
  });
  const name = selected.data
    ? `${selected.data.first_name} ${selected.data.last_name}`
    : "";
  return (
    <SearchablePicker
      value={value}
      selectedLabel={name}
      options={results?.map((patient) => ({
        id: patient.id,
        label: `${patient.first_name} ${patient.last_name} · ${patient.active_identifier ?? ""}`,
      }))}
      search={search}
      onSearchChange={setSearch}
      onOpenChange={setOpen}
      onChange={onChange}
      onBlur={onBlur}
      placeholder={t("patients.searchPlaceholder")}
      invalid={invalid}
      loading={open && (patients.isFetching || search.trim() !== debounced)}
      error={(open && patients.isError) || (!open && selected.isError)}
    />
  );
}
