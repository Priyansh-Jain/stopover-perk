export interface AirportInfo {
  iata: string;
  name: string;
  city: string;
  country: string;
}

export interface AirportSummary {
  overview: string;
  quickTips: string[];
  food: string;
  rest: string;
  transit: string;
  security: string;
  visaInfo: string;
  bestAdvice: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface RedditPost {
  id: string;
  title: string;
  selftext: string;
  url: string;
  score: number;
  subreddit: string;
  numComments: number;
  created: number;
}

export interface AirportSummaryResponse {
  airport: AirportInfo;
  summary: AirportSummary;
  sources: RedditPost[];
  cachedAt: string;
  isMock?: boolean;
}
