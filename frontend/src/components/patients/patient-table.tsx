"use client";

import { useTranslations } from "next-intl";

import { usePatients } from "@/components/patients/hooks/use-patients";
import { PatientTableRow } from "@/components/patients/patient-table-row";
import { PatientTableToolbar } from "@/components/patients/patient-table-toolbar";
import { SortableTableHeader } from "@/components/patients/sortable-table-header";

export function PatientTable() {
  const t = useTranslations();
  const {
    patients,
    isLoading,
    search,
    setSearch,
    sortBy,
    sortOrder,
    sort,
  } = usePatients();

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
      <PatientTableToolbar value={search} onChange={setSearch} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <SortableTableHeader
                column="name"
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={sort}
              >
                {t("patients.name")}
              </SortableTableHeader>
              <SortableTableHeader
                column="date_of_birth"
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={sort}
              >
                {t("patients.dateOfBirth")}
              </SortableTableHeader>
              <th className="px-5 py-3 font-semibold">
                {t("patients.identifier")}
              </th>
              <th className="px-5 py-3 font-semibold">{t("patients.phone")}</th>
              <th className="px-5 py-3 font-semibold">{t("patients.contact")}</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading &&
              Array.from({ length: 7 }, (_, index) => (
                <tr key={index}>
                  <td colSpan={6} className="px-5 py-5">
                    <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  </td>
                </tr>
              ))}
            {!isLoading &&
              patients.map((patient) => (
                <PatientTableRow key={patient.id} patient={patient} />
              ))}
            {!isLoading && patients.length === 0 && (
              <tr>
                <td
                  className="px-5 py-14 text-center text-sm text-slate-500"
                  colSpan={6}
                >
                  {t("common.noResults")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
