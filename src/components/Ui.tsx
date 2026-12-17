import React from 'react';
import { CheckCircle2, Clock, MinusCircle, X } from 'lucide-react';
import type { AvailabilityStatus } from '../types.ts';

export function Avatar({
  name,
  size = 'md',
  tone = 'brand',
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'brand' | 'teal';
}) {
  const initials = (name || 'U')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sizeClass =
    size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-16 w-16 text-xl' : 'h-10 w-10 text-sm';
  const bgClass = tone === 'teal' ? 'bg-[#0f766e]' : 'bg-[#3730a3]';

  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full font-bold text-white ${sizeClass} ${bgClass}`}
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {initials}
    </span>
  );
}

export function StatusLabel({
  status,
  liveConnected,
}: {
  status: AvailabilityStatus;
  liveConnected?: boolean;
}) {
  if (status === 'online') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>{liveConnected ? 'Online · Live' : 'Online'}</span>
      </span>
    );
  }
  if (status === 'unavailable') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
        <Clock className="h-3.5 w-3.5" />
        <span>Busy</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
      <MinusCircle className="h-3.5 w-3.5" />
      <span>Offline</span>
    </span>
  );
}

export function StarRating({ rating }: { rating: number }) {
  const rounded = Math.round(rating || 0);
  return (
    <span className="text-sm text-amber-500" aria-label={`Rated ${rating} out of 5`}>
      {'★'.repeat(rounded)}
      {'☆'.repeat(5 - rounded)}
    </span>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#e4e7f1] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#e4e7f1] px-5 py-4">
          <h3 className="text-base font-bold text-[#14172b]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
      {toasts.map((t) => {
        const bg =
          t.tone === 'error'
            ? 'bg-red-700 text-white'
            : t.tone === 'success'
              ? 'bg-emerald-700 text-white'
              : 'bg-slate-900 text-white';
        return (
          <div key={t.id} className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs shadow-lg ${bg}`}>
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="opacity-75 hover:opacity-100"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
