import "server-only";

import type { User } from "@supabase/supabase-js";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { synchronizeProfile, type ProfileSyncPort } from "@/lib/auth/profile-sync-core";

export { synchronizeProfile } from "@/lib/auth/profile-sync-core";

export async function syncProfileFromAuthUser(
  user: Pick<User, "id" | "user_metadata">,
): Promise<void> {
  const admin = createSupabaseAdminClient();
  const port: ProfileSyncPort = {
    async ensureProfile(userId) {
      const { error } = await admin
        .from("profiles")
        .upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw new Error("Profile synchronization failed.");
    },
    async updateFullName(userId, fullName) {
      const { error } = await admin
        .from("profiles")
        .update({ full_name: fullName })
        .eq("id", userId);
      if (error) throw new Error("Profile synchronization failed.");
    },
  };
  await synchronizeProfile(port, user);
}
