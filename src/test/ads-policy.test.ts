import { beforeEach, describe, expect, it, vi } from "vitest";

const ads = vi.hoisted(() => ({
  initialize: vi.fn().mockResolvedValue(undefined),
  addListener: vi.fn().mockResolvedValue({ remove: vi.fn().mockResolvedValue(undefined) }),
  prepareInterstitial: vi.fn().mockResolvedValue(undefined),
  showInterstitial: vi.fn().mockResolvedValue(undefined),
  prepareRewardVideoAd: vi.fn().mockResolvedValue(undefined),
  showRewardVideoAd: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock("@capacitor-community/admob", () => ({
  AdMob: ads,
  BannerAdPluginEvents: { SizeChanged: "size", FailedToLoad: "failed" },
  RewardAdPluginEvents: { Rewarded: "reward", Dismissed: "dismissed", FailedToShow: "failed" },
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  ads.prepareInterstitial.mockResolvedValue(undefined);
  window.history.replaceState({}, "", "/");
});

describe("native banner-only enforcement", () => {
  it.each(["/prayer-times", "/qibla", "/quran-audio/1", "/quran-tajweed/1"])("blocks all full-screen ads on %s", async path => {
    window.history.replaceState({}, "", path);
    const { onPageChange, showRewarded } = await import("@/quran/lib/ads");
    await onPageChange(path);
    expect(await showRewarded()).toBe(false);
    expect(ads.prepareInterstitial).not.toHaveBeenCalled();
    expect(ads.showInterstitial).not.toHaveBeenCalled();
    expect(ads.prepareRewardVideoAd).not.toHaveBeenCalled();
    expect(ads.showRewardVideoAd).not.toHaveBeenCalled();
  });

  it.each(["/prayer-times", "/qibla", "/quran-audio/2", "/quran-tajweed/2"])("cancels a loading interstitial after navigation to %s", async path => {
    window.history.replaceState({}, "", "/hadith");
    ads.prepareInterstitial.mockImplementationOnce(async () => {
      window.history.replaceState({}, "", path);
    });
    const { onPageChange } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    expect(ads.prepareInterstitial).toHaveBeenCalledOnce();
    expect(ads.showInterstitial).not.toHaveBeenCalled();
  });

  it("preserves full-screen ads on other pages", async () => {
    window.history.replaceState({}, "", "/hadith");
    const { onPageChange } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    expect(ads.showInterstitial).toHaveBeenCalledOnce();
  });
});
