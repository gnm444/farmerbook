import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { farmDetailsSchema } from "./farm-details-types";
import { handleSchema } from "./schemas";

const detailsSchema = z.object({
  farmAddress: farmDetailsSchema.shape.farmAddress.nullable().catch(null),
  googleMapsUrl: farmDetailsSchema.shape.googleMapsUrl.nullable().catch(null),
  contactPhone: farmDetailsSchema.shape.contactPhone.nullable().catch(null),
  verificationLinks: farmDetailsSchema.shape.verificationLinks.catch([]),
  connections: z.array(z.object({
    handle: handleSchema,
    fullName: z.string().min(2).max(80),
  })).max(12).catch([]),
});

export type PublicFarmerDetails = z.infer<typeof detailsSchema>;

export async function loadPublicFarmerDetails(
  handle: string,
): Promise<PublicFarmerDetails | undefined> {
  if (!isSupabaseConfigured()) return;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_farmer_details", {
    profile_handle: handle,
  });
  if (error) {
    if (error.code !== "PGRST202" && error.code !== "42883") {
      console.error("Public Farmer details query failed.", error.code);
    }
    return;
  }

  const details = detailsSchema.safeParse(data);
  if (details.success) return details.data;
}
