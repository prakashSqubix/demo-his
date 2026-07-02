import type { ReactNode } from 'react';

export const CompactFilterGroup = ({
  label,
  summary,
  align = 'start',
  children,
}: {
  label: string;
  summary: string;
  align?: 'start' | 'end';
  children: ReactNode;
}) => (
  <div className="group/filter relative pb-3">
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition-colors group-hover/filter:border-primary/30 group-focus-within/filter:border-primary/30">
      <span className="text-slate-500">{label}</span>
      <span className="max-w-[140px] truncate">{summary}</span>
    </div>
    <div
      className={`pointer-events-none absolute top-full z-30 w-[min(20rem,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] pt-1 opacity-0 transition-all duration-150 group-hover/filter:pointer-events-auto group-hover/filter:opacity-100 group-focus-within/filter:pointer-events-auto group-focus-within/filter:opacity-100 ${
        align === 'end' ? 'right-0' : 'left-0'
      }`}
    >
      <div className="absolute inset-x-0 top-0 h-1" />
      <div className="rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  </div>
);
