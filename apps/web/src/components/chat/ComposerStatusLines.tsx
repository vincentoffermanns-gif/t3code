/* oxlint-disable t3code/no-untranslated-copy -- German on purpose: same wording as the terminal mods. */
import { useSyncExternalStore } from "react";

import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";

// Vincent's own status lines. They mirror his terminal mods context-weather and cache-clock,
// including their German wording, so both places read the same.

export function contextWeather(percent: number): string {
  if (percent < 25) return "☀️ Sunny";
  if (percent < 50) return "⛅ Cloudy";
  if (percent < 75) return "🌧️ Rainy";
  return "⛈️ Stormy";
}

export function cacheLabel(millisecondsLeft: number): string {
  if (millisecondsLeft <= 0) {
    return "🧊 Cache kalt · nächste Nachricht liest den Chat neu ein";
  }
  const minutes = Math.ceil(millisecondsLeft / 60_000);
  return `${minutes <= 5 ? "⏳" : "🔥"} Cache warm · noch ${minutes} min`;
}

const thousands = (tokens: number) => `${Math.round(tokens / 1_000)}k`;

export function contextLabel(usage: ContextWindowSnapshot): string | null {
  if (usage.usedPercentage === null || usage.maxTokens == null) return null;
  const percent = Math.round(usage.usedPercentage);
  return `${contextWeather(percent)} · Kontext ${percent}% (${thousands(usage.usedTokens)} / ${thousands(usage.maxTokens)})`;
}

function subscribeToClock(onTick: () => void) {
  const timer = window.setInterval(onTick, 1_000);
  return () => window.clearInterval(timer);
}

function CacheLine({ expiresAt }: { readonly expiresAt: string }) {
  const label = () => cacheLabel(Date.parse(expiresAt) - Date.now());
  return <div>{useSyncExternalStore(subscribeToClock, label, label)}</div>;
}

/** Context weather and cache clock, directly above the prompt box; its glass keeps the timeline scrolling behind it legible. */
export function ComposerStatusLines({ usage }: { readonly usage: ContextWindowSnapshot | null }) {
  const context = usage === null ? null : contextLabel(usage);
  if (usage === null || (context === null && usage.promptCacheExpiresAt === undefined)) return null;
  return (
    <div
      className="surface-glass w-full min-w-0 px-4 py-1.5 text-xs leading-5 text-muted-foreground tabular-nums"
      data-composer-status-lines
    >
      {context === null ? null : <div>{context}</div>}
      {usage.promptCacheExpiresAt === undefined ? null : (
        <CacheLine expiresAt={usage.promptCacheExpiresAt} />
      )}
    </div>
  );
}
