export function fmtINR(n: number): string {
  return `\u20B9${Math.round(n).toLocaleString('en-IN')}`;
}

export function compactINR(n: number): string {
  if (n >= 1e7) return `\u20B9${(n / 1e7).toFixed(1)}Cr`;
  if (n >= 1e5) return `\u20B9${(n / 1e5).toFixed(1)}L`;
  if (n >= 1e3) return `\u20B9${(n / 1e3).toFixed(0)}K`;
  return fmtINR(n);
}

export function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const future = diffMs < 0;
  const mins = Math.floor(Math.abs(diffMs) / 60000);
  let out: string;
  if (mins < 1) out = 'just now';
  else if (mins < 60) out = `${mins}m`;
  else if (mins < 1440) out = `${Math.floor(mins / 60)}h ${mins % 60}m`;
  else out = `${Math.floor(mins / 1440)}d ${Math.floor((mins % 1440) / 60)}h`;
  if (out === 'just now') return out;
  return future ? `in ${out}` : `${out} ago`;
}

export function slaRemaining(iso: string): { text: string; overdue: boolean; urgent: boolean } {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return { text: 'Overdue', overdue: true, urgent: true };
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return { text: `${mins}m left`, overdue: false, urgent: true };
  const hours = Math.floor(mins / 60);
  return { text: `${hours}h ${mins % 60}m left`, overdue: false, urgent: hours < 4 };
}
