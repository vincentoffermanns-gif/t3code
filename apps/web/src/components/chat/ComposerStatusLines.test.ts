import { expect, it } from "vite-plus/test";

import { cacheLabel, contextLabel, contextWeather } from "./ComposerStatusLines";

it("names the weather at the same thresholds as the terminal mod", () => {
  expect(
    [0, 24, 25, 49, 50, 74, 75, 100].map((percent) => contextWeather(percent).slice(-6)),
  ).toEqual([" Sunny", " Sunny", "Cloudy", "Cloudy", " Rainy", " Rainy", "Stormy", "Stormy"]);
});

it("counts the cache down in whole minutes", () => {
  expect(cacheLabel(39 * 60_000)).toBe("🔥 Cache warm · noch 39 min");
  expect(cacheLabel(38 * 60_000 + 1)).toBe("🔥 Cache warm · noch 39 min");
  expect(cacheLabel(5 * 60_000)).toBe("⏳ Cache warm · noch 5 min");
  expect(cacheLabel(0)).toContain("Cache kalt");
});

it("shows percent and tokens, and nothing without a known window", () => {
  const usage = { usedTokens: 246_000, maxTokens: 1_000_000, usedPercentage: 24.6 } as never;
  expect(contextLabel(usage)).toBe("⛅ Cloudy · Kontext 25% (246k / 1000k)");
  expect(
    contextLabel({ usedTokens: 5, maxTokens: null, usedPercentage: null } as never),
  ).toBeNull();
});
