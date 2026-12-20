import { describe, expect, it } from "vitest";
import { identityStep, shopLiveStatus } from "./shopStatus";

describe("identityStep", () => {
  it("hides the step once any shop is verified or in review", () => {
    expect(identityStep([{ id: "a", identity_status: "unverified" }, { id: "b", trust_badges: ["identity_verified"] }])).toBeNull();
    expect(identityStep([{ id: "a", identity_status: "pending" }])).toBeNull();
  });

  it("points at the shop furthest along", () => {
    expect(identityStep([{ id: "a" }, { id: "b", identity_status: "submitted" }])).toEqual({
      label: "Send your ID for review",
      href: "/merchant/shops/b/verification",
      status: "submitted",
    });
    expect(identityStep([{ id: "a", identity_status: "rejected" }])?.label).toBe("Fix your ID details");
  });

  it("sends sellers with no shop to open one first", () => {
    expect(identityStep([])).toEqual({ label: "Open a shop", href: "/open-shop", status: "unverified" });
  });
});

describe("shopLiveStatus", () => {
  it("uses live_state and falls back to is_active", () => {
    expect(shopLiveStatus({ is_active: false, live_state: "needs_changes" }).label).toBe("Needs changes");
    expect(shopLiveStatus({ is_active: true, live_state: "taken_down" }).label).toBe("Taken down");
    expect(shopLiveStatus({ is_active: true }).label).toBe("Live");
    expect(shopLiveStatus({ is_active: false }).label).toBe("Being checked");
  });
});
