/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { getWorkshopCopy, HARI_BABU_WORKSHOP_PATH } from "@/features/workshops/workshop-copy";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getServerI18n } from "@/lib/i18n";
import styles from "./workshop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getServerI18n({ restoreProfile: false });
  const { copy } = getWorkshopCopy(locale);
  const title = `${copy.cancelledTitle} · ${copy.metadataTitle}`;
  return {
    title,
    description: copy.cancellationNotice,
    alternates: { canonical: HARI_BABU_WORKSHOP_PATH },
    openGraph: {
      type: "website",
      title: `${title} | FarmerBook`,
      description: copy.cancellationNotice,
      url: HARI_BABU_WORKSHOP_PATH,
      siteName: "FarmerBook",
    },
  };
}

export default async function HariBabuWorkshopPage() {
  if (!isFeatureEnabled("ENABLE_HARI_BABU_WORKSHOP")) notFound();

  const { locale } = await getServerI18n({ restoreProfile: false });
  const { locale: workshopLocale, copy, usesEnglishFallback } = getWorkshopCopy(locale);

  return (
    <>
      <PublicHeader />
      <main className={styles.page} lang={workshopLocale}>
        <section className={styles.hero} id="register" aria-labelledby="workshop-title">
          <div className={`container ${styles.heroGrid}`}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>{copy.cancelledTitle}</p>
              <h1 id="workshop-title">{copy.title}</h1>
              <p className={styles.heroLead}>{copy.cancellationNotice}</p>
              {usesEnglishFallback ? <p className={styles.fallback}>{copy.fallbackNotice}</p> : null}
              <div className={styles.heroActions}>
                <span className={styles.closedAction}>{copy.closedAction}</span>
                <Link className="button button--secondary" href="/featured-farmers/sukhavasi-hari-babu-natural-farming">
                  {copy.profileAction}<ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <div className={styles.deletionHelp}>
                <p>{copy.privacy}</p>
                <p>{copy.earlyDeletion}{" "}<Link href="/data-deletion">{copy.deletionRequestLink}</Link>{" "}{copy.orEmail}{" "}<a href="mailto:ceo@farmerbook.in">ceo@farmerbook.in</a>.</p>
              </div>
            </div>
            <aside className={styles.qrCard}>
              <div>
                <p className={styles.eyebrow}>{copy.association}</p>
                <h2>{copy.qrTitle}</h2>
                <p>{copy.qrBody}</p>
              </div>
              <img
                src="/images/workshops/hari-babu-2026/registration-qr.png"
                alt={copy.qrAlt}
                width={602}
                height={602}
              />
            </aside>
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
