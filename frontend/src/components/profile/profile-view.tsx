"use client";

import { Check, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LanguageMenu } from "@/components/layout/language-menu";
import { ApiError, apiMutation } from "@/lib/api/client";
import type { DateFormat } from "@/lib/api/types";
import { RequiredMark } from "@/components/form/required-mark";
import { Select } from "@/components/ui/select";

export function ProfileView() {
  const user = useSession();
  const t = useTranslations();
  const router = useRouter();
  const [displayName, setDisplayName] = useState(
    user.display_name ?? `${user.first_name} ${user.last_name}`,
  );
  const [dateFormat, setDateFormat] = useState<DateFormat>(user.date_format);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await apiMutation("/api/auth/profile", "PATCH", {
        display_name: displayName,
        date_format: dateFormat,
      });
      toast.success(t("clinical.saved"));
      router.refresh();
    } catch (error) {
      toast.error(t(`errors.${(error as ApiError).code}`));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
      <section className="rounded-xl border border-[var(--border)] bg-white p-6">
        <h2 className="font-semibold text-slate-950">
          {t("profile.displayName")}
          <RequiredMark />
        </h2>
        <p className="mt-1 text-sm text-slate-500">{t("profile.displayNameHint")}</p>
        <div className="mt-5 max-w-xl">
          <Input
            value={displayName}
            maxLength={30}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <label
            htmlFor="date-format"
            className="font-semibold text-slate-950"
          >
            {t("profile.dateFormat")}
          </label>
          <p className="mt-1 text-sm text-slate-500">
            {t("profile.dateFormatHint")}
          </p>
          <Select
            id="date-format"
            wrapperClassName="mt-4 max-w-xl"
            value={dateFormat}
            onChange={(event) => setDateFormat(event.target.value as DateFormat)}
          >
            <option value="DD.MM.YYYY">{t("profile.dateFormats.dmyDot")}</option>
            <option value="DD/MM/YYYY">
              {t("profile.dateFormats.dmySlash")}
            </option>
            <option value="MM/DD/YYYY">
              {t("profile.dateFormats.mdySlash")}
            </option>
            <option value="YYYY-MM-DD">
              {t("profile.dateFormats.iso")}
            </option>
          </Select>
        </div>

        <Button
          className="mt-6"
          disabled={saving || !displayName.trim() || displayName.length > 30}
          onClick={save}
        >
          {saving ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Check className="size-4" />
          )}
          {t("common.save")}
        </Button>

        <dl className="mt-8 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-400">
              {t("profile.email")}
            </dt>
            <dd className="mt-2 text-sm font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-400">
              {t("profile.role")}
            </dt>
            <dd className="mt-2 text-sm font-medium">
              {t(`nav.role.${user.role_code}`)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-white p-6">
        <h2 className="font-semibold">{t("profile.language")}</h2>
        <div className="mt-4">
          <LanguageMenu />
        </div>
      </section>
    </div>
  );
}
