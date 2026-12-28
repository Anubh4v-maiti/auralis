import type { Track, TrackProvider } from "@/lib/types";

/** Tiny className joiner — keeps JSX readable without extra deps. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/** Stable key for a track across providers. */
export function trackKey(track: Pick<Track, "provider" | "id">) {
  return `${track.provider}:${track.id}`;
}

export function formatTime(totalSeconds: number) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "0:00";
  const seconds = Math.floor(totalSeconds % 60);
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

/**
 * YouTube search snippets are HTML-escaped (`Tom &amp; Jerry`,
 * `Don&#39;t Stop`). Decode the common named + numeric entities so titles
 * look right in the UI and in the database.
 */
export function decodeHtmlEntities(input: string): string {
  if (!input) return "";
  return input
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCharCode(Number.parseInt(code, 10)),
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCharCode(Number.parseInt(code, 16)),
    )
    .replace(/&[a-z]+;|&#\d+;/gi, (match) => ENTITIES[match.toLowerCase()] ?? match);
}

export function providerLabel(provider: TrackProvider) {
  return provider === "youtube" ? "YouTube" : "Upload";
}

export function initials(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatCount(n: number) {
  return new Intl.NumberFormat("en-US").format(n);
}

/** Slug-safe file name for storage uploads. */
export function safeFileName(name: string) {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9-_ ]/gi, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60) || "audio";
}
