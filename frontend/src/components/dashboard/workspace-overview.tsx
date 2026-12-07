"use client";

import { CalendarDays, ClipboardList, Users } from "lucide-react";
import { useTranslations } from "next-intl";

import { MetricCard } from "@/components/dashboard/metric-card";
import { RecentPatients } from "@/components/dashboard/recent-patients";
import { UpcomingAppointments } from "@/components/dashboard/upcoming-appointments";
import { useDashboard } from "@/components/dashboard/hooks/use-dashboard";
import { useSession } from "@/components/providers/session-provider";
import { PageHeader } from "@/components/ui/page-header";
import { formatDate } from "@/lib/utils";

export function WorkspaceOverview() {
  const user = useSession();
  const t = useTranslations();
  const { data, isLoading } = useDashboard(user.role_code);
  const openAppointments =
    data?.appointments?.filter(
      (item) => item.status === "planned" || item.status === "arrived",
    ) ?? [];
  const visibleAppointments =
    user.role_code === "doctor"
      ? openAppointments.filter((item) => item.doctor_id === user.id)
      : openAppointments;
  const todayVisits =
    data?.visits?.filter(
      (visit) =>
        visit.doctor_id === user.id &&
        new Date(visit.started_at ?? visit.created_at).toDateString() ===
          new Date().toDateString(),
    ) ?? [];

  return (
    <>
      <PageHeader
        title={t("dashboard.welcome", { name: user.first_name })}
        description={t("dashboard.workday")}
        actions={
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm">
            <CalendarDays className="size-4 text-[var(--accent)]" />
            {t("dashboard.today")}: {formatDate(new Date().toISOString(), user.date_format)}
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {user.role_code !== "administrator" && (
          <>
            <MetricCard
              icon={Users}
              label={t("dashboard.patients")}
              value={isLoading ? "—" : String(data?.patients?.length ?? 0)}
              href="/patients"
            />
            <MetricCard
              icon={CalendarDays}
              label={t("dashboard.openAppointments")}
              value={isLoading ? "—" : String(visibleAppointments.length)}
              href="/appointments"
            />
          </>
        )}
        {user.role_code === "doctor" && (
          <MetricCard
            icon={ClipboardList}
            label={t("dashboard.todayVisits")}
            value={isLoading ? "—" : String(todayVisits.length)}
            href="/visits"
          />
        )}
        {user.role_code === "administrator" && (
          <MetricCard
            icon={Users}
            label={t("dashboard.activeUsers")}
            value={isLoading ? "—" : String(data?.users?.length ?? 0)}
            href="/admin/users"
          />
        )}
      </div>
      {user.role_code !== "administrator" && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <UpcomingAppointments
            appointments={visibleAppointments}
            isLoading={isLoading}
            dateFormat={user.date_format}
          />
          <RecentPatients patients={data?.patients ?? []} />
        </div>
      )}
    </>
  );
}
