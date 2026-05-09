import Fuse from 'fuse.js';
import type { AirportInfo } from '@/types/airport';
import { airportMap } from './dataset';

const airports = Object.values(airportMap) as AirportInfo[];

const fuse = new Fuse(airports, {
  keys: [
    { name: 'iata', weight: 0.5 },
    { name: 'city', weight: 0.3 },
    { name: 'name', weight: 0.2 },
  ],
  threshold: 0.35,
  minMatchCharLength: 1,
});

export function searchAirports(query: string, limit = 8): AirportInfo[] {
  if (!query.trim()) return [];
  return fuse.search(query.trim(), { limit }).map((r) => r.item);
}
