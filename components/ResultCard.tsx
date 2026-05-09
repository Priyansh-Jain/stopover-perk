import type { AirportSummaryResponse } from '@/types/airport';
import ConfidenceBadge from './ConfidenceBadge';
import SourceMentions from './SourceMentions';

interface ResultCardProps {
  data: AirportSummaryResponse;
}

interface CategoryTileProps {
  icon: React.ReactNode;
  title: string;
  content: string;
  accentBg: string;
  accentText: string;
}

function CategoryTile({ icon, title, content, accentBg, accentText }: CategoryTileProps) {
  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-200/70 p-6 transition-all duration-200 hover:ring-slate-300 hover:shadow-[0_8px_24px_-12px_rgba(15,23,42,0.10)]">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${accentBg}`}>
          <svg
            className={`h-5 w-5 ${accentText}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
          >
            {icon}
          </svg>
        </span>
        <h4 className="text-base font-semibold text-slate-900">{title}</h4>
      </div>
      <p className="mt-4 text-[15px] leading-[1.7] text-slate-700">{content}</p>
    </div>
  );
}

export default function ResultCard({ data }: ResultCardProps) {
  const { airport, summary } = data;

  return (
    <article className="space-y-8">
      {/* Airport Header */}
      <header className="rounded-2xl bg-white ring-1 ring-slate-200/60 p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.08)]">
        <div className="flex items-start gap-5">
          <span className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 font-mono text-xl font-semibold tracking-wider text-white">
            {airport.iata}
          </span>
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900 text-balance leading-tight">
              {airport.name}
            </h2>
            <p className="mt-1.5 text-[15px] text-slate-500">
              {airport.city}, {airport.country}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <ConfidenceBadge confidence={summary.confidence} />
              {data.isMock && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  Sample data
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Overview — editorial lead */}
      <section className="rounded-2xl bg-white ring-1 ring-slate-200/60 p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.08)]">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          The essentials
        </h3>
        <p className="mt-4 text-[18px] leading-[1.6] text-slate-800 text-balance">
          {summary.overview}
        </p>
      </section>

      {/* Quick Tips — numbered editorial list */}
      <section className="rounded-2xl bg-white ring-1 ring-slate-200/60 p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.08)]">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Quick tips
          </h3>
          <span className="text-[11px] font-medium text-slate-400 tabular-nums">
            {summary.quickTips.length} to remember
          </span>
        </div>
        <ol className="mt-5 divide-y divide-slate-200/70">
          {summary.quickTips.map((tip, i) => (
            <li
              key={i}
              className="flex items-start gap-5 py-4 first:pt-0 last:pb-0"
            >
              <span className="shrink-0 font-mono text-[13px] font-semibold tabular-nums text-indigo-600 pt-0.5">
                {String(i + 1).padStart(2, '0')}
              </span>
              <p className="text-[16px] leading-[1.65] text-slate-800">
                {tip}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Category Grid — four bigger tiles */}
      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 px-1">
          On the ground
        </h3>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <CategoryTile
            title="Food & drink"
            content={summary.food}
            accentBg="bg-amber-50"
            accentText="text-amber-600"
            icon={
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.25 21V11.25m0 0V3m0 8.25c1.657 0 3-1.343 3-3V3m-6 0v8.25c0 1.657 1.343 3 3 3m7.5 6.75V11.25m0 0c0 0-1.5-.75-1.5-3.75s1.5-5.25 1.5-5.25v11.25Z"
              />
            }
          />
          <CategoryTile
            title="Rest & lounges"
            content={summary.rest}
            accentBg="bg-violet-50"
            accentText="text-violet-600"
            icon={
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
              />
            }
          />
          <CategoryTile
            title="Security"
            content={summary.security}
            accentBg="bg-rose-50"
            accentText="text-rose-600"
            icon={
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75 11.25 15 15 9.75M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9Z"
              />
            }
          />
          <CategoryTile
            title="Transfers"
            content={summary.transit}
            accentBg="bg-sky-50"
            accentText="text-sky-600"
            icon={
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"
              />
            }
          />
        </div>
      </section>

      {/* Visa & Immigration — distinct callout */}
      <section className="rounded-2xl bg-emerald-50/60 ring-1 ring-inset ring-emerald-200/50 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white ring-1 ring-inset ring-emerald-200/60">
            <svg
              className="h-5 w-5 text-emerald-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.75}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z"
              />
            </svg>
          </span>
          <h3 className="text-sm font-semibold tracking-tight text-emerald-900">
            Visa & immigration
          </h3>
        </div>
        <p className="mt-4 text-[16px] leading-[1.7] text-emerald-950/85">
          {summary.visaInfo}
        </p>
      </section>

      {/* Best Advice — dark hero callout */}
      <section className="relative overflow-hidden rounded-2xl bg-slate-900 p-7 sm:p-9 text-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.20)]">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-16 -bottom-24 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-300">
              The one thing Reddit agrees on
            </h3>
          </div>
          <p className="mt-4 text-[20px] leading-[1.5] font-medium text-white text-balance">
            {summary.bestAdvice}
          </p>
        </div>
      </section>

      {/* Sources */}
      <section className="rounded-2xl bg-white ring-1 ring-slate-200/60 p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.08)]">
        <SourceMentions posts={data.sources} />
      </section>
    </article>
  );
}
