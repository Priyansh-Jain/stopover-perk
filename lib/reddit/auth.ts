let cachedToken: { accessToken: string; expiresAt: number } | null = null;

/** Returns true if both REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET are set. */
export function isOAuthConfigured(): boolean {
  return !!(process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET);
}

/**
 * Returns a valid Reddit OAuth2 Bearer token, or null in dev mode when
 * credentials are not configured (signals to use the unauthenticated fallback).
 *
 * Caches the token and refreshes it when within 60 seconds of expiry.
 */
export async function getAccessToken(): Promise<string | null> {
  if (!isOAuthConfigured()) {
    if (process.env.NODE_ENV === 'development') {
      return null;
    }
    throw new Error('Reddit API credentials not configured');
  }

  // Return cached token if still valid (with 60s buffer)
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.REDDIT_CLIENT_ID!;
  const clientSecret = process.env.REDDIT_CLIENT_SECRET!;

  const response = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(clientId + ':' + clientSecret).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'StopoverPerk/1.0',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error(`Reddit OAuth failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return cachedToken.accessToken;
}
