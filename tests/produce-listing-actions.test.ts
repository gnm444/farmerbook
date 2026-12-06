import { beforeEach, describe, expect, it, vi } from "vitest";
import { createListingAction, updateListingStatusAction } from "@/features/marketplace/actions";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  refresh: vi.fn(),
  requireUser: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.refresh }));
vi.mock("@/features/auth/require-user", () => ({
  requireUser: mocks.requireUser,
  isSellerRole: (role: string) => role === "farmer" || role === "wholesaler",
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({ from: mocks.from }),
}));

describe("farmer produce listing actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireUser.mockResolvedValue({
      id: "seller-id",
      demo: false,
      profile: { accountRole: "farmer", handle: "local_farmer" },
    });
  });

  it("publishes a listing for the signed-in farmer without a delivery radius", async () => {
    const insert = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: { id: "listing-id" }, error: null }),
      }),
    });
    mocks.from.mockReturnValue({ insert });

    const result = await createListingAction({
      title: "Fresh Roma tomatoes",
      crop: "Tomato",
      variety: "Roma VF",
      description: "Tomatoes sorted and packed at the farm for local buyers.",
      quantity: "50",
      unit: "kg",
      minOrder: "5",
      price: "30",
      priceUnit: "kg",
      harvestStart: "3 Aug",
      harvestEnd: "28 Aug",
      availableUntil: "28 Aug 2026",
      grade: "A grade",
      deliveryOptions: ["Farm pickup"],
      deliveryRadiusKm: "",
      certifications: [],
    });

    expect(result).toEqual({ ok: true, demo: false, listingId: "listing-id" });
    expect(mocks.from).toHaveBeenCalledWith("produce_listings");
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      farmer_id: "seller-id",
      delivery_radius_km: null,
      status: "active",
    }));
    expect(mocks.refresh).toHaveBeenCalledWith("/profile/local_farmer");
    expect(mocks.refresh).toHaveBeenCalledWith("/store/local_farmer");
  });

  it("reports an unsuccessful status change when no owned listing was updated", async () => {
    const query = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    };
    mocks.from.mockReturnValue(query);

    const result = await updateListingStatusAction({ listingId: "listing-id", status: "paused" });

    expect(query.eq).toHaveBeenCalledWith("id", "listing-id");
    expect(query.eq).toHaveBeenCalledWith("farmer_id", "seller-id");
    expect(result.ok).toBe(false);
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
