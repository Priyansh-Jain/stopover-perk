/** Returns general search query strings for a given airport. */
export function buildSearchQueries(code: string, airportName: string): string[] {
  // Use airport name for disambiguation (avoids "SIN" matching the word sin, etc.)
  const shortName = airportName.replace(/\s*(International|Airport)\s*/gi, '').trim();
  return [
    `"${code}" airport layover`,
    `"${code}" airport tips terminal`,
    `${shortName} airport layover tips`,
  ];
}

/** Returns targeted subreddit-specific queries for a given airport. */
export function buildSubredditQueries(
  code: string,
): Array<{ subreddit: string; query: string }> {
  return [
    { subreddit: 'travel', query: `${code} airport layover` },
    { subreddit: 'flights', query: `${code} airport` },
  ];
}
