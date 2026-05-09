import { AirportSummary, RedditPost } from '@/types/airport';

export interface SummarizerInput {
  airportCode: string;
  airportName: string;
  posts: RedditPost[];
}

export interface ISummarizer {
  summarize(input: SummarizerInput): Promise<AirportSummary>;
}
