import { appendFileSync } from 'fs';
import { AirportSummary, RedditPost } from '@/types/airport';
import { ISummarizer, SummarizerInput } from './interface';
import { RuleBasedSummarizer } from './rule-based';

const LOG_FILE = '/tmp/stopover-llm.log';
function logToFile(s: string) {
  try { appendFileSync(LOG_FILE, s + '\n'); } catch {}
}

function formatPosts(posts: RedditPost[]): string {
  return posts
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
    .map(
      (p) =>
        `Post (r/${p.subreddit}, score:${p.score}): ${p.title}\n${p.selftext.slice(0, 300)}`
    )
    .join('\n\n');
}

function buildSystemPrompt(airportCode: string, airportName: string): string {
  return `You are a travel assistant summarizing Reddit discussions about airports.
Given Reddit posts about ${airportCode} (${airportName}), extract practical layover advice.
Return ONLY a JSON object with these exact fields:
- overview: string (2-3 sentence airport vibe/description)
- quickTips: string[] (5 most useful bullet-point tips)
- food: string (food and drink options, 2-3 sentences)
- rest: string (lounges, sleep spots, showers, 2-3 sentences)
- transit: string (terminal transfers, connections, 2-3 sentences)
- security: string (security lines, TSA/customs warnings, 2-3 sentences)
- visaInfo: string (transit visa requirements, 1-2 sentences)
- bestAdvice: string (single best piece of advice, quoted if from a specific user)
- confidence: "high" | "medium" | "low" (based on quality/quantity of data)`;
}

function parseAirportSummary(raw: string): AirportSummary {
  // Extract JSON from the response (handle markdown code blocks)
  const jsonMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/) || raw.match(/(\{[\s\S]*\})/);
  if (!jsonMatch) throw new Error('No JSON found in response');
  const parsed = JSON.parse(jsonMatch[1]);

  // Validate required fields
  const required = ['overview', 'quickTips', 'food', 'rest', 'transit', 'security', 'visaInfo', 'bestAdvice', 'confidence'];
  for (const field of required) {
    if (!(field in parsed)) throw new Error(`Missing field: ${field}`);
  }

  return parsed as AirportSummary;
}

async function callAnthropic(systemPrompt: string, userContent: string): Promise<string> {
  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userContent }],
    }),
  });

  if (!resp.ok) {
    throw new Error(`Anthropic API error: ${resp.status} ${resp.statusText}`);
  }

  const data = await resp.json();
  return data.content[0].text;
}

async function callOpenAI(systemPrompt: string, userContent: string): Promise<string> {
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY!}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      temperature: 0.3,
    }),
  });

  if (!resp.ok) {
    throw new Error(`OpenAI API error: ${resp.status} ${resp.statusText}`);
  }

  const data = await resp.json();
  return data.choices[0].message.content;
}

export class AISummarizer implements ISummarizer {
  async summarize(input: SummarizerInput): Promise<AirportSummary> {
    const { airportCode, airportName, posts } = input;
    const systemPrompt = buildSystemPrompt(airportCode, airportName);
    const userContent = `Here are Reddit posts about ${airportCode}:\n\n${formatPosts(posts)}`;

    try {
      let rawResponse: string;
      let provider: string;

      logToFile('\n========== LLM LOG START ==========');
      logToFile(`[${new Date().toISOString()}] Airport: ${airportCode} (${airportName})`);
      logToFile(`Posts in corpus: ${posts.length}`);
      logToFile('\n---------- SYSTEM PROMPT ----------');
      logToFile(systemPrompt);
      logToFile('\n---------- USER MESSAGE ----------');
      logToFile(userContent);

      if (process.env.ANTHROPIC_API_KEY) {
        provider = 'Anthropic (claude-haiku-4-5-20251001)';
        rawResponse = await callAnthropic(systemPrompt, userContent);
      } else if (process.env.OPENAI_API_KEY) {
        provider = 'OpenAI (gpt-4o-mini)';
        rawResponse = await callOpenAI(systemPrompt, userContent);
      } else {
        throw new Error('No API key available');
      }

      logToFile(`\n---------- MODEL RESPONSE (${provider}) ----------`);
      logToFile(rawResponse);
      logToFile('========== LLM LOG END ==========\n');

      return parseAirportSummary(rawResponse);
    } catch (error) {
      console.warn('AI summarizer failed, falling back to rule-based:', error);
      const fallback = new RuleBasedSummarizer();
      return fallback.summarize(input);
    }
  }
}
