"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchablePicker } from "@/components/ui/searchable-picker";
import { FormField } from "@/components/form/form-field";
import { PatientPicker } from "@/components/appointments/patient-picker";
import { api, apiMutation } from "@/lib/api/client";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import type { Appointment, User } from "@/lib/api/types";

const schema = z.object({
  patient_id: z.guid(),
  doctor_id: z.uuid(),
  start_at: z.string().min(1),
  duration_minutes: z.number().min(1).max(480),
  reason: z.string().trim().min(1).max(1000),
});

type FormValues = z.infer<typeof schema>;

export function AppointmentForm() {
  const t = useTranslations();
  const errorMessage = useApiErrorMessage();
  const router = useRouter();
  const params = useSearchParams();
  const [doctorSearch, setDoctorSearch] = useState("");
  const doctors = useQuery({
    queryKey: ["doctors-for-appointment"],
    queryFn: () => api<Pick<User, "id" | "first_name" | "last_name">[]>("/api/users/doctors"),
  });
  const searchTerms = normalizeName(doctorSearch).trim().split(/\s+/).filter(Boolean);
  const doctorOptions = doctors.data
    ?.filter((doctor) => {
      const name = normalizeName(`${doctor.first_name} ${doctor.last_name}`);
      return searchTerms.every((term) => name.includes(term));
    })
    .map((doctor) => ({
      id: doctor.id,
      label: `${doctor.first_name} ${doctor.last_name}`,
    }));
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      patient_id: params.get("patientId") ?? "",
      doctor_id: "",
      start_at: "",
      duration_minutes: 30,
      reason: "",
    },
  });

  async function submit(values: FormValues) {
    try {
      const appointment = await apiMutation<Appointment>(
        "/api/appointments",
        "POST",
        {
          ...values,
          start_at: new Date(values.start_at).toISOString(),
        },
      );
      router.replace(`/appointments/${appointment.id}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="max-w-3xl rounded-xl border border-[var(--border)] bg-white p-5 md:p-7"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <FormField required label={t("patientForm.identity")} error={errors.patient_id?.message}>
          <Controller
            control={control}
            name="patient_id"
            render={({ field }) => (
              <PatientPicker value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(errors.patient_id)} />
            )}
          />
        </FormField>
        <FormField required label={t("appointments.doctor")} error={errors.doctor_id?.message}>
          <Controller
            control={control}
            name="doctor_id"
            render={({ field }) => {
              const doctor = doctors.data?.find((item) => item.id === field.value);
              return (
                <SearchablePicker
                  value={field.value}
                  selectedLabel={doctor ? `${doctor.first_name} ${doctor.last_name}` : ""}
                  options={doctorOptions}
                  search={doctorSearch}
                  onSearchChange={setDoctorSearch}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder={t("appointments.searchDoctor")}
                  invalid={Boolean(errors.doctor_id)}
                  loading={doctors.isLoading}
                  error={doctors.isError}
                />
              );
            }}
          />
        </FormField>
        <FormField required label={t("appointments.dateTime")} error={errors.start_at?.message}>
          <Input type="datetime-local" {...register("start_at")} />
        </FormField>
        <FormField
          required
          label={t("appointments.duration")}
          error={errors.duration_minutes?.message}
        >
          <Input
            type="number"
            min={1}
            max={480}
            {...register("duration_minutes", { valueAsNumber: true })}
          />
        </FormField>
        <div className="md:col-span-2">
          <FormField required label={t("appointments.reason")} error={errors.reason?.message}>
            <Input {...register("reason")} />
          </FormField>
        </div>
      </div>
      <div className="mt-7 flex justify-end gap-2 border-t border-slate-100 pt-5">
        <Button variant="secondary" onClick={() => router.back()}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle className="size-4 animate-spin" />}
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}

function normalizeName(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
