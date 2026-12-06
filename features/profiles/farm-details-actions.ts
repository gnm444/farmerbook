"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/features/auth/require-user";
import { createClient } from "@/lib/supabase/server";
import { farmDetailsSchema } from "./farm-details-types";

export async function saveFarmDetailsAction(input: unknown) {
  const parsed = farmDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: parsed.error.issues[0]?.message };
  }

  const user = await requireUser();
  if (user.profile.accountRole !== "farmer") {
    return { ok: false as const, message: "Farm details are available to Farmer accounts." };
  }
  if (user.demo) return { ok: true as const, demo: true };

  const details = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("farmer_profile_details")
    .upsert({
      profile_id: user.id,
      farm_address: details.farmAddress || null,
      google_maps_url: details.googleMapsUrl || null,
      contact_phone: details.contactPhone || null,
      verification_links: details.verificationLinks,
      show_contact_details: details.showContactDetails,
      show_connections: details.showConnections,
    }, { onConflict: "profile_id" })
    .select("profile_id")
    .single();

  if (error) {
    return { ok: false as const, message: "Your farm details could not be saved. Please try again." };
  }

  revalidatePath(`/profile/${user.profile.handle}`);
  return { ok: true as const, demo: false };
}
