import { AirportSummaryResponse } from '@/types/airport';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class MemoryCache<T> {
  private store = new Map<string, CacheEntry<T>>();

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.data;
  }

  set(key: string, value: T, ttlMs: number): void {
    this.store.set(key, { data: value, expiresAt: Date.now() + ttlMs });
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }
}

export const CACHE_TTL_SUCCESS = 4 * 60 * 60 * 1000; // 4 hours
export const CACHE_TTL_ERROR = 30 * 1000; // 30 seconds

export const airportCache = new MemoryCache<AirportSummaryResponse>();
