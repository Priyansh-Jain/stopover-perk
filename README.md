# Stopover Perk

**Turn your stopover into a perk — real airport tips distilled from Reddit.**

Stopover Perk is a single-page web tool that transforms scattered Reddit discussions into structured, actionable airport advice. Enter an airport name or IATA code and instantly get curated tips on food, lounges, transit, security, visa requirements, and more — all extracted from real traveler experiences.

Layover and stopover advice lives in hundreds of Reddit threads, buried in comment chains, and is impossible to scan quickly at the gate. Stopover Perk fetches, filters, and summarizes that collective knowledge into a clean, scannable format that's actually useful mid-journey.

---

## Features

- **Airport search with autocomplete** — Fuzzy search by name, city, or IATA code powered by Fuse.js
- **Reddit data ingestion** — OAuth2-authenticated Reddit API integration with rate-limit handling
- **Dual summarization engine** — AI-powered summarization (Anthropic / OpenAI) with a rule-based fallback that works without any API keys
- **Structured insights** — Food & drink, rest & lounges, security warnings, terminal transfers, visa info, and a highlighted "best advice" section
- **Confidence scoring** — Each result shows a confidence level (high / medium / low) based on the volume of Reddit data available
- **Source transparency** — Every result links back to the Reddit posts that contributed to it
- **Aggressive caching** — In-memory TTL cache prevents redundant Reddit API calls and ensures fast repeat queries
- **Responsive UI** — Mobile-first design with loading skeletons, error states, and example airport chips

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | Next.js 16 (App Router) | Server-side API routes + React frontend |
| **Language** | TypeScript | End-to-end type safety |
| **Styling** | Tailwind CSS v4 | Utility-first responsive design |
| **Search** | Fuse.js | Client-side fuzzy airport search |
| **Data source** | Reddit API (OAuth2) | Fetching travel discussions |
| **Summarization** | Anthropic / OpenAI (optional) | Intelligent content extraction |
| **Summarization fallback** | Rule-based keyword extraction | Works with zero external dependencies |
| **Caching** | In-memory TTL cache | Rate-limit protection + performance |

---

## Architecture Overview

```
User Input
    |
    v
Airport Resolution ── Fuse.js fuzzy match against bundled dataset
    |
    v
API Route (/api/airport/[code])
    |
    ├── Cache Check ──── HIT? Return cached response
    |
    ├── Reddit Fetch ─── OAuth2 token → oauth.reddit.com/search
    |                    3 general queries + 2 subreddit-targeted queries
    |                    Deduplication, relevance filtering, score ranking
    |
    ├── Summarization ── AI summarizer (if API key present)
    |                    Rule-based fallback (always available)
    |
    ├── Cache Store ──── Store result with 4-hour TTL
    |
    v
JSON Response → UI Rendering (result cards, source mentions)
```

### Separation of Concerns

The system is built around four independent modules that can be modified or replaced without affecting each other:

- **`lib/reddit/`** — All Reddit-specific logic: OAuth, query building, fetching, response parsing. Swap this to use a different data source without touching summarization or UI.
- **`lib/summarizer/`** — The `ISummarizer` interface defines a single `summarize()` method. Two implementations exist (AI and rule-based). Add a new one by implementing the interface.
- **`lib/cache/`** — Generic TTL cache. Replace with Redis or any persistent store by swapping the `MemoryCache` class.
- **`components/`** — Pure presentational React components. The page fetches data from the API route and passes it down as props.

---

## Folder Structure

```
stopover-perk/
├── app/
│   ├── api/airport/[code]/
│   │   └── route.ts              # API endpoint — orchestrates fetch + summarize
│   ├── globals.css               # Tailwind directives + brand color palette
│   ├── layout.tsx                # Root layout, metadata, fonts
│   └── page.tsx                  # Single-page client: search, state, rendering
│
├── components/
│   ├── SearchBox.tsx             # Autocomplete input with Fuse.js + keyboard nav
│   ├── ExampleChips.tsx          # Quick-select airport pills (DEL, JFK, LHR...)
│   ├── ResultCard.tsx            # Full result display with category grid
│   ├── SourceMentions.tsx        # Collapsible Reddit source list
│   ├── ConfidenceBadge.tsx       # High / medium / low confidence indicator
│   ├── LoadingSkeleton.tsx       # Animated placeholder matching result layout
│   └── ErrorState.tsx            # Error message with retry action
│
├── lib/
│   ├── airports/
│   │   ├── dataset.ts            # Airport lookup + code normalization
│   │   └── search.ts             # Fuse.js fuzzy search wrapper
│   ├── reddit/
│   │   ├── auth.ts               # OAuth2 client credentials token manager
│   │   ├── client.ts             # Reddit fetch, dedup, relevance filtering
│   │   ├── queries.ts            # Search query builders per airport
│   │   └── types.ts              # Reddit API response types + converter
│   ├── summarizer/
│   │   ├── interface.ts          # ISummarizer contract
│   │   ├── rule-based.ts         # Keyword extraction summarizer
│   │   ├── ai.ts                 # LLM summarizer (Anthropic / OpenAI)
│   │   └── index.ts              # Factory: picks best available summarizer
│   ├── cache/
│   │   └── memory-cache.ts       # Generic TTL cache + singleton instance
│   └── mock/
│       ├── del.ts                # Mock data for DEL (New Delhi)
│       └── jfk.ts                # Mock data for JFK (New York)
│
├── types/
│   └── airport.ts                # Shared interfaces (AirportSummary, RedditPost, etc.)
│
├── data/
│   └── airports.json             # Curated dataset of 50 major international airports
│
├── .env.local                    # Environment variables (not committed)
├── package.json
├── tsconfig.json
└── next.config.ts
```

---

## Reddit API Integration

Stopover Perk uses the official Reddit API with OAuth2 client credentials authentication.

### Authentication Flow

1. The server POSTs to `https://www.reddit.com/api/v1/access_token` with Basic auth (`base64(client_id:client_secret)`) and `grant_type=client_credentials`
2. The returned access token is cached in memory with its expiry (~1 hour)
3. All subsequent Reddit requests use `https://oauth.reddit.com` with `Authorization: Bearer <token>`
4. Token auto-refreshes when within 60 seconds of expiry

### Request Strategy

For each airport query, the system fires 5 search requests:

| # | Endpoint | Query |
|---|----------|-------|
| 1 | General search | `"JFK" airport layover` |
| 2 | General search | `"JFK" airport tips terminal` |
| 3 | General search | `Changi airport layover tips` (uses airport name) |
| 4 | r/travel | `JFK airport layover` |
| 5 | r/flights | `JFK airport` |

Results are merged, deduplicated by post ID, filtered for travel relevance, sorted by score, and capped at 40 posts.

### Rate Limiting

- Authenticated requests allow 60 requests/minute
- A 200ms delay is inserted between requests
- On HTTP 429, the client waits 2 seconds and retries once
- The 4-hour result cache prevents repeated queries for the same airport

### Dev Mode Fallback

In development, if `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET` are not set, the client falls back to Reddit's unauthenticated JSON endpoint. This is blocked in production.

---

## Caching Strategy

Caching exists at two levels to protect against rate limits and improve response times:

### Server-Side In-Memory Cache

| Parameter | Value |
|-----------|-------|
| **Key** | Normalized uppercase IATA code (`jfk`, `JFK`, `Jfk` all resolve to `JFK`) |
| **Success TTL** | 4 hours |
| **Error TTL** | 30 seconds |
| **Scope** | Per-process (resets on server restart) |

### HTTP Cache Headers

Successful responses include:
```
Cache-Control: public, max-age=3600, stale-while-revalidate=7200
X-Cache: HIT | MISS | MOCK | FALLBACK
X-Airport-Code: JFK
```

The `X-Cache` header indicates:
- `HIT` — served from in-memory cache
- `MISS` — fresh Reddit fetch + summarization
- `MOCK` — development mock data
- `FALLBACK` — mock data used because Reddit was unavailable

---

## Summarization System

Stopover Perk uses a swappable summarizer behind the `ISummarizer` interface:

```typescript
interface ISummarizer {
  summarize(input: SummarizerInput): Promise<AirportSummary>;
}
```

### Rule-Based Summarizer (default)

Always available. No API keys required.

1. Combines all post titles and body text into a corpus
2. Splits into sentences, filters by length (25–400 characters)
3. Strips markdown formatting
4. Categorizes sentences using keyword lists (food, rest, security, transit, visa, tips)
5. Scores each sentence: `keyword_hits * log(reddit_score + 2)` with multipliers for airport-code mentions and travel context
6. Deduplicates and selects top sentences per category
7. Assigns confidence: `high` (>15 posts), `medium` (5–15), `low` (<5)

### AI Summarizer (optional)

Activated when `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` is present.

1. Selects top 20 posts by score, truncates each to 300 characters
2. Sends a structured prompt requesting JSON output matching the `AirportSummary` schema
3. Uses Claude Haiku 4.5 (Anthropic) or GPT-4o-mini (OpenAI)
4. Validates the response and parses it into the expected structure
5. On any failure (API error, parse error), automatically falls back to the rule-based summarizer

### Fallback Chain

```
AI Summarizer → (failure) → Rule-Based Summarizer → (failure) → 500 error
```

---

## Setup Instructions

### Prerequisites

- Node.js 20+
- npm
- A Reddit application (for API credentials)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd stopover-perk
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create `.env.local` in the project root:

```env
# Reddit API (required for live data)
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_client_secret

# AI Summarization (optional — rule-based works without these)
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
```

**To get Reddit API credentials:**

1. Go to [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps)
2. Click "create another app..."
3. Select "script" as the app type
4. Set the redirect URI to `http://localhost:3000`
5. Note the client ID (under the app name) and client secret

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without Reddit credentials, DEL and JFK will serve mock data. All other airports will return an error until credentials are configured.

### 5. Build for Production

```bash
npm run build
npm start
```

---

## Usage

1. **Search** — Type an airport name, city, or IATA code into the search box. The autocomplete dropdown shows matching airports as you type.
2. **Select** — Click a result from the dropdown or press Enter. You can also click one of the example chips (DEL, JFK, LHR, SIN, DXB).
3. **View** — The app fetches Reddit data, summarizes it, and displays structured cards covering overview, quick tips, food & drink, rest & lounges, security, transfers, visa info, and the best single piece of advice from Reddit.
4. **Explore sources** — Expand the "Sources" section at the bottom to see which Reddit posts contributed to the summary.

---

## API Endpoint

### `GET /api/airport/[code]`

Fetches and summarizes Reddit discussions for a given airport.

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `code` | path | IATA airport code (2–4 letters). Case-insensitive. |

**Example:**

```bash
curl http://localhost:3000/api/airport/JFK
```

**Success Response (200):**

```json
{
  "airport": {
    "iata": "JFK",
    "name": "John F. Kennedy International Airport",
    "city": "New York",
    "country": "United States"
  },
  "summary": {
    "overview": "JFK is New York City's main international gateway...",
    "quickTips": [
      "Terminal 4 handles most international flights",
      "AirTrain connects all terminals ($8.50 to subway)",
      "Allow 90+ minutes for terminal transfers — requires re-screening",
      "Centurion Lounge in T4 for Amex holders",
      "Shake Shack in T4 is the Reddit favorite"
    ],
    "food": "Terminal 4 has the best options including Shake Shack...",
    "rest": "The TWA Hotel is connected to T5 for longer layovers...",
    "transit": "AirTrain is free between terminals, $8.50 to Howard Beach...",
    "security": "TSA PreCheck lines vary wildly by terminal...",
    "visaInfo": "Transit without visa is not possible in the US...",
    "bestAdvice": "Take the AirTrain to Jamaica Station, then LIRR to Penn...",
    "confidence": "high"
  },
  "sources": [
    {
      "id": "abc123",
      "title": "JFK layover tips — what to do with 6 hours",
      "selftext": "...",
      "url": "https://reddit.com/r/travel/...",
      "score": 234,
      "subreddit": "travel",
      "numComments": 45,
      "created": 1710000000
    }
  ],
  "cachedAt": "2026-04-11T12:00:00.000Z",
  "isMock": false
}
```

**Error Responses:**

| Status | Condition | Body |
|--------|-----------|------|
| 400 | Invalid code format or unknown airport | `{ "error": "Invalid airport code..." }` |
| 404 | No Reddit discussions found | `{ "error": "No Reddit discussions found..." }` |
| 503 | Reddit API unavailable | `{ "error": "Could not fetch data..." }` |
| 500 | Summarization failure | `{ "error": "Failed to generate summary..." }` |

---

## Development Notes

### Mock Data

Two airports ship with built-in mock data (`lib/mock/del.ts` and `lib/mock/jfk.ts`). In development mode, these are served automatically when Reddit credentials aren't configured or for those specific airport codes. Mock responses are marked with `"isMock": true`.

### Working Without API Keys

The app is fully functional without any external API keys:

| Credential | Without it |
|------------|-----------|
| Reddit OAuth | Mock data for DEL/JFK in dev; error for other airports |
| Anthropic / OpenAI | Rule-based summarizer is used automatically |

### Adding a New Airport to Mock Data

Create a new file in `lib/mock/` following the pattern in `del.ts` or `jfk.ts`, then register it in the `MOCK_DATA` map in `app/api/airport/[code]/route.ts`.

### Adding a New Summarizer

1. Create a new class implementing `ISummarizer` from `lib/summarizer/interface.ts`
2. Update the factory in `lib/summarizer/index.ts` to return your implementation when appropriate

---

## Future Improvements

- **Persistent cache** — Replace in-memory cache with Redis for multi-instance deployments
- **Precomputed popular airports** — Background job to pre-fetch and cache the top 20 airports
- **Comment-level extraction** — Fetch top comments from relevant posts for deeper insights
- **Better ranking** — Weight results by recency alongside score
- **Autocomplete expansion** — Expand the airport dataset beyond the current 50 to cover regional airports
- **Multi-language support** — Translate summaries for non-English travelers
- **Affiliate integrations** — Link to lounge booking, flight comparison, or hotel sites
- **Dark mode** — Respect system preference with a Tailwind dark variant

---

## Design Philosophy

**Simplicity over complexity.** One page, one search box, one set of results. No accounts, no dashboards, no multi-step flows.

**Fast UX.** Aggressive caching, loading skeletons, and a lightweight client bundle. The user should never feel like they're waiting.

**Real-world usefulness.** Every section in the result card maps to an actual decision a traveler makes during a stopover: where to eat, where to rest, how to get between terminals, what to watch out for.

**Modular architecture.** The Reddit client, summarizer, cache, and UI are independent modules connected through clean interfaces. Any piece can be replaced without a rewrite.

---

## License

MIT
