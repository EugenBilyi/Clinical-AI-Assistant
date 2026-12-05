import { Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";

export function PatientTableToolbar({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useTranslations();
  return (
    <div className="border-b border-slate-100 p-4">
      <div className="relative max-w-xl">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="pl-10"
          placeholder={t("patients.searchPlaceholder")}
        />
      </div>
    </div>
  );
}
