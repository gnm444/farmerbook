import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BusinessDashboard } from "@/features/marketplace/business-dashboard";
import { createListingAction } from "@/features/marketplace/actions";
import { profiles } from "@/lib/demo-data";
import { LocaleProvider } from "@/components/locale-provider";
import englishMessages from "@/lib/i18n/messages/en-IN";

vi.mock("@/features/marketplace/actions", () => ({
  createListingAction: vi.fn(),
  updateLeadStatusAction: vi.fn(),
  updateListingStatusAction: vi.fn(),
}));

function renderDashboard(publicProfileEnabled = profiles[0].publicProfileEnabled) {
  return render(
    <LocaleProvider locale="en-IN" messages={englishMessages}>
      <BusinessDashboard
        currentUser={{ ...profiles[0], publicProfileEnabled }}
        initialListings={[]}
        initialEnquiries={[]}
      />
    </LocaleProvider>,
  );
}

describe("business dashboard data integrity", () => {
  it("derives every visible metric from supplied records", () => {
    const { container } = renderDashboard();

    const availability = screen.getByText("Active availability").parentElement;
    expect(availability).not.toBeNull();
    expect(within(availability as HTMLElement).getByText("0")).toBeVisible();
    expect(screen.getByText("0 awaiting a response")).toBeVisible();
    expect(
      screen.getByText("Activity history will appear after buyers view your listings."),
    ).toBeVisible();
    expect(container.querySelector(".reach-chart")).not.toBeInTheDocument();
    expect(screen.queryByText("82%")).not.toBeInTheDocument();
    expect(screen.queryByText(/18%|61%/)).not.toBeInTheDocument();
  });

  it("labels seller-entered handling details as unverified declarations", () => {
    renderDashboard();

    fireEvent.click(screen.getByRole("button", { name: "Add produce listing" }));

    expect(
      screen.getByRole("group", { name: "Seller-declared handling details" }),
    ).toBeVisible();
    expect(
      screen.getByText(/not verified by FarmerBook/i),
    ).toBeVisible();
    expect(screen.queryByText("Verified farm")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Crop or produce")).toHaveAttribute(
      "list",
      "produce-category-suggestions",
    );
  });

  it("submits without a delivery radius and keeps publish errors in the dialog", async () => {
    vi.mocked(createListingAction).mockResolvedValueOnce({
      ok: false,
      message: "The listing could not be created. Please try again.",
    });
    renderDashboard();
    fireEvent.click(screen.getByRole("button", { name: "Add produce listing" }));
    const dialog = within(screen.getByRole("dialog"));
    const form = dialog.getByRole("button", { name: "Publish listing" }).closest("form");
    if (!form) throw new Error("The listing form is missing.");
    expect(dialog.getByLabelText("Delivery radius (km, optional)")).toHaveValue(null);

    fireEvent.submit(form);

    expect(createListingAction).toHaveBeenCalledWith(expect.objectContaining({
      deliveryRadiusKm: undefined,
    }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("The listing could not be created.");
  });

  it("links farmers who have not published to their public profile settings", () => {
    renderDashboard(false);
    expect(screen.getByRole("link", { name: "Publish public profile" })).toHaveAttribute(
      "href",
      "/settings/profile#profile-home-title",
    );
  });

  it("offers public profile sharing to farmers with a published profile", () => {
    renderDashboard(true);
    expect(screen.getByRole("button", { name: "Share profile" })).toBeVisible();
  });
});
