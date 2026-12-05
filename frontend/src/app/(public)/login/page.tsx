import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { LanguageMenu } from "@/components/layout/language-menu";

export default async function LoginPage() {
  const t = await getTranslations("auth");

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <div className="absolute right-5 top-5">
        <LanguageMenu />
      </div>
      <LoginForm />
    </AuthCard>
  );
}
