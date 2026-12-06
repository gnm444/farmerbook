import type { Metadata } from "next";
import Link from "next/link";
import { ProductHeader } from "@/components/product-header";
import { SettingsNav } from "@/components/settings-nav";
import { ProfileSettingsForm } from "@/features/profiles/profile-settings-form";
import { OrganicCertificationForm } from "@/features/profiles/organic-certification-form";
import { loadCurrentOrganicCertification } from "@/features/profiles/organic-certification-queries";
import { loadCurrentProfile } from "@/features/profiles/queries";
import { loadFarmDetails } from "@/features/profiles/farm-details";
import { FarmDetailsForm } from "@/features/profiles/farm-details-form";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getServerTranslations } from "@/lib/i18n";

export const metadata: Metadata = { title: "Profile settings" };

export default async function ProfileSettingsPage() {
  const [profile, { t }] = await Promise.all([
    loadCurrentProfile(),
    getServerTranslations("settings"),
  ]);
  const isFarmer = profile.accountRole === "farmer";
  const [organicCertification, farmDetails] = isFarmer
    ? await Promise.all([
        loadCurrentOrganicCertification(),
        loadFarmDetails().catch(() => undefined),
      ])
    : [null, null];

  return (
    <div className="product-page">
      <ProductHeader
        eyebrow={t("preferencesEyebrow")}
        title={t("title")}
        description={t("profileDescription")}
      />
      <div className="settings-layout">
        <SettingsNav current="profile" />
        <div className="settings-content-stack">
          {isFarmer ? (
            <div>
              <Link className="button button--secondary" href="/business">
                {t("manageProduceListings")}
              </Link>
            </div>
          ) : null}
          <ProfileSettingsForm
            profile={profile}
            extendedLocalesEnabled={isFeatureEnabled("ENABLE_EXTENDED_LOCALES")}
          />
          {isFarmer ? (
            <>
              {farmDetails === undefined ? (
                <p className="notice notice--error" role="alert">{t("farmDetailsUnavailable")}</p>
              ) : (
                <FarmDetailsForm details={farmDetails} />
              )}
              <OrganicCertificationForm
                farmingMethod={profile.farmingMethod}
                initialSubmission={organicCertification}
              />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
