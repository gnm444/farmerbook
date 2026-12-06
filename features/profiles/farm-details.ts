import { requireUser } from "@/features/auth/require-user";
import { createClient } from "@/lib/supabase/server";
import { farmDetailsSchema, type FarmDetails } from "./farm-details-types";

export type { FarmDetails } from "./farm-details-types";

export async function loadFarmDetails(): Promise<FarmDetails | null> {
  const user = await requireUser();
  if (user.demo || user.profile.accountRole !== "farmer") return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("farmer_profile_details")
    .select("farm_address, google_maps_url, contact_phone, verification_links, show_contact_details, show_connections")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (error?.code === "PGRST205" || error?.code === "42P01") return null;
  if (error) throw new Error("Your farm details could not be loaded.");
  if (!data) return null;

  const parsed = farmDetailsSchema.safeParse({
    farmAddress: data.farm_address ?? "",
    googleMapsUrl: data.google_maps_url ?? "",
    contactPhone: data.contact_phone ?? "",
    verificationLinks: data.verification_links,
    showContactDetails: data.show_contact_details,
    showConnections: data.show_connections,
  });
  if (!parsed.success) throw new Error("Your saved farm details could not be read.");
  return parsed.data;
}
