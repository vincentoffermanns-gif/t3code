import { describe, expect, it } from "vite-plus/test";

import { reachedRelayThreshold, relayNote } from "./RelayAtThirty.ts";

describe("Relay at 30 percent", () => {
  it("uses the provider's context window and only fires at or above 30 percent", () => {
    expect(reachedRelayThreshold({ usedTokens: 299, maxTokens: 1000 })).toBe(false);
    expect(reachedRelayThreshold({ usedTokens: 300, maxTokens: 1000 })).toBe(true);
    expect(reachedRelayThreshold({ usedTokens: 700, maxTokens: 1000 })).toBe(true);
    expect(reachedRelayThreshold({ usedTokens: 900 })).toBe(false);
    expect(reachedRelayThreshold({ usedTokens: 900, maxTokens: 0 })).toBe(false);
    expect(reachedRelayThreshold(null)).toBe(false);
  });

  it("writes a bounded note and skips rollover without a usable previous turn", () => {
    expect(relayNote("previous task", "")).toBeNull();
    expect(relayNote(" ", "last answer")).toBeNull();
    const note = relayNote(
      "previous task\n" + "a".repeat(9000),
      "last answer\n" + "b".repeat(9000),
    );
    expect(note).toContain("Previous request: previous task");
    expect(note).toContain("Last answer: last answer");
    expect(note!.split("\n")).toHaveLength(4);
    expect(note!.length).toBeLessThan(2048);
  });
});
