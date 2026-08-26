export function riskLevelOf(risk: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  if (risk >= 80) return 'CRITICAL';
  if (risk >= 60) return 'HIGH';
  if (risk >= 30) return 'MEDIUM';
  return 'LOW';
}

export const RISK_COLORS: Record<string, string> = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#e11d48'
};

export const RISK_TEXT_CLASSES: Record<string, string> = {
  LOW: 'text-emerald-600 dark:text-emerald-400',
  MEDIUM: 'text-amber-600 dark:text-amber-400',
  HIGH: 'text-orange-600 dark:text-orange-400',
  CRITICAL: 'text-rose-600 dark:text-rose-400'
};

export const RISK_CHIP_CLASSES: Record<string, string> = {
  LOW: 'bg-emerald-100 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30',
  MEDIUM: 'bg-amber-100 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30',
  HIGH: 'bg-orange-100 text-orange-800 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-400 dark:ring-orange-500/30',
  CRITICAL: 'bg-rose-100 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/30'
};

import type { EntityType, RelationshipType } from '../types';

export const TYPE_META: Record<EntityType, { label: string; color: string; radius: number }> = {
  customer: { label: 'Customer', color: '#6366f1', radius: 12 },
  seller: { label: 'Seller', color: '#8b5cf6', radius: 21 },
  delivery_partner: { label: 'Delivery Partner', color: '#0ea5e9', radius: 15 },
  order: { label: 'Order', color: '#94a3b8', radius: 6 },
  product: { label: 'Product', color: '#14b8a6', radius: 7 },
  address: { label: 'Address', color: '#f59e0b', radius: 9 },
  device: { label: 'Device', color: '#ec4899', radius: 9 },
  ip: { label: 'IP Address', color: '#ef4444', radius: 9 },
  payment: { label: 'Payment Instrument', color: '#22c55e', radius: 9 }
};

export const EDGE_STYLES: Record<RelationshipType, { color: string; dashed: boolean }> = {
  PURCHASED: { color: '#6366f1', dashed: false },
  SOLD: { color: '#8b5cf6', dashed: false },
  DELIVERED: { color: '#0ea5e9', dashed: false },
  RETURNED: { color: '#f43f5e', dashed: true },
  REVIEWED: { color: '#14b8a6', dashed: true },
  SHARED_DEVICE: { color: '#ec4899', dashed: true },
  SHARED_ADDRESS: { color: '#f59e0b', dashed: true },
  SHARED_IP: { color: '#ef4444', dashed: true },
  SHARED_PAYMENT: { color: '#22c55e', dashed: true },
  REFERRED: { color: '#94a3b8', dashed: true }
};

export const STATUS_CHIPS: Record<string, string> = {
  NEW: 'bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400',
  TRIAGE: 'bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
  UNDER_REVIEW: 'bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300',
  ESCALATED: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  ACTION_TAKEN: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  RESOLVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  CLOSED: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  APPROVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  REJECTED: 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
  MODIFIED: 'bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400',
  MORE_EVIDENCE: 'bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
  UPHELD: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  REDUCED: 'bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400',
  REVERSED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  INFO_REQUESTED: 'bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400'
};
