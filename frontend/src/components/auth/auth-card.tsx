import { Activity } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title?: string;
  subtitle: string;
  children: ReactNode;
}) {
  const t = useTranslations();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden overflow-hidden bg-slate-950 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(45,212,191,0.22),transparent_35%),radial-gradient(circle_at_80%_80%,rgba(15,118,110,0.22),transparent_32%)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[var(--accent)] text-sm font-black">
              NIS
            </span>
            <span className="font-semibold tracking-tight">Clinical NIS</span>
          </div>
          <div className="max-w-xl">
            <Activity className="mb-6 size-10 text-teal-300" strokeWidth={1.5} />
            <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
              {t("auth.heroTitle")}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
              {t("auth.heroSubtitle")}
            </p>
          </div>
          <p className="text-xs text-slate-500">{t("auth.localVersion")}</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <span className="inline-grid size-10 place-items-center rounded-xl bg-[var(--accent)] text-sm font-black text-white">
              NIS
            </span>
          </div>
          {title && (
            <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
              {title}
            </h2>
          )}
          <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
