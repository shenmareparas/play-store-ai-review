'use client';

import React from 'react';
import { MessageSquare } from 'lucide-react';
import { Review, ReleasePatchNote } from '@/types/playstore';
import { ReviewCard } from '@/components/ReviewCard';

interface ReviewFeedProps {
  filteredReviews: Review[];
  patchNotes: ReleasePatchNote[];
  apiKey?: string;
  model?: string;
  replyTone?: any;
  customSystemPrompt?: string;
  onUpdateReply: (reviewId: string, replyText: string, status?: Review['status'], modelName?: string, translatedReplyText?: string, fallbackReason?: string) => void;
  onPushReply: (reviewId: string, replyText: string) => Promise<void>;
  onShowToast?: (msg: string, type?: 'info' | 'warning' | 'error', persistent?: boolean) => void;
}

export const ReviewFeed: React.FC<ReviewFeedProps> = ({
  filteredReviews,
  patchNotes,
  apiKey,
  model,
  replyTone,
  customSystemPrompt,
  onUpdateReply,
  onPushReply,
  onShowToast
}) => {
  return (
    <div className="space-y-4">
      {filteredReviews.length > 0 ? (
        filteredReviews.map((review) => (
          <ReviewCard
            key={review.id}
            review={review}
            patchNotes={patchNotes}
            apiKey={apiKey}
            model={model}
            replyTone={replyTone}
            customSystemPrompt={customSystemPrompt}
            onUpdateReply={onUpdateReply}
            onPushReply={onPushReply}
            onShowToast={onShowToast}
          />
        ))
      ) : (
        <div className="py-16 text-center text-muted-foreground text-xs bg-muted/20 border border-border/60 rounded-2xl flex flex-col items-center justify-center gap-2">
          <MessageSquare className="w-8 h-8 text-muted-foreground/50" />
          <p className="font-semibold text-foreground text-sm">No Reviews Loaded</p>
          <p className="max-w-md text-xs text-muted-foreground">
            Click <span className="font-medium text-foreground">Fetch Live Reviews</span> to sync recent reviews, or use <span className="font-medium text-foreground">Import CSV</span> to load older historical review reports exported from Google Play Console.
          </p>
        </div>
      )}
    </div>
  );
};
