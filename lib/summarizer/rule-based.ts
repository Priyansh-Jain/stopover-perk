import { AirportSummary, RedditPost } from '@/types/airport';
import { ISummarizer, SummarizerInput } from './interface';

const KEYWORDS: Record<string, string[]> = {
  food: ['food', 'eat', 'restaurant', 'cafe', 'lounge', 'meal', 'snack', 'bar', 'dining', 'pizza', 'burger', 'coffee', 'drink'],
  rest: ['sleep', 'lounge', 'shower', 'hotel', 'pod', 'rest', 'quiet', 'nap', 'relax', 'priority pass', 'dayroom'],
  security: ['security', 'tsa', 'customs', 'passport', 'queue', 'screening', 'checkpoint', 'precheck', 'global entry'],
  transit: ['transfer', 'connecting', 'terminal', 'shuttle', 'train', 'bus', 'gate', 'airside', 'landside', 'metro', 'taxi', 'uber'],
  visa: ['visa', 'transit visa', 'immigration', 'entry', 'stamp', 'e-visa', 'voa', 'customs declaration'],
  tips: ['tip', 'advice', 'recommend', 'suggest', 'pro tip', 'hack', 'important', 'make sure', 'avoid', 'worth', 'definitely'],
};

// Words that indicate a sentence is about airport/travel context
const TRAVEL_CONTEXT = [
  'airport', 'terminal', 'gate', 'flight', 'layover', 'lounge', 'boarding',
  'luggage', 'baggage', 'check-in', 'checkin', 'airside', 'landside',
  'departure', 'arrival', 'transit', 'connection', 'airline', 'plane',
];

const FALLBACK = 'No specific information found from Reddit discussions.';

interface ScoredSentence {
  text: string;
  score: number;
  category: string;
}

function cleanMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')  // bold
    .replace(/\*([^*]+)\*/g, '$1')       // italic
    .replace(/~~([^~]+)~~/g, '$1')       // strikethrough
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // links
    .replace(/#+\s*/g, '')               // headings
    .replace(/\s+/g, ' ');
}

function splitSentences(text: string): string[] {
  const cleaned = cleanMarkdown(text);
  return cleaned
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => {
      if (s.length < 25 || s.length > 400) return false;
      // Filter out sentences that are just titles/labels (no spaces = not a real sentence)
      if (s.split(' ').length < 4) return false;
      return true;
    });
}

function deduplicateSentences(sentences: ScoredSentence[]): ScoredSentence[] {
  const seen = new Set<string>();
  return sentences.filter((s) => {
    // Normalize for dedup: lowercase, trim, collapse whitespace
    const key = s.text.toLowerCase().replace(/\s+/g, ' ').slice(0, 80);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function hasTravelContext(sentence: string): boolean {
  const lower = sentence.toLowerCase();
  return TRAVEL_CONTEXT.some((w) => lower.includes(w));
}

function scoreSentence(
  sentence: string,
  keywords: string[],
  postScore: number,
  airportCode: string,
): number {
  const lower = sentence.toLowerCase();
  const codeLower = airportCode.toLowerCase();

  let hits = 0;
  for (const kw of keywords) {
    if (lower.includes(kw)) hits++;
  }
  if (hits === 0) return 0;

  // Require travel context OR direct airport mention to filter noise
  const mentionsAirport = lower.includes(codeLower);
  const hasContext = hasTravelContext(lower);
  if (!mentionsAirport && !hasContext) return 0;

  let score = hits * Math.log(postScore + 2);

  // Strong boost for sentences mentioning this specific airport
  if (mentionsAirport) {
    score *= 3;
  }

  // Moderate boost for travel-context sentences
  if (hasContext) {
    score *= 1.5;
  }

  return score;
}

function topSentences(scored: ScoredSentence[], count: number): string {
  const top = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((s) => s.text);
  return top.length > 0 ? top.join('. ') + '.' : FALLBACK;
}

export class RuleBasedSummarizer implements ISummarizer {
  async summarize(input: SummarizerInput): Promise<AirportSummary> {
    const { airportCode, airportName, posts } = input;

    // Build scored sentences per category
    const categoryScores: Record<string, ScoredSentence[]> = {};
    for (const cat of Object.keys(KEYWORDS)) {
      categoryScores[cat] = [];
    }

    const allScored: ScoredSentence[] = [];

    for (const post of posts) {
      const corpus = `${post.title}. ${post.selftext}`;
      const sentences = splitSentences(corpus);

      for (const sentence of sentences) {
        for (const [cat, keywords] of Object.entries(KEYWORDS)) {
          const s = scoreSentence(sentence, keywords, post.score, airportCode);
          if (s > 0) {
            const entry = { text: sentence, score: s, category: cat };
            categoryScores[cat].push(entry);
            allScored.push(entry);
          }
        }
      }
    }

    // Deduplicate across all categories
    const dedupedAll = deduplicateSentences(allScored);
    for (const cat of Object.keys(categoryScores)) {
      categoryScores[cat] = deduplicateSentences(categoryScores[cat]);
    }

    // Overview: top sentences mentioning the airport code or name
    const codeLower = airportCode.toLowerCase();
    const nameLower = airportName.toLowerCase();
    const airportMentions = dedupedAll
      .filter((s) => {
        const lower = s.text.toLowerCase();
        return lower.includes(codeLower) || lower.includes(nameLower);
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((s) => s.text);
    const overview =
      airportMentions.length > 0
        ? airportMentions.join('. ') + '.'
        : `${airportName} (${airportCode}). ${FALLBACK}`;

    // Quick tips: prefer sentences with airport code mention
    const tipsWithCode = categoryScores.tips
      .filter((s) => s.text.toLowerCase().includes(codeLower))
      .sort((a, b) => b.score - a.score);
    const tipsWithoutCode = categoryScores.tips
      .filter((s) => !s.text.toLowerCase().includes(codeLower))
      .sort((a, b) => b.score - a.score);
    const allTips = [...tipsWithCode, ...tipsWithoutCode];
    const quickTips = allTips.slice(0, 5).map((s) => s.text);
    if (quickTips.length === 0) quickTips.push(FALLBACK);

    // Best advice: highest-scored sentence that mentions the airport
    const bestCandidates = allScored
      .filter((s) => s.text.toLowerCase().includes(codeLower))
      .sort((a, b) => b.score - a.score);
    const best = bestCandidates[0] || allScored.sort((a, b) => b.score - a.score)[0];
    const bestAdvice = best ? best.text : FALLBACK;

    // Confidence
    let confidence: 'high' | 'medium' | 'low';
    if (posts.length > 15) confidence = 'high';
    else if (posts.length >= 5) confidence = 'medium';
    else confidence = 'low';

    return {
      overview,
      quickTips,
      food: topSentences(categoryScores.food, 5),
      rest: topSentences(categoryScores.rest, 4),
      transit: topSentences(categoryScores.transit, 4),
      security: topSentences(categoryScores.security, 4),
      visaInfo: topSentences(categoryScores.visa, 3),
      bestAdvice,
      confidence,
    };
  }
}
