import { appendFileSync } from 'fs';
import { ISummarizer } from './interface';
import { RuleBasedSummarizer } from './rule-based';
import { AISummarizer } from './ai';

export function getSummarizer(): ISummarizer {
  const hasAnthropic = !!process.env.ANTHROPIC_API_KEY;
  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  try {
    appendFileSync(
      '/tmp/stopover-llm.log',
      `[factory] hasAnthropic=${hasAnthropic} hasOpenAI=${hasOpenAI} chose=${hasAnthropic || hasOpenAI ? 'AI' : 'rule-based'}\n`,
    );
  } catch {}
  if (hasAnthropic || hasOpenAI) {
    return new AISummarizer();
  }
  return new RuleBasedSummarizer();
}

export type { ISummarizer, SummarizerInput } from './interface';
