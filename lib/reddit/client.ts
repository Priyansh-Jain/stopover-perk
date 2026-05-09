import type { RedditPost } from '@/types/airport';
import { getAccessToken } from './auth';
import { buildSearchQueries, buildSubredditQueries } from './queries';
import { toRedditPost, type RedditListingResponse } from './types';

export type RedditFetchResult =
  | { ok: true; posts: RedditPost[] }
  | { ok: false; error: string };

const USER_AGENT = 'StopoverPerk/1.0';
const DELAY_MS = 200;

/** Small helper to sleep between requests. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch a single Reddit search endpoint. Retries once on 429 (rate limit).
 * Returns parsed posts or an empty array on failure.
 */
async function fetchListing(
  url: string,
  params: Record<string, string>,
  headers: Record<string, string>,
): Promise<RedditPost[]> {
  const qs = new URLSearchParams(params).toString();
  const fullUrl = `${url}?${qs}`;

  let response: Response;
  try {
    response = await fetch(fullUrl, { headers });
  } catch (err) {
    console.error(`Reddit fetch failed for ${fullUrl}:`, err);
    return [];
  }

  // Retry once on rate limit
  if (response.status === 429) {
    await sleep(2000);
    try {
      response = await fetch(fullUrl, { headers });
    } catch (err) {
      console.error(`Reddit retry failed for ${fullUrl}:`, err);
      return [];
    }
    if (!response.ok) {
      console.error(`Reddit retry returned ${response.status} for ${fullUrl}`);
      return [];
    }
  } else if (!response.ok) {
    console.error(`Reddit returned ${response.status} for ${fullUrl}`);
    return [];
  }

  try {
    const json: RedditListingResponse = await response.json();
    return json.data.children.map((child) => toRedditPost(child.data));
  } catch (err) {
    console.error(`Failed to parse Reddit response for ${fullUrl}:`, err);
    return [];
  }
}

/**
 * Fetches Reddit posts related to a given airport.
 *
 * Uses OAuth when credentials are configured. In development mode without
 * credentials, falls back to the unauthenticated JSON endpoint.
 */
export async function fetchRedditPosts(
  airportCode: string,
  airportName: string,
): Promise<RedditFetchResult> {
  let token: string | null;
  try {
    token = await getAccessToken();
  } catch {
    return { ok: false, error: 'Reddit API credentials not configured' };
  }

  // Determine base URL and headers
  let baseUrl: string;
  const headers: Record<string, string> = { 'User-Agent': USER_AGENT };

  if (token) {
    baseUrl = 'https://oauth.reddit.com';
    headers['Authorization'] = `Bearer ${token}`;
  } else if (process.env.NODE_ENV === 'development') {
    baseUrl = 'https://www.reddit.com';
  } else {
    return { ok: false, error: 'Reddit API credentials not configured' };
  }

  const allPosts: RedditPost[] = [];

  // General search queries
  const searchQueries = buildSearchQueries(airportCode, airportName);
  for (const query of searchQueries) {
    const endpoint = token
      ? `${baseUrl}/search`
      : `${baseUrl}/search.json`;
    const posts = await fetchListing(endpoint, {
      q: query,
      sort: 'relevance',
      limit: '25',
      t: 'year',
    }, headers);
    allPosts.push(...posts);
    await sleep(DELAY_MS);
  }

  // Subreddit-specific queries
  const subredditQueries = buildSubredditQueries(airportCode);
  for (const { subreddit, query } of subredditQueries) {
    const endpoint = token
      ? `${baseUrl}/r/${subreddit}/search`
      : `${baseUrl}/r/${subreddit}/search.json`;
    const posts = await fetchListing(endpoint, {
      q: query,
      sort: 'relevance',
      limit: '25',
      t: 'year',
      restrict_sr: 'true',
    }, headers);
    allPosts.push(...posts);
    await sleep(DELAY_MS);
  }

  // Deduplicate by post ID
  const seen = new Set<string>();
  const unique: RedditPost[] = [];
  for (const post of allPosts) {
    if (!seen.has(post.id)) {
      seen.add(post.id);
      unique.push(post);
    }
  }

  // Filter for relevance: post must be travel-related and mention the airport
  const codeLower = airportCode.toLowerCase();
  const nameLower = airportName.toLowerCase();
  const travelSubreddits = new Set([
    'travel', 'flights', 'solotravel', 'airports', 'aviation',
    'awardtravel', 'onebagging', 'shoestring', 'digitalnomad',
    'flightattendants', 'travelpartners', 'backpacking',
    'travelhacks', 'lounges', 'unitedairlines', 'delta',
    'americanairlines', 'britishairways', 'emirates',
  ]);
  const travelWords = [
    'airport', 'flight', 'layover', 'terminal', 'airline',
    'boarding', 'lounge', 'transit', 'luggage', 'passport',
  ];

  const relevant = unique.filter((post) => {
    const text = `${post.title} ${post.selftext}`.toLowerCase();
    const mentionsAirport = text.includes(codeLower) || text.includes(nameLower);
    if (!mentionsAirport) return false;

    // Accept if in a travel subreddit
    if (travelSubreddits.has(post.subreddit.toLowerCase())) return true;

    // Accept if post contains travel-related words
    return travelWords.some((w) => text.includes(w));
  });

  // Fall back to code-mention-only filter if strict filtering removes too much
  const looseFallback = unique.filter((post) => {
    const text = `${post.title} ${post.selftext}`.toLowerCase();
    return text.includes(codeLower) || text.includes(nameLower);
  });
  const pool = relevant.length >= 3 ? relevant : looseFallback.length >= 3 ? looseFallback : unique;

  // Sort by score descending and take top 40
  pool.sort((a, b) => b.score - a.score);
  const top = pool.slice(0, 40);

  return { ok: true, posts: top };
}
