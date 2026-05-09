'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type { AirportInfo } from '@/types/airport';
import { searchAirports } from '@/lib/airports/search';

interface SearchBoxProps {
  onSearch: (code: string) => void;
  isLoading: boolean;
}

export default function SearchBox({ onSearch, isLoading }: SearchBoxProps) {
  const [input, setInput] = useState('');
  const [results, setResults] = useState<AirportInfo[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounced fuzzy search
  const handleInputChange = useCallback((value: string) => {
    setInput(value);
    setActiveIndex(-1);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!value.trim()) {
      setResults([]);
      setOpen(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      const matches = searchAirports(value, 8);
      setResults(matches);
      setOpen(matches.length > 0);
    }, 200);
  }, []);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function selectAirport(airport: AirportInfo) {
    setInput(`${airport.iata} · ${airport.city}`);
    setResults([]);
    setOpen(false);
    setActiveIndex(-1);
    onSearch(airport.iata);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // If an item is highlighted, select it
    if (open && activeIndex >= 0 && results[activeIndex]) {
      selectAirport(results[activeIndex]);
      return;
    }
    // Otherwise submit raw input as-is (let the API resolve it)
    const trimmed = input.trim();
    if (trimmed) {
      setOpen(false);
      // Extract IATA code if user selected from dropdown earlier
      const code = trimmed.includes('·') ? trimmed.split('·')[0].trim() : trimmed;
      onSearch(code);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
        break;
      case 'Enter':
        if (activeIndex >= 0 && results[activeIndex]) {
          e.preventDefault();
          selectAirport(results[activeIndex]);
        }
        break;
      case 'Escape':
        setOpen(false);
        setActiveIndex(-1);
        break;
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <form onSubmit={handleSubmit}>
        <div className="group relative flex items-center rounded-2xl bg-white ring-1 ring-slate-200/70 transition-all duration-200 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-0 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]">
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.75}
            stroke="currentColor"
            className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 transition-colors duration-200 group-focus-within:text-slate-600"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-4.3-4.3m1.8-5.7a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z"
            />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => { if (results.length > 0) setOpen(true); }}
            placeholder="Search airport by name, city, or code..."
            className="w-full rounded-2xl bg-transparent py-4 pl-14 pr-32 text-[15px] text-slate-900 placeholder:text-slate-400 outline-none"
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-activedescendant={activeIndex >= 0 ? `airport-option-${activeIndex}` : undefined}
          />
          <button
            type="submit"
            disabled={isLoading}
            className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
          >
            {isLoading && (
              <svg
                className="h-4 w-4 animate-spin"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
            )}
            Search
          </button>
        </div>
      </form>

      {/* Dropdown */}
      {open && results.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200/70 bg-white p-2 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)]"
        >
          {results.map((airport, i) => (
            <li
              key={airport.iata}
              id={`airport-option-${i}`}
              role="option"
              aria-selected={i === activeIndex}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                i === activeIndex
                  ? 'bg-indigo-50 text-slate-900'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent input blur
                selectAirport(airport);
              }}
              onMouseEnter={() => setActiveIndex(i)}
            >
              <span className="shrink-0 rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-white">
                {airport.iata}
              </span>
              <span className="min-w-0 truncate">
                <span className="font-medium text-slate-900">{airport.name}</span>
                <span className="ml-1.5 text-slate-400">{airport.city}, {airport.country}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
