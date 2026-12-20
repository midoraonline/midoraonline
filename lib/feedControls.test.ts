import { describe, expect, it } from "vitest";
import { buildOverrides, controlValues, mixCounts, readControls } from "./feedControls";

const D = {
  EARLY_QUALITY_WEIGHT: 47, EARLY_FRESHNESS_WEIGHT: 53,
  MID_QUALITY_WEIGHT: 56, MID_FRESHNESS_WEIGHT: 44,
  LATE_QUALITY_WEIGHT: 63, LATE_FRESHNESS_WEIGHT: 37,
  DISCOVERY_PER_BLOCK: 1, AI_QUALITY_SHARE: 40,
  LOCATION_WEIGHT_MID: 5, LOCATION_WEIGHT_PRODUCT: 15, LOCATION_WEIGHT_SERVICE: 25, LOCATION_WEIGHT_OPPORTUNITY: 15,
  PRODUCT_SHARE: 0.6, SERVICE_SHARE: 0.25, OPPORTUNITY_SHARE: 0.15, BLOCK_SIZE: 20,
  SELLER_CAP_PER_BLOCK: 2, PAID_SLOT_POSITION: 6, FEED_SESSION_MINUTES: 5, SPONSORED_ROW_SIZE: 10, QUALITY_MIN: 40,
};

describe("feed controls", () => {
  it("reads the defaults as the middle of every slider", () => {
    expect(readControls(D, D)).toEqual({ balance: 0, discovery: 1, aiShare: 40, nearby: 1, services: 5, jobs: 3, sellerCap: 2, boostedSpot: 6, reorderMinutes: 5, sponsoredRowSize: 10 });
  });

  it("saves nothing when nothing moved", () => {
    expect(buildOverrides(readControls(D, D), D, {})).toEqual({});
  });

  it("moves quality up and newness down in every phase, keeping their phase differences", () => {
    const v = controlValues({ ...readControls(D, D), balance: 1 }, D);
    expect([v.EARLY_QUALITY_WEIGHT, v.MID_QUALITY_WEIGHT, v.LATE_QUALITY_WEIGHT]).toEqual([57, 66, 73]);
    expect([v.EARLY_FRESHNESS_WEIGHT, v.MID_FRESHNESS_WEIGHT, v.LATE_FRESHNESS_WEIGHT]).toEqual([43, 34, 27]);
  });

  it("turns area and Discovery off at zero", () => {
    const v = controlValues({ ...readControls(D, D), nearby: 0, discovery: 0 }, D);
    expect(v.LOCATION_WEIGHT_SERVICE).toBe(0);
    expect(v.DISCOVERY_PER_BLOCK).toBe(0);
  });

  it("gives products whatever services and jobs leave in a block", () => {
    const v = controlValues({ ...readControls(D, D), services: 8, jobs: 4 }, D);
    expect(mixCounts({ ...D, ...v })).toEqual([8, 8, 4]);
  });

  it("keeps hidden overrides and other sliders' saved values when one slider moves", () => {
    const saved = { QUALITY_MIN: 55, MID_QUALITY_WEIGHT: 47 };
    const c = { ...readControls({ ...D, ...saved }, D), sellerCap: 3 };
    expect(buildOverrides(c, D, saved)).toEqual({ QUALITY_MIN: 55, MID_QUALITY_WEIGHT: 47, SELLER_CAP_PER_BLOCK: 3 });
  });

  it("shows a saved reorder time that isn't a slider stop at the nearest stop", () => {
    expect(readControls({ ...D, FEED_SESSION_MINUTES: 8 }, D).reorderMinutes).toBe(5);
    expect(readControls({ ...D, FEED_SESSION_MINUTES: 45 }, D).reorderMinutes).toBe(30);
  });
});
