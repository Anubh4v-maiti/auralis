import { NextResponse } from "next/server";
import { decodeHtmlEntities } from "@/lib/utils";
import type { Track } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/search?q=...&pageToken=...
 * Proxies YouTube Data API v3 (music category only) so the API key stays
 * server-side and results can be normalised + cached.
 */
const YOUTUBE_SEARCH_ENDPOINT = "https://www.googleapis.com/youtube/v3/search";
const MUSIC_CATEGORY_ID = "10";
const MAX_RESULTS = 24;

interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
  nextPageToken?: string;
  error?: { message?: string; errors?: Array<{ reason?: string }> };
}

/** Small in-memory cache so repeated searches don't burn quota. */
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX_ENTRIES = 60;
const cache = new Map<string, { at: number; payload: SearchPayload }>();

interface SearchPayload {
  results: Track[];
  nextPageToken: string | null;
}

function readCache(key: string): SearchPayload | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.payload;
}

function writeCache(key: string, payload: SearchPayload) {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), payload });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();
  const pageToken = searchParams.get("pageToken")?.trim();

  if (!query) {
    return NextResponse.json({ error: "Missing search query." }, { status: 400 });
  }
  if (query.length > 120) {
    return NextResponse.json(
      { error: "Search query is too long." },
      { status: 400 },
    );
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "YOUTUBE_API_KEY is not configured on the server. Add it to the environment variables and redeploy.",
      },
      { status: 500 },
    );
  }

  const cacheKey = `${query.toLowerCase()}::${pageToken ?? ""}`;
  const cached = readCache(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=300" },
    });
  }

  const url = new URL(YOUTUBE_SEARCH_ENDPOINT);
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("videoCategoryId", MUSIC_CATEGORY_ID);
  url.searchParams.set("maxResults", String(MAX_RESULTS));
  url.searchParams.set("videoEmbeddable", "true");
  url.searchParams.set("videoSyndicated", "true");
  url.searchParams.set("q", query);
  url.searchParams.set("key", apiKey);
  if (pageToken) url.searchParams.set("pageToken", pageToken);

  let payload: YouTubeSearchResponse;
  try {
    const response = await fetch(url, { cache: "no-store" });
    payload = (await response.json()) as YouTubeSearchResponse;

    if (!response.ok) {
      const reason = payload.error?.errors?.[0]?.reason;
      const message =
        payload.error?.message ?? "YouTube search failed. Try again.";
      const friendly =
        reason === "quotaExceeded"
          ? "The YouTube API daily quota is used up. Try again tomorrow or raise the quota in Google Cloud."
          : reason === "keyInvalid" || reason === "badRequest"
            ? "The YouTube API key was rejected. Check YOUTUBE_API_KEY."
            : message;

      return NextResponse.json({ error: friendly }, { status: response.status });
    }
  } catch {
    return NextResponse.json(
      { error: "Could not reach the YouTube API. Check your connection." },
      { status: 502 },
    );
  }

  const results: Track[] = (payload.items ?? [])
    .filter((item) => Boolean(item.id?.videoId) && Boolean(item.snippet))
    .map((item) => {
      const snippet = item.snippet!;
      const thumbnails = snippet.thumbnails ?? {};
      return {
        id: item.id!.videoId!,
        provider: "youtube" as const,
        title: decodeHtmlEntities(snippet.title ?? "Untitled"),
        artist: decodeHtmlEntities(snippet.channelTitle ?? "Unknown artist"),
        thumbnail:
          thumbnails.high?.url ??
          thumbnails.medium?.url ??
          thumbnails.default?.url ??
          `https://i.ytimg.com/vi/${item.id!.videoId!}/hqdefault.jpg`,
      };
    });

  const body: SearchPayload = {
    results,
    nextPageToken: payload.nextPageToken ?? null,
  };
  writeCache(cacheKey, body);

  return NextResponse.json(body, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300" },
  });
}
