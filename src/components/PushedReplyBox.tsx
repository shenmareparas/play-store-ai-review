'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface PushedReplyBoxProps {
  pushedReply: {
    text: string | { text?: string };
    pushedAt: string;
  };
}

export const PushedReplyBox: React.FC<PushedReplyBoxProps> = ({ pushedReply }) => {
  const replyText = typeof pushedReply.text === 'string' 
    ? pushedReply.text 
    : (pushedReply.text as any)?.text || JSON.stringify(pushedReply.text);

  return (
    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-foreground flex flex-col gap-2 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-emerald-400 font-mono text-[11px] font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>Live Developer Reply on Play Store</span>
        </div>
        <span className="text-[10px] text-muted-foreground font-mono">
          {new Date(pushedReply.pushedAt).toLocaleString('en-US', { timeZone: 'UTC' })}
        </span>
      </div>
      <p className="text-xs text-foreground/90 font-normal leading-relaxed bg-background/50 border border-emerald-500/20 p-3 rounded-xl italic">
        "{replyText}"
      </p>
    </div>
  );
};
