import { NextRequest, NextResponse } from 'next/server';
import { normalizeCode, getAirport } from '@/lib/airports/dataset';
import { airportCache, CACHE_TTL_SUCCESS } from '@/lib/cache/memory-cache';
import { fetchRedditPosts } from '@/lib/reddit/client';
import { getSummarizer } from '@/lib/summarizer';
import { delMockData } from '@/lib/mock/del';
import { jfkMockData } from '@/lib/mock/jfk';
import type { AirportSummaryResponse } from '@/types/airport';

const MOCK_DATA: Record<string, AirportSummaryResponse> = {
  DEL: delMockData,
  JFK: jfkMockData,
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code: rawCode } = await params;
  const code = normalizeCode(rawCode);

  // Validate format: 2-4 alpha characters
  if (!/^[A-Z]{2,4}$/.test(code)) {
    return NextResponse.json(
      { error: 'Invalid airport code. Use a 2-4 letter IATA code (e.g., JFK).' },
      { status: 400 },
    );
  }

  // Validate airport exists in dataset
  const airport = getAirport(code);
  if (!airport) {
    return NextResponse.json(
      { error: `Unknown airport code: ${code}. Try a major international airport.` },
      { status: 400 },
    );
  }

  // Check cache (keyed by normalized code)
  const cached = airportCache.get(code);
  if (cached) {
    return NextResponse.json(cached, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=7200',
        'X-Cache': 'HIT',
        'X-Airport-Code': code,
      },
    });
  }

  // In development without Reddit credentials, serve mock data
  if (process.env.NODE_ENV === 'development' && MOCK_DATA[code]) {
    const mock = { ...MOCK_DATA[code], cachedAt: new Date().toISOString() };
    airportCache.set(code, mock, CACHE_TTL_SUCCESS);
    return NextResponse.json(mock, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=7200',
        'X-Cache': 'MOCK',
        'X-Airport-Code': code,
      },
    });
  }

  // Fetch from Reddit
  const redditResult = await fetchRedditPosts(code, airport.name);

  if (!redditResult.ok) {
    // If Reddit fails but we have mock data, use it as fallback
    if (MOCK_DATA[code]) {
      const mock = { ...MOCK_DATA[code], cachedAt: new Date().toISOString() };
      return NextResponse.json(mock, {
        headers: { 'X-Cache': 'FALLBACK', 'X-Airport-Code': code },
      });
    }
    return NextResponse.json(
      { error: `Could not fetch data: ${redditResult.error}` },
      { status: 503 },
    );
  }

  if (redditResult.posts.length === 0) {
    return NextResponse.json(
      { error: `No Reddit discussions found for ${airport.name} (${code}). Try a busier airport.` },
      { status: 404 },
    );
  }

  // Summarize
  let response: AirportSummaryResponse;
  try {
    const summarizer = getSummarizer();
    const summary = await summarizer.summarize({
      airportCode: code,
      airportName: airport.name,
      posts: redditResult.posts,
    });

    response = {
      airport,
      summary,
      sources: redditResult.posts.slice(0, 10),
      cachedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error('Summarization failed, attempting rule-based fallback:', err);
    // Final fallback to rule-based
    try {
      const { RuleBasedSummarizer } = await import('@/lib/summarizer/rule-based');
      const fallback = new RuleBasedSummarizer();
      const summary = await fallback.summarize({
        airportCode: code,
        airportName: airport.name,
        posts: redditResult.posts,
      });
      response = {
        airport,
        summary,
        sources: redditResult.posts.slice(0, 10),
        cachedAt: new Date().toISOString(),
      };
    } catch {
      return NextResponse.json(
        { error: 'Failed to generate summary. Please try again.' },
        { status: 500 },
      );
    }
  }

  // Cache and return
  airportCache.set(code, response, CACHE_TTL_SUCCESS);
  return NextResponse.json(response, {
    headers: {
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=7200',
      'X-Cache': 'MISS',
      'X-Airport-Code': code,
    },
  });
}
