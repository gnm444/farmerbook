import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const ref = process.env.FARMERBOOK_STAGING_SUPABASE_REF;
const secret = process.env.FARMERBOOK_STAGING_SUPABASE_SECRET;
if (!ref || !/^[a-z]{20}$/.test(ref) || ref === "kdmtjavpxxcppmbzlttr" || !secret) {
  throw new Error("Provide isolated staging Supabase credentials for the configured browser tests.");
}

const supabase = createClient("https://" + ref + ".supabase.co", secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function openInteractive(page: Page, route: string) {
  const response = await page.goto(route);
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("data-interactive", "true");
}

test("a farmer can publish and share a profile and a pickup listing", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const suffix = randomBytes(4).toString("hex");
  const handle = "staging_farmer_" + suffix;
  const name = "Staging Farmer " + suffix;
  const email = handle + "@example.com";
  const password = randomBytes(18).toString("base64url") + "Aa7!";
  const product = "Staging pickup tomatoes " + suffix;
  const phone = "+919000000123";
  const address = "Synthetic staging farm, Telangana";
  const created = await supabase.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: name },
  });
  if (created.error || !created.data.user) throw new Error("Could not create a staging test user.");
  const userId = created.data.user.id;

  const guest = await browser.newContext();
  try {
    await openInteractive(page, "/login");
    await page.locator("#email").fill(email);
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.locator("html")).toHaveAttribute("data-interactive", "true");
    await page.getByRole("button", { name: /^Continue$/ }).click();
    await page.locator("#full-name").fill(name);
    await page.locator("#handle").fill(handle);
    await page.locator("#district").fill("Hyderabad");
    await page.locator("#state").selectOption("Telangana");
    await page.getByRole("button", { name: /^Continue$/ }).click();
    await page.locator('input[type="search"]').fill("Tomato");
    await page.getByRole("checkbox", { name: /^Tomato$/i }).check();
    await page.getByRole("button", { name: /^Natural farming/ }).click();
    await page.locator("label.checkbox-row input[type=checkbox]").last().check();
    await page.getByRole("button", { name: "Finish profile" }).click();
    await expect(page).toHaveURL(/\/settings\/profile$/);
    await page.getByRole("button", { name: "Publish my Farmer profile" }).click();
    await expect(page.getByRole("button", { name: "Unpublish profile" })).toBeVisible();

    const details = page.locator("form").filter({
      has: page.getByRole("heading", { name: "Farm details", exact: true }),
    });
    await details.getByRole("textbox", { name: "Farm address", exact: true }).fill(address);
    await details.getByLabel("Google Maps link").fill("https://maps.app.goo.gl/StagingExample");
    await details.getByLabel("Farm contact phone").fill(phone);
    await details.locator('[name="showContactDetails"]').check();
    await details.getByRole("button", { name: "Add a link" }).click();
    await details.getByLabel("Link 1 label").fill("Staging farm reference");
    await details.getByLabel("Link 1 URL").fill("https://example.com/farm");
    await details.getByRole("button", { name: "Save farm details" }).click();
    await expect(details.getByRole("status")).toBeVisible();
    await page.locator('.profile-photo-field input[type="file"]').setInputFiles(
      "public/images/home/farmer-network-hero.webp",
    );
    await expect(page.getByText("Profile photo updated.", { exact: true })).toBeVisible();

    await openInteractive(page, "/business");
    await page.getByRole("button", { name: "Add produce listing" }).click();
    const dialog = page.getByRole("dialog", { name: "Add produce listing" });
    for (const [field, value] of Object.entries({
      title: product, crop: "Tomato", variety: "Roma", grade: "A grade",
      description: "Synthetic local pickup listing for staging validation.",
      quantity: "20", price: "30", minOrder: "4",
      harvestStart: "5 Dec", harvestEnd: "10 Dec", availableUntil: "10 Dec 2026",
    })) await dialog.locator('[name="' + field + '"]').fill(value);
    await expect(dialog.locator('[name="deliveryRadiusKm"]')).toHaveValue("");
    await dialog.getByRole("button", { name: "Publish listing" }).click();
    await expect(page.getByRole("heading", { name: product, exact: true })).toBeVisible();

    const publicPage = await guest.newPage();
    const origin = new URL(page.url()).origin;
    await openInteractive(publicPage, origin + "/profile/" + handle);
    await expect(publicPage.getByRole("heading", { name })).toBeVisible();
    await expect(publicPage.getByRole("button", { name: "Share profile", exact: true })).toBeVisible();
    await expect(publicPage.getByText(address, { exact: true })).toBeVisible();
    await expect(publicPage.getByRole("link", { name: phone })).toHaveAttribute("href", "tel:" + phone);
    await expect(publicPage.getByRole("link", { name: "View farm on Google Maps" })).toHaveAttribute(
      "href", "https://maps.app.goo.gl/StagingExample",
    );
    await expect(publicPage.getByRole("link", { name: "Staging farm reference" })).toHaveAttribute(
      "href", "https://example.com/farm",
    );
    await expect(publicPage.locator(".public-farmer-identity .avatar")).toHaveCSS(
      "background-image", /storage\/v1\/object\/sign\/avatars\//,
    );
    await expect(publicPage.getByRole("link").filter({ hasText: product }).first()).toBeVisible();

    await openInteractive(page, "/settings/profile");
    await details.locator('[name="showContactDetails"]').uncheck();
    await details.getByRole("button", { name: "Save farm details" }).click();
    await expect(details.getByRole("status")).toBeVisible();
    await openInteractive(publicPage, origin + "/profile/" + handle);
    await expect(publicPage.getByText(address, { exact: true })).toHaveCount(0);
    await expect(publicPage.getByRole("link", { name: phone })).toHaveCount(0);
    await expect(publicPage.getByRole("link", { name: "Staging farm reference" })).toBeVisible();
  } finally {
    await guest.close();
    const avatars = await supabase.storage.from("avatars").list(userId);
    if (avatars.data?.length) {
      const removed = await supabase.storage.from("avatars").remove(
        avatars.data.map((object) => userId + "/" + object.name),
      );
      if (removed.error) throw new Error("Could not remove synthetic staging photos.");
    }
    const removed = await supabase.auth.admin.deleteUser(userId);
    if (removed.error) throw new Error("Could not remove the synthetic staging user.");
  }
});
