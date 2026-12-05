import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth/auth-card";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { LanguageMenu } from "@/components/layout/language-menu";

export default async function ChangePasswordPage() {
  const t = await getTranslations("auth");

  return (
    <AuthCard title={t("changeTitle")} subtitle={t("changeSubtitle")}>
      <div className="absolute right-5 top-5">
        <LanguageMenu />
      </div>
      <ChangePasswordForm />
    </AuthCard>
  );
}
