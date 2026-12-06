import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/locale-provider";
import { FarmDetailsForm } from "@/features/profiles/farm-details-form";
import englishMessages from "@/lib/i18n/messages/en-IN";

const save = vi.hoisted(() => vi.fn(async () => ({ ok: true })));
vi.mock("@/features/profiles/farm-details-actions", () => ({ saveFarmDetailsAction: save }));

describe("owner farm details", () => {
  it("prevents a browser fallback from putting farm details in the URL", () => {
    const html = renderToString(
      <LocaleProvider locale="en-IN" messages={englishMessages}>
        <FarmDetailsForm details={null} />
      </LocaleProvider>,
    );

    expect(html).toContain('method="post"');
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
  });

  it("saves the location, public contact, and a reference link without opting in connections", async () => {
    render(
      <LocaleProvider locale="en-IN" messages={englishMessages}>
        <FarmDetailsForm details={null} />
      </LocaleProvider>,
    );

    const publicContact = screen.getByRole("checkbox", { name: /show my farm address/i });
    expect(publicContact).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: /show mutual connections/i })).not.toBeChecked();
    fireEvent.change(screen.getByLabelText("Farm address"), { target: { value: "Nashik, Maharashtra" } });
    fireEvent.change(screen.getByLabelText("Google Maps link"), {
      target: { value: "https://maps.app.goo.gl/Example" },
    });
    fireEvent.change(screen.getByLabelText("Farm contact phone"), { target: { value: "+91 90000 00000" } });
    fireEvent.click(publicContact);
    fireEvent.click(screen.getByRole("button", { name: "Add a link" }));
    fireEvent.change(screen.getByLabelText("Link 1 label"), { target: { value: "Producer association" } });
    fireEvent.change(screen.getByLabelText("Link 1 URL"), { target: { value: "https://example.org/farm" } });
    fireEvent.click(screen.getByRole("button", { name: "Save farm details" }));

    await waitFor(() => expect(save).toHaveBeenCalledWith({
      farmAddress: "Nashik, Maharashtra",
      googleMapsUrl: "https://maps.app.goo.gl/Example",
      contactPhone: "+91 90000 00000",
      verificationLinks: [{ label: "Producer association", url: "https://example.org/farm" }],
      showContactDetails: true,
      showConnections: false,
    }));
  });
});
