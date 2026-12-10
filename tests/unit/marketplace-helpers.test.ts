import { describe, expect, it } from "vitest";
import {
  applyAffiliateTracking,
  validateSafeRedirectUrl,
} from "@/lib/affiliate/url-safety";
import { normalizeFeedRows, parseCsvFeed } from "@/lib/affiliate/feed-importer";

describe("affiliate redirect safety", () => {
  it("allows valid https merchant URLs and applies tracking tags", () => {
    const safe = validateSafeRedirectUrl("https://www.amazon.in/dp/B0B4KCH1LV");
    expect(safe).not.toBeNull();
    const tracked = applyAffiliateTracking(safe!, "tag", "smartnivad-21");
    expect(tracked).toContain("tag=smartnivad-21");
  });

  it("preserves existing tracking parameter when already present", () => {
    const safe = validateSafeRedirectUrl(
      "https://www.amazon.in/dp/B0B4KCH1LV?tag=custom-21",
    );
    expect(safe).not.toBeNull();
    const tracked = applyAffiliateTracking(safe!, "tag", "smartnivad-21");
    expect(tracked).toContain("tag=custom-21");
    expect(tracked).not.toContain("smartnivad-21");
  });

  it("blocks javascript:, localhost, and private IP targets", () => {
    expect(validateSafeRedirectUrl("javascript:alert(1)")).toBeNull();
    expect(validateSafeRedirectUrl("http://localhost:3000/admin")).toBeNull();
    expect(validateSafeRedirectUrl("http://127.0.0.1/secret")).toBeNull();
    expect(validateSafeRedirectUrl("http://192.168.1.1/")).toBeNull();
    expect(validateSafeRedirectUrl("http://169.254.169.254/latest")).toBeNull();
    expect(validateSafeRedirectUrl("#")).toBeNull();
  });
});

describe("merchant feed CSV/JSON normalizer", () => {
  it("parses CSV rows and calculates discount accurately", () => {
    const csv = [
      "externalId,title,currentPrice,originalPrice,affiliateUrl,imageUrl,brand,category",
      'B0TEST0001,"Sony WH-1000XM5 Headphones",24990,34990,https://www.amazon.in/dp/B0TEST0001?tag=smartnivad-21,https://m.media-amazon.com/images/I/test.jpg,Sony,headphones',
      'B0BAD00002,"Invalid Zero Price",0,1000,https://www.amazon.in/dp/B0BAD00002,,,',
    ].join("\n");

    const raw = parseCsvFeed(csv);
    expect(raw).toHaveLength(2);

    const normalized = normalizeFeedRows(raw, "AMAZON");
    expect(normalized).toHaveLength(1);
    expect(normalized[0].externalId).toBe("B0TEST0001");
    expect(normalized[0].discount).toBe(29);
    expect(normalized[0].brand).toBe("Sony");
    expect(normalized[0].categorySlug).toBe("headphones");
  });
});
