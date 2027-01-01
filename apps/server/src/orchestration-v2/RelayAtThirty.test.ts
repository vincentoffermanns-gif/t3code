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
    expect(relayNote("An ordinary reply")).toBeNull();
    expect(relayNote("[RELAY_STATE]api_key: example[/RELAY_STATE]")).toBeNull();
    expect(relayNote("[RELAY_STATE]" + "a".repeat(1100) + "[/RELAY_STATE]")).toBeNull();
    expect(relayNote("[RELAY_STATE]" + "\\".repeat(1000) + "[/RELAY_STATE]")).toBeNull();
    const note = relayNote("Private reply\n[RELAY_STATE]\nVerified result\n[/RELAY_STATE]");
    expect(note).toContain("Verified result");
    expect(note).not.toContain("Private reply");
    expect(note!.length).toBeLessThan(2048);
  });
});
