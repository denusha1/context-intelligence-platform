export type AuthProfileSource = {
  id: string;
  user_metadata?: Record<string, unknown> | null;
};

export interface ProfileSyncPort {
  ensureProfile(userId: string): Promise<void>;
  updateFullName(userId: string, fullName: string): Promise<void>;
}

export async function synchronizeProfile(
  port: ProfileSyncPort,
  user: AuthProfileSource,
): Promise<void> {
  if (!user.id) throw new Error("A verified Supabase user is required.");
  await port.ensureProfile(user.id);

  const fullName = user.user_metadata?.full_name;
  if (typeof fullName === "string" && fullName.trim()) {
    await port.updateFullName(user.id, fullName.trim().slice(0, 160));
  }
}
