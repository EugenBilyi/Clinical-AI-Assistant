"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, api, apiMutation } from "@/lib/api/client";
import type { Appointment, Patient, User } from "@/lib/api/types";

const schema = z.object({
  patient_id: z.uuid(),
  doctor_id: z.uuid(),
  start_at: z.string().min(1),
  duration_minutes: z.number().min(1).max(480),
  reason: z.string().trim().min(1).max(1000),
});

type FormValues = z.infer<typeof schema>;

export function AppointmentForm() {
  const t = useTranslations();
  const router = useRouter();
  const params = useSearchParams();
  const patients = useQuery({
    queryKey: ["patients-for-appointment"],
    queryFn: () => api<Patient[]>("/api/patients?limit=200"),
  });
  const doctors = useQuery({
    queryKey: ["doctors-for-appointment"],
    queryFn: () => api<User[]>("/api/users/doctors"),
  });
  const {
    register,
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
      toast.error(t(`errors.${(error as ApiError).code}`));
    }
  }

  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="max-w-3xl rounded-xl border border-[var(--border)] bg-white p-5 md:p-7"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <Field label={t("patientForm.identity")} error={errors.patient_id?.message}>
          <select className="form-select" {...register("patient_id")}>
            <option value="">—</option>
            {patients.data?.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.first_name} {patient.last_name} ·{" "}
                {patient.active_identifier ?? patient.phone_e164}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("appointments.doctor")} error={errors.doctor_id?.message}>
          <select className="form-select" {...register("doctor_id")}>
            <option value="">—</option>
            {doctors.data?.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.first_name} {doctor.last_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("appointments.dateTime")} error={errors.start_at?.message}>
          <Input type="datetime-local" {...register("start_at")} />
        </Field>
        <Field
          label={t("appointments.duration")}
          error={errors.duration_minutes?.message}
        >
          <Input
            type="number"
            min={1}
            max={480}
            {...register("duration_minutes", { valueAsNumber: true })}
          />
        </Field>
        <div className="md:col-span-2">
          <Field label={t("appointments.reason")} error={errors.reason?.message}>
            <Input {...register("reason")} />
          </Field>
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

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </label>
  );
}
