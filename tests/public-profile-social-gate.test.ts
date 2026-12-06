import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

function arrange(accountRole = "farmer", missingUpdate = false) {
  const requireUser = vi.fn(async () => ({
    id: "00000000-0000-4000-8000-000000000701",
    demo: false,
    profile: { accountRole },
  }));
  const maybeSingle = vi.fn(async () => ({
    data: missingUpdate ? null : { id: "profile-1" },
    error: null,
  }));
  const updateEq = vi.fn(() => ({ select: vi.fn(() => ({ maybeSingle })) }));
  const update = vi.fn(() => ({ eq: updateEq }));
  const from = vi.fn(() => ({ update }));
  vi.doMock("@/features/auth/require-user", () => ({ requireUser }));
  vi.doMock("@/lib/supabase/server", () => ({
    createClient: vi.fn(async () => ({ from })),
  }));
  vi.doMock("@/features/analytics/events", () => ({
    recordProductEvent: vi.fn(),
  }));
  return { from, update };
}

describe("owner-controlled public Farmer profile", () => {
  it("allows a farmer to publish even when they have not supplied a social link", async () => {
    const mocks = arrange();
    const { savePublicProfileAction } = await import(
      "@/features/profiles/actions"
    );
    await expect(savePublicProfileAction(true)).resolves.toEqual({
      ok: true,
      demo: false,
    });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ public_profile_enabled: true }),
    );
  });

  it("allows a farmer to make their profile private again", async () => {
    const mocks = arrange();
    const { savePublicProfileAction } = await import(
      "@/features/profiles/actions"
    );
    await expect(savePublicProfileAction(false)).resolves.toEqual({
      ok: true,
      demo: false,
    });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ public_profile_enabled: false }),
    );
  });

  it("allows only Farmer accounts to publish a Farmer profile", async () => {
    const mocks = arrange("customer");
    const { savePublicProfileAction } = await import(
      "@/features/profiles/actions"
    );
    await expect(savePublicProfileAction(true)).resolves.toMatchObject({
      ok: false,
      message: expect.stringContaining("available to Farmer accounts"),
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("reports failure when the public flag could not be updated for the owner", async () => {
    arrange("farmer", true);
    const { savePublicProfileAction } = await import("@/features/profiles/actions");
    await expect(savePublicProfileAction(true)).resolves.toMatchObject({ ok: false });
  });
});
