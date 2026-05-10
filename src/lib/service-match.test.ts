import { describe, it, expect } from "vitest";
import { matchRecommendedService, ServiceLike } from "./service-match";

const services: ServiceLike[] = [
  {
    id: "ig-fol-real",
    name: "Instagram Followers | Real Active Users | Lifetime Refill | Max 500K",
    platform: "instagram",
    price: 1500,
    min_order: 100,
    max_order: 500_000,
    category: "Followers",
  },
  {
    id: "ig-fol-bot",
    name: "Instagram Followers | Bot | Cheap | No Refill",
    platform: "instagram",
    price: 300,
    min_order: 50,
    max_order: 100_000,
    category: "Followers",
  },
  {
    id: "ig-likes",
    name: "Instagram Likes | Real | Fast Delivery",
    platform: "instagram",
    price: 200,
    min_order: 20,
    max_order: 50_000,
    category: "Likes",
  },
  {
    id: "tt-views",
    name: "TikTok Views | Cheap & Fast",
    platform: "tiktok",
    price: 50,
    min_order: 100,
    max_order: 1_000_000,
    category: "Views",
  },
];

describe("matchRecommendedService", () => {
  it("matches a long API service name to the closest service on the platform", () => {
    const res = matchRecommendedService(
      { service: "Real Instagram Followers with Lifetime Refill", quantity: 1000 },
      services,
      "instagram",
    );
    expect(res.service?.id).toBe("ig-fol-real");
    expect(res.score).toBeGreaterThan(0);
  });

  it("clamps quantity below the service minimum up to min_order", () => {
    const res = matchRecommendedService(
      { service: "Instagram Likes", quantity: 5 },
      services,
      "instagram",
    );
    expect(res.service?.id).toBe("ig-likes");
    expect(res.quantity).toBe(20);
  });

  it("clamps quantity above the service maximum down to max_order", () => {
    const res = matchRecommendedService(
      { service: "Instagram Likes", quantity: 9_999_999 },
      services,
      "instagram",
    );
    expect(res.service?.id).toBe("ig-likes");
    expect(res.quantity).toBe(50_000);
  });

  it("restricts candidates to the detected platform", () => {
    const res = matchRecommendedService(
      { service: "Views", quantity: 500 },
      services,
      "instagram",
    );
    // Should not pick the TikTok views service since platform is instagram
    expect(res.service?.platform).not.toBe("tiktok");
  });

  it("falls back to all services when platform pool is empty", () => {
    const res = matchRecommendedService(
      { service: "TikTok Views", quantity: 500 },
      services,
      "youtube", // no youtube services in pool
    );
    expect(res.service?.id).toBe("tt-views");
    expect(res.quantity).toBe(500);
  });

  it("returns null service with original quantity when nothing matches", () => {
    const res = matchRecommendedService(
      { service: "xyz unrelated zzz", quantity: 250 },
      services,
      "instagram",
    );
    expect(res.service).toBeNull();
    expect(res.quantity).toBe(250);
  });

  it("prefers the exact name when provided verbatim", () => {
    const res = matchRecommendedService(
      {
        service: "Instagram Followers | Bot | Cheap | No Refill",
        quantity: 200,
      },
      services,
      "instagram",
    );
    expect(res.service?.id).toBe("ig-fol-bot");
    expect(res.score).toBeGreaterThanOrEqual(100);
  });
});
