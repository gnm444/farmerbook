import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadPublicFarmerDetails } from "@/features/profiles/public-details";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/env", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));

describe("loadPublicFarmerDetails", () => {
  beforeEach(() => rpc.mockReset());

  it("keeps legacy public pages available before the details migration", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST202" } });

    await expect(loadPublicFarmerDetails("meera")).resolves.toBeUndefined();
    expect(rpc).toHaveBeenCalledWith("get_public_farmer_details", { profile_handle: "meera" });
  });

  it("returns the RPC projection and leaves unpublished fields hidden", async () => {
    const projection = {
      farmAddress: null,
      googleMapsUrl: null,
      contactPhone: null,
      verificationLinks: [{ label: "Cooperative", url: "https://example.com/farm" }],
      connections: [{ handle: "anjali", fullName: "Anjali Pawar" }],
    };
    rpc.mockResolvedValueOnce({
      data: { ...projection, email: "private@example.com", exactCoordinates: [1, 2] },
      error: null,
    });

    await expect(loadPublicFarmerDetails("meera")).resolves.toEqual(projection);
  });

  it("omits malformed public links and phone values", async () => {
    rpc.mockResolvedValueOnce({
      data: {
        farmAddress: null,
        googleMapsUrl: "https://user:pass@example.com/farm",
        contactPhone: "+919000000000,99",
        verificationLinks: [{ label: "Bad URL", url: "javascript:void(0)" }],
        connections: [],
      },
      error: null,
    });

    await expect(loadPublicFarmerDetails("meera")).resolves.toEqual({
      farmAddress: null,
      googleMapsUrl: null,
      contactPhone: null,
      verificationLinks: [],
      connections: [],
    });
  });
});
