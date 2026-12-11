import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ConvergencePage, { metadata } from "@/app/convergence/natural-farmers-2026/page";
import { NATURAL_FARMERS_CONVERGENCE_PATH } from "@/features/workshops/convergence";
import { isPublicPath } from "@/proxy";

vi.mock("@/components/public-header", () => ({ PublicHeader: () => <header /> }));
vi.mock("@/components/public-footer", () => ({ PublicFooter: () => <footer /> }));

describe("Natural Farmers Convergence event page", () => {
  it("renders the date, venue, hours, poster and contact links without a registration form", () => {
    const page = renderToStaticMarkup(<ConvergencePage />);
    expect(page).toContain("National Farmers’ Day · Kick-off meeting");
    expect(page).toContain("Brainstorming and Metho Mathanam with senior and ethical natural farmers");
    expect(page).toContain('dateTime="2026-12-23">Dec-23 2026');
    expect(page).toContain("8:30 AM–7:30 PM IST");
    expect(page).toContain("Lumbini Jewel Mall, Banjara Hills");
    expect(page).toContain("Between the TV9 office and Rainbow Children’s Hospital");
    expect(page).toContain('href="tel:+919177901022"');
    expect(page).toContain('href="mailto:ceo@farmerbook.in"');
    expect(page).toContain('href="https://www.farmerbook.in"');
    expect(page).toContain("Systems over individuals");
    expect(page).toContain("/images/events/natural-farmers-2026/poster.webp");
    expect(page).toContain('href="/images/events/natural-farmers-2026/poster-telugu.webp"');
    expect(page).toContain("Registration details will be added here.");
    expect(page).not.toContain("<form");
  });

  it("has a public canonical route without opening every convergence route", () => {
    expect(metadata.alternates?.canonical).toBe(NATURAL_FARMERS_CONVERGENCE_PATH);
    expect(isPublicPath(NATURAL_FARMERS_CONVERGENCE_PATH)).toBe(true);
    expect(isPublicPath("/convergence/other-event")).toBe(false);
  });
});
