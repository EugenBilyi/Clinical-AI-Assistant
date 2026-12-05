import { getTranslations } from "next-intl/server";

import { ProfileView } from "@/components/profile/profile-view";
import { PageHeader } from "@/components/ui/page-header";

export default async function ProfilePage() {
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("profile.title")}
        description={t("profile.subtitle")}
      />
      <ProfileView />
    </>
  );
}
