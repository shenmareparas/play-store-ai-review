'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, AlertTriangle, X, ExternalLink, Clock } from 'lucide-react';

interface ToastProps {
  toast: {
    message: string;
    type?: 'info' | 'warning' | 'error';
  } | null;
  onDismiss: () => void;
}

// Parses human duration like "5h48.011441687s", "12m30s", "45s", "1h" into total milliseconds
function parseDurationToMs(str: string): number | null {
  if (!str) return null;
  let totalMs = 0;
  let matched = false;

  const hoursMatch = str.match(/([0-9]+(?:\.[0-9]+)?)\s*h/i);
  if (hoursMatch) {
    totalMs += parseFloat(hoursMatch[1]) * 3600 * 1000;
    matched = true;
  }

  const minsMatch = str.match(/([0-9]+(?:\.[0-9]+)?)\s*m(?!s)/i);
  if (minsMatch) {
    totalMs += parseFloat(minsMatch[1]) * 60 * 1000;
    matched = true;
  }

  const secsMatch = str.match(/([0-9]+(?:\.[0-9]+)?)\s*s/i);
  if (secsMatch) {
    totalMs += parseFloat(secsMatch[1]) * 1000;
    matched = true;
  }

  return matched ? totalMs : null;
}

function formatRemainingTime(seconds: number): string {
  if (seconds <= 0) return 'Ready to retry';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0) {
    return `${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`;
  }
  if (m > 0) {
    return `${m}m ${s.toString().padStart(2, '0')}s`;
  }
  return `${s}s`;
}

export const QuotaToast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const isQuota = /quota|rate[-\s]?limit|429|exceeded your current quota/i.test(toast.message);
  const retryMatch = toast.message.match(/retry in ([0-9]+[a-z0-9.]+)/i);
  const rawRetryStr = retryMatch ? retryMatch[1] : null;

  return (
    <QuotaToastInner
      toast={toast}
      isQuota={isQuota}
      rawRetryStr={rawRetryStr}
      onDismiss={onDismiss}
    />
  );
};

const QuotaToastInner: React.FC<{
  toast: { message: string; type?: 'info' | 'warning' | 'error' };
  isQuota: boolean;
  rawRetryStr: string | null;
  onDismiss: () => void;
}> = ({ toast, isQuota, rawRetryStr, onDismiss }) => {
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(() => {
    if (!rawRetryStr) return null;
    const ms = parseDurationToMs(rawRetryStr);
    return ms !== null ? Math.ceil(ms / 1000) : null;
  });

  useEffect(() => {
    if (!rawRetryStr) {
      setRemainingSeconds(null);
      return;
    }

    const ms = parseDurationToMs(rawRetryStr);
    if (ms === null) return;

    setRemainingSeconds(Math.ceil(ms / 1000));

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [rawRetryStr]);

  let displayMessage = toast.message;
  if (isQuota) {
    displayMessage = 'Gemini free tier quota exceeded. The smart local fallback engine was automatically used to generate your reply.';
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 right-6 z-50 max-w-lg w-[calc(100vw-3rem)] sm:w-auto border p-4 rounded-2xl shadow-2xl flex items-start gap-3 text-xs backdrop-blur-xl transition-all duration-200 ${
        toast.type === 'error'
          ? 'bg-destructive/15 border-destructive/30 text-destructive-foreground'
          : toast.type === 'warning'
          ? 'bg-amber-500/10 border-amber-500/30 text-foreground dark:text-amber-100'
          : 'bg-card/95 border-border/80 text-card-foreground shadow-black/20'
      }`}
    >
      <div
        className={`p-1.5 rounded-xl shrink-0 mt-0.5 ${
          toast.type === 'error'
            ? 'bg-destructive/20 text-destructive'
            : toast.type === 'warning'
            ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
            : 'bg-primary/10 text-primary'
        }`}
      >
        {toast.type === 'warning' || toast.type === 'error' ? (
          <AlertTriangle className="w-4 h-4" />
        ) : (
          <Sparkles className="w-4 h-4" />
        )}
      </div>

      <div className="flex-1 text-left space-y-1.5 min-w-0 pr-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-[13px] tracking-tight">
            {isQuota
              ? 'Gemini API Quota Exceeded'
              : toast.type === 'warning'
              ? 'Fallback Engine Used'
              : toast.type === 'error'
              ? 'Error'
              : 'Notification'}
          </span>
          {remainingSeconds !== null && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-medium bg-amber-500/20 text-amber-800 dark:text-amber-300 rounded-md border border-amber-500/30 shadow-xs">
              <Clock className="w-3 h-3 shrink-0 animate-pulse text-amber-600 dark:text-amber-400" />
              {remainingSeconds > 0 ? (
                <>
                  <span>Retry in</span>
                  <span className="font-semibold">{formatRemainingTime(remainingSeconds)}</span>
                </>
              ) : (
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold">Ready to retry now</span>
              )}
            </span>
          )}
        </div>

        <p className="text-muted-foreground leading-relaxed text-xs break-words">
          {displayMessage}
        </p>

        {isQuota && (
          <div className="pt-1 flex items-center gap-3 text-[11px] flex-wrap">
            <a
              href="https://ai.google.dev/gemini-api/docs/rate-limits"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline hover:text-primary/80"
            >
              View Gemini Rate Limits <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://ai.dev/rate-limit"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground hover:underline"
            >
              Monitor Usage <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onDismiss}
        className="p-1 rounded-lg shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
        title="Dismiss notification"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
