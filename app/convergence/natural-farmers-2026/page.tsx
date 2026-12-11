/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { ArrowDown, CalendarDays, Clock, MapPin } from "lucide-react";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { NATURAL_FARMERS_CONVERGENCE_PATH } from "@/features/workshops/convergence";
import workshop from "@/app/workshops/hari-babu-2026/workshop.module.css";
import styles from "./convergence.module.css";

const title = "Convergence of Natural Farmers";
const tagline = "Systems over individuals";
const occasion = "National Farmers’ Day";
const session = "Brainstorming and Metho Mathanam with senior and ethical natural farmers.";
const date = "Dec-23 2026";
const time = "8:30 AM–7:30 PM IST";
const venue = "Lumbini Jewel Mall, Banjara Hills";
const landmark = "Between the TV9 office and Rainbow Children’s Hospital";
const description = `${occasion} kick-off meeting · ${date} · ${time} · ${venue}. ${session}`;
const poster = "/images/events/natural-farmers-2026/poster.webp";
const teluguPoster = "/images/events/natural-farmers-2026/poster-telugu.webp";
const phone = "+919177901022";
const email = "ceo@farmerbook.in";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: NATURAL_FARMERS_CONVERGENCE_PATH },
  openGraph: {
    type: "website",
    title: `${title} | FarmerBook`,
    description,
    url: NATURAL_FARMERS_CONVERGENCE_PATH,
    siteName: "FarmerBook",
    images: [{ url: poster, width: 1024, height: 1536, alt: `${title} poster` }],
  },
};

export default function NaturalFarmersConvergencePage() {
  return (
    <>
      <PublicHeader />
      <main className={workshop.page} lang="en-IN">
        <section className={workshop.hero} aria-labelledby="convergence-title">
          <div className={`container ${workshop.heroGrid}`}>
            <div className={workshop.heroCopy}>
              <p className={workshop.eyebrow}>{occasion} · Kick-off meeting</p>
              <h1 id="convergence-title">{title}</h1>
              <p className={styles.tagline}>{tagline}</p>
              <p className={workshop.heroLead}>{session}</p>
              <dl className={styles.details}>
                <div>
                  <CalendarDays size={22} aria-hidden="true" />
                  <dt>Date</dt>
                  <dd><time dateTime="2026-12-23">{date}</time></dd>
                </div>
                <div>
                  <Clock size={22} aria-hidden="true" />
                  <dt>Time</dt>
                  <dd>{time}</dd>
                </div>
                <div className={styles.venue}>
                  <MapPin size={22} aria-hidden="true" />
                  <dt>Venue</dt>
                  <dd>{venue}<span>{landmark}</span></dd>
                </div>
              </dl>
              <p className={styles.registration}>Registration details will be added here.</p>
              <section className={styles.contact} aria-labelledby="convergence-contact">
                <h2 id="convergence-contact">Event enquiries</h2>
                <ul>
                  <li><a href={`tel:${phone}`}>{phone}</a></li>
                  <li><a href={`mailto:${email}`}>{email}</a></li>
                  <li><a href="https://www.farmerbook.in">www.farmerbook.in</a></li>
                </ul>
              </section>
            </div>
            <figure className={workshop.posterCard}>
              <img className={workshop.poster} src={poster} alt={`${title} poster`} width={1024} height={1536} />
              <figcaption>
                <a className={workshop.posterDownload} href={poster} download="natural-farmers-convergence-english.webp">
                  English poster <ArrowDown size={16} aria-hidden="true" />
                </a>
                <a className={workshop.posterDownload} href={teluguPoster} download="natural-farmers-convergence-telugu.webp">
                  <span lang="te">తెలుగు పోస్టర్</span> <ArrowDown size={16} aria-hidden="true" />
                </a>
              </figcaption>
            </figure>
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
