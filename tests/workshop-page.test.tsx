import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  locale: "en-IN",
  enabled: vi.fn(() => true),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
}));

vi.mock("@/lib/feature-flags", () => ({ isFeatureEnabled: mocks.enabled }));
vi.mock("@/lib/i18n", () => ({
  getServerI18n: vi.fn(async () => ({ locale: mocks.locale })),
}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("@/components/public-header", () => ({ PublicHeader: () => <header>Header</header> }));
vi.mock("@/components/public-footer", () => ({ PublicFooter: () => <footer>Footer</footer> }));
vi.mock("@/features/workshops/workshop-registration-form", () => ({
  WorkshopRegistrationForm: () => <div>Registration form</div>,
}));

import HariBabuWorkshopPage, { generateMetadata } from "@/app/workshops/hari-babu-2026/page";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.locale = "en-IN";
  mocks.enabled.mockReturnValue(true);
});

describe("Hari Babu workshop page", () => {
  it("shows the cancelled date in Telugu and keeps the QR without the old poster", async () => {
    mocks.locale = "te-IN";
    const html = renderToStaticMarkup(await HariBabuWorkshopPage());
    expect(html).toContain("lang=\"te-IN\"");
    expect(html).toContain("23 డిసెంబర్ 2026");
    expect(html).toContain("సమ్మేళనం రద్దయింది");
    expect(html).not.toContain("hari-babu-workshop-2026-telugu.png");
    expect(html).toContain("registration-qr.png");
    expect(html).not.toContain("download=\"\"");
  });

  it("uses Hindi metadata and canonical route", async () => {
    mocks.locale = "hi-IN";
    const metadata = await generateMetadata();
    expect(metadata).toMatchObject({
      title: "कार्यशाला रद्द · सुखवासी हरि बाबू प्राकृतिक किसान कार्यशाला",
      description: expect.stringContaining("कार्यशाला रद्द कर दी गई है"),
      alternates: { canonical: "/workshops/hari-babu-2026" },
    });
    expect(metadata.openGraph).not.toHaveProperty("images");
  });

  it("shows the localized close and private retention notice without the form", async () => {
    mocks.locale = "te-IN";
    const html = renderToStaticMarkup(await HariBabuWorkshopPage());
    expect(html).toContain("నమోదు ముగిసింది");
    expect(html).toContain("24 మార్చి 2027");
    expect(html).toContain('href="/data-deletion"');
    expect(html).toContain('href="mailto:ceo@farmerbook.in"');
    expect(html).not.toContain("Registration form");
  });

  it("states workshop-only use and the purge date in English and Hindi", async () => {
    for (const [locale, expected] of [
      ["en-IN", "automatically deleted on 24 March 2027"],
      ["hi-IN", "24 मार्च 2027"],
    ]) {
      mocks.locale = locale;
      const html = renderToStaticMarkup(await HariBabuWorkshopPage());
      expect(html).toContain(expected);
      expect(html).not.toContain("Registration form");
      expect(html).toContain('href="/data-deletion"');
    }
  });

  it("hides the route when the release flag is disabled", async () => {
    mocks.enabled.mockReturnValue(false);
    await expect(HariBabuWorkshopPage()).rejects.toThrow("NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledOnce();
  });
});
