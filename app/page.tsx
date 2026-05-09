'use client';

import { useState } from 'react';
import type { AirportSummaryResponse } from '@/types/airport';
import SearchBox from '@/components/SearchBox';
import ExampleChips from '@/components/ExampleChips';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import ResultCard from '@/components/ResultCard';
import ErrorState from '@/components/ErrorState';

export default function Home() {
  const [query, setQuery] = useState('');
  const [data, setData] = useState<AirportSummaryResponse | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(input: string) {
    const trimmed = input.trim();
    if (!trimmed) return;

    setQuery(trimmed);
    setStatus('loading');
    setData(null);
    setError(null);

    try {
      const res = await fetch(
        `/api/airport/${encodeURIComponent(trimmed.toUpperCase())}`
      );
      if (res.ok) {
        const json: AirportSummaryResponse = await res.json();
        setData(json);
        setStatus('success');
      } else {
        const body = await res.json().catch(() => null);
        setError(body?.error || `Airport not found (${res.status})`);
        setStatus('error');
      }
    } catch {
      setError('Network error. Please check your connection and try again.');
      setStatus('error');
    }
  }

  return (
    <main className="relative flex-1 flex flex-col">
      {/* Ambient hero background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[600px] overflow-hidden"
      >
        <div
          className="absolute left-1/2 top-0 -translate-x-1/2 h-[520px] w-[1040px] rounded-full blur-3xl opacity-60"
          style={{
            background:
              'radial-gradient(60% 50% at 50% 50%, rgba(129,140,248,0.25) 0%, rgba(129,140,248,0) 60%)',
          }}
        />
        <div
          className="absolute right-[10%] top-20 h-[300px] w-[500px] rounded-full blur-3xl opacity-50"
          style={{
            background:
              'radial-gradient(60% 50% at 50% 50%, rgba(167,139,250,0.22) 0%, rgba(167,139,250,0) 65%)',
          }}
        />
      </div>

      {/* Hero */}
      <section className="relative">
        <div className="mx-auto max-w-3xl px-6 pt-10 sm:pt-14 pb-10 text-center">
          {/* Wordmark row */}
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 backdrop-blur ring-1 ring-slate-200/70 px-3 py-1.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className="h-5 w-5 text-slate-900"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M15.5 8.5 13 13l-4.5 2.5L11 11z" />
              </svg>
              <span className="text-[13px] font-medium tracking-tight text-slate-900">
                Stopover Perk
              </span>
            </span>
          </div>

          {/* Headline */}
          <h1 className="mt-6 text-5xl sm:text-6xl md:text-7xl font-semibold tracking-[-0.04em] text-slate-900 text-balance">
            Turn your stopover into a perk.
          </h1>

          {/* Tagline */}
          <p className="mt-6 text-base sm:text-lg text-slate-500 text-balance max-w-xl mx-auto">
            Real airport tips on food, lounges, transit and visa, distilled
            from thousands of Reddit discussions.
          </p>
        </div>
      </section>

      {/* Search zone */}
      <div className="mx-auto max-w-xl px-6 w-full">
        <SearchBox onSearch={handleSearch} isLoading={status === 'loading'} />
        <p className="mt-6 mb-3 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          Popular airports
        </p>
        <div className="flex justify-center">
          <ExampleChips onSelect={handleSearch} />
        </div>
      </div>

      {/* Results */}
      <div className="mx-auto mt-16 max-w-3xl px-6 pb-24 w-full">
        {status === 'loading' && <LoadingSkeleton />}
        {status === 'success' && data && <ResultCard data={data} />}
        {status === 'error' && (
          <ErrorState
            message={error || 'Something went wrong'}
            onRetry={() => handleSearch(query)}
          />
        )}
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200/60 px-6 py-10">
        <div className="mx-auto max-w-3xl flex flex-col gap-2 items-center text-center">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Distilled from public Reddit discussions.</span>
            <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
            <span>Not affiliated with any airport.</span>
          </div>
          <div className="text-[11px] text-slate-400">
            Stopover Perk · Travel smarter in transit
          </div>
        </div>
      </footer>
    </main>
  );
}
