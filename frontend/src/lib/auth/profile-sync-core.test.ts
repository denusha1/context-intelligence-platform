import { describe, expect, it, vi } from "vitest";

import { synchronizeProfile } from "./profile-sync-core";

describe("profile synchronization", () => {
  it("creates idempotently using the Supabase-issued id and syncs a safe display name", async () => {
    const port = {
      ensureProfile: vi.fn().mockResolvedValue(undefined),
      updateFullName: vi.fn().mockResolvedValue(undefined),
    };
    const user = { id: "6afed8a8-2aa2-4d1c-949c-06a21f1959b3", user_metadata: { full_name: ` ${"A".repeat(170)} ` } };

    await synchronizeProfile(port, user);
    await synchronizeProfile(port, user);

    expect(port.ensureProfile).toHaveBeenCalledTimes(2);
    expect(port.ensureProfile).toHaveBeenCalledWith(user.id);
    expect(port.updateFullName).toHaveBeenLastCalledWith(user.id, "A".repeat(160));
  });

  it("does not overwrite an existing name when Auth metadata has none", async () => {
    const port = {
      ensureProfile: vi.fn().mockResolvedValue(undefined),
      updateFullName: vi.fn().mockResolvedValue(undefined),
    };
    await synchronizeProfile(port, { id: "verified-user" });
    expect(port.ensureProfile).toHaveBeenCalledWith("verified-user");
    expect(port.updateFullName).not.toHaveBeenCalled();
  });
});
