import type { RiskLevel } from '../types';

export function riskLevel(risk: number): RiskLevel {
  if (risk >= 80) return 'CRITICAL';
  if (risk >= 60) return 'HIGH';
  if (risk >= 30) return 'MEDIUM';
  return 'LOW';
}

export function isoMinutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60000).toISOString();
}

export function isoHoursAgo(hours: number): string {
  return isoMinutesAgo(hours * 60);
}

export function isoDaysAgo(days: number): string {
  return isoHoursAgo(days * 24);
}

export function isoInHours(hours: number): string {
  return new Date(Date.now() + hours * 3600000).toISOString();
}
