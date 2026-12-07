import { useTranslations } from "next-intl";

export function RequiredMark() {
  const t = useTranslations();
  return (
    <span className="ml-1.5 text-[11px] font-normal text-slate-400">
      {t("common.required")}
    </span>
  );
}
