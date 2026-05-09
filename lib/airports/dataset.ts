import airportsData from '@/data/airports.json';
import type { AirportInfo } from '@/types/airport';

export const airportMap: Record<string, AirportInfo> = airportsData;

export function normalizeCode(input: string): string {
  return input.trim().toUpperCase();
}

export function getAirport(code: string): AirportInfo | undefined {
  return airportMap[normalizeCode(code)];
}
