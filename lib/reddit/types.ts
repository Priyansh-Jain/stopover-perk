import type { RedditPost } from '@/types/airport';

/** Raw post data from Reddit's API (data.children[i].data). */
export interface RedditPostData {
  id: string;
  title: string;
  selftext: string;
  url: string;
  score: number;
  subreddit: string;
  num_comments: number;
  created_utc: number;
}

/** A single child entry in a Reddit listing. */
interface RedditListingChild {
  kind: 't3';
  data: RedditPostData;
}

/** Top-level response from Reddit's search/listing endpoints. */
export interface RedditListingResponse {
  kind: 'Listing';
  data: {
    children: RedditListingChild[];
  };
}

/** Decode HTML entities that Reddit's API returns in text fields. */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** Convert raw Reddit API post data to our clean RedditPost type. */
export function toRedditPost(raw: RedditPostData): RedditPost {
  return {
    id: raw.id,
    title: decodeHtmlEntities(raw.title),
    selftext: decodeHtmlEntities(raw.selftext),
    url: raw.url,
    score: raw.score,
    subreddit: raw.subreddit,
    numComments: raw.num_comments,
    created: raw.created_utc,
  };
}
