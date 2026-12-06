import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PublicFarmerProfile } from "@/features/profiles/public-farmer-profile";
import { getProfile } from "@/lib/demo-data";
import { marketReviews, produceListings } from "@/lib/market-data";
import { LocaleProvider } from "@/components/locale-provider";
import englishMessages from "@/lib/i18n/messages/en-IN";

vi.mock("@/features/moderation/actions", () => ({
  createReportAction: vi.fn(),
}));

describe("PublicFarmerProfile", () => {
  const renderProfile = (element: React.ReactNode) => render(
    <LocaleProvider locale="en-IN" messages={englishMessages}>{element}</LocaleProvider>,
  );
  it("renders a safe professional identity with fallback media and produce", () => {
    const profile = getProfile("meera");
    renderProfile(
      <PublicFarmerProfile
        profile={profile}
        listings={produceListings.filter((listing) => listing.sellerId === profile.id)}
        reviews={marketReviews.filter((review) => review.sellerId === profile.id)}
      />,
    );

    expect(
      screen.getByRole("img", {
        name: "Farmer reviewing a tomato harvest in a field",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Natural farmer growing Tomato, Onion(?:,)? and Okra in Nashik/),
    ).toBeInTheDocument();
    expect(screen.getAllByText("128 followers · 74 following")).not.toHaveLength(0);
    expect(screen.getByRole("link", { name: "Connect" })).toHaveAttribute(
      "href",
      "/signup",
    );
    expect(screen.getByRole("heading", { name: "Farm story" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Current harvest" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Public farm activity" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Farming journey" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Farming focus" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "FarmerBook professional profile" })).toBeInTheDocument();
    expect(screen.getByText("@meera_kulkarni")).toBeInTheDocument();
    expect(screen.getByText(/not a government-issued identity document/i)).toBeInTheDocument();
    expect(screen.getByText("Fresh Roma tomatoes — weekly harvest")).toBeInTheDocument();
    expect(screen.queryByText(/buyer_name|phone|exact coordinates/i)).toBeNull();
  });

  it("labels fictional profile previews and keeps their marketplace links in demo", () => {
    const profile = getProfile("meera");
    renderProfile(
      <PublicFarmerProfile
        profile={{ ...profile, id: "example-farmer", handle: "example" }}
        listings={produceListings.filter((listing) => listing.sellerId === profile.id)}
        reviews={marketReviews.filter((review) => review.sellerId === profile.id)}
        isExample
      />,
    );

    expect(screen.getByRole("note")).toHaveTextContent(
      "Fictional sample information",
    );
    expect(screen.getAllByRole("link", { name: /Fresh Roma tomatoes/ })[0]).toHaveAttribute(
      "href",
      "/marketplace/demo",
    );
  });

  it("shows additional published produce and links to the full store", () => {
    const profile = getProfile("meera");
    const listings = ["Tomatoes", "Onions", "Okra"].map((title, index) => ({
      ...produceListings[0],
      id: `produce-${index}`,
      title,
    }));
    renderProfile(
      <PublicFarmerProfile profile={profile} listings={listings} hasMoreListings reviews={[]} />,
    );

    expect(screen.getByRole("link", { name: /Okra/ })).toHaveAttribute("href", "/marketplace/produce-2");
    expect(screen.getByRole("link", { name: "Show all" })).toHaveAttribute("href", "/store/meera_kulkarni");
    expect(screen.getByText("3+ active lots")).toBeInTheDocument();
  });

  it("renders public farm contact details, references and mutual connections", () => {
    renderProfile(
      <PublicFarmerProfile
        profile={getProfile("meera")}
        listings={[]}
        reviews={[]}
        details={{
          farmAddress: "Nashik, Maharashtra",
          googleMapsUrl: "https://maps.app.goo.gl/example",
          contactPhone: "+919000000000",
          verificationLinks: [{ label: "Farm cooperative", url: "https://example.com/farm" }],
          connections: [{ handle: "anjali_pawar", fullName: "Anjali Pawar" }],
        }}
      />,
    );

    expect(screen.getByText("Farm address")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View farm on Google Maps" }))
      .toHaveAttribute("href", "https://maps.app.goo.gl/example");
    expect(screen.getByRole("link", { name: "+919000000000" }))
      .toHaveAttribute("href", "tel:+919000000000");
    expect(screen.getByRole("link", { name: "Farm cooperative" }))
      .toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("heading", { name: "Mutual connections" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anjali Pawar" })).toHaveAttribute("href", "/profile/anjali_pawar");
  });

  it("renders an empty state without inventing contact details or mutual connections", () => {
    const profile = getProfile("meera");
    renderProfile(
      <PublicFarmerProfile
        profile={{ ...profile, socialLinks: {} }}
        listings={[]}
        reviews={[]}
      />,
    );
    expect(
      screen.getByText("No approved social links are available yet."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Farm address")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Mutual connections" })).not.toBeInTheDocument();
  });
});
