import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { RequiredMark } from "@/components/form/required-mark";

export function FormField({
  label,
  error,
  required = false,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations();
  return (
    <label className="block space-y-2" data-invalid={Boolean(error)}>
      <span className="text-sm font-semibold text-slate-700">
        {label}
        {required && <RequiredMark />}
      </span>
      {children}
      {error && <span className="block text-xs text-red-600">
        {t.has(`validation.${error}`) ? t(`validation.${error}`) : error}
      </span>}
    </label>
  );
}
