import { z } from "zod";

function httpsLink(value: string) {
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" && !url.username && !url.password &&
      /^https:\/\//i.test(value) && !/[\s\\\x00-\x1f\x7f]/.test(value)
    ) return url;
  } catch {
    return undefined;
  }
}

const mapHosts = new Set(["google.com", "www.google.com", "google.co.in", "www.google.co.in"]);
const mapsSubdomains = new Set(["maps.google.com", "maps.google.co.in"]);

function isGoogleMapsLink(value: string) {
  const url = httpsLink(value);
  if (!url || url.port) return false;
  if (mapHosts.has(url.hostname)) return /^\/maps(\/|$)/.test(url.pathname);
  if (mapsSubdomains.has(url.hostname)) return true;
  if (url.hostname === "maps.app.goo.gl") return /^\/[a-z0-9]/i.test(url.pathname);
  return url.hostname === "goo.gl" && url.pathname.startsWith("/maps/");
}

export const farmDetailsSchema = z.object({
  farmAddress: z.string().trim().max(300, "Use 300 characters or fewer for your farm address."),
  googleMapsUrl: z.string().trim().max(600)
    .refine((value) => !value || isGoogleMapsLink(value), "Paste an HTTPS Google Maps share link."),
  contactPhone: z.string().trim().max(40).transform((value) => {
    const number = value.replace(/[\s().-]/g, "");
    return /^[6-9][0-9]{9}$/.test(number) ? "+91" + number : number;
  }).refine((value) => !value || /^\+[1-9][0-9]{6,14}$/.test(value),
    "Use a 10-digit Indian mobile number or include the country code."),
  verificationLinks: z.array(z.object({
    label: z.string().trim().min(1, "Give the link a label.").max(80),
    url: z.string().trim().max(600)
      .refine((value) => Boolean(httpsLink(value)), "Enter a complete HTTPS link."),
  })).max(6, "Add up to six verification links."),
  showContactDetails: z.boolean(),
  showConnections: z.boolean(),
});

export type FarmDetails = z.output<typeof farmDetailsSchema>;
